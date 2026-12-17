const BuyerModel = require('../models/BuyerModel');
const FarmerModel = require('../models/FarmerModel');

async function getDashboard(req, res, next) {
  try {
    const buyerId = req.user.buyer_id;
    if (!buyerId) {
      return res.json({ success: true, needsProfileCompletion: true, stats: {} });
    }
    const stats = await BuyerModel.getDashboardStats(buyerId, req.user.user_id);
    res.json({ success: true, needsProfileCompletion: false, stats });
  } catch (err) {
    next(err);
  }
}

async function listFavourites(req, res, next) {
  try {
    const favourites = await BuyerModel.getFavourites(req.user.buyer_id);
    res.json({ success: true, favourites });
  } catch (err) {
    next(err);
  }
}

async function addFavourite(req, res, next) {
  try {
    const { listingId, farmerId } = req.body;
    if (!listingId) {
      return res.status(400).json({ error: true, message: 'listingId is required' });
    }
    await BuyerModel.addFavourite(req.user.buyer_id, listingId, farmerId);
    res.json({ success: true, saved: true });
  } catch (err) {
    next(err);
  }
}

async function removeFavourite(req, res, next) {
  try {
    await BuyerModel.removeFavourite(req.user.buyer_id, req.params.listingId);
    res.json({ success: true, saved: false });
  } catch (err) {
    next(err);
  }
}

async function logContact(req, res, next) {
  try {
    const { farmerId, listingId, enquiryId, channel } = req.validatedBody;
    const farmer = await FarmerModel.findContactWithConsent(farmerId);
    if (!farmer) {
      return res.status(404).json({ error: true, message: 'Farmer not found' });
    }

    const phoneAllowed = farmer.share_phone_with_buyers !== 0;
    const whatsappAllowed = farmer.share_whatsapp_with_buyers !== 0;

    if ((channel === 'CALL' || channel === 'VIEW_PHONE') && !phoneAllowed) {
      return res.status(403).json({
        error: true,
        en: 'Farmer has disabled direct phone visibility. Please send an in-app enquiry.',
        te: 'రైతు డైరెక్ట్ ఫోన్ నంబర్ దాచారు. దయచేసి యాప్ ద్వారా విచారణ పంపండి.',
        hi: 'किसान ने सीधा फ़ोन नंबर छुपाया है। कृपया ऐप के माध्यम से पूछताछ भेजें।',
        message: 'Phone visibility restricted by farmer consent.',
      });
    }
    if (channel === 'WHATSAPP' && !whatsappAllowed) {
      return res.status(403).json({
        error: true,
        en: 'Farmer has disabled WhatsApp visibility. Please send an in-app enquiry.',
        te: 'రైతు వాట్సాప్ నంబర్ దాచారు. దయచేసి యాప్ ద్వారా విచారణ పంపండి.',
        hi: 'किसान ने व्हाट्सएप नंबर छुपाया है। कृपया ऐप के माध्यम से पूछताछ भेजें।',
        message: 'WhatsApp visibility restricted by farmer consent.',
      });
    }

    await BuyerModel.logContact({ buyerId: req.user.buyer_id, farmerId, listingId, enquiryId, channel });

    const phone = farmer.mobile_number;
    const whatsappNum = farmer.whatsapp_number || phone;
    res.json({
      success: true,
      farmerName: farmer.full_name,
      phoneNumber: phoneAllowed ? phone : null,
      whatsappUrl: whatsappAllowed ? `https://wa.me/91${whatsappNum}` : null,
    });
  } catch (err) {
    next(err);
  }
}

async function reportIssue(req, res, next) {
  try {
    const { listingId, reportedUserId, category, description } = req.validatedBody;
    const complaintId = await BuyerModel.createComplaint({
      reporterUserId: req.user.user_id,
      reportedUserId,
      listingId,
      category,
      description,
    });
    res.status(201).json({
      success: true,
      complaintId,
      en: 'Report submitted. Our team will review it shortly.',
      te: 'మీ ఫిర్యాదు నమోదు చేయబడింది. మా బృందం త్వరలోనే పరిశీలిస్తుంది.',
      hi: 'रिपोर्ट दर्ज हो गई है। हमारी टीम जल्द ही इसकी समीक्षा करेगी।',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  listFavourites,
  addFavourite,
  removeFavourite,
  logContact,
  reportIssue,
};
