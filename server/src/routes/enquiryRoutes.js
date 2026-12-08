const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { getMsg } = require('../utils/i18n');
const { createAndSendNotification } = require('../services/notificationService');

const router = express.Router();

const createEnquirySchema = z.object({
  listingId: z.coerce.number().int().positive(),
  requestedQuantity: z.coerce.number().min(0).optional().nullable(),
  unitId: z.coerce.number().int().positive(),
  offeredPrice: z.coerce.number().positive().optional().nullable(),
  messageText: z.string().max(1000).optional().nullable(),
  preferredContactMode: z.enum(['CALL', 'WHATSAPP', 'IN_APP']).optional().default('CALL'),
});

router.post('/', authenticate, requireRole('BUYER'), validateBody(createEnquirySchema), async (req, res, next) => {
  try {
    if (!req.user.buyer_id) {
      return res.status(400).json({ error: true, message: 'Please complete your buyer profile first.' });
    }
    const data = req.validatedBody;
    const [listings] = await db.query(
      `SELECT l.listing_id, l.farmer_id, fp.user_id AS farmer_user_id,
              p.product_name_en, p.product_name_te, qu.unit_name_en, qu.unit_name_te
       FROM farmer_product_listing_t l
       JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON qu.unit_id = ?
       WHERE l.listing_id = ?`,
      [data.unitId, data.listingId]
    );

    if (listings.length === 0) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }
    const listing = listings[0];

    const [buyerRows] = await db.query(`SELECT business_name FROM buyer_profile_t WHERE buyer_id = ?`, [
      req.user.buyer_id,
    ]);
    const businessName = buyerRows[0]?.business_name || req.user.full_name;

    const qtyValue = data.requestedQuantity ? Number(data.requestedQuantity) : 0;

    const [enqRes] = await db.execute(
      `INSERT INTO buyer_listing_enquiry_t
       (listing_id, buyer_id, farmer_id, requested_quantity, unit_id, offered_price, message_text, preferred_contact_mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.listingId,
        req.user.buyer_id,
        listing.farmer_id,
        qtyValue,
        data.unitId,
        data.offeredPrice ?? null,
        data.messageText || null,
        data.preferredContactMode,
      ]
    );

    await db.execute(
      `UPDATE farmer_product_listing_t SET enquiries_count = enquiries_count + 1 WHERE listing_id = ?`,
      [data.listingId]
    );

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
      referenceId: enqRes.insertId,
    });

    res.status(201).json({
      success: true,
      enquiryId: enqRes.insertId,
      ...getMsg('ENQUIRY_SENT', req.user.preferred_language || 'en'),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/farmer', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    if (!req.user.farmer_id) return res.json({ success: true, enquiries: [] });
    const [enquiries] = await db.query(
      `SELECT e.*,
              l.expected_price, l.available_quantity,
              p.product_name_en, p.product_name_te, p.image_url AS product_image,
              qu.unit_name_en, qu.unit_name_te,
              bp.business_name, bp.buyer_category, bp.whatsapp_number AS buyer_whatsapp,
              u.full_name AS buyer_name, u.mobile_number AS buyer_mobile,
              d.district_name_en, d.district_name_te
       FROM buyer_listing_enquiry_t e
       JOIN farmer_product_listing_t l ON e.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON e.unit_id = qu.unit_id
       JOIN buyer_profile_t bp ON e.buyer_id = bp.buyer_id
       JOIN usr_user_mst u ON bp.user_id = u.user_id
       JOIN mst_district d ON bp.district_id = d.district_id
       WHERE e.farmer_id = ?
       ORDER BY e.created_at DESC`,
      [req.user.farmer_id]
    );
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
});

router.get('/buyer', authenticate, requireRole('BUYER'), async (req, res, next) => {
  try {
    if (!req.user.buyer_id) return res.json({ success: true, enquiries: [] });
    const [enquiries] = await db.query(
      `SELECT e.*,
              l.expected_price, l.available_quantity, l.listing_status,
              p.product_name_en, p.product_name_te, p.image_url AS product_image,
              qu.unit_name_en, qu.unit_name_te,
              u.full_name AS farmer_name, u.mobile_number AS farmer_mobile,
              fp.whatsapp_number AS farmer_whatsapp,
              uc.share_phone_with_buyers, uc.share_whatsapp_with_buyers,
              d.district_name_en, d.district_name_te
       FROM buyer_listing_enquiry_t e
       JOIN farmer_product_listing_t l ON e.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON e.unit_id = qu.unit_id
       JOIN farmer_profile_t fp ON e.farmer_id = fp.farmer_id
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       LEFT JOIN user_consent_t uc ON uc.user_id = u.user_id
       JOIN mst_district d ON fp.district_id = d.district_id
       WHERE e.buyer_id = ?
       ORDER BY e.created_at DESC`,
      [req.user.buyer_id]
    );
    const sanitized = enquiries.map((e) => ({
      ...e,
      farmer_mobile: e.share_phone_with_buyers === 0 ? null : e.farmer_mobile,
      farmer_whatsapp: e.share_whatsapp_with_buyers === 0 ? null : e.farmer_whatsapp || e.farmer_mobile,
    }));
    res.json({ success: true, enquiries: sanitized });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requireRole('FARMER', 'ADMIN'), async (req, res, next) => {
  try {
    const { status, responseNote } = req.body;
    const allowed = ['VIEWED', 'CONTACTED', 'NEGOTIATING', 'CLOSED', 'CANCELLED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: true, message: 'Invalid enquiry status' });
    }
    const [rows] = await db.query(`SELECT * FROM buyer_listing_enquiry_t WHERE enquiry_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    if (req.user.role === 'FARMER' && rows[0].farmer_id !== req.user.farmer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    await db.execute(
      `UPDATE buyer_listing_enquiry_t SET enquiry_status = ?, farmer_response_note = ? WHERE enquiry_id = ?`,
      [status, responseNote || rows[0].farmer_response_note, req.params.id]
    );

    const [buyerUser] = await db.query(`SELECT user_id FROM buyer_profile_t WHERE buyer_id = ?`, [rows[0].buyer_id]);
    if (buyerUser.length > 0) {
      await createAndSendNotification({
        userId: buyerUser[0].user_id,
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
});

module.exports = router;
