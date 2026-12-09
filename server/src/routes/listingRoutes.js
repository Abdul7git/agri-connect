const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { cropImageUpload, livestockVideoUpload } = require('../middleware/upload');
const { haversineDistanceKm } = require('../utils/geo');
const { getMsg } = require('../utils/i18n');
const { logListingHistory } = require('../services/auditService');
const { findMatchingRequirementsForListing } = require('../services/matchingService');

const router = express.Router();

const optionalNullableNum = (schema) =>
  z.preprocess(
    (v) => (v === undefined ? undefined : v === '' || v === null ? null : v),
    schema.nullable().optional()
  );

const createListingSchema = z
  .object({
    farmId: z.coerce.number().int().positive().optional().nullable(),
    categoryId: z.coerce.number().int().positive(),
    productId: z.coerce.number().int().positive().optional().nullable(),
    customProductName: z.string().trim().min(2).max(120).optional().nullable(),
    varietyId: z.coerce.number().int().positive().optional().nullable(),
    customVarietyText: z.string().max(120).optional().nullable(),
    milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
    pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
    calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
    purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
    animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
    animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
    animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
    priceNegotiable: z.boolean().optional().default(false),
    vaccinationStatus: z.string().max(120).optional().nullable(),
    healthNotes: z.string().max(500).optional().nullable(),
    videoUrl: z.string().max(500).optional().nullable(),
    totalQuantity: z.coerce.number().positive(),
    availableQuantity: z.coerce.number().min(0).optional(),
    unitId: z.coerce.number().int().positive(),
    expectedPrice: z.coerce.number().positive(),
    priceUnitId: z.coerce.number().int().positive(),
    harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']),
    expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
    gradeId: z.coerce.number().int().positive(),
    deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional().default('FARM_PICKUP'),
    descriptionText: z.string().max(1000).optional().nullable(),
    voiceNoteTranscript: z.string().max(1000).optional().nullable(),
    districtId: z.coerce.number().int().positive().optional(),
    mandalId: z.coerce.number().int().positive().optional(),
    villageId: z.coerce.number().int().positive().optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    listingStatus: z.enum(['DRAFT', 'ACTIVE']).optional().default('ACTIVE'),
    imageUrls: z.array(z.string().max(500)).optional().default([]),
  })
  .refine((d) => Boolean(d.productId || d.customProductName), {
    message: 'Select a crop or enter a custom crop name',
    path: ['productId'],
  });

const updateListingSchema = z.object({
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  customVarietyText: z.string().max(120).optional().nullable(),
  milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
  pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
  calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
  purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
  animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
  animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
  animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
  priceNegotiable: z.boolean().optional(),
  vaccinationStatus: z.string().max(120).optional().nullable(),
  healthNotes: z.string().max(500).optional().nullable(),
  videoUrl: z.string().max(500).optional().nullable(),
  totalQuantity: z.coerce.number().positive().optional(),
  availableQuantity: z.coerce.number().min(0).optional(),
  unitId: z.coerce.number().int().positive().optional(),
  expectedPrice: z.coerce.number().positive().optional(),
  priceUnitId: z.coerce.number().int().positive().optional(),
  harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']).optional(),
  expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gradeId: z.coerce.number().int().positive().optional(),
  deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional(),
  descriptionText: z.string().max(1000).optional().nullable(),
  imageUrls: z.array(z.string().max(500)).optional(),
  listingStatus: z
    .enum(['DRAFT', 'ACTIVE', 'PARTIALLY_SOLD', 'FULLY_SOLD', 'INACTIVE'])
    .optional(),
  remarks: z.string().max(255).optional(),
});

const batchListingItemSchema = z
  .object({
    productId: z.coerce.number().int().positive().optional().nullable(),
    customProductName: z.string().trim().min(2).max(120).optional().nullable(),
    varietyId: z.coerce.number().int().positive().optional().nullable(),
    customVarietyText: z.string().max(120).optional().nullable(),
    milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
    pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
    calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
    purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
    animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
    animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
    animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
    priceNegotiable: z.boolean().optional().default(false),
    vaccinationStatus: z.string().max(120).optional().nullable(),
    healthNotes: z.string().max(500).optional().nullable(),
    videoUrl: z.string().max(500).optional().nullable(),
    totalQuantity: z.coerce.number().positive(),
    unitId: z.coerce.number().int().positive(),
    expectedPrice: z.coerce.number().positive(),
    priceUnitId: z.coerce.number().int().positive(),
    descriptionText: z.string().max(1000).optional().nullable(),
    imageUrls: z.array(z.string().max(500)).optional().default([]),
  })
  .refine((d) => Boolean(d.productId || d.customProductName), {
    message: 'Select an animal/product or enter a custom name for every listing',
    path: ['productId'],
  });

const batchListingsSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']).optional().default('READY_FOR_HARVEST'),
  expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  gradeId: z.coerce.number().int().positive(),
  deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional().default('FARM_PICKUP'),
  districtId: z.coerce.number().int().positive().optional(),
  mandalId: z.coerce.number().int().positive().optional(),
  villageId: z.coerce.number().int().positive().optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  listingStatus: z.enum(['DRAFT', 'ACTIVE']).optional().default('ACTIVE'),
  items: z.array(batchListingItemSchema).min(1).max(25),
});

const BASE_LISTING_SELECT = `
  SELECT l.*,
         c.category_code, c.category_name_en, c.category_name_te,
         p.product_code, p.product_name_en, p.product_name_te, p.image_url AS default_product_image,
         pv.variety_name_en, pv.variety_name_te,
         qu.unit_code, qu.unit_name_en, qu.unit_name_te, qu.kg_multiplier AS unit_kg,
         pu.unit_code AS price_unit_code, pu.unit_name_en AS price_unit_name_en, pu.unit_name_te AS price_unit_name_te,
         qg.grade_code, qg.grade_name_en, qg.grade_name_te,
         d.district_name_en, d.district_name_te,
         m.mandal_name_en, m.mandal_name_te,
         v.village_name_en, v.village_name_te,
         fp.farmer_category, fp.fpo_or_coop_name,
         u.user_id AS farmer_user_id, u.full_name AS farmer_name, u.verification_status AS farmer_verification_status,
         (SELECT file_url FROM farmer_listing_media_t fm WHERE fm.listing_id = l.listing_id ORDER BY fm.is_primary DESC, fm.display_order ASC LIMIT 1) AS primary_image_url
  FROM farmer_product_listing_t l
  JOIN mst_product_category c ON l.category_id = c.category_id
  JOIN mst_products p ON l.product_id = p.product_id
  LEFT JOIN mst_product_variety pv ON l.variety_id = pv.variety_id
  JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
  JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
  JOIN mst_quality_grade qg ON l.grade_id = qg.grade_id
  JOIN mst_district d ON l.district_id = d.district_id
  JOIN mst_mandal m ON l.mandal_id = m.mandal_id
  JOIN mst_village v ON l.village_id = v.village_id
  JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
  JOIN usr_user_mst u ON fp.user_id = u.user_id
`;

