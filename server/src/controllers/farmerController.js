const FarmerModel = require('../models/FarmerModel');

async function getDashboard(req, res, next) {
  try {
    const farmerId = req.user.farmer_id;
    if (!farmerId) {
      return res.json({
        success: true,
        needsProfileCompletion: true,
        stats: { totalProducts: 0, upcomingHarvest: 0, availableForSale: 0, drafts: 0, enquiriesCount: 0, unreadNotifications: 0 },
      });
    }

    const stats = await FarmerModel.getDashboardStats(farmerId, req.user.user_id);
    res.json({
      success: true,
      needsProfileCompletion: false,
      verificationStatus: req.user.verification_status,
      stats,
    });
  } catch (err) {
    next(err);
  }
}

async function listFarms(req, res, next) {
  try {
    const farms = await FarmerModel.getFarms(req.user.farmer_id);
    res.json({ success: true, farms });
  } catch (err) {
    next(err);
  }
}

async function createFarm(req, res, next) {
  try {
    const farmId = await FarmerModel.addFarm(req.user.farmer_id, req.validatedBody);
    res.status(201).json({ success: true, farmId });
  } catch (err) {
    next(err);
  }
}

async function deleteFarm(req, res, next) {
  try {
    await FarmerModel.deactivateFarm(req.params.farmId, req.user.farmer_id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function submitVerification(req, res, next) {
  try {
    const { documentType = 'Pattadar Passbook', documentNumberMasked = '' } = req.body;
    const docUrl = req.file ? `/uploads/docs/${req.file.filename}` : null;
    const verificationType = req.user.role === 'FARMER' ? 'FARMER_KYC' : 'BUYER_BUSINESS';

    await FarmerModel.submitVerificationDoc({
      userId: req.user.user_id,
      verificationType,
      documentType,
      documentNumberMasked,
      docUrl,
    });

    res.json({
      success: true,
      en: 'Verification document submitted for review.',
      te: 'ధృవీకరణ పత్రం పరిశీలన కోసం సమర్పించబడింది.',
      hi: 'सत्यापन दस्तावेज़ समीक्षा के लिए जमा किया गया है।',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  listFarms,
  createFarm,
  deleteFarm,
  submitVerification,
};
