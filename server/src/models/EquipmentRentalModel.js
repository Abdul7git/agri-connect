const db = require('../config/db');

/**
 * Farm equipment rental categories, listings, media, bookings, reviews, and status logs data model.
 */
const EquipmentRentalModel = {
  async listCategories() {
    const [rows] = await db.query(`SELECT * FROM eq_rental_category WHERE is_active = 1 ORDER BY display_order`);
    return rows;
  },

  async findListingById(listingId) {
    const [rows] = await db.query(`SELECT * FROM eq_rental_listing WHERE rental_listing_id = ?`, [listingId]);
    return rows[0] || null;
  },

  async listByOwner(ownerUserId) {
    const [rows] = await db.query(
      `SELECT * FROM eq_rental_listing WHERE owner_user_id = ? ORDER BY rental_listing_id DESC`,
      [ownerUserId]
    );
    return rows;
  },

  async findBookingById(bookingId) {
    const [rows] = await db.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    return rows[0] || null;
  },

  async listReviews(listingId) {
    const [rows] = await db.query(
      `SELECT * FROM eq_rental_review WHERE rental_listing_id = ? ORDER BY created_at DESC`,
      [listingId]
    );
    return rows;
  },
};

module.exports = EquipmentRentalModel;
