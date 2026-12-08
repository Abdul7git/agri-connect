const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAdminAction } = require('../services/auditService');
const { createAndSendNotification } = require('../services/notificationService');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'));

router.get('/analytics', async (_req, res, next) => {
  try {
    const [kpis] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM usr_user_mst WHERE role = 'FARMER') AS totalFarmers,
        (SELECT COUNT(*) FROM usr_user_mst WHERE role = 'BUYER') AS totalBuyers,
        (SELECT COUNT(*) FROM usr_user_mst WHERE role = 'FARMER' AND verification_status = 'VERIFIED') AS verifiedFarmers,
        (SELECT COUNT(*) FROM farmer_product_listing_t WHERE listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')) AS activeListings,
        (SELECT COUNT(*) FROM farmer_product_listing_t WHERE listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND harvest_status = 'UPCOMING') AS upcomingHarvestListings,
        (SELECT COUNT(*) FROM farmer_product_listing_t WHERE listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND harvest_status IN ('READY_FOR_HARVEST', 'ALREADY_HARVESTED')) AS readyForSaleProducts,
        (SELECT COUNT(*) FROM buyer_requirement_t WHERE requirement_status = 'OPEN') AS buyerRequirements,
        (SELECT COUNT(*) FROM buyer_listing_enquiry_t) AS totalEnquiries,
        (SELECT COUNT(*) FROM buyer_contact_log_t) AS totalContactLogs,
        (SELECT COALESCE(SUM(views_count), 0) FROM farmer_product_listing_t) AS totalListingViews,
        (SELECT COUNT(*) FROM complaint_t WHERE complaint_status IN ('OPEN', 'IN_PROGRESS')) AS openComplaints
    `);

    const [districtRegistrations] = await db.query(`
      SELECT d.district_id, d.district_name_en, d.district_name_te,
             COUNT(DISTINCT fp.farmer_id) AS farmersCount,
             COUNT(DISTINCT bp.buyer_id) AS buyersCount,
             COUNT(DISTINCT l.listing_id) AS listingsCount
      FROM mst_district d
      LEFT JOIN farmer_profile_t fp ON fp.district_id = d.district_id
      LEFT JOIN buyer_profile_t bp ON bp.district_id = d.district_id
      LEFT JOIN farmer_product_listing_t l ON l.district_id = d.district_id AND l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
      GROUP BY d.district_id, d.district_name_en, d.district_name_te
      ORDER BY d.district_id
    `);

    const [productAvailability] = await db.query(`
      SELECT p.product_id, p.product_name_en, p.product_name_te,
             COUNT(l.listing_id) AS listingsCount,
             COALESCE(SUM(l.available_quantity * qu.kg_multiplier), 0) AS totalAvailableKg,
             COALESCE(MIN(l.expected_price), 0) AS minPrice,
             COALESCE(ROUND(AVG(l.expected_price), 2), 0) AS avgPrice,
             COALESCE(MAX(l.expected_price), 0) AS maxPrice
      FROM mst_products p
      LEFT JOIN farmer_product_listing_t l ON l.product_id = p.product_id AND l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
      LEFT JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
      GROUP BY p.product_id, p.product_name_en, p.product_name_te
      ORDER BY listingsCount DESC, p.product_name_en
    `);

    const [priceComparison] = await db.query(`
      SELECT p.product_name_en, d.district_name_en,
             ROUND(AVG(l.expected_price), 2) AS avgPrice,
             MIN(l.expected_price) AS minPrice,
             MAX(l.expected_price) AS maxPrice,
             pu.unit_name_en AS priceUnit,
             COUNT(l.listing_id) AS sampleCount
      FROM farmer_product_listing_t l
      JOIN mst_products p ON l.product_id = p.product_id
      JOIN mst_district d ON l.district_id = d.district_id
      JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
      WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
      GROUP BY p.product_name_en, d.district_name_en, pu.unit_name_en
      ORDER BY p.product_name_en, d.district_name_en
    `);

    res.json({
      success: true,
      kpis: kpis[0],
      districtRegistrations,
      productAvailability,
      priceComparison,
      userEngagement: {
        totalViews: Number(kpis[0]?.totalListingViews || 0),
        totalEnquiries: Number(kpis[0]?.totalEnquiries || 0),
        totalDirectContacts: Number(kpis[0]?.totalContactLogs || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const { role, status, districtId } = req.query;
    let sql = `
      SELECT u.user_id, u.mobile_number, u.full_name, u.role, u.preferred_language,
             u.verification_status, u.account_status, u.assigned_district_id, u.last_login_at, u.created_at,
             d.district_name_en, fp.farmer_category, bp.business_name, bp.buyer_category
      FROM usr_user_mst u
      LEFT JOIN mst_district d ON u.assigned_district_id = d.district_id
      LEFT JOIN farmer_profile_t fp ON fp.user_id = u.user_id
      LEFT JOIN buyer_profile_t bp ON bp.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (role) {
      sql += ` AND u.role = ?`;
      params.push(role);
    }
    if (status) {
      sql += ` AND u.account_status = ?`;
      params.push(status);
    }
    if (districtId) {
      sql += ` AND u.assigned_district_id = ?`;
      params.push(districtId);
    }
    sql += ` ORDER BY u.created_at DESC`;
    const [users] = await db.query(sql, params);
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(accountStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid accountStatus' });
    }
    await db.execute(`UPDATE usr_user_mst SET account_status = ? WHERE user_id = ?`, [accountStatus, req.params.id]);
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `USER_STATUS_${accountStatus}`,
      targetTable: 'usr_user_mst',
      targetId: Number(req.params.id),
      details: { accountStatus },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/verifications', async (req, res, next) => {
  try {
    const { type, status } = req.query;
    let sql = `
      SELECT uv.*, u.full_name, u.mobile_number, u.role, d.district_name_en,
             fc.full_name AS coordinator_name
      FROM user_verification_t uv
      JOIN usr_user_mst u ON uv.user_id = u.user_id
      LEFT JOIN mst_district d ON u.assigned_district_id = d.district_id
      LEFT JOIN usr_user_mst fc ON uv.assigned_coordinator_id = fc.user_id
      WHERE 1=1
    `;
    const params = [];
    if (type) {
      sql += ` AND uv.verification_type = ?`;
      params.push(type);
    }
    if (status) {
      sql += ` AND uv.verification_status = ?`;
      params.push(status);
    }
    sql += ` ORDER BY uv.created_at DESC`;
    const [verifications] = await db.query(sql, params);
    res.json({ success: true, verifications });
  } catch (err) {
    next(err);
  }
});

router.patch('/verifications/:id', async (req, res, next) => {
  try {
    const { verificationStatus, reviewerNotes, assignedCoordinatorId } = req.body;
    const [rows] = await db.query(`SELECT * FROM user_verification_t WHERE verification_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Verification record not found' });

    const nextStatus = verificationStatus || rows[0].verification_status;
    await db.execute(
      `UPDATE user_verification_t
       SET verification_status = ?, reviewer_notes = ?, assigned_coordinator_id = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
       WHERE verification_id = ?`,
      [
        nextStatus,
        reviewerNotes ?? rows[0].reviewer_notes,
        assignedCoordinatorId ?? rows[0].assigned_coordinator_id,
        req.user.user_id,
        req.params.id,
      ]
    );

    if (verificationStatus && ['VERIFIED', 'REJECTED', 'UNDER_REVIEW', 'PENDING'].includes(verificationStatus)) {
      await db.execute(`UPDATE usr_user_mst SET verification_status = ? WHERE user_id = ?`, [
        verificationStatus,
        rows[0].user_id,
      ]);
      if (verificationStatus === 'VERIFIED') {
        await db.execute(
          `UPDATE farmer_profile_t SET verified_by_coordinator_id = ?, verified_at = CURRENT_TIMESTAMP WHERE user_id = ?`,
          [req.user.user_id, rows[0].user_id]
        );
      }
      await createAndSendNotification({
        userId: rows[0].user_id,
        type: 'VERIFICATION_STATUS',
        titleEn: `Account Verification: ${verificationStatus}`,
        titleTe: `ఖాతా ధృవీకరణ స్థితి: ${verificationStatus}`,
        bodyEn: reviewerNotes || `Your AgriConnect verification status is now ${verificationStatus}.`,
        bodyTe: reviewerNotes || `మీ అగ్రీకనెక్ట్ ఖాతా ధృవీకరణ స్థితి ${verificationStatus} గా నవీకరించబడింది.`,
        referenceType: 'VERIFICATION',
        referenceId: Number(req.params.id),
      });
    }

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'VERIFICATION_REVIEW',
      targetTable: 'user_verification_t',
      targetId: Number(req.params.id),
      details: { verificationStatus: nextStatus, reviewerNotes },
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/listings', async (req, res, next) => {
  try {
    const { status } = req.query;
    let sql = `
      SELECT l.*, p.product_name_en, p.product_name_te, pv.variety_name_en,
             qu.unit_name_en, pu.unit_name_en AS price_unit_name_en,
             d.district_name_en, u.full_name AS farmer_name, u.mobile_number AS farmer_mobile
      FROM farmer_product_listing_t l
      JOIN mst_products p ON l.product_id = p.product_id
      LEFT JOIN mst_product_variety pv ON l.variety_id = pv.variety_id
      JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
      JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
      JOIN mst_district d ON l.district_id = d.district_id
      JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
      JOIN usr_user_mst u ON fp.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      sql += ` AND l.listing_status = ?`;
      params.push(status);
    }
    sql += ` ORDER BY l.created_at DESC`;
    const [listings] = await db.query(sql, params);
    res.json({ success: true, listings });
  } catch (err) {
    next(err);
  }
});

router.patch('/listings/:id/approval', async (req, res, next) => {
  try {
    const { listingStatus, approvalRemarks } = req.body;
    if (!['ACTIVE', 'REJECTED', 'INACTIVE'].includes(listingStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid listingStatus' });
    }
    await db.execute(
      `UPDATE farmer_product_listing_t
       SET listing_status = ?, approval_remarks = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP
       WHERE listing_id = ?`,
      [listingStatus, approvalRemarks || null, req.user.user_id, req.params.id]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `LISTING_${listingStatus}`,
      targetTable: 'farmer_product_listing_t',
      targetId: Number(req.params.id),
      details: { listingStatus, approvalRemarks },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/requirements', async (_req, res, next) => {
  try {
    const [requirements] = await db.query(`
      SELECT r.*, p.product_name_en, qu.unit_name_en, d.district_name_en, bp.business_name
      FROM buyer_requirement_t r
      JOIN mst_products p ON r.product_id = p.product_id
      JOIN mst_quantity_unit qu ON r.unit_id = qu.unit_id
      JOIN mst_district d ON r.delivery_district_id = d.district_id
      JOIN buyer_profile_t bp ON r.buyer_id = bp.buyer_id
      ORDER BY r.created_at DESC
    `);
    res.json({ success: true, requirements });
  } catch (err) {
    next(err);
  }
});

router.get('/enquiries', async (_req, res, next) => {
  try {
    const [enquiries] = await db.query(`
      SELECT e.*, p.product_name_en, qu.unit_name_en, bp.business_name, u.full_name AS farmer_name
      FROM buyer_listing_enquiry_t e
      JOIN farmer_product_listing_t l ON e.listing_id = l.listing_id
      JOIN mst_products p ON l.product_id = p.product_id
      JOIN mst_quantity_unit qu ON e.unit_id = qu.unit_id
      JOIN buyer_profile_t bp ON e.buyer_id = bp.buyer_id
      JOIN farmer_profile_t fp ON e.farmer_id = fp.farmer_id
      JOIN usr_user_mst u ON fp.user_id = u.user_id
      ORDER BY e.created_at DESC
    `);
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
});

router.get('/complaints', async (_req, res, next) => {
  try {
    const [complaints] = await db.query(`
      SELECT c.*, rep.full_name AS reporter_name, tgt.full_name AS reported_name
      FROM complaint_t c
      JOIN usr_user_mst rep ON c.reporter_user_id = rep.user_id
      LEFT JOIN usr_user_mst tgt ON c.reported_user_id = tgt.user_id
      ORDER BY c.created_at DESC
    `);
    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', async (req, res, next) => {
  try {
    const { complaintStatus, resolutionNotes } = req.body;
    await db.execute(
      `UPDATE complaint_t
       SET complaint_status = ?, resolution_notes = ?, resolved_by = ?, resolved_at = CURRENT_TIMESTAMP
       WHERE complaint_id = ?`,
      [complaintStatus, resolutionNotes || null, req.user.user_id, req.params.id]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `COMPLAINT_${complaintStatus}`,
      targetTable: 'complaint_t',
      targetId: Number(req.params.id),
      details: { complaintStatus, resolutionNotes },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/coordinators', async (_req, res, next) => {
  try {
    const [coordinators] = await db.query(`
      SELECT u.user_id, u.full_name, u.mobile_number, u.account_status, u.assigned_district_id, d.district_name_en,
             (SELECT COUNT(*) FROM user_verification_t uv WHERE uv.assigned_coordinator_id = u.user_id) AS assignedVerifications
      FROM usr_user_mst u
      LEFT JOIN mst_district d ON u.assigned_district_id = d.district_id
      WHERE u.role = 'FIELD_COORDINATOR'
      ORDER BY u.full_name
    `);
    res.json({ success: true, coordinators });
  } catch (err) {
    next(err);
  }
});

router.post('/coordinators', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { fullName, mobileNumber, districtId, password } = req.body;
    if (!fullName || !mobileNumber || !districtId) {
      return res.status(400).json({ error: true, message: 'fullName, mobileNumber, districtId required' });
    }
    const passHash = password ? await bcrypt.hash(password, 10) : null;
    const [resInsert] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, password_hash, preferred_language, verification_status, assigned_district_id)
       VALUES (?, ?, 'FIELD_COORDINATOR', ?, 'te', 'VERIFIED', ?)`,
      [mobileNumber, fullName, passHash, districtId]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_COORDINATOR',
      targetTable: 'usr_user_mst',
      targetId: resInsert.insertId,
      details: { fullName, mobileNumber, districtId },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, userId: resInsert.insertId });
  } catch (err) {
    next(err);
  }
});

// Master Data Management (Categories, Products, Locations)
router.post('/masters/categories', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { categoryCode, nameEn, nameTe, imageUrl = '/crops/cat-vegetables.svg', displayOrder = 10 } = req.body;
    const [r] = await db.execute(
      `INSERT INTO mst_product_category (category_code, category_name_en, category_name_te, image_url, display_order)
       VALUES (?, ?, ?, ?, ?)`,
      [categoryCode, nameEn, nameTe, imageUrl, displayOrder]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_CATEGORY',
      targetTable: 'mst_product_category',
      targetId: r.insertId,
      details: req.body,
    });
    res.status(201).json({ success: true, categoryId: r.insertId });
  } catch (err) {
    next(err);
  }
});

router.post('/masters/products', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { categoryId, productCode, nameEn, nameTe, voiceKeywordsTe = '', imageUrl = '/crops/prod-paddy.svg' } = req.body;
    const [r] = await db.execute(
      `INSERT INTO mst_products (category_id, product_code, product_name_en, product_name_te, voice_keywords_te, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [categoryId, productCode, nameEn, nameTe, voiceKeywordsTe, imageUrl]
    );
    res.status(201).json({ success: true, productId: r.insertId });
  } catch (err) {
    next(err);
  }
});

router.post('/masters/varieties', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { productId, varietyCode, nameEn, nameTe } = req.body;
    const [r] = await db.execute(
      `INSERT INTO mst_product_variety (product_id, variety_code, variety_name_en, variety_name_te)
       VALUES (?, ?, ?, ?)`,
      [productId, varietyCode, nameEn, nameTe]
    );
    res.status(201).json({ success: true, varietyId: r.insertId });
  } catch (err) {
    next(err);
  }
});

router.post('/masters/locations', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { type, parentId, code, nameEn, nameTe, lat = 16.3, lng = 80.4, pincode = '' } = req.body;
    if (type === 'MANDAL') {
      const [r] = await db.execute(
        `INSERT INTO mst_mandal (district_id, mandal_code, mandal_name_en, mandal_name_te, center_lat, center_lng)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [parentId, code, nameEn, nameTe, lat, lng]
      );
      return res.status(201).json({ success: true, id: r.insertId });
    }
    if (type === 'VILLAGE') {
      const [r] = await db.execute(
        `INSERT INTO mst_village (mandal_id, village_code, village_name_en, village_name_te, latitude, longitude, pincode)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [parentId, code, nameEn, nameTe, lat, lng, pincode]
      );
      return res.status(201).json({ success: true, id: r.insertId });
    }
    res.status(400).json({ error: true, message: 'type must be MANDAL or VILLAGE' });
  } catch (err) {
    next(err);
  }
});

router.get('/roles', requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const [permissions] = await db.query(`SELECT * FROM mst_role_permission ORDER BY role, resource_key`);
    res.json({ success: true, permissions });
  } catch (err) {
    next(err);
  }
});

