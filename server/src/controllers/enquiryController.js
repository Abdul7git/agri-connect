const EnquiryModel = require('../models/EnquiryModel');
const BuyerModel = require('../models/BuyerModel');
const { getMsg } = require('../utils/i18n');
const { createAndSendNotification } = require('../services/notificationService');

async function createEnquiry(req, res, next) {
  try {
    if (!req.user.buyer_id) {
      return res.status(400).json({ error: true, message: 'Please complete your buyer profile first.' });
    }
    const data = req.validatedBody;
    const listing = await EnquiryModel.findListingForEnquiry(data.listingId, data.unitId);
    if (!listing) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }

    const buyer = await BuyerModel.findByBuyerId(req.user.buyer_id);
    const businessName = buyer?.business_name || req.user.full_name;
    const qtyValue = data.requestedQuantity ? Number(data.requestedQuantity) : 0;

    const enquiryId = await EnquiryModel.createEnquiry({
      listingId: data.listingId,
      buyerId: req.user.buyer_id,
      farmerId: listing.farmer_id,
      requestedQuantity: qtyValue,
      unitId: data.unitId,
      offeredPrice: data.offeredPrice,
      messageText: data.messageText,
      preferredContactMode: data.preferredContactMode,
    });

    const qtyTextEn = qtyValue > 0 ? ` for ${qtyValue} ${listing.unit_name_en}` : '';
    const qtyTextTe = qtyValue > 0 ? ` (${qtyValue} ${listing.unit_name_te})` : '';

    await createAndSendNotification({
      userId: listing.farmer_user_id,
      type: 'NEW_ENQUIRY',
      titleEn: `New Enquiry for ${listing.product_name_en}`,
      titleTe: `${listing.product_name_te} కోసం కొత్త విచారణ`,
      bodyEn: `${businessName} is interested in your ${listing.product_name_en}${qtyTextEn}. Tap to call or WhatsApp.`,
      bodyTe: `${businessName} వారు మీ ${listing.product_name_te}${qtyTextTe} పై ఆసక్తి చూపారు. ఫోన్ లేదా వాట్సాప్ చేయండి.`,
      referenceType: 'ENQUIRY',
      referenceId: enquiryId,
    });

    res.status(201).json({
      success: true,
      enquiryId,
      ...getMsg('ENQUIRY_SENT', req.user.preferred_language || 'en'),
    });
  } catch (err) {
    next(err);
  }
}

async function listFarmerEnquiries(req, res, next) {
  try {
    if (!req.user.farmer_id) return res.json({ success: true, enquiries: [] });
    const enquiries = await EnquiryModel.listForFarmer(req.user.farmer_id);
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
}

async function listBuyerEnquiries(req, res, next) {
  try {
    if (!req.user.buyer_id) return res.json({ success: true, enquiries: [] });
    const enquiries = await EnquiryModel.listForBuyer(req.user.buyer_id);
    const sanitized = enquiries.map((e) => ({
      ...e,
      farmer_mobile: e.share_phone_with_buyers === 0 ? null : e.farmer_mobile,
      farmer_whatsapp: e.share_whatsapp_with_buyers === 0 ? null : e.farmer_whatsapp || e.farmer_mobile,
    }));
    res.json({ success: true, enquiries: sanitized });
  } catch (err) {
    next(err);
  }
}

async function updateEnquiryStatus(req, res, next) {
  try {
    const { status, responseNote } = req.body;
    const allowed = ['VIEWED', 'CONTACTED', 'NEGOTIATING', 'CLOSED', 'CANCELLED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: true, message: 'Invalid enquiry status' });
    }
    const existing = await EnquiryModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    if (req.user.role === 'FARMER' && existing.farmer_id !== req.user.farmer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    await EnquiryModel.updateStatus(req.params.id, status, responseNote || existing.farmer_response_note);

    const buyer = await BuyerModel.findByBuyerId(existing.buyer_id);
    if (buyer) {
      await createAndSendNotification({
        userId: buyer.user_id,
        type: 'ENQUIRY_UPDATE',
        titleEn: `Enquiry Updated: ${status}`,
        titleTe: `విచారణ స్థితి నవీకరించబడింది: ${status}`,
        bodyEn: responseNote || `Farmer updated your enquiry status to ${status}.`,
        bodyTe: responseNote || `రైతు మీ విచారణ స్థితిని ${status} గా మార్చారు.`,
        referenceType: 'ENQUIRY',
        referenceId: Number(req.params.id),
      });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createEnquiry,
  listFarmerEnquiries,
  listBuyerEnquiries,
  updateEnquiryStatus,
};
