const db = require('../config/db');

/**
 * Buyer purchase requirement data model (buyer_requirement_t).
 */
const RequirementModel = {
  async list({ mineBuyerId = null, productId = null, districtId = null } = {}) {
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
    if (mineBuyerId) {
      sql += ` AND r.buyer_id = ?`;
      params.push(mineBuyerId);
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
    return requirements;
  },

  async create(buyerId, data, lat, lng) {
    const [resInsert] = await db.execute(
      `INSERT INTO buyer_requirement_t
       (buyer_id, category_id, product_id, variety_id, required_quantity, unit_id,
        min_price, max_price, price_unit_id, preferred_grade_id, required_by_date,
        delivery_district_id, delivery_location_text, delivery_lat, delivery_lng, max_distance_km, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        buyerId,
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
    return resInsert.insertId;
  },

  async findById(requirementId) {
    const [rows] = await db.query(`SELECT * FROM buyer_requirement_t WHERE requirement_id = ?`, [requirementId]);
    return rows[0] || null;
  },

  async update(requirementId, existing, { requirementStatus, maxPrice, requiredQuantity, requiredByDate, notes }) {
    await db.execute(
      `UPDATE buyer_requirement_t
       SET requirement_status = ?, max_price = ?, required_quantity = ?, required_by_date = ?, notes = ?
       WHERE requirement_id = ?`,
      [
        requirementStatus || existing.requirement_status,
        maxPrice ?? existing.max_price,
        requiredQuantity ?? existing.required_quantity,
        requiredByDate || existing.required_by_date,
        notes !== undefined ? notes : existing.notes,
        requirementId,
      ]
    );
  },
};

module.exports = RequirementModel;
