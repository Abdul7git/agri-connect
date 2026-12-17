const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getMsg } = require('../utils/i18n');
const UserModel = require('../models/UserModel');
const MasterModel = require('../models/MasterModel');
const FarmerModel = require('../models/FarmerModel');
const BuyerModel = require('../models/BuyerModel');

const toDbLang = (lang) => (lang === 'en' ? 'en' : 'te');

function signToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role, mobileNumber: user.mobile_number },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function issueUserSession({ mobileNumber, role, preferredLanguage = 'te', allowPrivileged = true }) {
  let user = await UserModel.findByMobile(mobileNumber);
  let isNewUser = false;

  if (!user) {
    const assignedRole = role && ['FARMER', 'BUYER', 'AGRI_SELLER'].includes(role) ? role : 'FARMER';
    const defaultLang = assignedRole === 'FARMER' ? 'te' : toDbLang(preferredLanguage || 'en');
    user = await UserModel.createUserWithConsent({
      mobileNumber,
      fullName: `User ${mobileNumber.slice(-4)}`,
      role: assignedRole,
      preferredLanguage: defaultLang,
    });
    isNewUser = true;
  }

  if (!allowPrivileged && !['FARMER', 'BUYER', 'AGRI_SELLER'].includes(user.role)) {
    return {
      statusCode: 403,
      body: {
        error: true,
        en: 'Use Admin / Coordinator password login for this account.',
        te: 'ఈ ఖాతా కోసం దయచేసి అడ్మిన్ పాస్‌వర్డ్ లాగిన్ ఉపయోగించండి.',
        hi: 'इस खाते के लिए कृपया एडमिन / समन्वयक पासवर्ड लॉगिन का उपयोग करें।',
        message: 'Privileged account requires password login.',
      },
    };
  }

  if (user.account_status !== 'ACTIVE') {
    return {
      statusCode: 403,
      body: {
        error: true,
        en: 'Your account is suspended or inactive. Contact support.',
        te: 'మీ ఖాతా నిలిపివేయబడింది. దయచేసి సహాయ కేంద్రాన్ని సంప్రదించండి.',
        hi: 'आपका खाता निलंबित या निष्क्रिय है। कृपया सहायता केंद्र से संपर्क करें।',
        message: 'Account inactive or suspended.',
      },
    };
  }

  await UserModel.updateLastLogin(user.user_id);

  const context = await UserModel.fetchFullContext(user.user_id);
  const token = signToken(user);

  const needsProfileCompletion =
    (user.role === 'FARMER' && !context.farmerProfile?.profile_completed) ||
    (user.role === 'BUYER' && !context.buyerProfile?.profile_completed) ||
    (user.role === 'AGRI_SELLER' && !context.sellerProfile?.profile_completed);

  return {
    statusCode: 200,
    body: {
      success: true,
      token,
      isNewUser,
      needsProfileCompletion,
      ...context,
    },
  };
}

function getConfig(_req, res) {
  res.json({
    success: true,
    otpRequired: env.otp.required,
  });
}

async function directLogin(req, res, next) {
  try {
    if (env.otp.required) {
      return res.status(403).json({
        error: true,
        otpRequired: true,
        en: 'OTP verification is required.',
        te: 'OTP ధృవీకరణ అవసరం.',
        hi: 'OTP सत्यापन आवश्यक है।',
        message: 'OTP verification is required.',
      });
    }
    const { mobileNumber, role, preferredLanguage } = req.validatedBody;
    const result = await issueUserSession({ mobileNumber, role, preferredLanguage, allowPrivileged: false });
    res.status(result.statusCode).json(result.body);
  } catch (err) {
    next(err);
  }
}

