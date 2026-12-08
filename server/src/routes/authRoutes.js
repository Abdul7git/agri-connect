const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../config/db');
const env = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { otpRequestLimiter, otpVerifyLimiter } = require('../middleware/rateLimit');
const { getMsg } = require('../utils/i18n');

const router = express.Router();

const mobileRegex = /^[6-9]\d{9}$/;

const requestOtpSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
  purpose: z.enum(['LOGIN', 'REGISTER', 'VERIFY_PHONE']).optional().default('LOGIN'),
});

const verifyOtpSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit mobile number'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  role: z.enum(['FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN']).optional(),
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
});

const directLoginSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit mobile number'),
  role: z.enum(['FARMER', 'BUYER', 'AGRI_SELLER']).optional(),
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
});

const registerFarmerSchema = z.object({
  fullName: z.string().min(2).max(150),
  farmerCategory: z.enum(['INDIVIDUAL', 'TENANT', 'FPO', 'COOPERATIVE']).default('INDIVIDUAL'),
  fpoOrCoopName: z.string().max(150).optional().nullable(),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive(),
  villageId: z.coerce.number().int().positive(),
  addressLine: z.string().max(255).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  whatsappNumber: z.string().regex(mobileRegex).optional().nullable(),
  totalLandAcres: z.coerce.number().min(0).max(5000).optional().nullable(),
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
  consent: z
    .object({
      sharePhoneWithBuyers: z.boolean().optional().default(true),
      shareWhatsappWithBuyers: z.boolean().optional().default(true),
      shareExactFarmGps: z.boolean().optional().default(true),
    })
    .optional(),
});

const registerBuyerSchema = z.object({
  fullName: z.string().min(2).max(150),
  businessName: z.string().min(2).max(180),
  buyerCategory: z.enum(['WHOLESALER', 'RETAILER', 'MILLER', 'EXPORTER', 'AGGREGATOR', 'PROCESSOR', 'RETAIL_CHAIN']),
  gstOrLicenseNo: z.string().max(50).optional().nullable(),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive().optional().nullable(),
  addressLine: z.string().min(3).max(255),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  whatsappNumber: z.string().regex(mobileRegex).optional().nullable(),
  preferredProductIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  preferredLanguage: z.enum(['te', 'en']).optional().default('en'),
});

const passwordLoginSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex),
  password: z.string().min(6),
});

function signToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role, mobileNumber: user.mobile_number },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function fetchFullUserContext(userId) {
  const [users] = await db.query(
    `SELECT user_id, mobile_number, country_code, full_name, role, preferred_language,
            profile_photo_url, verification_status, account_status, assigned_district_id, last_login_at, created_at
     FROM usr_user_mst WHERE user_id = ?`,
    [userId]
  );
  if (users.length === 0) return null;
  const user = users[0];

  const [farmerRows] = await db.query(
    `SELECT fp.*, d.district_name_en, d.district_name_te,
            m.mandal_name_en, m.mandal_name_te,
            v.village_name_en, v.village_name_te
     FROM farmer_profile_t fp
     JOIN mst_district d ON fp.district_id = d.district_id
     JOIN mst_mandal m ON fp.mandal_id = m.mandal_id
     JOIN mst_village v ON fp.village_id = v.village_id
     WHERE fp.user_id = ?`,
    [userId]
  );

  const [buyerRows] = await db.query(
    `SELECT bp.*, d.district_name_en, d.district_name_te
     FROM buyer_profile_t bp
     JOIN mst_district d ON bp.district_id = d.district_id
     WHERE bp.user_id = ?`,
    [userId]
  );

  const [consentRows] = await db.query(`SELECT * FROM user_consent_t WHERE user_id = ?`, [userId]);

  let buyerProfile = buyerRows[0] || null;
  if (buyerProfile && typeof buyerProfile.preferred_product_ids === 'string') {
    try {
      buyerProfile.preferred_product_ids = JSON.parse(buyerProfile.preferred_product_ids);
    } catch {
      buyerProfile.preferred_product_ids = [];
    }
  }

  const [sellerRows] = await db.query(
    `SELECT asm.*, d.district_name_en, d.district_name_te,
            m.mandal_name_en, m.mandal_name_te,
            v.village_name_en, v.village_name_te
     FROM agri_seller_master asm
     JOIN mst_district d ON asm.district_id = d.district_id
     JOIN mst_mandal m ON asm.mandal_id = m.mandal_id
     JOIN mst_village v ON asm.village_id = v.village_id
     WHERE asm.user_id = ?`,
    [userId]
  );

  let sellerLicences = [];
  if (sellerRows[0]) {
    const [licRows] = await db.query(
      `SELECT * FROM agri_seller_licences WHERE seller_id = ? ORDER BY licence_id DESC`,
      [sellerRows[0].seller_id]
    );
    sellerLicences = licRows;
  }

  return {
    user,
    farmerProfile: farmerRows[0] || null,
    buyerProfile,
    sellerProfile: sellerRows[0] || null,
    sellerLicences,
    consent: consentRows[0] || null,
  };
}

