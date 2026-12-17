const path = require('path');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../config/db');
const env = require('../config/env');
const { haversineDistanceKm } = require('../utils/geo');
const { logAdminAction } = require('../services/auditService');
const { createAndSendNotification } = require('../services/notificationService');

const registerSellerSchema = z.object({
  businessName: z.string().min(2).max(200),
  ownerName: z.string().min(2).max(150),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  businessType: z.string().min(2).max(60).default('RETAILER'),
  gstNumber: z.string().max(30).optional().nullable(),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive(),
  villageId: z.coerce.number().int().positive(),
  shopAddress: z.string().min(3).max(350),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  preferredLanguage: z.enum(['te', 'en', 'hi']).optional().default('te'),
  licencesJson: z.string().optional().nullable(),
  // Convenience flat licence fields for simple forms
  seedLicenceNo: z.string().max(100).optional().nullable(),
  seedLicenceValidUntil: z.string().optional().nullable(),
  fertilizerLicenceNo: z.string().max(100).optional().nullable(),
  fertilizerLicenceValidUntil: z.string().optional().nullable(),
  pesticideLicenceNo: z.string().max(100).optional().nullable(),
  pesticideLicenceValidUntil: z.string().optional().nullable(),
});

const productCreateSchema = z.object({
  categoryCode: z.enum(['SEEDS', 'FERTILIZERS', 'PESTICIDES', 'EQUIPMENT']),
  masterId: z.coerce.number().int().positive().optional().nullable(),
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  productNameEn: z.string().min(2).max(180),
  productNameTe: z.string().max(200).optional().nullable(),
  cropName: z.string().max(120).optional().nullable(),
  varietyName: z.string().max(120).optional().nullable(),
  brand: z.string().min(1).max(120),
  manufacturer: z.string().min(1).max(160),
  seedClass: z.string().max(60).optional().nullable(),
  germinationPct: z.coerce.number().min(0).max(100).optional().nullable(),
  purityPct: z.coerce.number().min(0).max(100).optional().nullable(),
  npkComposition: z.string().max(80).optional().nullable(),
  productType: z.string().max(80).optional().nullable(),
  activeIngredient: z.string().max(180).optional().nullable(),
  formulation: z.string().max(80).optional().nullable(),
  targetCrop: z.string().max(200).optional().nullable(),
  registeredUses: z.string().max(1000).optional().nullable(),
  approvedLabelInfo: z.string().max(1000).optional().nullable(),
  equipmentModel: z.string().max(120).optional().nullable(),
  warrantyMonths: z.coerce.number().int().min(0).max(120).optional().nullable(),
  packSize: z.string().min(1).max(80),
  additionalPacksJson: z.string().optional().nullable(),
  sellingPrice: z.coerce.number().positive(),
  availableStock: z.coerce.number().min(0),
  lowStockThreshold: z.coerce.number().min(0).optional().default(10),
  descriptionText: z.string().max(2000).optional().nullable(),
  batchNumber: z.string().max(80).optional().nullable(),
  mfgDate: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  licenceId: z.coerce.number().int().positive().optional().nullable(),
});

const inventoryAdjustSchema = z.object({
  listingId: z.coerce.number().int().positive(),
  movementType: z.enum(['ADD_STOCK', 'ADJUSTMENT', 'EXPIRED_WRITE_OFF']),
  qtyDelta: z.coerce.number().refine((n) => n !== 0, 'Quantity change must be non-zero'),
  batchNumber: z.string().max(80).optional().nullable(),
  mfgDate: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  batchId: z.coerce.number().int().positive().optional().nullable(),
  notes: z.string().max(255).optional().nullable(),
});

const storeEnquirySchema = z.object({
  listingId: z.coerce.number().int().positive(),
  requiredQuantity: z.coerce.number().positive(),
  expectedPrice: z.coerce.number().positive().optional().nullable(),
  messageText: z.string().max(1000).optional().nullable(),
});

const sellerEnquiryUpdateSchema = z.object({
  status: z.enum(['New', 'Viewed', 'Responded', 'Negotiating', 'Converted', 'Closed']),
  sellerResponsePrice: z.coerce.number().positive().optional().nullable(),
  sellerResponseNote: z.string().max(1000).optional().nullable(),
  availabilityConfirmed: z.boolean().optional().nullable(),
  convertToOrder: z.boolean().optional().default(false),
});

function parseJsonSafe(raw, fallback = null) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function loadFullSellerContext(userId) {
  const [uRows] = await db.query(
    `SELECT user_id, mobile_number, country_code, full_name, role, preferred_language,
            profile_photo_url, verification_status, account_status, assigned_district_id, last_login_at, created_at
     FROM usr_user_mst WHERE user_id = ?`,
    [userId]
  );
  const [sRows] = await db.query(
    `SELECT asm.*, d.district_name_en, d.district_name_te, m.mandal_name_en, m.mandal_name_te,
            v.village_name_en, v.village_name_te
     FROM agri_seller_master asm
     JOIN mst_district d ON asm.district_id = d.district_id
     JOIN mst_mandal m ON asm.mandal_id = m.mandal_id
     JOIN mst_village v ON asm.village_id = v.village_id
     WHERE asm.user_id = ?`,
    [userId]
  );
  let licences = [];
  if (sRows[0]) {
    const [lRows] = await db.query(
      `SELECT * FROM agri_seller_licences WHERE seller_id = ? ORDER BY licence_id DESC`,
      [sRows[0].seller_id]
    );
    licences = lRows;
  }
  const [consentRows] = await db.query(`SELECT * FROM user_consent_t WHERE user_id = ?`, [userId]);
  return {
    user: uRows[0] || null,
    sellerProfile: sRows[0] || null,
    sellerLicences: licences,
    consent: consentRows[0] || null,
  };
}

// ============================================================================
// SELLER REGISTRATION, PROFILE & LICENCES
// ============================================================================