router.put('/roles', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { permissionId, canView, canCreate, canEdit, canDelete, canApprove } = req.body;
    await db.execute(
      `UPDATE mst_role_permission
       SET can_view = ?, can_create = ?, can_edit = ?, can_delete = ?, can_approve = ?
       WHERE permission_id = ?`,
      [canView ? 1 : 0, canCreate ? 1 : 0, canEdit ? 1 : 0, canDelete ? 1 : 0, canApprove ? 1 : 0, permissionId]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'UPDATE_ROLE_PERMISSION',
      targetTable: 'mst_role_permission',
      targetId: permissionId,
      details: req.body,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const [logs] = await db.query(`
      SELECT l.*, u.full_name AS actor_name
      FROM admin_action_log_t l
      JOIN usr_user_mst u ON l.actor_user_id = u.user_id
      ORDER BY l.created_at DESC
      LIMIT 100
    `);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
});

router.get('/reports/export', async (_req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT l.listing_id, p.product_name_en, pv.variety_name_en,
             l.available_quantity, qu.unit_name_en, l.expected_price, pu.unit_name_en AS price_unit,
             l.harvest_status, l.expected_harvest_date, l.listing_status,
             d.district_name_en, m.mandal_name_en, v.village_name_en,
             u.full_name AS farmer_name, u.verification_status
      FROM farmer_product_listing_t l
      JOIN mst_products p ON l.product_id = p.product_id
      LEFT JOIN mst_product_variety pv ON l.variety_id = pv.variety_id
      JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
      JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
      JOIN mst_district d ON l.district_id = d.district_id
      JOIN mst_mandal m ON l.mandal_id = m.mandal_id
      JOIN mst_village v ON l.village_id = v.village_id
      JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
      JOIN usr_user_mst u ON fp.user_id = u.user_id
      ORDER BY l.created_at DESC
    `);
    res.json({ success: true, generatedAt: new Date().toISOString(), rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
