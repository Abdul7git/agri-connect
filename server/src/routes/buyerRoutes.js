const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { haversineDistanceKm } = require('../utils/geo');

const router = express.Router();

const contactLogSchema = z.object({
  farmerId: z.coerce.number().int().positive(),
  listingId: z.coerce.number().int().positive().optional().nullable(),
  enquiryId: z.coerce.number().int().positive().optional().nullable(),
  channel: z.enum(['CALL', 'WHATSAPP', 'VIEW_PHONE']),
});

const reportSchema = z.object({
  listingId: z.coerce.number().int().positive().optional().nullable(),
  reportedUserId: z.coerce.number().int().positive().optional().nullable(),
  category: z.enum(['FAKE_LISTING', 'PRICE_MISMATCH', 'QUALITY_ISSUE', 'ABUSE', 'SPAM', 'OTHER']),
  description: z.string().min(5).max(1000),
});

router.get('/dashboard', authenticate, requireRole('BUYER'), async (req, res, next) => {
  try {
    const buyerId = req.user.buyer_id;
    if (!buyerId) {
      return res.json({ success: true, needsProfileCompletion: true, stats: {} });
    }

    const [buyerRows] = await db.query(`SELECT * FROM buyer_profile_t WHERE buyer_id = ?`, [buyerId]);
    const buyer = buyerRows[0];

    const [activeListings] = await db.query(
      `SELECT l.listing_id, l.harvest_status, l.latitude, l.longitude, l.farmer_id
       FROM farmer_product_listing_t l
       WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND l.available_quantity > 0`
    );

    const nearbyFarmersSet = new Set();
    let upcomingHarvests = 0;
    for (const l of activeListings) {
      if (l.harvest_status === 'UPCOMING') upcomingHarvests += 1;
      const d = haversineDistanceKm(buyer.latitude, buyer.longitude, l.latitude, l.longitude);
      if (d === null || d <= 100) nearbyFarmersSet.add(l.farmer_id);
    }

    const [reqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_requirement_t WHERE buyer_id = ? AND requirement_status = 'OPEN'`,
      [buyerId]
    );
    const [favRows] = await db.query(`SELECT COUNT(*) AS cnt FROM buyer_favourite_t WHERE buyer_id = ?`, [buyerId]);
    const [enqRows] = await db.query(`SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE buyer_id = ?`, [buyerId]);
    const [notifRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM notification_t WHERE user_id = ? AND is_read = 0`,
      [req.user.user_id]
    );

    res.json({
      success: true,
      needsProfileCompletion: false,
      stats: {
        nearbyFarmersCount: nearbyFarmersSet.size,
        upcomingHarvestsCount: upcomingHarvests,
        openRequirementsCount: Number(reqRows[0]?.cnt || 0),
        savedCount: Number(favRows[0]?.cnt || 0),
        enquiriesCount: Number(enqRows[0]?.cnt || 0),
        unreadNotifications: Number(notifRows[0]?.cnt || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/favourites', authenticate, requireRole('BUYER'), async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT bf.favourite_id, bf.created_at AS saved_at,
              l.listing_id, l.expected_price, l.available_quantity, l.harvest_status, l.expected_harvest_date, l.listing_status,
              p.product_name_en, p.product_name_te, p.image_url AS default_product_image,
              qu.unit_name_en, qu.unit_name_te,
              pu.unit_name_en AS price_unit_name_en,
              fp.farmer_id, u.full_name AS farmer_name, u.verification_status AS farmer_verification_status,
              d.district_name_en, d.district_name_te, m.mandal_name_en, v.village_name_en,
              (SELECT file_url FROM farmer_listing_media_t fm WHERE fm.listing_id = l.listing_id ORDER BY fm.is_primary DESC LIMIT 1) AS primary_image_url
       FROM buyer_favourite_t bf
       JOIN farmer_product_listing_t l ON bf.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
       JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
       JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       JOIN mst_district d ON l.district_id = d.district_id
       JOIN mst_mandal m ON l.mandal_id = m.mandal_id
       JOIN mst_village v ON l.village_id = v.village_id
       WHERE bf.buyer_id = ?
       ORDER BY bf.created_at DESC`,
      [req.user.buyer_id]
    );
    const favourites = rows.map((r) => ({ ...r, primary_image_url: r.primary_image_url || r.default_product_image }));
    res.json({ success: true, favourites });
  } catch (err) {
    next(err);
  }
});

router.post('/favourites', authenticate, requireRole('BUYER'), async (req, res, next) => {
  try {
    const { listingId, farmerId } = req.body;
    if (!listingId) {
      return res.status(400).json({ error: true, message: 'listingId is required' });
    }
    const [existing] = await db.query(
      `SELECT favourite_id FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`,
      [req.user.buyer_id, listingId]
    );
    if (existing.length === 0) {
      let resolvedFarmerId = farmerId;
      if (!resolvedFarmerId) {
        const [lRows] = await db.query(`SELECT farmer_id FROM farmer_product_listing_t WHERE listing_id = ?`, [listingId]);
        resolvedFarmerId = lRows[0]?.farmer_id || null;
      }
      await db.execute(
        `INSERT INTO buyer_favourite_t (buyer_id, listing_id, farmer_id) VALUES (?, ?, ?)`,
        [req.user.buyer_id, listingId, resolvedFarmerId]
      );
    }
    res.json({ success: true, saved: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/favourites/:listingId', authenticate, requireRole('BUYER'), async (req, res, next) => {
  try {
    await db.execute(
      `DELETE FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`,
      [req.user.buyer_id, req.params.listingId]
    );
    res.json({ success: true, saved: false });
  } catch (err) {
    next(err);
  }
});

router.post('/contact-log', authenticate, requireRole('BUYER'), validateBody(contactLogSchema), async (req, res, next) => {
  try {
    const { farmerId, listingId, enquiryId, channel } = req.validatedBody;
    const [farmers] = await db.query(
      `SELECT fp.farmer_id, fp.whatsapp_number, u.user_id, u.mobile_number, u.full_name,
              uc.share_phone_with_buyers, uc.share_whatsapp_with_buyers
       FROM farmer_profile_t fp
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       LEFT JOIN user_consent_t uc ON uc.user_id = u.user_id
       WHERE fp.farmer_id = ?`,
      [farmerId]
    );
    if (farmers.length === 0) {
      return res.status(404).json({ error: true, message: 'Farmer not found' });
    }

    const farmer = farmers[0];
    const phoneAllowed = farmer.share_phone_with_buyers !== 0;
    const whatsappAllowed = farmer.share_whatsapp_with_buyers !== 0;

    if ((channel === 'CALL' || channel === 'VIEW_PHONE') && !phoneAllowed) {
      return res.status(403).json({
        error: true,
        en: 'Farmer has disabled direct phone visibility. Please send an in-app enquiry.',
        te: 'రైతు డైరెక్ట్ ఫోన్ నంబర్ దాచారు. దయచేసి యాప్ ద్వారా విచారణ పంపండి.',
        message: 'Phone visibility restricted by farmer consent.',
      });
    }
    if (channel === 'WHATSAPP' && !whatsappAllowed) {
      return res.status(403).json({
        error: true,
        en: 'Farmer has disabled WhatsApp visibility. Please send an in-app enquiry.',
        te: 'రైతు వాట్సాప్ నంబర్ దాచారు. దయచేసి యాప్ ద్వారా విచారణ పంపండి.',
        message: 'WhatsApp visibility restricted by farmer consent.',
      });
    }

    await db.execute(
      `INSERT INTO buyer_contact_log_t (buyer_id, farmer_id, listing_id, enquiry_id, contact_channel, initiated_by)
       VALUES (?, ?, ?, ?, ?, 'BUYER')`,
      [req.user.buyer_id, farmerId, listingId || null, enquiryId || null, channel]
    );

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
});

router.post('/report', authenticate, validateBody(reportSchema), async (req, res, next) => {
  try {
    const { listingId, reportedUserId, category, description } = req.validatedBody;
    let targetUserId = reportedUserId || null;
    if (!targetUserId && listingId) {
      const [lRows] = await db.query(
        `SELECT fp.user_id FROM farmer_product_listing_t l JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id WHERE l.listing_id = ?`,
        [listingId]
      );
      targetUserId = lRows[0]?.user_id || null;
    }

    const [result] = await db.execute(
      `INSERT INTO complaint_t (reporter_user_id, reported_user_id, listing_id, category, description)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.user_id, targetUserId, listingId || null, category, description]
    );
    res.status(201).json({
      success: true,
      complaintId: result.insertId,
      en: 'Report submitted. Our team will review it shortly.',
      te: 'మీ ఫిర్యాదు నమోదు చేయబడింది. మా బృందం త్వరలోనే పరిశీలిస్తుంది.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