async function registerSeller(req, res, next) {
  try {
    const parsed = registerSellerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: true, message: 'Invalid seller registration details', details: parsed.error.issues });
    }
    const data = parsed.data;
    const userId = req.user.user_id;

    const shopPhotoFile = req.files?.shopPhoto?.[0];
    const shopPhotoUrl = shopPhotoFile ? `/uploads/agri-store/${path.basename(shopPhotoFile.path)}` : null;
    const licenceFiles = req.files?.licenceDocs || [];

    const [villRows] = await db.query(`SELECT latitude, longitude FROM mst_village WHERE village_id = ?`, [data.villageId]);
    const lat = data.latitude ?? villRows[0]?.latitude ?? 16.3067;
    const lng = data.longitude ?? villRows[0]?.longitude ?? 80.4365;

    // Collect licences either from licencesJson or flat Seed/Fertilizer/Pesticide fields
    let licencesInput = parseJsonSafe(data.licencesJson, []);
    if (!Array.isArray(licencesInput)) licencesInput = [];
    if (data.seedLicenceNo) {
      licencesInput.push({ licenceType: 'SEED', licenceNumber: data.seedLicenceNo, validUntil: data.seedLicenceValidUntil || '2027-12-31' });
    }
    if (data.fertilizerLicenceNo) {
      licencesInput.push({ licenceType: 'FERTILIZER', licenceNumber: data.fertilizerLicenceNo, validUntil: data.fertilizerLicenceValidUntil || '2027-12-31' });
    }
    if (data.pesticideLicenceNo) {
      licencesInput.push({ licenceType: 'PESTICIDE', licenceNumber: data.pesticideLicenceNo, validUntil: data.pesticideLicenceValidUntil || '2027-12-31' });
    }

    if (licencesInput.length === 0) {
      return res.status(400).json({
        error: true,
        en: 'Please provide at least one valid agricultural licence (Seed, Fertilizer, or Pesticide).',
        te: 'దయచేసి కనీసం ఒక చెల్లుబాటు అయ్యే విత్తన/ఎరువు/పురుగుమందు లైసెన్స్ నంబర్ నమోదు చేయండి.',
        hi: 'कृपया विक्रेता सत्यापन के लिए कम से कम एक वैध बीज/उर्वरक/कीटनाशक लाइसेंस नंबर दर्ज करें।',
        message: 'At least one regulatory licence is required for Seller verification.',
      });
    }

    let sellerId;
    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE usr_user_mst
         SET full_name = ?, role = 'AGRI_SELLER', preferred_language = ?, assigned_district_id = ?, verification_status = 'PENDING'
         WHERE user_id = ?`,
        [data.ownerName, data.preferredLanguage === 'en' ? 'en' : 'te', data.districtId, userId]
      );

      const [existingSeller] = await conn.query(`SELECT seller_id, shop_photo_url FROM agri_seller_master WHERE user_id = ?`, [userId]);
      if (existingSeller.length > 0) {
        sellerId = existingSeller[0].seller_id;
        await conn.execute(
          `UPDATE agri_seller_master
           SET business_name = ?, owner_name = ?, email = ?, business_type = ?, gst_number = ?,
               district_id = ?, mandal_id = ?, village_id = ?, shop_address = ?, latitude = ?, longitude = ?,
               shop_photo_url = COALESCE(?, shop_photo_url), approval_status = 'PENDING', profile_completed = 1,
               updated_at = CURRENT_TIMESTAMP
           WHERE seller_id = ?`,
          [
            data.businessName, data.ownerName, data.email || null, data.businessType, data.gstNumber || null,
            data.districtId, data.mandalId, data.villageId, data.shopAddress, lat, lng, shopPhotoUrl, sellerId,
          ]
        );
      } else {
        const [sRes] = await conn.execute(
          `INSERT INTO agri_seller_master
           (user_id, business_name, owner_name, mobile_number, email, business_type, gst_number,
            district_id, mandal_id, village_id, shop_address, latitude, longitude, shop_photo_url, approval_status, profile_completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 1)`,
          [
            userId, data.businessName, data.ownerName, req.user.mobile_number, data.email || null,
            data.businessType, data.gstNumber || null, data.districtId, data.mandalId, data.villageId,
            data.shopAddress, lat, lng, shopPhotoUrl,
          ]
        );
        sellerId = sRes.insertId;
      }

      for (let i = 0; i < licencesInput.length; i += 1) {
        const lic = licencesInput[i];
        const docUrl = licenceFiles[i]
          ? `/uploads/agri-store/${path.basename(licenceFiles[i].path)}`
          : licenceFiles[0]
          ? `/uploads/agri-store/${path.basename(licenceFiles[0].path)}`
          : null;
        await conn.execute(
          `INSERT INTO agri_seller_licences
           (seller_id, licence_type, licence_number, issuing_authority, valid_from, valid_until, document_url, verification_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
          [
            sellerId,
            lic.licenceType || 'GENERAL',
            lic.licenceNumber,
            lic.issuingAuthority || 'Dept of Agriculture AP',
            lic.validFrom || null,
            lic.validUntil || '2027-12-31',
            docUrl,
          ]
        );
      }

      const [fcRows] = await conn.query(
        `SELECT user_id FROM usr_user_mst WHERE role IN ('ADMIN', 'FIELD_COORDINATOR') ORDER BY CASE WHEN assigned_district_id = ? THEN 0 ELSE 1 END LIMIT 1`,
        [data.districtId]
      );
      await conn.execute(
        `INSERT INTO user_verification_t (user_id, verification_type, document_type, document_number_masked, document_url, assigned_coordinator_id, verification_status)
         VALUES (?, 'FIELD_VISIT', 'AGRI_SELLER_LICENCE', ?, ?, ?, 'PENDING')`,
        [userId, licencesInput[0].licenceNumber, licenceFiles[0] ? `/uploads/agri-store/${path.basename(licenceFiles[0].path)}` : null, fcRows[0]?.user_id || null]
      );
    });

    const context = await loadFullSellerContext(userId);
    const token = jwt.sign(
      { userId: context.user.user_id, role: context.user.role, mobileNumber: context.user.mobile_number },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    res.status(201).json({
      success: true,
      token,
      en: 'Seller registration submitted! Awaiting Admin verification & licence approval.',
      te: 'విక్రేత నమోదు పూర్తయింది! అడ్మిన్ మరియు లైసెన్స్ ధృవీకరణ తర్వాత మీ దుకాణం ప్రత్యక్షమవుతుంది.',
      ...context,
    });
  } catch (err) {
    next(err);
  }
}

async function getSellerProfile(req, res, next) {
  try {
    const context = await loadFullSellerContext(req.user.user_id);
    if (!context.sellerProfile) {
      return res.status(404).json({ error: true, message: 'Seller profile not found' });
    }
    res.json({ success: true, ...context });
  } catch (err) {
    next(err);
  }
}

async function updateSellerProfile(req, res, next) {
  try {
    if (!req.user.seller_id) {
      return res.status(404).json({ error: true, message: 'Seller profile not completed yet' });
    }
    const b = req.body;
    const shopPhotoUrl = req.file ? `/uploads/agri-store/${path.basename(req.file.path)}` : null;

    await db.execute(
      `UPDATE agri_seller_master
       SET business_name = COALESCE(?, business_name),
           owner_name = COALESCE(?, owner_name),
           email = COALESCE(?, email),
           gst_number = COALESCE(?, gst_number),
           shop_address = COALESCE(?, shop_address),
           latitude = COALESCE(?, latitude),
           longitude = COALESCE(?, longitude),
           shop_photo_url = COALESCE(?, shop_photo_url),
           settings_json = COALESCE(?, settings_json),
           updated_at = CURRENT_TIMESTAMP
       WHERE seller_id = ?`,
      [
        b.businessName || null,
        b.ownerName || null,
        b.email || null,
        b.gstNumber || null,
        b.shopAddress || null,
        b.latitude ? Number(b.latitude) : null,
        b.longitude ? Number(b.longitude) : null,
        shopPhotoUrl,
        b.settings ? JSON.stringify(b.settings) : null,
        req.user.seller_id,
      ]
    );
    const context = await loadFullSellerContext(req.user.user_id);
    res.json({ success: true, ...context });
  } catch (err) {
    next(err);
  }
}

