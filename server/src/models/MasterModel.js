const db = require('../config/db');

/**
 * Master location & agricultural catalog data model (mst_* tables).
 */
const MasterModel = {
  async getDistricts() {
    const [rows] = await db.query(`SELECT * FROM mst_district WHERE is_active = 1 ORDER BY district_name_en`);
    return rows;
  },

  async getDistrictCoords(districtId) {
    const [rows] = await db.query(`SELECT center_lat, center_lng FROM mst_district WHERE district_id = ?`, [districtId]);
    return rows[0] || null;
  },

  async getMandals(districtId = null) {
    const sql = districtId
      ? `SELECT * FROM mst_mandal WHERE is_active = 1 AND district_id = ? ORDER BY mandal_name_en`
      : `SELECT * FROM mst_mandal WHERE is_active = 1 ORDER BY mandal_name_en`;
    const [rows] = await db.query(sql, districtId ? [districtId] : []);
    return rows;
  },

  async getVillages(mandalId = null) {
    const sql = mandalId
      ? `SELECT * FROM mst_village WHERE is_active = 1 AND mandal_id = ? ORDER BY village_name_en`
      : `SELECT * FROM mst_village WHERE is_active = 1 ORDER BY village_name_en`;
    const [rows] = await db.query(sql, mandalId ? [mandalId] : []);
    return rows;
  },

  async getVillageCoords(villageId) {
    const [rows] = await db.query(`SELECT latitude, longitude FROM mst_village WHERE village_id = ?`, [villageId]);
    return rows[0] || null;
  },

  async getCategories() {
    const [rows] = await db.query(`SELECT * FROM mst_product_category WHERE is_active = 1 ORDER BY display_order`);
    return rows;
  },

  async getProducts({ categoryId, productId, q } = {}) {
    let sql = `SELECT * FROM mst_products WHERE is_active = 1`;
    const params = [];
    if (productId) {
      sql += ` AND product_id = ?`;
      params.push(productId);
    }
    if (categoryId) {
      sql += ` AND category_id = ?`;
      params.push(categoryId);
    }
    if (q) {
      sql += ` AND (LOWER(product_name_en) LIKE ? OR product_name_te LIKE ? OR LOWER(COALESCE(voice_keywords_te, '')) LIKE ?)`;
      const term = `%${String(q).toLowerCase()}%`;
      params.push(term, `%${q}%`, term);
    }
    sql += ` ORDER BY product_name_en`;
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async getVarieties(productId = null) {
    const sql = productId
      ? `SELECT * FROM mst_product_variety WHERE is_active = 1 AND product_id = ? ORDER BY variety_name_en`
      : `SELECT * FROM mst_product_variety WHERE is_active = 1 ORDER BY variety_name_en`;
    const [rows] = await db.query(sql, productId ? [productId] : []);
    return rows;
  },

  async getUnits() {
    const [rows] = await db.query(`SELECT * FROM mst_quantity_unit WHERE is_active = 1 ORDER BY unit_id`);
    return rows;
  },

  async getGrades() {
    const [rows] = await db.query(`SELECT * FROM mst_quality_grade WHERE is_active = 1 ORDER BY grade_rank, grade_id`);
    return rows;
  },

  async getActiveListingPriceStats() {
    const [rows] = await db.query(`
      SELECT product_id,
             MIN(expected_price) AS live_min,
             ROUND(AVG(expected_price), 0) AS live_avg,
             MAX(expected_price) AS live_max,
             COUNT(*) AS sample_count
      FROM farmer_product_listing_t
      WHERE listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
      GROUP BY product_id
    `);
    return rows;
  },
};

module.exports = MasterModel;