// Search & Filter Public / Buyer Listings
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      categoryId,
      productId,
      varietyId,
      districtId,
      mandalId,
      villageId,
      harvestStatus,
      gradeId,
      minPrice,
      maxPrice,
      minQty,
      harvestBefore,
      lat,
      lng,
      distanceKm,
      q,
      sort = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    let sql = `${BASE_LISTING_SELECT} WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND l.available_quantity > 0`;
    const params = [];

    if (categoryId) {
      sql += ` AND l.category_id = ?`;
      params.push(categoryId);
    }
    if (productId) {
      sql += ` AND l.product_id = ?`;
      params.push(productId);
    }
    if (varietyId) {
      sql += ` AND l.variety_id = ?`;
      params.push(varietyId);
    }
    if (districtId) {
      sql += ` AND l.district_id = ?`;
      params.push(districtId);
    }
    if (mandalId) {
      sql += ` AND l.mandal_id = ?`;
      params.push(mandalId);
    }
    if (villageId) {
      sql += ` AND l.village_id = ?`;
      params.push(villageId);
    }
    if (harvestStatus) {
      sql += ` AND l.harvest_status = ?`;
      params.push(harvestStatus);
    }
    if (gradeId) {
      sql += ` AND l.grade_id = ?`;
      params.push(gradeId);
    }
    if (minPrice) {
      sql += ` AND l.expected_price >= ?`;
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      sql += ` AND l.expected_price <= ?`;
      params.push(Number(maxPrice));
    }
    if (minQty) {
      sql += ` AND l.available_quantity >= ?`;
      params.push(Number(minQty));
    }
    if (harvestBefore) {
      sql += ` AND l.expected_harvest_date <= ?`;
      params.push(harvestBefore);
    }
    if (q) {
      const term = `%${String(q).toLowerCase()}%`;
      sql += ` AND (
        LOWER(p.product_name_en) LIKE ? OR p.product_name_te LIKE ?
        OR LOWER(COALESCE(pv.variety_name_en, '')) LIKE ? OR COALESCE(pv.variety_name_te, '') LIKE ?
        OR LOWER(d.district_name_en) LIKE ? OR LOWER(m.mandal_name_en) LIKE ? OR LOWER(v.village_name_en) LIKE ?
        OR LOWER(u.full_name) LIKE ?
      )`;
      params.push(term, `%${q}%`, term, `%${q}%`, term, term, term, term);
    }

    sql += ` ORDER BY l.created_at DESC`;
    const [rows] = await db.query(sql, params);

    const refLat = lat ? Number(lat) : null;
    const refLng = lng ? Number(lng) : null;
    const maxDist = distanceKm ? Number(distanceKm) : null;

    let enriched = rows.map((row) => {
      const dist = refLat !== null && refLng !== null ? haversineDistanceKm(refLat, refLng, row.latitude, row.longitude) : null;
      return {
        ...row,
        primary_image_url: row.primary_image_url || row.default_product_image,
        distance_km: dist,
      };
    });

    if (maxDist !== null && refLat !== null && refLng !== null) {
      enriched = enriched.filter((r) => r.distance_km === null || r.distance_km <= maxDist);
    }

    if (sort === 'distance' && refLat !== null) {
      enriched.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
    } else if (sort === 'price_asc') {
      enriched.sort((a, b) => Number(a.expected_price) - Number(b.expected_price));
    } else if (sort === 'price_desc') {
      enriched.sort((a, b) => Number(b.expected_price) - Number(a.expected_price));
    } else if (sort === 'harvest_date') {
      enriched.sort((a, b) => new Date(a.expected_harvest_date) - new Date(b.expected_harvest_date));
    }

    const total = enriched.length;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;
    const items = enriched.slice(offset, offset + limitNum);

    res.json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      listings: items,
    });
  } catch (err) {
    next(err);
  }
});

// Farmer's Own Listings (All statuses including Drafts)
router.get('/my', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    if (!req.user.farmer_id) {
      return res.json({ success: true, listings: [] });
    }
    const { status, harvestStatus } = req.query;
    let sql = `${BASE_LISTING_SELECT} WHERE l.farmer_id = ?`;
    const params = [req.user.farmer_id];

    if (status) {
      sql += ` AND l.listing_status = ?`;
      params.push(status);
    }
    if (harvestStatus) {
      sql += ` AND l.harvest_status = ?`;
      params.push(harvestStatus);
    }
    sql += ` ORDER BY l.updated_at DESC, l.listing_id DESC`;

    const [rows] = await db.query(sql, params);
    const listings = rows.map((r) => ({
      ...r,
      primary_image_url: r.primary_image_url || r.default_product_image,
    }));
    res.json({ success: true, listings });
  } catch (err) {
    next(err);
  }
});

// Upload crop images (standalone endpoint for step-by-step wizard)
router.post('/upload-images', authenticate, requireRole('FARMER'), cropImageUpload.array('images', 5), async (req, res, next) => {
  try {
    const files = (req.files || []).map((f) => ({
      url: `/uploads/crops/${f.filename}`,
      sizeBytes: f.size,
    }));
    res.json({ success: true, files });
  } catch (err) {
    next(err);
  }
});

// Upload optional short livestock video clip
router.post('/upload-video', authenticate, requireRole('FARMER'), livestockVideoUpload.single('video'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: true, message: 'No video file uploaded.' });
    }
    res.json({ success: true, url: `/uploads/crops/${req.file.filename}`, sizeBytes: req.file.size });
  } catch (err) {
    next(err);
  }
});

