const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { getMsg } = require('../utils/i18n');
const { findMatchingListingsForRequirement } = require('../services/matchingService');

const router = express.Router();

const createRequirementSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  productId: z.coerce.number().int().positive(),
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  requiredQuantity: z.coerce.number().positive(),
  unitId: z.coerce.number().int().positive(),
  minPrice: z.coerce.number().min(0).optional().nullable(),
  maxPrice: z.coerce.number().positive(),
  priceUnitId: z.coerce.number().int().positive(),
  preferredGradeId: z.coerce.number().int().positive().optional().nullable(),
  requiredByDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deliveryDistrictId: z.coerce.number().int().positive(),
  deliveryLocationText: z.string().min(2).max(255),
  deliveryLat: z.coerce.number().min(-90).max(90).optional().nullable(),
  deliveryLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  maxDistanceKm: z.coerce.number().int().min(10).max(500).optional().default(100),
  notes: z.string().max(1000).optional().nullable(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { mine, productId, districtId } = req.query;
    let sql = `
      SELECT r.*,
             c.category_name_en, c.category_name_te,
             p.product_name_en, p.product_name_te, p.image_url AS product_image,
             pv.variety_name_en, pv.variety_name_te,
             qu.unit_name_en, qu.unit_name_te,
             pu.unit_name_en AS price_unit_name_en, pu.unit_name_te AS price_unit_name_te,
             qg.grade_name_en, qg.grade_name_te,
             d.district_name_en, d.district_name_te,
             bp.business_name, bp.buyer_category,
             u.full_name AS buyer_name, u.verification_status AS buyer_verification_status
      FROM buyer_requirement_t r
      JOIN mst_product_category c ON r.category_id = c.category_id
      JOIN mst_products p ON r.product_id = p.product_id
      LEFT JOIN mst_product_variety pv ON r.variety_id = pv.variety_id
      JOIN mst_quantity_unit qu ON r.unit_id = qu.unit_id
      JOIN mst_quantity_unit pu ON r.price_unit_id = pu.unit_id
      LEFT JOIN mst_quality_grade qg ON r.preferred_grade_id = qg.grade_id
      JOIN mst_district d ON r.delivery_district_id = d.district_id
      JOIN buyer_profile_t bp ON r.buyer_id = bp.buyer_id
      JOIN usr_user_mst u ON bp.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (mine === 'true' && req.user.buyer_id) {
      sql += ` AND r.buyer_id = ?`;
      params.push(req.user.buyer_id);
    } else {
      sql += ` AND r.requirement_status = 'OPEN'`;
    }
    if (productId) {
      sql += ` AND r.product_id = ?`;
      params.push(productId);
    }
    if (districtId) {
      sql += ` AND r.delivery_district_id = ?`;
      params.push(districtId);
    }
    sql += ` ORDER BY r.created_at DESC`;

    const [requirements] = await db.query(sql, params);
    res.json({ success: true, requirements });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('BUYER'), validateBody(createRequirementSchema), async (req, res, next) => {
  try {
    if (!req.user.buyer_id) {
      return res.status(400).json({ error: true, message: 'Please complete your buyer profile first.' });
    }
    const data = req.validatedBody;
    const [dRows] = await db.query(`SELECT center_lat, center_lng FROM mst_district WHERE district_id = ?`, [
      data.deliveryDistrictId,
    ]);
    const lat = data.deliveryLat ?? dRows[0]?.center_lat ?? 16.3067;
    const lng = data.deliveryLng ?? dRows[0]?.center_lng ?? 80.4365;

    const [resInsert] = await db.execute(
      `INSERT INTO buyer_requirement_t
       (buyer_id, category_id, product_id, variety_id, required_quantity, unit_id,
        min_price, max_price, price_unit_id, preferred_grade_id, required_by_date,
        delivery_district_id, delivery_location_text, delivery_lat, delivery_lng, max_distance_km, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.buyer_id,
        data.categoryId,
        data.productId,
        data.varietyId || null,
        data.requiredQuantity,
        data.unitId,
        data.minPrice ?? null,
        data.maxPrice,
        data.priceUnitId,
        data.preferredGradeId || null,
        data.requiredByDate,
        data.deliveryDistrictId,
        data.deliveryLocationText,
        lat,
        lng,
        data.maxDistanceKm,
        data.notes || null,
      ]
    );

    const requirementId = resInsert.insertId;
    const matches = await findMatchingListingsForRequirement(requirementId, { notifyFarmers: true });

    res.status(201).json({
      success: true,
      requirementId,
      matchesCount: matches.length,
      matches,
      ...getMsg('REQUIREMENT_POSTED', req.user.preferred_language || 'en'),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requireRole('BUYER', 'ADMIN'), async (req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT * FROM buyer_requirement_t WHERE requirement_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    if (req.user.role === 'BUYER' && rows[0].buyer_id !== req.user.buyer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    const { requirementStatus, maxPrice, requiredQuantity, requiredByDate, notes } = req.body;
    await db.execute(
      `UPDATE buyer_requirement_t
       SET requirement_status = ?, max_price = ?, required_quantity = ?, required_by_date = ?, notes = ?
       WHERE requirement_id = ?`,
      [
        requirementStatus || rows[0].requirement_status,
        maxPrice ?? rows[0].max_price,
        requiredQuantity ?? rows[0].required_quantity,
        requiredByDate || rows[0].required_by_date,
        notes !== undefined ? notes : rows[0].notes,
        req.params.id,
      ]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/matches', authenticate, async (req, res, next) => {
  try {
    const matches = await findMatchingListingsForRequirement(req.params.id, { notifyFarmers: false });
    res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
