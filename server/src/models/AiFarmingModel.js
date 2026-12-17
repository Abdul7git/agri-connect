const db = require('../config/db');

/**
 * AI Digital Farming Assistant knowledge base, reports, chat history, and expert consultations data model.
 */
const AiFarmingModel = {
  async listDiseases(productId = null) {
    const sql = productId
      ? `SELECT * FROM crop_disease_master WHERE product_id = ? ORDER BY name_en`
      : `SELECT * FROM crop_disease_master ORDER BY name_en`;
    const [rows] = await db.query(sql, productId ? [productId] : []);
    return rows;
  },

  async listPests(productId = null) {
    const sql = productId
      ? `SELECT * FROM crop_pest_master WHERE product_id = ? ORDER BY name_en`
      : `SELECT * FROM crop_pest_master ORDER BY name_en`;
    const [rows] = await db.query(sql, productId ? [productId] : []);
    return rows;
  },

  async listNutrientDeficiencies() {
    const [rows] = await db.query(`SELECT * FROM crop_nutrient_deficiency_master ORDER BY nutrient_code`);
    return rows;
  },

  async listUserChatHistory(userId, limit = 30) {
    const [rows] = await db.query(
      `SELECT * FROM ai_chat_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [userId, limit]
    );
    return rows;
  },

  async listExpertConsultations(status = null) {
    const sql = status
      ? `SELECT * FROM expert_consultation_requests WHERE status = ? ORDER BY created_at DESC`
      : `SELECT * FROM expert_consultation_requests ORDER BY created_at DESC`;
    const [rows] = await db.query(sql, status ? [status] : []);
    return rows;
  },
};

module.exports = AiFarmingModel;