// Listing Details
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const listingId = req.params.id;
    const [rows] = await db.query(`${BASE_LISTING_SELECT} WHERE l.listing_id = ?`, [listingId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }
    const listing = rows[0];

    // Increment view counter for non-owner views
    if (!req.user || req.user.user_id !== listing.farmer_user_id) {
      await db.execute(`UPDATE farmer_product_listing_t SET views_count = views_count + 1 WHERE listing_id = ?`, [
        listingId,
      ]);
    }

    const [media] = await db.query(
      `SELECT * FROM farmer_listing_media_t WHERE listing_id = ? ORDER BY is_primary DESC, display_order ASC`,
      [listingId]
    );

    const [consentRows] = await db.query(`SELECT * FROM user_consent_t WHERE user_id = ?`, [listing.farmer_user_id]);
    const [farmerUser] = await db.query(`SELECT mobile_number FROM usr_user_mst WHERE user_id = ?`, [
      listing.farmer_user_id,
    ]);
    const [farmerProfile] = await db.query(`SELECT whatsapp_number FROM farmer_profile_t WHERE farmer_id = ?`, [
      listing.farmer_id,
    ]);

    const consent = consentRows[0] || {
      share_phone_with_buyers: 1,
      share_whatsapp_with_buyers: 1,
      share_exact_farm_gps: 1,
    };

    const isOwnerOrAdmin =
      req.user &&
      (req.user.user_id === listing.farmer_user_id || ['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role));

    const canSeeContact = Boolean(req.user && (isOwnerOrAdmin || consent.share_phone_with_buyers));
    const canSeeWhatsapp = Boolean(req.user && (isOwnerOrAdmin || consent.share_whatsapp_with_buyers));

    let isSaved = false;
    if (req.user?.buyer_id) {
      const [fav] = await db.query(
        `SELECT favourite_id FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`,
        [req.user.buyer_id, listingId]
      );
      isSaved = fav.length > 0;
    }

    let history = [];
    if (isOwnerOrAdmin) {
      const [hRows] = await db.query(
        `SELECT h.*, u.full_name AS changed_by_name
         FROM listing_history_t h
         JOIN usr_user_mst u ON h.changed_by_user_id = u.user_id
         WHERE h.listing_id = ?
         ORDER BY h.created_at DESC`,
        [listingId]
      );
      history = hRows;
    }

    res.json({
      success: true,
      listing: {
        ...listing,
        primary_image_url: listing.primary_image_url || listing.default_product_image,
        media: media.length > 0 ? media : [{ file_url: listing.default_product_image, is_primary: 1 }],
        contactVisibility: {
          phoneAllowed: Boolean(consent.share_phone_with_buyers),
          whatsappAllowed: Boolean(consent.share_whatsapp_with_buyers),
          phoneMasked: farmerUser[0]?.mobile_number
            ? `${farmerUser[0].mobile_number.slice(0, 2)}XXXXXX${farmerUser[0].mobile_number.slice(-2)}`
            : null,
          phoneNumber: canSeeContact ? farmerUser[0]?.mobile_number : null,
          whatsappNumber: canSeeWhatsapp ? farmerProfile[0]?.whatsapp_number || farmerUser[0]?.mobile_number : null,
        },
        isSaved,
        history,
      },
    });
  } catch (err) {
    next(err);
  }
});