async function addSellerLicence(req, res, next) {
  try {
    if (!req.user.seller_id) return res.status(403).json({ error: true, message: 'Complete seller registration first' });
    const { licenceType, licenceNumber, issuingAuthority, validFrom, validUntil } = req.body;
    if (!licenceType || !licenceNumber || !validUntil) {
      return res.status(400).json({ error: true, message: 'licenceType, licenceNumber, and validUntil are required' });
    }
    const docUrl = req.file ? `/uploads/agri-store/${path.basename(req.file.path)}` : null;
    const [ins] = await db.execute(
      `INSERT INTO agri_seller_licences
       (seller_id, licence_type, licence_number, issuing_authority, valid_from, valid_until, document_url, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [req.user.seller_id, licenceType, licenceNumber, issuingAuthority || 'Dept of Agriculture AP', validFrom || null, validUntil, docUrl]
    );
    res.status(201).json({ success: true, licenceId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// SELLER DASHBOARD, PRODUCTS, INVENTORY, ENQUIRIES, ORDERS, REPORTS
// ============================================================================

async function getSellerDashboard(req, res, next) {
  try {
    const context = await loadFullSellerContext(req.user.user_id);
    const seller = context.sellerProfile;
    if (!seller) {
      return res.json({ success: true, needsProfileCompletion: true, stats: null });
    }

    const sid = seller.seller_id;
    const in45Days = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);

    const [prodStats] = await db.query(
      `SELECT
         COUNT(*) AS totalProducts,
         SUM(CASE WHEN approval_status = 'APPROVED' AND is_active = 1 THEN 1 ELSE 0 END) AS activeProducts,
         SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS inactiveProducts,
         SUM(CASE WHEN approval_status = 'PENDING' THEN 1 ELSE 0 END) AS pendingApproval,
         SUM(CASE WHEN available_stock <= low_stock_threshold AND is_active = 1 THEN 1 ELSE 0 END) AS lowStockProducts
       FROM agri_product_listings WHERE seller_id = ?`,
      [sid]
    );
    const [enqStats] = await db.query(
      `SELECT COUNT(*) AS totalEnquiries, SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS newEnquiries
       FROM agri_farmer_enquiries WHERE seller_id = ?`,
      [sid]
    );
    const [ordStats] = await db.query(
      `SELECT COUNT(*) AS ordersReceived, COALESCE(SUM(total_amount), 0) AS totalRevenue FROM agri_orders WHERE seller_id = ?`,
      [sid]
    );
    const [expStats] = await db.query(
      `SELECT COUNT(*) AS expiringBatches FROM agri_product_batches
       WHERE seller_id = ? AND is_active = 1 AND remaining_qty > 0 AND expiry_date IS NOT NULL AND expiry_date <= ?`,
      [sid, in45Days]
    );

    const p = prodStats[0] || {};
    res.json({
      success: true,
      needsProfileCompletion: false,
      approvalStatus: seller.approval_status,
      sellerProfile: seller,
      sellerLicences: context.sellerLicences,
      stats: {
        totalProducts: Number(p.totalProducts || 0),
        activeProducts: Number(p.activeProducts || 0),
        inactiveProducts: Number(p.inactiveProducts || 0),
        pendingApproval: Number(p.pendingApproval || 0),
        lowStockProducts: Number(p.lowStockProducts || 0),
        totalFarmerEnquiries: Number(enqStats[0]?.totalEnquiries || 0),
        newEnquiries: Number(enqStats[0]?.newEnquiries || 0),
        ordersReceived: Number(ordStats[0]?.ordersReceived || 0),
        totalRevenue: Number(ordStats[0]?.totalRevenue || 0),
        expiringBatches: Number(expStats[0]?.expiringBatches || 0),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createSellerProduct(req, res, next) {
  try {
    const sid = req.user.seller_id;
    if (!sid) {
      return res.status(403).json({ error: true, message: 'Complete seller registration first.' });
    }
    const [sellerRows] = await db.query(`SELECT approval_status FROM agri_seller_master WHERE seller_id = ?`, [sid]);
    if (sellerRows[0]?.approval_status !== 'APPROVED') {
      return res.status(403).json({
        error: true,
        en: 'Your shop registration must be approved by Admin before uploading products.',
        te: 'ఉత్పత్తులను జోడించడానికి ముందు అడ్మిన్ మీ దుకాణాన్ని ఆమోదించాలి.',
        message: 'Seller account is not approved yet.',
      });
    }

    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: true, message: 'Invalid product fields', details: parsed.error.issues });
    }
    const d = parsed.data;

    // Validate dates cleanly
    if (d.mfgDate && d.expiryDate && d.expiryDate <= d.mfgDate) {
      return res.status(400).json({ error: true, message: 'Expiry date must be later than manufacturing date.' });
    }

    // Regulatory & Licensing Check
    const [licRows] = await db.query(
      `SELECT * FROM agri_seller_licences WHERE seller_id = ? AND verification_status != 'REJECTED'`,
      [sid]
    );
    const today = new Date().toISOString().slice(0, 10);
    const hasValidType = (type) => licRows.some((l) => (l.licence_type === type || l.licence_type === 'GENERAL') && l.valid_until >= today);

    if (d.categoryCode === 'PESTICIDES') {
      if (!hasValidType('PESTICIDE')) {
        return res.status(403).json({
          error: true,
          message: 'A valid, non-expired Pesticide Licence is required to list Pesticides / Insecticides / Fungicides.',
        });
      }
      if (!d.activeIngredient || !d.targetCrop || !d.approvedLabelInfo) {
        return res.status(400).json({
          error: true,
          message: 'Pesticides require Active Ingredient, Target Crop, and Approved Label Information.',
        });
      }
    } else if (d.categoryCode === 'SEEDS' && !hasValidType('SEED')) {
      return res.status(403).json({ error: true, message: 'A valid non-expired Seed Licence is required to list Seeds.' });
    } else if (d.categoryCode === 'FERTILIZERS' && !hasValidType('FERTILIZER')) {
      return res.status(403).json({ error: true, message: 'A valid non-expired Fertilizer Licence is required to list Fertilizers.' });
    }

    const [catRows] = await db.query(`SELECT category_id FROM agri_product_category WHERE category_code = ?`, [d.categoryCode]);
    if (catRows.length === 0) return res.status(400).json({ error: true, message: 'Invalid product category' });
    const categoryId = catRows[0].category_id;

    const uploadedImages = (req.files || []).map((f) => `/uploads/agri-store/${path.basename(f.path)}`);

    let listingId;
    await db.transaction(async (conn) => {
      const [ins] = await conn.execute(
        `INSERT INTO agri_product_listings
         (seller_id, category_id, master_id, variety_id, product_name_en, product_name_te, crop_name, variety_name,
          brand, manufacturer, seed_class, germination_pct, purity_pct, npk_composition, product_type,
          active_ingredient, formulation, target_crop, registered_uses, approved_label_info,
          equipment_model, warranty_months, pack_size, additional_packs_json, selling_price,
          available_stock, low_stock_threshold, description_text, approval_status, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', 1)`,
        [
          sid, categoryId, d.masterId || null, d.varietyId || null, d.productNameEn, d.productNameTe || d.productNameEn,
          d.cropName || null, d.varietyName || null, d.brand, d.manufacturer, d.seedClass || null,
          d.germinationPct ?? null, d.purityPct ?? null, d.npkComposition || null, d.productType || null,
          d.activeIngredient || null, d.formulation || null, d.targetCrop || null, d.registeredUses || null,
          d.approvedLabelInfo || null, d.equipmentModel || null, d.warrantyMonths ?? null, d.packSize,
          d.additionalPacksJson || null, d.sellingPrice, d.availableStock, d.lowStockThreshold, d.descriptionText || null,
        ]
      );
      listingId = ins.insertId;

      if (d.availableStock > 0 || d.batchNumber) {
        const [bIns] = await conn.execute(
          `INSERT INTO agri_product_batches
           (listing_id, seller_id, batch_number, mfg_date, expiry_date, initial_qty, remaining_qty, licence_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            listingId, sid, d.batchNumber || `BATCH-${listingId}-1`, d.mfgDate || null, d.expiryDate || null,
            d.availableStock, d.availableStock, d.licenceId || null,
          ]
        );
        await conn.execute(
          `INSERT INTO agri_product_inventory
           (listing_id, batch_id, seller_id, movement_type, qty_delta, balance_after, notes, created_by_user_id)
           VALUES (?, ?, ?, 'OPENING', ?, ?, 'Initial stock on product upload', ?)`,
          [listingId, bIns.insertId, sid, d.availableStock, d.availableStock, req.user.user_id]
        );
      }

      const defaultByCategory = {
        SEEDS: '/crops/prod-paddy.svg',
        FERTILIZERS: '/crops/cat-commercial.svg',
        PESTICIDES: '/crops/cat-spices.svg',
        EQUIPMENT: '/crops/cat-grains.svg',
      };
      const imgs = uploadedImages.length > 0 ? uploadedImages : [defaultByCategory[d.categoryCode] || '/crops/cat-commercial.svg'];
      for (let i = 0; i < imgs.length; i += 1) {
        await conn.execute(
          `INSERT INTO agri_product_images (listing_id, image_url, is_primary, display_order) VALUES (?, ?, ?, ?)`,
          [listingId, imgs[i], i === 0 ? 1 : 0, i]
        );
      }
    });

    res.status(201).json({
      success: true,
      listingId,
      approvalStatus: 'APPROVED',
      message: 'Product uploaded and is now live for Farmers in the Agricultural Store.',
    });
  } catch (err) {
    next(err);
  }
}

async function listSellerProducts(req, res, next) {
  try {
    const sid = req.user.seller_id;
    if (!sid) return res.status(403).json({ error: true, message: 'Seller profile required' });

    const [rows] = await db.query(
      `SELECT l.*, c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te,
              (SELECT image_url FROM agri_product_images img WHERE img.listing_id = l.listing_id ORDER BY is_primary DESC, image_id ASC LIMIT 1) AS primary_image_url
       FROM agri_product_listings l
       JOIN agri_product_category c ON l.category_id = c.category_id
       WHERE l.seller_id = ?
       ORDER BY l.listing_id DESC`,
      [sid]
    );
    const [batches] = await db.query(`SELECT * FROM agri_product_batches WHERE seller_id = ? ORDER BY batch_id DESC`, [sid]);
    const batchMap = new Map();
    for (const b of batches) {
      const arr = batchMap.get(b.listing_id) || [];
      arr.push(b);
      batchMap.set(b.listing_id, arr);
    }

    res.json({
      success: true,
      products: rows.map((r) => ({ ...r, batches: batchMap.get(r.listing_id) || [] })),
    });
  } catch (err) {
    next(err);
  }
}

async function updateSellerProduct(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const listingId = Number(req.params.id);
    const [existing] = await db.query(`SELECT * FROM agri_product_listings WHERE listing_id = ? AND seller_id = ?`, [listingId, sid]);
    if (existing.length === 0) return res.status(404).json({ error: true, message: 'Product not found for this seller' });

    const b = req.body;
    await db.execute(
      `UPDATE agri_product_listings
       SET product_name_en = COALESCE(?, product_name_en),
           product_name_te = COALESCE(?, product_name_te),
           selling_price = COALESCE(?, selling_price),
           pack_size = COALESCE(?, pack_size),
           additional_packs_json = COALESCE(?, additional_packs_json),
           description_text = COALESCE(?, description_text),
           low_stock_threshold = COALESCE(?, low_stock_threshold),
           is_active = COALESCE(?, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE listing_id = ? AND seller_id = ?`,
      [
        b.productNameEn || null,
        b.productNameTe || null,
        b.sellingPrice !== undefined ? Number(b.sellingPrice) : null,
        b.packSize || null,
        b.additionalPacksJson || null,
        b.descriptionText || null,
        b.lowStockThreshold !== undefined ? Number(b.lowStockThreshold) : null,
        b.isActive !== undefined ? (b.isActive ? 1 : 0) : null,
        listingId,
        sid,
      ]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function deleteSellerProduct(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const listingId = Number(req.params.id);
    const [existing] = await db.query(`SELECT listing_id FROM agri_product_listings WHERE listing_id = ? AND seller_id = ?`, [listingId, sid]);
    if (existing.length === 0) return res.status(404).json({ error: true, message: 'Product not found' });

    const [orders] = await db.query(`SELECT order_item_id FROM agri_order_items WHERE listing_id = ? LIMIT 1`, [listingId]);
    if (orders.length > 0) {
      await db.execute(`UPDATE agri_product_listings SET is_active = 0 WHERE listing_id = ?`, [listingId]);
      return res.json({ success: true, archived: true });
    }
    await db.execute(`DELETE FROM agri_product_listings WHERE listing_id = ? AND seller_id = ?`, [listingId, sid]);
    res.json({ success: true, deleted: true });
  } catch (err) {
    next(err);
  }
}

async function getSellerInventory(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const in45Days = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);

    const [products] = await db.query(
      `SELECT l.listing_id, l.product_name_en, l.brand, l.pack_size, l.available_stock, l.low_stock_threshold, c.category_code
       FROM agri_product_listings l
       JOIN agri_product_category c ON l.category_id = c.category_id
       WHERE l.seller_id = ? ORDER BY l.available_stock ASC`,
      [sid]
    );
    const [batches] = await db.query(
      `SELECT b.*, l.product_name_en FROM agri_product_batches b
       JOIN agri_product_listings l ON b.listing_id = l.listing_id
       WHERE b.seller_id = ? ORDER BY b.expiry_date ASC`,
      [sid]
    );
    const [movements] = await db.query(
      `SELECT m.*, l.product_name_en, b.batch_number
       FROM agri_product_inventory m
       JOIN agri_product_listings l ON m.listing_id = l.listing_id
       LEFT JOIN agri_product_batches b ON m.batch_id = b.batch_id
       WHERE m.seller_id = ? ORDER BY m.inventory_log_id DESC LIMIT 60`,
      [sid]
    );

    const alerts = {
      outOfStock: products.filter((p) => Number(p.available_stock) <= 0),
      lowStock: products.filter((p) => Number(p.available_stock) > 0 && Number(p.available_stock) <= Number(p.low_stock_threshold)),
      expiringSoon: batches.filter((b) => b.remaining_qty > 0 && b.expiry_date && b.expiry_date > today && b.expiry_date <= in45Days),
      expired: batches.filter((b) => b.remaining_qty > 0 && b.expiry_date && b.expiry_date <= today),
    };

    res.json({ success: true, products, batches, movements, alerts });
  } catch (err) {
    next(err);
  }
}

async function adjustSellerInventory(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const parsed = inventoryAdjustSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: true, message: 'Invalid inventory update', details: parsed.error.issues });

    const d = parsed.data;
    if (d.mfgDate && d.expiryDate && d.expiryDate <= d.mfgDate) {
      return res.status(400).json({ error: true, message: 'Expiry date must be after manufacturing date' });
    }

    let balanceAfter = 0;
    await db.transaction(async (conn) => {
      const [rows] = await conn.query(`SELECT available_stock FROM agri_product_listings WHERE listing_id = ? AND seller_id = ?`, [d.listingId, sid]);
      if (rows.length === 0) {
        const err = new Error('Product not found for this seller');
        err.status = 404;
        throw err;
      }

      const currentStock = Number(rows[0].available_stock);
      balanceAfter = currentStock + Number(d.qtyDelta);
      if (balanceAfter < 0) {
        const err = new Error(`Stock cannot become negative (current: ${currentStock}, requested change: ${d.qtyDelta}).`);
        err.status = 400;
        throw err;
      }

      let targetBatchId = d.batchId || null;
      if (d.movementType === 'ADD_STOCK' && d.qtyDelta > 0 && !targetBatchId) {
        const [bIns] = await conn.execute(
          `INSERT INTO agri_product_batches (listing_id, seller_id, batch_number, mfg_date, expiry_date, initial_qty, remaining_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [d.listingId, sid, d.batchNumber || `BATCH-${Date.now()}`, d.mfgDate || null, d.expiryDate || null, d.qtyDelta, d.qtyDelta]
        );
        targetBatchId = bIns.insertId;
      } else if (targetBatchId) {
        const [bRows] = await conn.query(`SELECT remaining_qty FROM agri_product_batches WHERE batch_id = ? AND seller_id = ?`, [targetBatchId, sid]);
        if (bRows.length === 0) {
          const err = new Error('Batch not found');
          err.status = 404;
          throw err;
        }
        const nextBatchQty = Number(bRows[0].remaining_qty) + Number(d.qtyDelta);
        if (nextBatchQty < 0) {
          const err = new Error('Batch remaining quantity cannot become negative');
          err.status = 400;
          throw err;
        }
        await conn.execute(`UPDATE agri_product_batches SET remaining_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE batch_id = ?`, [nextBatchQty, targetBatchId]);
      }

      await conn.execute(
        `UPDATE agri_product_listings SET available_stock = ?, updated_at = CURRENT_TIMESTAMP WHERE listing_id = ? AND seller_id = ?`,
        [balanceAfter, d.listingId, sid]
      );
      await conn.execute(
        `INSERT INTO agri_product_inventory (listing_id, batch_id, seller_id, movement_type, qty_delta, balance_after, notes, created_by_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.listingId, targetBatchId, sid, d.movementType, d.qtyDelta, balanceAfter, d.notes || null, req.user.user_id]
      );
    });

    res.json({ success: true, listingId: d.listingId, availableStock: balanceAfter });
  } catch (err) {
    next(err);
  }
}

async function listSellerEnquiries(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const [enquiries] = await db.query(
      `SELECT e.*, l.product_name_en, l.product_name_te, l.pack_size, l.selling_price, l.available_stock,
              u.full_name AS farmer_name, u.mobile_number AS farmer_mobile,
              v.village_name_en, m.mandal_name_en, d.district_name_en
       FROM agri_farmer_enquiries e
       JOIN agri_product_listings l ON e.listing_id = l.listing_id
       JOIN usr_user_mst u ON e.farmer_user_id = u.user_id
       LEFT JOIN farmer_profile_t fp ON e.farmer_id = fp.farmer_id
       LEFT JOIN mst_village v ON fp.village_id = v.village_id
       LEFT JOIN mst_mandal m ON fp.mandal_id = m.mandal_id
       LEFT JOIN mst_district d ON fp.district_id = d.district_id
       WHERE e.seller_id = ?
       ORDER BY e.enquiry_id DESC`,
      [sid]
    );
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
}

async function updateSellerEnquiry(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const enquiryId = Number(req.params.id);
    const parsed = sellerEnquiryUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: true, message: 'Invalid enquiry response', details: parsed.error.issues });

    const d = parsed.data;
    const [enqRows] = await db.query(`SELECT * FROM agri_farmer_enquiries WHERE enquiry_id = ? AND seller_id = ?`, [enquiryId, sid]);
    if (enqRows.length === 0) return res.status(404).json({ error: true, message: 'Enquiry not found' });
    const enq = enqRows[0];

    let createdOrderId = null;
    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE agri_farmer_enquiries
         SET status = ?, seller_response_price = COALESCE(?, seller_response_price),
             seller_response_note = COALESCE(?, seller_response_note),
             availability_confirmed = COALESCE(?, availability_confirmed),
             updated_at = CURRENT_TIMESTAMP
         WHERE enquiry_id = ?`,
        [
          d.status,
          d.sellerResponsePrice ?? null,
          d.sellerResponseNote || null,
          d.availabilityConfirmed === undefined || d.availabilityConfirmed === null ? null : d.availabilityConfirmed ? 1 : 0,
          enquiryId,
        ]
      );

      if (d.convertToOrder || d.status === 'Converted') {
        const [prodRows] = await conn.query(`SELECT listing_id, selling_price, available_stock FROM agri_product_listings WHERE listing_id = ?`, [enq.listing_id]);
        const prod = prodRows[0];
        const qty = Number(enq.required_quantity);
        if (!prod || Number(prod.available_stock) < qty) {
          const err = new Error(`Insufficient stock to confirm order (available: ${prod?.available_stock || 0}, required: ${qty}).`);
          err.status = 400;
          throw err;
        }
        const unitPrice = Number(d.sellerResponsePrice || enq.expected_price || prod.selling_price);
        const totalAmount = Number((unitPrice * qty).toFixed(2));
        const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${enquiryId}`;

        const [oIns] = await conn.execute(
          `INSERT INTO agri_orders (order_number, farmer_user_id, farmer_id, seller_id, enquiry_id, total_amount, order_status, payment_mode)
           VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED', 'PAY_AT_SHOP')`,
          [orderNumber, enq.farmer_user_id, enq.farmer_id, sid, enquiryId, totalAmount]
        );
        createdOrderId = oIns.insertId;

        await conn.execute(
          `INSERT INTO agri_order_items (order_id, listing_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)`,
          [createdOrderId, prod.listing_id, qty, unitPrice, totalAmount]
        );

        const nextStock = Number(prod.available_stock) - qty;
        await conn.execute(`UPDATE agri_product_listings SET available_stock = ?, updated_at = CURRENT_TIMESTAMP WHERE listing_id = ?`, [nextStock, prod.listing_id]);
        await conn.execute(
          `INSERT INTO agri_product_inventory (listing_id, seller_id, movement_type, qty_delta, balance_after, notes, created_by_user_id)
           VALUES (?, ?, 'ORDER_RESERVED', ?, ?, ?, ?)`,
          [prod.listing_id, sid, -qty, nextStock, `Order ${orderNumber} converted from Enquiry #${enquiryId}`, req.user.user_id]
        );
      }
    });

    await createAndSendNotification({
      userId: enq.farmer_user_id,
      type: 'AGRI_STORE_ENQUIRY_UPDATE',
      titleEn: `Input Shop Responded (${d.status})`,
      titleTe: `వ్యవసాయ దుకాణం స్పందించింది (${d.status})`,
      bodyEn: d.sellerResponseNote || `Status updated to ${d.status}`,
      bodyTe: d.sellerResponseNote || `స్థితి: ${d.status}`,
      referenceType: 'AGRI_ENQUIRY',
      referenceId: enquiryId,
    });

    res.json({ success: true, status: d.status, orderId: createdOrderId });
  } catch (err) {
    next(err);
  }
}

