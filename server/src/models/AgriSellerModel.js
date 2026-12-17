const db = require('../config/db');

/**
 * Agricultural input seller, store catalog, inventory, and orders data model.
 */
const AgriSellerModel = {
  async findSellerByUserId(userId) {
    const [rows] = await db.query(`SELECT * FROM agri_seller_master WHERE user_id = ?`, [userId]);
    return rows[0] || null;
  },

  async findSellerById(sellerId) {
    const [rows] = await db.query(`SELECT * FROM agri_seller_master WHERE seller_id = ?`, [sellerId]);
    return rows[0] || null;
  },

  async listLicences(sellerId) {
    const [rows] = await db.query(`SELECT * FROM agri_seller_licences WHERE seller_id = ? ORDER BY licence_id DESC`, [
      sellerId,
    ]);
    return rows;
  },

  async listProductsBySeller(sellerId) {
    const [rows] = await db.query(
      `SELECT l.*, c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te
       FROM agri_product_listings l
       JOIN agri_product_category c ON l.category_id = c.category_id
       WHERE l.seller_id = ?
       ORDER BY l.listing_id DESC`,
      [sellerId]
    );
    return rows;
  },

  async findProductById(listingId) {
    const [rows] = await db.query(`SELECT * FROM agri_product_listings WHERE listing_id = ?`, [listingId]);
    return rows[0] || null;
  },

  async listOrdersBySeller(sellerId) {
    const [rows] = await db.query(`SELECT * FROM agri_orders WHERE seller_id = ? ORDER BY created_at DESC`, [sellerId]);
    return rows;
  },
};

module.exports = AgriSellerModel;
