const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { verificationDocUpload } = require('../middleware/upload');

const router = express.Router();

const farmSchema = z.object({
  farmName: z.string().min(2).max(150),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive(),
  villageId: z.coerce.number().int().positive(),
  surveyNumber: z.string().max(60).optional().nullable(),
  areaAcres: z.coerce.number().min(0).max(5000).optional().nullable(),
  irrigationType: z.enum(['CANAL', 'BOREWELL', 'DRIP', 'RAINFED', 'OTHER']).default('CANAL'),
  soilType: z.string().max(80).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  isPrimary: z.boolean().optional().default(false),
});

router.get('/dashboard', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    const farmerId = req.user.farmer_id;
    if (!farmerId) {
      return res.json({
        success: true,
        needsProfileCompletion: true,
        stats: { totalProducts: 0, upcomingHarvest: 0, availableForSale: 0, drafts: 0, enquiriesCount: 0, unreadNotifications: 0 },
      });
    }

    const [listings] = await db.query(
      `SELECT listing_status, harvest_status FROM farmer_product_listing_t WHERE farmer_id = ?`,
      [farmerId]
    );
    const [enqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE farmer_id = ?`,
      [farmerId]
    );
    const [newEnqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE farmer_id = ? AND enquiry_status = 'NEW'`,
      [farmerId]
    );
    const [notifRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM notification_t WHERE user_id = ? AND is_read = 0`,
      [req.user.user_id]
    );

    const activeStatuses = new Set(['ACTIVE', 'PARTIALLY_SOLD']);
    const stats = {
      totalProducts: listings.filter((l) => l.listing_status !== 'DRAFT').length,
      upcomingHarvest: listings.filter((l) => activeStatuses.has(l.listing_status) && l.harvest_status === 'UPCOMING').length,
      availableForSale: listings.filter(
        (l) => activeStatuses.has(l.listing_status) && ['READY_FOR_HARVEST', 'ALREADY_HARVESTED'].includes(l.harvest_status)
      ).length,
      drafts: listings.filter((l) => l.listing_status === 'DRAFT').length,
      enquiriesCount: Number(enqRows[0]?.cnt || 0),
      newEnquiriesCount: Number(newEnqRows[0]?.cnt || 0),
      unreadNotifications: Number(notifRows[0]?.cnt || 0),
    };

    res.json({
      success: true,
      needsProfileCompletion: false,
      verificationStatus: req.user.verification_status,
      stats,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/farms', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    const [farms] = await db.query(
      `SELECT f.*, d.district_name_en, d.district_name_te, m.mandal_name_en, m.mandal_name_te, v.village_name_en, v.village_name_te
       FROM farmer_farm_details_t f
       JOIN mst_district d ON f.district_id = d.district_id
       JOIN mst_mandal m ON f.mandal_id = m.mandal_id
       JOIN mst_village v ON f.village_id = v.village_id
       WHERE f.farmer_id = ? AND f.is_active = 1
       ORDER BY f.is_primary DESC, f.farm_id DESC`,
      [req.user.farmer_id]
    );
    res.json({ success: true, farms });
  } catch (err) {
    next(err);
  }
});

router.post('/farms', authenticate, requireRole('FARMER'), validateBody(farmSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const farmerId = req.user.farmer_id;
    if (data.isPrimary) {
      await db.execute(`UPDATE farmer_farm_details_t SET is_primary = 0 WHERE farmer_id = ?`, [farmerId]);
    }
    const [result] = await db.execute(
      `INSERT INTO farmer_farm_details_t
       (farmer_id, farm_name, district_id, mandal_id, village_id, survey_number, area_acres, irrigation_type, soil_type, latitude, longitude, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        farmerId,
        data.farmName,
        data.districtId,
        data.mandalId,
        data.villageId,
        data.surveyNumber || null,
        data.areaAcres ?? null,
        data.irrigationType,
        data.soilType || null,
        data.latitude,
        data.longitude,
        data.isPrimary ? 1 : 0,
      ]
    );
    res.status(201).json({ success: true, farmId: result.insertId });
  } catch (err) {
    next(err);
  }
});

router.delete('/farms/:farmId', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    await db.execute(
      `UPDATE farmer_farm_details_t SET is_active = 0 WHERE farm_id = ? AND farmer_id = ?`,
      [req.params.farmId, req.user.farmer_id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/verification',
  authenticate,
  requireRole('FARMER', 'BUYER'),
  verificationDocUpload.single('document'),
  async (req, res, next) => {
    try {
      const { documentType = 'Pattadar Passbook', documentNumberMasked = '' } = req.body;
      const docUrl = req.file ? `/uploads/docs/${req.file.filename}` : null;
      const verifType = req.user.role === 'FARMER' ? 'FARMER_KYC' : 'BUYER_BUSINESS';

      await db.execute(
        `INSERT INTO user_verification_t (user_id, verification_type, document_type, document_number_masked, document_url, verification_status)
         VALUES (?, ?, ?, ?, ?, 'UNDER_REVIEW')`,
        [req.user.user_id, verifType, documentType, documentNumberMasked, docUrl]
      );
      await db.execute(`UPDATE usr_user_mst SET verification_status = 'UNDER_REVIEW' WHERE user_id = ?`, [
        req.user.user_id,
      ]);

      res.json({
        success: true,
        en: 'Verification document submitted for review.',
        te: 'ధృవీకరణ పత్రం పరిశీలన కోసం సమర్పించబడింది.',
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