async function listSellerOrders(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const [orders] = await db.query(
      `SELECT o.*, u.full_name AS farmer_name, u.mobile_number AS farmer_mobile
       FROM agri_orders o
       JOIN usr_user_mst u ON o.farmer_user_id = u.user_id
       WHERE o.seller_id = ? ORDER BY o.order_id DESC`,
      [sid]
    );
    const [items] = await db.query(
      `SELECT oi.*, l.product_name_en, l.pack_size FROM agri_order_items oi
       JOIN agri_product_listings l ON oi.listing_id = l.listing_id
       WHERE l.seller_id = ?`,
      [sid]
    );
    const map = new Map();
    for (const it of items) {
      const arr = map.get(it.order_id) || [];
      arr.push(it);
      map.set(it.order_id, arr);
    }
    res.json({ success: true, orders: orders.map((o) => ({ ...o, items: map.get(o.order_id) || [] })) });
  } catch (err) {
    next(err);
  }
}

async function updateSellerOrderStatus(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const orderId = Number(req.params.id);
    const { orderStatus } = req.body;
    if (!['CONFIRMED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'].includes(orderStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid orderStatus' });
    }
    await db.execute(`UPDATE agri_orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ? AND seller_id = ?`, [orderStatus, orderId, sid]);
    res.json({ success: true, orderStatus });
  } catch (err) {
    next(err);
  }
}