/**
 * Finds or creates a Farmer/Buyer account by mobile number, validates active status,
 * updates last_login_at, and returns the signed session response.
 */
async function issueUserSession({ mobileNumber, role, preferredLanguage = 'te', allowPrivileged = true }) {
  let [users] = await db.query(`SELECT * FROM usr_user_mst WHERE mobile_number = ?`, [mobileNumber]);
  let isNewUser = false;

  if (users.length === 0) {
    const assignedRole = role && ['FARMER', 'BUYER', 'AGRI_SELLER'].includes(role) ? role : 'FARMER';
    const defaultLang = assignedRole === 'FARMER' ? 'te' : preferredLanguage || 'en';
    const [uRes] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, preferred_language, verification_status, account_status)
       VALUES (?, ?, ?, ?, 'PENDING', 'ACTIVE')`,
      [mobileNumber, `User ${mobileNumber.slice(-4)}`, assignedRole, defaultLang]
    );
    await db.execute(`INSERT INTO user_consent_t (user_id) VALUES (?)`, [uRes.insertId]);
    [users] = await db.query(`SELECT * FROM usr_user_mst WHERE user_id = ?`, [uRes.insertId]);
    isNewUser = true;
  }

  const user = users[0];
  if (!allowPrivileged && !['FARMER', 'BUYER', 'AGRI_SELLER'].includes(user.role)) {
    return {
      statusCode: 403,
      body: {
        error: true,
        en: 'Use Admin / Coordinator password login for this account.',
        te: 'ఈ ఖాతా కోసం దయచేసి అడ్మిన్ పాస్‌వర్డ్ లాగిన్ ఉపయోగించండి.',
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
        message: 'Account inactive or suspended.',
      },
    };
  }

  await db.execute(`UPDATE usr_user_mst SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = ?`, [user.user_id]);

  const context = await fetchFullUserContext(user.user_id);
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

router.get('/config', (_req, res) => {
  res.json({
    success: true,
    otpRequired: env.otp.required,
  });
});

router.post('/direct-login', validateBody(directLoginSchema), async (req, res, next) => {
  try {
    if (env.otp.required) {
      return res.status(403).json({
        error: true,
        otpRequired: true,
        en: 'OTP verification is required.',
        te: 'OTP ధృవీకరణ అవసరం.',
        message: 'OTP verification is required.',
      });
    }
    const { mobileNumber, role, preferredLanguage } = req.validatedBody;
    const result = await issueUserSession({ mobileNumber, role, preferredLanguage, allowPrivileged: false });
    res.status(result.statusCode).json(result.body);
  } catch (err) {
    next(err);
  }
});

router.post('/request-otp', otpRequestLimiter, validateBody(requestOtpSchema), async (req, res, next) => {
  try {
    const { mobileNumber, purpose } = req.validatedBody;
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = await bcrypt.hash(otpCode, 8);
    const expiresAt = new Date(Date.now() + env.otp.expiryMinutes * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');

    await db.execute(
      `INSERT INTO otp_session_t (mobile_number, otp_hash, purpose, expires_at)
       VALUES (?, ?, ?, ?)`,
      [mobileNumber, otpHash, purpose, expiresAt]
    );

    const [existingUser] = await db.query(
      `SELECT user_id, role, full_name, preferred_language FROM usr_user_mst WHERE mobile_number = ?`,
      [mobileNumber]
    );

    const response = {
      success: true,
      ...getMsg('OTP_SENT', existingUser[0]?.preferred_language || 'te'),
      expiresInSeconds: env.otp.expiryMinutes * 60,
      isExistingUser: existingUser.length > 0,
      existingRole: existingUser[0]?.role || null,
    };

    if (env.otp.devEcho && env.nodeEnv !== 'production') {
      response.devOtp = otpCode;
    }

    res.json(response);
  } catch (err) {
    next(err);
  }
});

router.post('/verify-otp', otpVerifyLimiter, validateBody(verifyOtpSchema), async (req, res, next) => {
  try {
    const { mobileNumber, otp, role, preferredLanguage } = req.validatedBody;

    const [sessions] = await db.query(
      `SELECT * FROM otp_session_t
       WHERE mobile_number = ? AND is_used = 0
       ORDER BY otp_id DESC LIMIT 1`,
      [mobileNumber]
    );

    if (sessions.length === 0) {
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }

    const session = sessions[0];
    if (session.attempts >= env.otp.maxAttempts) {
      return res.status(429).json({ error: true, ...getMsg('OTP_TOO_MANY_ATTEMPTS', preferredLanguage) });
    }

    const expiresMs = new Date(session.expires_at.replace(' ', 'T') + 'Z').getTime();
    if (Date.now() > expiresMs) {
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }

    const isMatch = await bcrypt.compare(otp, session.otp_hash);
    if (!isMatch) {
      await db.execute(`UPDATE otp_session_t SET attempts = attempts + 1 WHERE otp_id = ?`, [session.otp_id]);
      return res.status(400).json({ error: true, ...getMsg('OTP_INVALID', preferredLanguage) });
    }

    await db.execute(`UPDATE otp_session_t SET is_used = 1 WHERE otp_id = ?`, [session.otp_id]);

    const result = await issueUserSession({ mobileNumber, role, preferredLanguage, allowPrivileged: true });
    res.status(result.statusCode).json(result.body);
  } catch (err) {
    next(err);
  }
});

router.post('/login-password', otpVerifyLimiter, validateBody(passwordLoginSchema), async (req, res, next) => {
  try {
    const { mobileNumber, password } = req.validatedBody;
    const [users] = await db.query(`SELECT * FROM usr_user_mst WHERE mobile_number = ?`, [mobileNumber]);
    if (users.length === 0 || !users[0].password_hash) {
      return res.status(401).json({
        error: true,
        en: 'Invalid credentials.',
        te: 'తప్పు వివరాలు నమోదు చేశారు.',
        message: 'Invalid credentials.',
      });
    }

    const valid = await bcrypt.compare(password, users[0].password_hash);
    if (!valid) {
      return res.status(401).json({
        error: true,
        en: 'Invalid credentials.',
        te: 'తప్పు వివరాలు నమోదు చేశారు.',
        message: 'Invalid credentials.',
      });
    }

    await db.execute(`UPDATE usr_user_mst SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = ?`, [users[0].user_id]);
    const context = await fetchFullUserContext(users[0].user_id);
    const token = signToken(users[0]);

    res.json({ success: true, token, ...context });
  } catch (err) {
    next(err);
  }
});

router.post('/register-farmer', authenticate, validateBody(registerFarmerSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const userId = req.user.user_id;

    // Lookup village coordinates as fallback if GPS not supplied
    const [villages] = await db.query(`SELECT latitude, longitude FROM mst_village WHERE village_id = ?`, [
      data.villageId,
    ]);
    const lat = data.latitude ?? villages[0]?.latitude ?? 16.3067;
    const lng = data.longitude ?? villages[0]?.longitude ?? 80.4365;

    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE usr_user_mst
         SET full_name = ?, role = 'FARMER', preferred_language = ?, assigned_district_id = ?
         WHERE user_id = ?`,
        [data.fullName, data.preferredLanguage, data.districtId, userId]
      );

      const [existingFarmer] = await conn.query(`SELECT farmer_id FROM farmer_profile_t WHERE user_id = ?`, [userId]);
      let farmerId;
      if (existingFarmer.length > 0) {
        farmerId = existingFarmer[0].farmer_id;
        await conn.execute(
          `UPDATE farmer_profile_t
           SET farmer_category = ?, fpo_or_coop_name = ?, district_id = ?, mandal_id = ?, village_id = ?,
               address_line = ?, latitude = ?, longitude = ?, whatsapp_number = ?, total_land_acres = ?, profile_completed = 1
           WHERE farmer_id = ?`,
          [
            data.farmerCategory,
            data.fpoOrCoopName || null,
            data.districtId,
            data.mandalId,
            data.villageId,
            data.addressLine || null,
            lat,
            lng,
            data.whatsappNumber || req.user.mobile_number,
            data.totalLandAcres ?? null,
            farmerId,
          ]
        );
      } else {
        const [fRes] = await conn.execute(
          `INSERT INTO farmer_profile_t
           (user_id, farmer_category, fpo_or_coop_name, district_id, mandal_id, village_id, address_line, latitude, longitude, whatsapp_number, total_land_acres, profile_completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId,
            data.farmerCategory,
            data.fpoOrCoopName || null,
            data.districtId,
            data.mandalId,
            data.villageId,
            data.addressLine || null,
            lat,
            lng,
            data.whatsappNumber || req.user.mobile_number,
            data.totalLandAcres ?? null,
          ]
        );
        farmerId = fRes.insertId;

        await conn.execute(
          `INSERT INTO farmer_farm_details_t
           (farmer_id, farm_name, district_id, mandal_id, village_id, area_acres, latitude, longitude, is_primary)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [farmerId, `${data.fullName}'s Farm`, data.districtId, data.mandalId, data.villageId, data.totalLandAcres ?? null, lat, lng]
        );

        // Assign to district field coordinator automatically for verification
        const [fcRows] = await conn.query(
          `SELECT user_id FROM usr_user_mst WHERE role = 'FIELD_COORDINATOR' AND assigned_district_id = ? LIMIT 1`,
          [data.districtId]
        );
        await conn.execute(
          `INSERT INTO user_verification_t (user_id, verification_type, assigned_coordinator_id, verification_status)
           VALUES (?, 'FARMER_KYC', ?, 'PENDING')`,
          [userId, fcRows[0]?.user_id || null]
        );
      }

      if (data.consent) {
        await conn.execute(
          `UPDATE user_consent_t
           SET share_phone_with_buyers = ?, share_whatsapp_with_buyers = ?, share_exact_farm_gps = ?
           WHERE user_id = ?`,
          [
            data.consent.sharePhoneWithBuyers ? 1 : 0,
            data.consent.shareWhatsappWithBuyers ? 1 : 0,
            data.consent.shareExactFarmGps ? 1 : 0,
            userId,
          ]
        );
      }
    });

    const context = await fetchFullUserContext(userId);
    const token = signToken(context.user);
    res.json({
      success: true,
      token,
      en: 'Farmer profile completed successfully!',
      te: 'రైతు ప్రొఫైల్ విజయవంతంగా పూర్తయింది!',
      ...context,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/register-buyer', authenticate, validateBody(registerBuyerSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const userId = req.user.user_id;

    const [districts] = await db.query(`SELECT center_lat, center_lng FROM mst_district WHERE district_id = ?`, [
      data.districtId,
    ]);
    const lat = data.latitude ?? districts[0]?.center_lat ?? 16.3067;
    const lng = data.longitude ?? districts[0]?.center_lng ?? 80.4365;

    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE usr_user_mst
         SET full_name = ?, role = 'BUYER', preferred_language = ?, assigned_district_id = ?
         WHERE user_id = ?`,
        [data.fullName, data.preferredLanguage, data.districtId, userId]
      );

      const [existingBuyer] = await conn.query(`SELECT buyer_id FROM buyer_profile_t WHERE user_id = ?`, [userId]);
      if (existingBuyer.length > 0) {
        await conn.execute(
          `UPDATE buyer_profile_t
           SET business_name = ?, buyer_category = ?, gst_or_license_no = ?, district_id = ?, mandal_id = ?,
               address_line = ?, latitude = ?, longitude = ?, whatsapp_number = ?, preferred_product_ids = ?, profile_completed = 1
           WHERE buyer_id = ?`,
          [
            data.businessName,
            data.buyerCategory,
            data.gstOrLicenseNo || null,
            data.districtId,
            data.mandalId || null,
            data.addressLine,
            lat,
            lng,
            data.whatsappNumber || req.user.mobile_number,
            JSON.stringify(data.preferredProductIds || []),
            existingBuyer[0].buyer_id,
          ]
        );
      } else {
        await conn.execute(
          `INSERT INTO buyer_profile_t
           (user_id, business_name, buyer_category, gst_or_license_no, district_id, mandal_id, address_line, latitude, longitude, whatsapp_number, preferred_product_ids, profile_completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId,
            data.businessName,
            data.buyerCategory,
            data.gstOrLicenseNo || null,
            data.districtId,
            data.mandalId || null,
            data.addressLine,
            lat,
            lng,
            data.whatsappNumber || req.user.mobile_number,
            JSON.stringify(data.preferredProductIds || []),
          ]
        );
        await conn.execute(
          `INSERT INTO user_verification_t (user_id, verification_type, document_number_masked, verification_status)
           VALUES (?, 'BUYER_BUSINESS', ?, 'PENDING')`,
          [userId, data.gstOrLicenseNo || null]
        );
      }
    });

    const context = await fetchFullUserContext(userId);
    const token = signToken(context.user);
    res.json({
      success: true,
      token,
      en: 'Buyer registration completed successfully!',
      te: 'కొనుగోలుదారు నమోదు విజయవంతంగా పూర్తయింది!',
      ...context,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const context = await fetchFullUserContext(req.user.user_id);
    res.json({ success: true, ...context });
  } catch (err) {
    next(err);
  }
});