async function insertSingleListing(conn, farmer, data) {
  const districtId = data.districtId || farmer.district_id;
  const mandalId = data.mandalId || farmer.mandal_id;
  const villageId = data.villageId || farmer.village_id;
  const lat = data.latitude ?? farmer.latitude ?? 16.3067;
  const lng = data.longitude ?? farmer.longitude ?? 80.4365;
  const availableQty = data.availableQuantity ?? data.totalQuantity;

  let resolvedProductId = data.productId;
  if (!resolvedProductId && data.customProductName) {
    const cleanName = data.customProductName.trim();
    const [existingProd] = await conn.query(
      `SELECT product_id FROM mst_products WHERE LOWER(product_name_en) = ? OR product_name_te = ? LIMIT 1`,
      [cleanName.toLowerCase(), cleanName]
    );
    if (existingProd.length > 0) {
      resolvedProductId = existingProd[0].product_id;
    } else {
      const [catRows] = await conn.query(`SELECT image_url FROM mst_product_category WHERE category_id = ?`, [
        data.categoryId,
      ]);
      const fallbackImg = catRows[0]?.image_url || '/crops/cat-livestock.svg';
      const code = `CUSTOM_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const [prodRes] = await conn.execute(
        `INSERT INTO mst_products (category_id, product_code, product_name_en, product_name_te, voice_keywords_te, image_url, default_unit_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.categoryId, code, cleanName, cleanName, cleanName, fallbackImg, data.unitId]
      );
      resolvedProductId = prodRes.insertId;
    }
  }

  if (resolvedProductId) {
    const [prodCodeRows] = await conn.query(`SELECT product_code FROM mst_products WHERE product_id = ?`, [resolvedProductId]);
    const productCode = prodCodeRows[0]?.product_code;
    if (data.listingStatus !== 'DRAFT' && (productCode === 'DAIRY_COW' || productCode === 'BUFFALO')) {
      const hasBreed = Boolean(data.varietyId || (data.customVarietyText && data.customVarietyText.trim()));
      const isMale = data.animalGender === 'MALE';
      const hasMilkingOrPreg =
        isMale ||
        (data.milkCapacityLiters !== null && data.milkCapacityLiters !== undefined && data.milkCapacityLiters > 0) ||
        (data.pregnancyMonths !== null && data.pregnancyMonths !== undefined && data.pregnancyMonths >= 0);
      const hasCalving = isMale || (data.calvingNumber !== null && data.calvingNumber !== undefined && data.calvingNumber >= 0);
      if (!hasBreed || !hasMilkingOrPreg || !hasCalving) {
        const err = new Error('For Cow or Buffalo listings, Breed, Milking Capacity or Months Pregnant, and Calving Number are required.');
        err.status = 400;
        err.en = 'For Cow or Buffalo, please enter Breed, Milking Capacity (L/day) or Months Pregnant, and Calving Number.';
        err.te = 'ఆవు లేదా గేదె అమ్మకానికి జాతి (Breed), పాలు ఇచ్చే సామర్థ్యం లేదా చూడి నెలలు మరియు ఈత సంఖ్య (Calving No.) తప్పనిసరిగా నమోదు చేయండి.';
        throw err;
      }
    }
  }

  const [resInsert] = await conn.execute(
    `INSERT INTO farmer_product_listing_t
     (farmer_id, farm_id, category_id, product_id, variety_id, custom_variety_text,
      milk_capacity_liters, pregnancy_months, calving_number,
      purpose_of_sale, animal_age, animal_age_unit, animal_gender,
      price_negotiable, vaccination_status, health_notes, video_url,
      total_quantity, available_quantity, unit_id, expected_price, price_unit_id,
      harvest_status, expected_harvest_date, grade_id, delivery_option,
      description_text, voice_note_transcript, district_id, mandal_id, village_id,
      latitude, longitude, listing_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      farmer.farmer_id,
      data.farmId || null,
      data.categoryId,
      resolvedProductId,
      data.varietyId || null,
      data.customVarietyText || null,
      data.milkCapacityLiters ?? null,
      data.pregnancyMonths ?? null,
      data.calvingNumber ?? null,
      data.purposeOfSale || null,
      data.animalAge ?? null,
      data.animalAgeUnit || null,
      data.animalGender || null,
      data.priceNegotiable ? 1 : 0,
      data.vaccinationStatus || null,
      data.healthNotes || null,
      data.videoUrl || null,
      data.totalQuantity,
      availableQty,
      data.unitId,
      data.expectedPrice,
      data.priceUnitId,
      data.harvestStatus,
      data.expectedHarvestDate,
      data.gradeId,
      data.deliveryOption,
      data.descriptionText || null,
      data.voiceNoteTranscript || null,
      districtId,
      mandalId,
      villageId,
      lat,
      lng,
      data.listingStatus,
    ]
  );

  const newId = resInsert.insertId;
  for (let i = 0; i < (data.imageUrls || []).length; i++) {
    await conn.execute(
      `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order)
       VALUES (?, 'IMAGE', ?, ?, ?)`,
      [newId, data.imageUrls[i], i === 0 ? 1 : 0, i]
    );
  }
  return newId;
}

// Create Multiple Independent Listings in One Batch (e.g., 5 Buffaloes at different prices or 10 Cocks by breed)
router.post('/batch', authenticate, requireRole('FARMER'), validateBody(batchListingsSchema), async (req, res, next) => {
  try {
    if (!req.user.farmer_id) {
      return res.status(400).json({
        error: true,
        en: 'Please complete your farmer profile first.',
        te: 'దయచేసి ముందుగా మీ రైతు ప్రొఫైల్‌ను పూర్తి చేయండి.',
        message: 'Farmer profile incomplete.',
      });
    }

    const body = req.validatedBody;
    const [farmerRows] = await db.query(`SELECT * FROM farmer_profile_t WHERE farmer_id = ?`, [req.user.farmer_id]);
    const farmer = farmerRows[0];

    const created = await db.transaction(async (conn) => {
      const results = [];
      for (const item of body.items) {
        const merged = {
          categoryId: body.categoryId,
          harvestStatus: body.harvestStatus,
          expectedHarvestDate: body.expectedHarvestDate,
          gradeId: body.gradeId,
          deliveryOption: body.deliveryOption,
          districtId: body.districtId,
          mandalId: body.mandalId,
          villageId: body.villageId,
          latitude: body.latitude,
          longitude: body.longitude,
          listingStatus: body.listingStatus,
          ...item,
        };
        const id = await insertSingleListing(conn, farmer, merged);
        results.push({ listingId: id, totalQuantity: item.totalQuantity, expectedPrice: item.expectedPrice });
      }
      return results;
    });

    let totalMatches = 0;
    for (const r of created) {
      await logListingHistory({
        listingId: r.listingId,
        changedByUserId: req.user.user_id,
        changeType: body.listingStatus === 'DRAFT' ? 'DRAFT_CREATED' : 'PUBLISHED',
        newValues: { totalQuantity: r.totalQuantity, expectedPrice: r.expectedPrice, listingStatus: body.listingStatus },
      });
      if (body.listingStatus === 'ACTIVE') {
        const matched = await findMatchingRequirementsForListing(r.listingId, { notifyBuyers: true });
        totalMatches += matched.length;
      }
    }

    res.status(201).json({
      success: true,
      createdCount: created.length,
      listingIds: created.map((c) => c.listingId),
      matchedBuyersCount: totalMatches,
      en: `${created.length} independent livestock listings published successfully.`,
      te: `${created.length} వేర్వేరు పశుసంపద జాబితాలు విజయవంతంగా నమోదు చేయబడ్డాయి.`,
    });
  } catch (err) {
    next(err);
  }
});

// Create Listing or Draft
router.post('/', authenticate, requireRole('FARMER'), validateBody(createListingSchema), async (req, res, next) => {
  try {
    if (!req.user.farmer_id) {
      return res.status(400).json({
        error: true,
        en: 'Please complete your farmer profile first.',
        te: 'దయచేసి ముందుగా మీ రైతు ప్రొఫైల్‌ను పూర్తి చేయండి.',
        message: 'Farmer profile incomplete.',
      });
    }

    const data = req.validatedBody;
    const [farmerRows] = await db.query(`SELECT * FROM farmer_profile_t WHERE farmer_id = ?`, [req.user.farmer_id]);
    const farmer = farmerRows[0];

    const listingId = await db.transaction((conn) => insertSingleListing(conn, farmer, data));

    await logListingHistory({
      listingId,
      changedByUserId: req.user.user_id,
      changeType: data.listingStatus === 'DRAFT' ? 'DRAFT_CREATED' : 'PUBLISHED',
      newValues: { totalQuantity: data.totalQuantity, expectedPrice: data.expectedPrice, listingStatus: data.listingStatus },
    });

    let matchedRequirements = [];
    if (data.listingStatus === 'ACTIVE') {
      matchedRequirements = await findMatchingRequirementsForListing(listingId, { notifyBuyers: true });
    }

    const msgKey = data.listingStatus === 'DRAFT' ? 'LISTING_DRAFT_SAVED' : 'LISTING_CREATED';
    res.status(201).json({
      success: true,
      listingId,
      matchedBuyersCount: matchedRequirements.length,
      ...getMsg(msgKey, req.user.preferred_language || 'te'),
    });
  } catch (err) {
    next(err);
  }
});

// Update Listing (Price, Quantity, Harvest Date, Partially Sold, Fully Sold, Deactivate)
router.put('/:id', authenticate, requireRole('FARMER', 'ADMIN'), validateBody(updateListingSchema), async (req, res, next) => {
  try {
    const listingId = req.params.id;
    const [rows] = await db.query(`SELECT * FROM farmer_product_listing_t WHERE listing_id = ?`, [listingId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }
    const existing = rows[0];
    if (req.user.role === 'FARMER' && existing.farmer_id !== req.user.farmer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    const data = req.validatedBody;
    let nextStatus = data.listingStatus ?? existing.listing_status;
    let nextAvailableQty = data.availableQuantity ?? existing.available_quantity;

    if (nextStatus === 'FULLY_SOLD') {
      nextAvailableQty = 0;
    }

    await db.execute(
      `UPDATE farmer_product_listing_t
       SET variety_id = ?, custom_variety_text = ?, milk_capacity_liters = ?, pregnancy_months = ?, calving_number = ?,
           purpose_of_sale = ?, animal_age = ?, animal_age_unit = ?, animal_gender = ?,
           price_negotiable = ?, vaccination_status = ?, health_notes = ?, video_url = ?,
           total_quantity = ?, available_quantity = ?,
           unit_id = ?, expected_price = ?, price_unit_id = ?, harvest_status = ?,
           expected_harvest_date = ?, grade_id = ?, delivery_option = ?, description_text = ?,
           listing_status = ?
       WHERE listing_id = ?`,
      [
        data.varietyId !== undefined ? data.varietyId : existing.variety_id,
        data.customVarietyText !== undefined ? data.customVarietyText : existing.custom_variety_text,
        data.milkCapacityLiters !== undefined ? data.milkCapacityLiters : existing.milk_capacity_liters,
        data.pregnancyMonths !== undefined ? data.pregnancyMonths : existing.pregnancy_months,
        data.calvingNumber !== undefined ? data.calvingNumber : existing.calving_number,
        data.purposeOfSale !== undefined ? data.purposeOfSale : existing.purpose_of_sale,
        data.animalAge !== undefined ? data.animalAge : existing.animal_age,
        data.animalAgeUnit !== undefined ? data.animalAgeUnit : existing.animal_age_unit,
        data.animalGender !== undefined ? data.animalGender : existing.animal_gender,
        data.priceNegotiable !== undefined ? (data.priceNegotiable ? 1 : 0) : existing.price_negotiable,
        data.vaccinationStatus !== undefined ? data.vaccinationStatus : existing.vaccination_status,
        data.healthNotes !== undefined ? data.healthNotes : existing.health_notes,
        data.videoUrl !== undefined ? data.videoUrl : existing.video_url,
        data.totalQuantity ?? existing.total_quantity,
        nextAvailableQty,
        data.unitId ?? existing.unit_id,
        data.expectedPrice ?? existing.expected_price,
        data.priceUnitId ?? existing.price_unit_id,
        data.harvestStatus ?? existing.harvest_status,
        data.expectedHarvestDate ?? existing.expected_harvest_date,
        data.gradeId ?? existing.grade_id,
        data.deliveryOption ?? existing.delivery_option,
        data.descriptionText !== undefined ? data.descriptionText : existing.description_text,
        nextStatus,
        listingId,
      ]
    );

    if (Array.isArray(data.imageUrls)) {
      await db.execute(`DELETE FROM farmer_listing_media_t WHERE listing_id = ?`, [listingId]);
      for (let i = 0; i < data.imageUrls.length; i++) {
        await db.execute(
          `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order)
           VALUES (?, 'IMAGE', ?, ?, ?)`,
          [listingId, data.imageUrls[i], i === 0 ? 1 : 0, i]
        );
      }
    }

    await logListingHistory({
      listingId: Number(listingId),
      changedByUserId: req.user.user_id,
      changeType: data.listingStatus && data.listingStatus !== existing.listing_status ? `STATUS_${nextStatus}` : 'UPDATED',
      previousValues: {
        availableQuantity: existing.available_quantity,
        expectedPrice: existing.expected_price,
        listingStatus: existing.listing_status,
        expectedHarvestDate: existing.expected_harvest_date,
      },
      newValues: {
        availableQuantity: nextAvailableQty,
        expectedPrice: data.expectedPrice ?? existing.expected_price,
        listingStatus: nextStatus,
        expectedHarvestDate: data.expectedHarvestDate ?? existing.expected_harvest_date,
      },
      remarks: data.remarks || null,
    });

    if (existing.listing_status === 'DRAFT' && nextStatus === 'ACTIVE') {
      await findMatchingRequirementsForListing(Number(listingId), { notifyBuyers: true });
    }

    res.json({
      success: true,
      en: 'Listing updated successfully.',
      te: 'పంట వివరాలు విజయవంతంగా నవీకరించబడ్డాయి.',
    });
  } catch (err) {
    next(err);
  }
});

// Matching Buyer Requirements for a Farmer's Listing
router.get('/:id/matches', authenticate, requireRole('FARMER', 'ADMIN'), async (req, res, next) => {
  try {
    const matches = await findMatchingRequirementsForListing(req.params.id, { notifyBuyers: false });
    res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