async function getSellerSalesReports(req, res, next) {
  try {
    const sid = req.user.seller_id;
    const [byCategory] = await db.query(
      `SELECT c.name_en AS categoryName, COUNT(oi.order_item_id) AS itemsSold, COALESCE(SUM(oi.line_total), 0) AS revenue
       FROM agri_order_items oi
       JOIN agri_orders o ON oi.order_id = o.order_id
       JOIN agri_product_listings l ON oi.listing_id = l.listing_id
       JOIN agri_product_category c ON l.category_id = c.category_id
       WHERE o.seller_id = ? AND o.order_status != 'CANCELLED'
       GROUP BY c.name_en`,
      [sid]
    );
    const [totals] = await db.query(
      `SELECT COUNT(*) AS totalOrders, COALESCE(SUM(total_amount), 0) AS totalRevenue FROM agri_orders WHERE seller_id = ? AND order_status != 'CANCELLED'`,
      [sid]
    );
    res.json({ success: true, totals: totals[0], byCategory });
  } catch (err) {
    next(err);
  }
}

async function getSellerNotifications(req, res, next) {
  try {
    const [notifications] = await db.query(
      `SELECT * FROM agri_seller_notifications WHERE user_id = ? ORDER BY seller_notif_id DESC LIMIT 40`,
      [req.user.user_id]
    );
    res.json({ success: true, notifications });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// FARMER-FACING AGRICULTURAL STORE (/api/agri-store/*)
// ============================================================================

async function getStoreCategories(_req, res, next) {
  try {
    const [categories] = await db.query(`SELECT * FROM agri_product_category WHERE is_active = 1 ORDER BY display_order`);
    const [masters] = await db.query(`SELECT * FROM agri_product_master WHERE is_active = 1 ORDER BY master_id`);
    res.json({ success: true, categories, masters });
  } catch (err) {
    next(err);
  }
}

async function listStoreProducts(req, res, next) {
  try {
    const { search, category, crop, brand, variety, minPrice, maxPrice, districtId, mandalId, availableOnly, sort = 'recent' } = req.query;

    let farmerLat = req.query.lat ? Number(req.query.lat) : null;
    let farmerLng = req.query.lng ? Number(req.query.lng) : null;
    if ((farmerLat === null || farmerLng === null) && req.user?.farmer_id) {
      const [fp] = await db.query(`SELECT latitude, longitude FROM farmer_profile_t WHERE farmer_id = ?`, [req.user.farmer_id]);
      farmerLat = fp[0]?.latitude || null;
      farmerLng = fp[0]?.longitude || null;
    }

    let sql = `
      SELECT l.*, c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te,
             s.business_name AS seller_name, s.owner_name, s.mobile_number AS seller_mobile,
             s.shop_address, s.latitude AS shop_lat, s.longitude AS shop_lng, s.approval_status AS seller_approval_status,
             d.district_name_en, d.district_name_te, m.mandal_name_en, m.mandal_name_te,
             (SELECT image_url FROM agri_product_images img WHERE img.listing_id = l.listing_id ORDER BY is_primary DESC, image_id ASC LIMIT 1) AS primary_image_url
      FROM agri_product_listings l
      JOIN agri_product_category c ON l.category_id = c.category_id
      JOIN agri_seller_master s ON l.seller_id = s.seller_id
      JOIN mst_district d ON s.district_id = d.district_id
      JOIN mst_mandal m ON s.mandal_id = m.mandal_id
      WHERE l.approval_status = 'APPROVED' AND l.is_active = 1 AND s.approval_status = 'APPROVED'
    `;
    const params = [];

    if (category) {
      sql += ` AND c.category_code = ?`;
      params.push(category);
    }
    if (districtId) {
      sql += ` AND s.district_id = ?`;
      params.push(Number(districtId));
    }
    if (mandalId) {
      sql += ` AND s.mandal_id = ?`;
      params.push(Number(mandalId));
    }
    if (crop) {
      sql += ` AND LOWER(COALESCE(l.crop_name, '')) LIKE ?`;
      params.push(`%${String(crop).toLowerCase()}%`);
    }
    if (brand) {
      sql += ` AND LOWER(l.brand) LIKE ?`;
      params.push(`%${String(brand).toLowerCase()}%`);
    }
    if (variety) {
      sql += ` AND LOWER(COALESCE(l.variety_name, '')) LIKE ?`;
      params.push(`%${String(variety).toLowerCase()}%`);
    }
    if (minPrice) {
      sql += ` AND l.selling_price >= ?`;
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      sql += ` AND l.selling_price <= ?`;
      params.push(Number(maxPrice));
    }
    if (availableOnly === 'true') {
      sql += ` AND l.available_stock > 0`;
    }
    if (search) {
      const q = `%${String(search).toLowerCase()}%`;
      sql += ` AND (LOWER(l.product_name_en) LIKE ? OR LOWER(COALESCE(l.product_name_te,'')) LIKE ? OR LOWER(l.brand) LIKE ? OR LOWER(COALESCE(l.crop_name,'')) LIKE ? OR LOWER(COALESCE(l.variety_name,'')) LIKE ? OR LOWER(s.business_name) LIKE ?)`;
      params.push(q, q, q, q, q, q);
    }

    const [rows] = await db.query(sql, params);
    const listingIds = rows.map((r) => r.listing_id);

    const imageMap = new Map();
    const batchMap = new Map();
    if (listingIds.length > 0) {
      const placeholders = listingIds.map(() => '?').join(',');
      const [imgRows] = await db.query(
        `SELECT listing_id, image_url, is_primary FROM agri_product_images
         WHERE listing_id IN (${placeholders}) ORDER BY is_primary DESC, display_order ASC, image_id ASC`,
        listingIds
      );
      for (const im of imgRows) {
        const list = imageMap.get(im.listing_id) || [];
        list.push(im.image_url);
        imageMap.set(im.listing_id, list);
      }
      const [batchRows] = await db.query(
        `SELECT listing_id, batch_number, mfg_date, expiry_date, remaining_qty
         FROM agri_product_batches
         WHERE listing_id IN (${placeholders}) AND is_active = 1
         ORDER BY batch_id DESC`,
        listingIds
      );
      for (const b of batchRows) {
        if (!batchMap.has(b.listing_id)) batchMap.set(b.listing_id, b);
      }
    }

    let enriched = rows.map((r) => {
      const latestBatch = batchMap.get(r.listing_id) || {};
      const imgs = imageMap.get(r.listing_id) || [];
      return {
        ...r,
        primary_image_url: r.primary_image_url || imgs[0] || '/crops/cat-commercial.svg',
        images: imgs,
        batch_number: latestBatch.batch_number || null,
        mfg_date: latestBatch.mfg_date || null,
        expiry_date: latestBatch.expiry_date || null,
        distanceKm: farmerLat !== null && farmerLng !== null ? haversineDistanceKm(farmerLat, farmerLng, r.shop_lat, r.shop_lng) : null,
      };
    });

    if (sort === 'price_asc') enriched.sort((a, b) => a.selling_price - b.selling_price);
    else if (sort === 'price_desc') enriched.sort((a, b) => b.selling_price - a.selling_price);
    else if (sort === 'nearest') enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    else enriched.sort((a, b) => b.listing_id - a.listing_id);

    res.json({ success: true, products: enriched });
  } catch (err) {
    next(err);
  }
}

async function getStoreProductDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT l.*, c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te,
              s.business_name AS seller_name, s.owner_name, s.mobile_number AS seller_mobile,
              s.shop_address, s.latitude AS shop_lat, s.longitude AS shop_lng, s.approval_status AS seller_approval_status,
              d.district_name_en, d.district_name_te, m.mandal_name_en, m.mandal_name_te
       FROM agri_product_listings l
       JOIN agri_product_category c ON l.category_id = c.category_id
       JOIN agri_seller_master s ON l.seller_id = s.seller_id
       JOIN mst_district d ON s.district_id = d.district_id
       JOIN mst_mandal m ON s.mandal_id = m.mandal_id
       WHERE l.listing_id = ? AND l.approval_status = 'APPROVED' AND s.approval_status = 'APPROVED'`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Product not found' });
    const [images] = await db.query(`SELECT * FROM agri_product_images WHERE listing_id = ? ORDER BY is_primary DESC, display_order`, [id]);
    const [batches] = await db.query(`SELECT batch_id, batch_number, mfg_date, expiry_date, remaining_qty FROM agri_product_batches WHERE listing_id = ? AND remaining_qty > 0`, [id]);
    const [reviews] = await db.query(
      `SELECT r.*, u.full_name AS farmer_name FROM agri_seller_reviews r JOIN usr_user_mst u ON r.farmer_user_id = u.user_id WHERE r.listing_id = ? ORDER BY r.review_id DESC LIMIT 10`,
      [id]
    );

    res.json({ success: true, product: rows[0], images, batches, reviews });
  } catch (err) {
    next(err);
  }
}

async function listNearbySellers(req, res, next) {
  try {
    const { districtId } = req.query;
    let farmerLat = req.query.lat ? Number(req.query.lat) : null;
    let farmerLng = req.query.lng ? Number(req.query.lng) : null;
    if ((farmerLat === null || farmerLng === null) && req.user?.farmer_id) {
      const [fp] = await db.query(`SELECT latitude, longitude FROM farmer_profile_t WHERE farmer_id = ?`, [req.user.farmer_id]);
      farmerLat = fp[0]?.latitude || null;
      farmerLng = fp[0]?.longitude || null;
    }

    let sql = `
      SELECT s.*, d.district_name_en, d.district_name_te, m.mandal_name_en, v.village_name_en,
             (SELECT COUNT(*) FROM agri_product_listings l WHERE l.seller_id = s.seller_id AND l.approval_status = 'APPROVED' AND l.is_active = 1) AS active_products_count
      FROM agri_seller_master s
      JOIN mst_district d ON s.district_id = d.district_id
      JOIN mst_mandal m ON s.mandal_id = m.mandal_id
      JOIN mst_village v ON s.village_id = v.village_id
      WHERE s.approval_status = 'APPROVED'
    `;
    const params = [];
    if (districtId) {
      sql += ` AND s.district_id = ?`;
      params.push(Number(districtId));
    }
    const [sellers] = await db.query(sql, params);
    const enriched = sellers
      .map((s) => ({
        ...s,
        distanceKm: farmerLat !== null && farmerLng !== null ? haversineDistanceKm(farmerLat, farmerLng, s.latitude, s.longitude) : null,
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

    res.json({ success: true, sellers: enriched });
  } catch (err) {
    next(err);
  }
}

async function createFarmerStoreEnquiry(req, res, next) {
  try {
    const parsed = storeEnquirySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: true, message: 'Invalid enquiry details', details: parsed.error.issues });

    const d = parsed.data;
    const [pRows] = await db.query(
      `SELECT l.listing_id, l.seller_id, l.product_name_en, s.user_id AS seller_user_id
       FROM agri_product_listings l
       JOIN agri_seller_master s ON l.seller_id = s.seller_id
       WHERE l.listing_id = ? AND l.approval_status = 'APPROVED' AND s.approval_status = 'APPROVED'`,
      [d.listingId]
    );
    if (pRows.length === 0) return res.status(404).json({ error: true, message: 'Store product unavailable' });

    const prod = pRows[0];
    const [ins] = await db.execute(
      `INSERT INTO agri_farmer_enquiries
       (farmer_user_id, farmer_id, seller_id, listing_id, required_quantity, expected_price, message_text, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'New')`,
      [req.user.user_id, req.user.farmer_id || null, prod.seller_id, d.listingId, d.requiredQuantity, d.expectedPrice ?? null, d.messageText || null]
    );

    await db.execute(
      `INSERT INTO agri_seller_notifications
       (seller_id, user_id, title_en, title_te, body_en, body_te, reference_type, reference_id)
       VALUES (?, ?, ?, ?, ?, ?, 'AGRI_ENQUIRY', ?)`,
      [
        prod.seller_id,
        prod.seller_user_id,
        `New Farmer Enquiry: ${prod.product_name_en}`,
        `కొత్త రైతు విచారణ: ${prod.product_name_en}`,
        `Qty requested: ${d.requiredQuantity}`,
        `కావలసిన పరిమాణం: ${d.requiredQuantity}`,
        ins.insertId,
      ]
    );

    await createAndSendNotification({
      userId: prod.seller_user_id,
      type: 'AGRI_SELLER_NEW_ENQUIRY',
      titleEn: `New Enquiry: ${prod.product_name_en}`,
      titleTe: `కొత్త విచారణ: ${prod.product_name_en}`,
      bodyEn: `Quantity: ${d.requiredQuantity}`,
      bodyTe: `పరిమాణం: ${d.requiredQuantity}`,
      referenceType: 'AGRI_ENQUIRY',
      referenceId: ins.insertId,
    });

    res.status(201).json({ success: true, enquiryId: ins.insertId, status: 'New' });
  } catch (err) {
    next(err);
  }
}

async function listFarmerStoreEnquiries(req, res, next) {
  try {
    const [enquiries] = await db.query(
      `SELECT e.*, l.product_name_en, l.product_name_te, l.pack_size, l.selling_price,
              s.business_name AS seller_name, s.mobile_number AS seller_mobile, s.shop_address
       FROM agri_farmer_enquiries e
       JOIN agri_product_listings l ON e.listing_id = l.listing_id
       JOIN agri_seller_master s ON e.seller_id = s.seller_id
       WHERE e.farmer_user_id = ?
       ORDER BY e.enquiry_id DESC`,
      [req.user.user_id]
    );
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// ADMIN AGRICULTURAL INPUT SELLER MANAGEMENT (/api/agri-seller/admin/*)
// ============================================================================

async function adminGetOverview(_req, res, next) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const in60Days = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);

    const [kpis] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM agri_seller_master) AS totalSellers,
        (SELECT COUNT(*) FROM agri_seller_master WHERE approval_status = 'PENDING') AS pendingSellers,
        (SELECT COUNT(*) FROM agri_seller_master WHERE approval_status = 'APPROVED') AS approvedSellers,
        (SELECT COUNT(*) FROM agri_product_listings) AS totalProducts,
        (SELECT COUNT(*) FROM agri_product_listings WHERE approval_status = 'PENDING') AS pendingProducts,
        (SELECT COUNT(*) FROM agri_farmer_enquiries) AS totalEnquiries,
        (SELECT COUNT(*) FROM agri_orders) AS totalOrders
    `);
    const [sellers] = await db.query(
      `SELECT s.*, d.district_name_en, m.mandal_name_en, v.village_name_en
       FROM agri_seller_master s
       JOIN mst_district d ON s.district_id = d.district_id
       JOIN mst_mandal m ON s.mandal_id = m.mandal_id
       JOIN mst_village v ON s.village_id = v.village_id
       ORDER BY s.seller_id DESC`
    );
    const [licences] = await db.query(
      `SELECT l.*, s.business_name FROM agri_seller_licences l
       JOIN agri_seller_master s ON l.seller_id = s.seller_id
       ORDER BY l.valid_until ASC`
    );
    const [products] = await db.query(
      `SELECT p.*, s.business_name, c.category_code, c.name_en AS category_name_en
       FROM agri_product_listings p
       JOIN agri_seller_master s ON p.seller_id = s.seller_id
       JOIN agri_product_category c ON p.category_id = c.category_id
       ORDER BY CASE WHEN p.approval_status = 'PENDING' THEN 0 ELSE 1 END, p.listing_id DESC`
    );
    const [categories] = await db.query(`SELECT * FROM agri_product_category ORDER BY display_order`);
    const [enquiries] = await db.query(
      `SELECT e.*, p.product_name_en, s.business_name, u.full_name AS farmer_name
       FROM agri_farmer_enquiries e
       JOIN agri_product_listings p ON e.listing_id = p.listing_id
       JOIN agri_seller_master s ON e.seller_id = s.seller_id
       JOIN usr_user_mst u ON e.farmer_user_id = u.user_id
       ORDER BY e.enquiry_id DESC LIMIT 50`
    );

    const expiringLicences = licences.filter((l) => l.valid_until <= in60Days || l.valid_until < today);

    res.json({
      success: true,
      kpis: kpis[0],
      sellers: sellers.map((s) => ({ ...s, licences: licences.filter((l) => l.seller_id === s.seller_id) })),
      expiringLicences,
      products,
      categories,
      enquiries,
    });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateSellerApproval(req, res, next) {
  try {
    const sellerId = Number(req.params.id);
    const { approvalStatus, approvalRemarks } = req.body;
    if (!['APPROVED', 'REJECTED', 'SUSPENDED', 'UNDER_REVIEW'].includes(approvalStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid approvalStatus' });
    }
    const [rows] = await db.query(`SELECT user_id, business_name FROM agri_seller_master WHERE seller_id = ?`, [sellerId]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Seller not found' });

    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE agri_seller_master
         SET approval_status = ?, approval_remarks = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE seller_id = ?`,
        [approvalStatus, approvalRemarks || null, req.user.user_id, sellerId]
      );
      const userVer = approvalStatus === 'APPROVED' ? 'VERIFIED' : approvalStatus === 'REJECTED' ? 'REJECTED' : 'UNDER_REVIEW';
      await conn.execute(`UPDATE usr_user_mst SET verification_status = ? WHERE user_id = ?`, [userVer, rows[0].user_id]);
    });

    await createAndSendNotification({
      userId: rows[0].user_id,
      type: 'SELLER_APPROVAL_UPDATED',
      titleEn: `Seller Account ${approvalStatus}`,
      titleTe: `విక్రేత ఖాతా స్థితి: ${approvalStatus}`,
      bodyEn: approvalRemarks || `Your shop ${rows[0].business_name} status is now ${approvalStatus}.`,
      bodyTe: approvalRemarks || `మీ దుకాణం స్థితి: ${approvalStatus}`,
      referenceType: 'AGRI_SELLER',
      referenceId: sellerId,
    });

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `SELLER_${approvalStatus}`,
      targetTable: 'agri_seller_master',
      targetId: sellerId,
      details: { approvalRemarks },
      ipAddress: req.ip,
    });

    res.json({ success: true, approvalStatus });
  } catch (err) {
    next(err);
  }
}

async function adminVerifyLicence(req, res, next) {
  try {
    const licenceId = Number(req.params.id);
    const { verificationStatus, reviewerNotes } = req.body;
    if (!['VERIFIED', 'REJECTED', 'EXPIRED'].includes(verificationStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid verificationStatus' });
    }
    await db.execute(
      `UPDATE agri_seller_licences
       SET verification_status = ?, reviewer_notes = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE licence_id = ?`,
      [verificationStatus, reviewerNotes || null, req.user.user_id, licenceId]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `LICENCE_${verificationStatus}`,
      targetTable: 'agri_seller_licences',
      targetId: licenceId,
      details: { reviewerNotes },
      ipAddress: req.ip,
    });
    res.json({ success: true, verificationStatus });
  } catch (err) {
    next(err);
  }
}

async function adminApproveProduct(req, res, next) {
  try {
    const listingId = Number(req.params.id);
    const { approvalStatus, approvalRemarks } = req.body;
    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(approvalStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid product approvalStatus' });
    }
    await db.execute(
      `UPDATE agri_product_listings
       SET approval_status = ?, approval_remarks = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE listing_id = ?`,
      [approvalStatus, approvalRemarks || null, req.user.user_id, listingId]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `STORE_PRODUCT_${approvalStatus}`,
      targetTable: 'agri_product_listings',
      targetId: listingId,
      details: { approvalRemarks },
      ipAddress: req.ip,
    });
    res.json({ success: true, approvalStatus });
  } catch (err) {
    next(err);
  }
}

async function adminCreateCategory(req, res, next) {
  try {
    const { categoryCode, nameEn, nameTe, descriptionEn } = req.body;
    if (!categoryCode || !nameEn) return res.status(400).json({ error: true, message: 'categoryCode and nameEn are required' });
    const [ins] = await db.execute(
      `INSERT INTO agri_product_category (category_code, name_en, name_te, description_en) VALUES (?, ?, ?, ?)`,
      [categoryCode.toUpperCase(), nameEn, nameTe || nameEn, descriptionEn || null]
    );
    res.status(201).json({ success: true, categoryId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  registerSeller,
  getSellerProfile,
  updateSellerProfile,
  addSellerLicence,
  getSellerDashboard,
  createSellerProduct,
  listSellerProducts,
  updateSellerProduct,
  deleteSellerProduct,
  getSellerInventory,
  adjustSellerInventory,
  listSellerEnquiries,
  updateSellerEnquiry,
  listSellerOrders,
  updateSellerOrderStatus,
  getSellerSalesReports,
  getSellerNotifications,
  getStoreCategories,
  listStoreProducts,
  getStoreProductDetail,
  listNearbySellers,
  createFarmerStoreEnquiry,
  listFarmerStoreEnquiries,
  adminGetOverview,
  adminUpdateSellerApproval,
  adminVerifyLicence,
  adminApproveProduct,
  adminCreateCategory,
};