router.patch('/language', authenticate, async (req, res, next) => {
  try {
    const lang = req.body.language === 'en' ? 'en' : 'te';
    await db.execute(`UPDATE usr_user_mst SET preferred_language = ? WHERE user_id = ?`, [lang, req.user.user_id]);
    res.json({ success: true, preferredLanguage: lang });
  } catch (err) {
    next(err);
  }
});

router.patch('/consent', authenticate, async (req, res, next) => {
  try {
    const { sharePhoneWithBuyers = true, shareWhatsappWithBuyers = true, shareExactFarmGps = true } = req.body;
    await db.execute(
      `UPDATE user_consent_t
       SET share_phone_with_buyers = ?, share_whatsapp_with_buyers = ?, share_exact_farm_gps = ?
       WHERE user_id = ?`,
      [sharePhoneWithBuyers ? 1 : 0, shareWhatsappWithBuyers ? 1 : 0, shareExactFarmGps ? 1 : 0, req.user.user_id]
    );
    res.json({
      success: true,
      en: 'Privacy settings updated.',
      te: 'గోప్యతా సెట్టింగ్‌లు నవీకరించబడ్డాయి.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/fcm-token', authenticate, async (req, res, next) => {
  try {
    const { deviceToken, platform = 'ANDROID' } = req.body;
    if (!deviceToken) {
      return res.status(400).json({ error: true, message: 'deviceToken is required' });
    }
    const [existing] = await db.query(
      `SELECT token_id FROM fcm_device_token_t WHERE user_id = ? AND device_token = ?`,
      [req.user.user_id, deviceToken]
    );
    if (existing.length === 0) {
      await db.execute(
        `INSERT INTO fcm_device_token_t (user_id, device_token, platform, is_active) VALUES (?, ?, ?, 1)`,
        [req.user.user_id, deviceToken, platform]
      );
    } else {
      await db.execute(`UPDATE fcm_device_token_t SET is_active = 1 WHERE token_id = ?`, [existing[0].token_id]);
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