async function requestOtp(req, res, next) {
  try {
    const { mobileNumber, purpose } = req.validatedBody;
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = await bcrypt.hash(otpCode, 8);
    const expiresAt = new Date(Date.now() + env.otp.expiryMinutes * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');

    await UserModel.createOtpSession({ mobileNumber, otpHash, purpose, expiresAt });
    const existingUser = await UserModel.findByMobile(mobileNumber);

    const response = {
      success: true,
      ...getMsg('OTP_SENT', existingUser?.preferred_language || 'te'),
      expiresInSeconds: env.otp.expiryMinutes * 60,
      isExistingUser: Boolean(existingUser),
      existingRole: existingUser?.role || null,
    };

    if (env.otp.devEcho && env.nodeEnv !== 'production') {
      response.devOtp = otpCode;
    }

    res.json(response);
  } catch (err) {
    next(err);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { mobileNumber, otp, role, preferredLanguage } = req.validatedBody;
    const session = await UserModel.getLatestUnusedOtp(mobileNumber);

    if (!session) {
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }
    if (session.attempts >= env.otp.maxAttempts) {
      return res.status(429).json({ error: true, ...getMsg('OTP_TOO_MANY_ATTEMPTS', preferredLanguage) });
    }

    const expiresMs = new Date(session.expires_at.replace(' ', 'T') + 'Z').getTime();
    if (Date.now() > expiresMs) {
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }

    const isMatch = await bcrypt.compare(otp, session.otp_hash);
    if (!isMatch) {
      await UserModel.incrementOtpAttempts(session.otp_id);
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }

    await UserModel.markOtpUsed(session.otp_id);
    const result = await issueUserSession({ mobileNumber, role, preferredLanguage, allowPrivileged: true });
    res.status(result.statusCode).json(result.body);
  } catch (err) {
    next(err);
  }
}

async function loginPassword(req, res, next) {
  try {
    const { mobileNumber, password } = req.validatedBody;
    const user = await UserModel.findByMobile(mobileNumber);
    if (!user || !user.password_hash) {
      return res.status(401).json({
        error: true,
        en: 'Invalid credentials.',
        te: 'తప్పు వివరాలు నమోదు చేశారు.',
        hi: 'अमान्य विवरण।',
        message: 'Invalid credentials.',
      });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({
        error: true,
        en: 'Invalid credentials.',
        te: 'తప్పు వివరాలు నమోదు చేశారు.',
        hi: 'अमान्य विवरण।',
        message: 'Invalid credentials.',
      });
    }

    await UserModel.updateLastLogin(user.user_id);
    const context = await UserModel.fetchFullContext(user.user_id);
    const token = signToken(user);

    res.json({ success: true, token, ...context });
  } catch (err) {
    next(err);
  }
}

async function registerFarmer(req, res, next) {
  try {
    const data = req.validatedBody;
    const userId = req.user.user_id;

    const village = await MasterModel.getVillageCoords(data.villageId);
    const lat = data.latitude ?? village?.latitude ?? 16.3067;
    const lng = data.longitude ?? village?.longitude ?? 80.4365;

    await FarmerModel.upsertProfileTransaction({
      userId,
      mobileNumber: req.user.mobile_number,
      data,
      dbLang: toDbLang(data.preferredLanguage),
      lat,
      lng,
    });

    const context = await UserModel.fetchFullContext(userId);
    const token = signToken(context.user);
    res.json({
      success: true,
      token,
      en: 'Farmer profile completed successfully!',
      te: 'రైతు ప్రొఫైల్ విజయవంతంగా పూర్తయింది!',
      hi: 'किसान प्रोफ़ाइल सफलतापूर्वक पूरी हो गई!',
      ...context,
    });
  } catch (err) {
    next(err);
  }
}

async function registerBuyer(req, res, next) {
  try {
    const data = req.validatedBody;
    const userId = req.user.user_id;

    const district = await MasterModel.getDistrictCoords(data.districtId);
    const lat = data.latitude ?? district?.center_lat ?? 16.3067;
    const lng = data.longitude ?? district?.center_lng ?? 80.4365;

    await BuyerModel.upsertProfileTransaction({
      userId,
      mobileNumber: req.user.mobile_number,
      data,
      dbLang: toDbLang(data.preferredLanguage),
      lat,
      lng,
    });

    const context = await UserModel.fetchFullContext(userId);
    const token = signToken(context.user);
    res.json({
      success: true,
      token,
      en: 'Buyer registration completed successfully!',
      te: 'కొనుగోలుదారు నమోదు విజయవంతంగా పూర్తయింది!',
      hi: 'खरीदार पंजीकरण सफलतापूर्वक पूरा हुआ!',
      ...context,
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const context = await UserModel.fetchFullContext(req.user.user_id);
    res.json({ success: true, ...context });
  } catch (err) {
    next(err);
  }
}

async function updateLanguage(req, res, next) {
  try {
    const lang = req.body.language === 'en' ? 'en' : 'te';
    await UserModel.updateLanguage(req.user.user_id, lang);
    res.json({ success: true, preferredLanguage: lang });
  } catch (err) {
    next(err);
  }
}

async function updateConsent(req, res, next) {
  try {
    const { sharePhoneWithBuyers = true, shareWhatsappWithBuyers = true, shareExactFarmGps = true } = req.body;
    await UserModel.updateConsent(req.user.user_id, {
      sharePhoneWithBuyers,
      shareWhatsappWithBuyers,
      shareExactFarmGps,
    });
    res.json({
      success: true,
      en: 'Privacy settings updated.',
      te: 'గోప్యతా సెట్టింగ్‌లు నవీకరించబడ్డాయి.',
      hi: 'गोपनीयता सेटिंग्स अपडेट की गईं।',
    });
  } catch (err) {
    next(err);
  }
}

async function registerFcmToken(req, res, next) {
  try {
    const { deviceToken, platform = 'ANDROID' } = req.body;
    if (!deviceToken) {
      return res.status(400).json({ error: true, message: 'deviceToken is required' });
    }
    await UserModel.upsertFcmToken(req.user.user_id, deviceToken, platform);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getConfig,
  directLogin,
  requestOtp,
  verifyOtp,
  loginPassword,
  registerFarmer,
  registerBuyer,
  getMe,
  updateLanguage,
  updateConsent,
  registerFcmToken,
};
