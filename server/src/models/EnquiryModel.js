const db = require('../config/db');

/**
 * Farmer-buyer listing enquiry data model (buyer_listing_enquiry_t).
 */
const EnquiryModel = {
  async findListingForEnquiry(listingId, unitId) {
    const [rows] = await db.query(
      `SELECT l.listing_id, l.farmer_id, fp.user_id AS farmer_user_id,
              p.product_name_en, p.product_name_te, qu.unit_name_en, qu.unit_name_te
       FROM farmer_product_listing_t l
       JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON qu.unit_id = ?
       WHERE l.listing_id = ?`,
      [unitId, listingId]
    );
    return rows[0] || null;
  },

  async createEnquiry({ listingId, buyerId, farmerId, requestedQuantity, unitId, offeredPrice, messageText, preferredContactMode }) {
    const [enqRes] = await db.execute(
      `INSERT INTO buyer_listing_enquiry_t
       (listing_id, buyer_id, farmer_id, requested_quantity, unit_id, offered_price, message_text, preferred_contact_mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [listingId, buyerId, farmerId, requestedQuantity, unitId, offeredPrice ?? null, messageText || null, preferredContactMode]
    );

    await db.execute(
      `UPDATE farmer_product_listing_t SET enquiries_count = enquiries_count + 1 WHERE listing_id = ?`,
      [listingId]
    );
    return enqRes.insertId;
  },

  async listForFarmer(farmerId) {
    const [enquiries] = await db.query(
      `SELECT e.*,
              l.expected_price, l.available_quantity,
              p.product_name_en, p.product_name_te, p.image_url AS product_image,
              qu.unit_name_en, qu.unit_name_te,
              bp.business_name, bp.buyer_category, bp.whatsapp_number AS buyer_whatsapp,
              u.full_name AS buyer_name, u.mobile_number AS buyer_mobile,
              d.district_name_en, d.district_name_te
       FROM buyer_listing_enquiry_t e
       JOIN farmer_product_listing_t l ON e.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON e.unit_id = qu.unit_id
       JOIN buyer_profile_t bp ON e.buyer_id = bp.buyer_id
       JOIN usr_user_mst u ON bp.user_id = u.user_id
       JOIN mst_district d ON bp.district_id = d.district_id
       WHERE e.farmer_id = ?
       ORDER BY e.created_at DESC`,
      [farmerId]
    );
    return enquiries;
  },

  async listForBuyer(buyerId) {
    const [enquiries] = await db.query(
      `SELECT e.*,
              l.expected_price, l.available_quantity, l.listing_status,
              p.product_name_en, p.product_name_te, p.image_url AS product_image,
              qu.unit_name_en, qu.unit_name_te,
              u.full_name AS farmer_name, u.mobile_number AS farmer_mobile,
              fp.whatsapp_number AS farmer_whatsapp,
              uc.share_phone_with_buyers, uc.share_whatsapp_with_buyers,
              d.district_name_en, d.district_name_te
       FROM buyer_listing_enquiry_t e
       JOIN farmer_product_listing_t l ON e.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON e.unit_id = qu.unit_id
       JOIN farmer_profile_t fp ON e.farmer_id = fp.farmer_id
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       LEFT JOIN user_consent_t uc ON uc.user_id = u.user_id
       JOIN mst_district d ON fp.district_id = d.district_id
       WHERE e.buyer_id = ?
       ORDER BY e.created_at DESC`,
      [buyerId]
    );
    return enquiries;
  },

  async findById(enquiryId) {
    const [rows] = await db.query(`SELECT * FROM buyer_listing_enquiry_t WHERE enquiry_id = ?`, [enquiryId]);
    return rows[0] || null;
  },

  async updateStatus(enquiryId, status, responseNote) {
    await db.execute(
      `UPDATE buyer_listing_enquiry_t SET enquiry_status = ?, farmer_response_note = ? WHERE enquiry_id = ?`,
      [status, responseNote, enquiryId]
    );
  },
};

module.exports = EnquiryModel;
