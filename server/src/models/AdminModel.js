const db = require('../config/db');

/**
 * Admin analytics, moderation, master CRUD, RBAC permissions, and audit log data model.
 */
const AdminModel = {
  async getAnalytics() {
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

    return {
      kpis: kpis[0],
      districtRegistrations,
      productAvailability,
      priceComparison,
      userEngagement: {
        totalViews: Number(kpis[0]?.totalListingViews || 0),
        totalEnquiries: Number(kpis[0]?.totalEnquiries || 0),
        totalDirectContacts: Number(kpis[0]?.totalContactLogs || 0),
      },
    };
  },

  async listUsers({ role, status, districtId } = {}) {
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
    return users;
  },

  async updateUserStatus(userId, accountStatus) {
    await db.execute(`UPDATE usr_user_mst SET account_status = ? WHERE user_id = ?`, [accountStatus, userId]);
  },

  async listVerifications({ type, status } = {}) {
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
    return verifications;
  },

  async findVerificationById(verificationId) {
    const [rows] = await db.query(`SELECT * FROM user_verification_t WHERE verification_id = ?`, [verificationId]);
    return rows[0] || null;
  },

  async updateVerification(verificationId, existing, { verificationStatus, reviewerNotes, assignedCoordinatorId, reviewerUserId }) {
    const nextStatus = verificationStatus || existing.verification_status;
    await db.execute(
      `UPDATE user_verification_t
       SET verification_status = ?, reviewer_notes = ?, assigned_coordinator_id = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
       WHERE verification_id = ?`,
      [
        nextStatus,
        reviewerNotes ?? existing.reviewer_notes,
        assignedCoordinatorId ?? existing.assigned_coordinator_id,
        reviewerUserId,
        verificationId,
      ]
    );

    if (verificationStatus && ['VERIFIED', 'REJECTED', 'UNDER_REVIEW', 'PENDING'].includes(verificationStatus)) {
      await db.execute(`UPDATE usr_user_mst SET verification_status = ? WHERE user_id = ?`, [
        verificationStatus,
        existing.user_id,
      ]);
      if (verificationStatus === 'VERIFIED') {
        await db.execute(
          `UPDATE farmer_profile_t SET verified_by_coordinator_id = ?, verified_at = CURRENT_TIMESTAMP WHERE user_id = ?`,
          [reviewerUserId, existing.user_id]
        );
      }
    }
    return nextStatus;
  },

  async listListings({ status } = {}) {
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
    return listings;
  },

  async updateListingApproval(listingId, { listingStatus, approvalRemarks, approvedBy }) {
    await db.execute(
      `UPDATE farmer_product_listing_t
       SET listing_status = ?, approval_remarks = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP
       WHERE listing_id = ?`,
      [listingStatus, approvalRemarks || null, approvedBy, listingId]
    );
  },

  async listRequirements() {
    const [requirements] = await db.query(`
      SELECT r.*, p.product_name_en, qu.unit_name_en, d.district_name_en, bp.business_name
      FROM buyer_requirement_t r
      JOIN mst_products p ON r.product_id = p.product_id
      JOIN mst_quantity_unit qu ON r.unit_id = qu.unit_id
      JOIN mst_district d ON r.delivery_district_id = d.district_id
      JOIN buyer_profile_t bp ON r.buyer_id = bp.buyer_id
      ORDER BY r.created_at DESC
    `);
    return requirements;
  },

  async listEnquiries() {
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
    return enquiries;
  },

  async listComplaints() {
    const [complaints] = await db.query(`
      SELECT c.*, rep.full_name AS reporter_name, tgt.full_name AS reported_name
      FROM complaint_t c
      JOIN usr_user_mst rep ON c.reporter_user_id = rep.user_id
      LEFT JOIN usr_user_mst tgt ON c.reported_user_id = tgt.user_id
      ORDER BY c.created_at DESC
    `);
    return complaints;
  },

  async resolveComplaint(complaintId, { complaintStatus, resolutionNotes, resolvedBy }) {
    await db.execute(
      `UPDATE complaint_t
       SET complaint_status = ?, resolution_notes = ?, resolved_by = ?, resolved_at = CURRENT_TIMESTAMP
       WHERE complaint_id = ?`,
      [complaintStatus, resolutionNotes || null, resolvedBy, complaintId]
    );
  },

  async listCoordinators() {
    const [coordinators] = await db.query(`
      SELECT u.user_id, u.full_name, u.mobile_number, u.account_status, u.assigned_district_id, d.district_name_en,
             (SELECT COUNT(*) FROM user_verification_t uv WHERE uv.assigned_coordinator_id = u.user_id) AS assignedVerifications
      FROM usr_user_mst u
      LEFT JOIN mst_district d ON u.assigned_district_id = d.district_id
      WHERE u.role = 'FIELD_COORDINATOR'
      ORDER BY u.full_name
    `);
    return coordinators;
  },

  async createCoordinator({ mobileNumber, fullName, passHash, districtId }) {
    const [resInsert] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, password_hash, preferred_language, verification_status, assigned_district_id)
       VALUES (?, ?, 'FIELD_COORDINATOR', ?, 'te', 'VERIFIED', ?)`,
      [mobileNumber, fullName, passHash, districtId]
    );
    return resInsert.insertId;
  },

  async createCategory({ categoryCode, nameEn, nameTe, imageUrl, displayOrder }) {
    const [r] = await db.execute(
      `INSERT INTO mst_product_category (category_code, category_name_en, category_name_te, image_url, display_order)
       VALUES (?, ?, ?, ?, ?)`,
      [categoryCode, nameEn, nameTe, imageUrl, displayOrder]
    );
    return r.insertId;
  },

  async createProduct({ categoryId, productCode, nameEn, nameTe, voiceKeywordsTe, imageUrl }) {
    const [r] = await db.execute(
      `INSERT INTO mst_products (category_id, product_code, product_name_en, product_name_te, voice_keywords_te, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [categoryId, productCode, nameEn, nameTe, voiceKeywordsTe, imageUrl]
    );
    return r.insertId;
  },

  async createVariety({ productId, varietyCode, nameEn, nameTe }) {
    const [r] = await db.execute(
      `INSERT INTO mst_product_variety (product_id, variety_code, variety_name_en, variety_name_te)
       VALUES (?, ?, ?, ?)`,
      [productId, varietyCode, nameEn, nameTe]
    );
    return r.insertId;
  },

  async createMandal({ parentId, code, nameEn, nameTe, lat, lng }) {
    const [r] = await db.execute(
      `INSERT INTO mst_mandal (district_id, mandal_code, mandal_name_en, mandal_name_te, center_lat, center_lng)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [parentId, code, nameEn, nameTe, lat, lng]
    );
    return r.insertId;
  },

  async createVillage({ parentId, code, nameEn, nameTe, lat, lng, pincode }) {
    const [r] = await db.execute(
      `INSERT INTO mst_village (mandal_id, village_code, village_name_en, village_name_te, latitude, longitude, pincode)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [parentId, code, nameEn, nameTe, lat, lng, pincode]
    );
    return r.insertId;
  },

  async listRolePermissions() {
    const [permissions] = await db.query(`SELECT * FROM mst_role_permission ORDER BY role, resource_key`);
    return permissions;
  },

  async updateRolePermission({ permissionId, canView, canCreate, canEdit, canDelete, canApprove }) {
    await db.execute(
      `UPDATE mst_role_permission
       SET can_view = ?, can_create = ?, can_edit = ?, can_delete = ?, can_approve = ?
       WHERE permission_id = ?`,
      [canView ? 1 : 0, canCreate ? 1 : 0, canEdit ? 1 : 0, canDelete ? 1 : 0, canApprove ? 1 : 0, permissionId]
    );
  },

  async listAuditLogs(limit = 100) {
    const [logs] = await db.query(
      `SELECT l.*, u.full_name AS actor_name
       FROM admin_action_log_t l
       JOIN usr_user_mst u ON l.actor_user_id = u.user_id
       ORDER BY l.created_at DESC
       LIMIT ?`,
      [limit]
    );
    return logs;
  },

  async exportListingsReport() {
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
    return rows;
  },
};

module.exports = AdminModel;
