const db = require('../config/db');
const { haversineDistanceKm } = require('../utils/geo');

/**
 * Buyer profile, favourites, contact logs, and complaints data model.
 */
const BuyerModel = {
  async findByBuyerId(buyerId) {
    const [rows] = await db.query(`SELECT * FROM buyer_profile_t WHERE buyer_id = ?`, [buyerId]);
    return rows[0] || null;
  },

  async getDashboardStats(buyerId, userId) {
    const buyer = await this.findByBuyerId(buyerId);
    const [activeListings] = await db.query(
      `SELECT l.listing_id, l.harvest_status, l.latitude, l.longitude, l.farmer_id
       FROM farmer_product_listing_t l
       WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND l.available_quantity > 0`
    );

    const nearbyFarmersSet = new Set();
    let upcomingHarvests = 0;
    for (const l of activeListings) {
      if (l.harvest_status === 'UPCOMING') upcomingHarvests += 1;
      const d = haversineDistanceKm(buyer.latitude, buyer.longitude, l.latitude, l.longitude);
      if (d === null || d <= 100) nearbyFarmersSet.add(l.farmer_id);
    }

    const [reqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_requirement_t WHERE buyer_id = ? AND requirement_status = 'OPEN'`,
      [buyerId]
    );
    const [favRows] = await db.query(`SELECT COUNT(*) AS cnt FROM buyer_favourite_t WHERE buyer_id = ?`, [buyerId]);
    const [enqRows] = await db.query(`SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE buyer_id = ?`, [buyerId]);
    const [notifRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM notification_t WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    return {
      nearbyFarmersCount: nearbyFarmersSet.size,
      upcomingHarvestsCount: upcomingHarvests,
      openRequirementsCount: Number(reqRows[0]?.cnt || 0),
      savedCount: Number(favRows[0]?.cnt || 0),
      enquiriesCount: Number(enqRows[0]?.cnt || 0),
      unreadNotifications: Number(notifRows[0]?.cnt || 0),
    };
  },

  async getFavourites(buyerId) {
    const [rows] = await db.query(
      `SELECT bf.favourite_id, bf.created_at AS saved_at,
              l.listing_id, l.expected_price, l.available_quantity, l.harvest_status, l.expected_harvest_date, l.listing_status,
              p.product_name_en, p.product_name_te, p.image_url AS default_product_image,
              qu.unit_name_en, qu.unit_name_te,
              pu.unit_name_en AS price_unit_name_en,
              fp.farmer_id, u.full_name AS farmer_name, u.verification_status AS farmer_verification_status,
              d.district_name_en, d.district_name_te, m.mandal_name_en, v.village_name_en,
              (SELECT file_url FROM farmer_listing_media_t fm WHERE fm.listing_id = l.listing_id ORDER BY fm.is_primary DESC LIMIT 1) AS primary_image_url
       FROM buyer_favourite_t bf
       JOIN farmer_product_listing_t l ON bf.listing_id = l.listing_id
       JOIN mst_products p ON l.product_id = p.product_id
       JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
       JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
       JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       JOIN mst_district d ON l.district_id = d.district_id
       JOIN mst_mandal m ON l.mandal_id = m.mandal_id
       JOIN mst_village v ON l.village_id = v.village_id
       WHERE bf.buyer_id = ?
       ORDER BY bf.created_at DESC`,
      [buyerId]
    );
    return rows.map((r) => ({ ...r, primary_image_url: r.primary_image_url || r.default_product_image }));
  },

  async addFavourite(buyerId, listingId, farmerId = null) {
    const [existing] = await db.query(
      `SELECT favourite_id FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`,
      [buyerId, listingId]
    );
    if (existing.length === 0) {
      let resolvedFarmerId = farmerId;
      if (!resolvedFarmerId) {
        const [lRows] = await db.query(`SELECT farmer_id FROM farmer_product_listing_t WHERE listing_id = ?`, [listingId]);
        resolvedFarmerId = lRows[0]?.farmer_id || null;
      }
      await db.execute(
        `INSERT INTO buyer_favourite_t (buyer_id, listing_id, farmer_id) VALUES (?, ?, ?)`,
        [buyerId, listingId, resolvedFarmerId]
      );
    }
  },

  async removeFavourite(buyerId, listingId) {
    await db.execute(`DELETE FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`, [buyerId, listingId]);
  },

  async logContact({ buyerId, farmerId, listingId, enquiryId, channel }) {
    await db.execute(
      `INSERT INTO buyer_contact_log_t (buyer_id, farmer_id, listing_id, enquiry_id, contact_channel, initiated_by)
       VALUES (?, ?, ?, ?, ?, 'BUYER')`,
      [buyerId, farmerId, listingId || null, enquiryId || null, channel]
    );
  },

  async createComplaint({ reporterUserId, reportedUserId, listingId, category, description }) {
    let targetUserId = reportedUserId || null;
    if (!targetUserId && listingId) {
      const [lRows] = await db.query(
        `SELECT fp.user_id FROM farmer_product_listing_t l JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id WHERE l.listing_id = ?`,
        [listingId]
      );
      targetUserId = lRows[0]?.user_id || null;
    }

    const [result] = await db.execute(
      `INSERT INTO complaint_t (reporter_user_id, reported_user_id, listing_id, category, description)
       VALUES (?, ?, ?, ?, ?)`,
      [reporterUserId, targetUserId, listingId || null, category, description]
    );
    return result.insertId;
  },

  async upsertProfileTransaction({ userId, mobileNumber, data, dbLang, lat, lng }) {
    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE usr_user_mst
         SET full_name = ?, role = 'BUYER', preferred_language = ?, assigned_district_id = ?
         WHERE user_id = ?`,
        [data.fullName, dbLang, data.districtId, userId]
      );

      const [existingBuyer] = await conn.query(`SELECT buyer_id FROM buyer_profile_t WHERE user_id = ?`, [userId]);
      if (existingBuyer.length > 0) {
        await conn.execute(
          `UPDATE buyer_profile_t
           SET business_name = ?, buyer_category = ?, gst_or_license_no = ?, district_id = ?, mandal_id = ?,
               address_line = ?, latitude = ?, longitude = ?, whatsapp_number = ?, preferred_product_ids = ?, profile_completed = 1
           WHERE buyer_id = ?`,
          [
            data.businessName,
            data.buyerCategory,
            data.gstOrLicenseNo || null,
            data.districtId,
            data.mandalId || null,
            data.addressLine,
            lat,
            lng,
            data.whatsappNumber || mobileNumber,
            JSON.stringify(data.preferredProductIds || []),
            existingBuyer[0].buyer_id,
          ]
        );
      } else {
        await conn.execute(
          `INSERT INTO buyer_profile_t
           (user_id, business_name, buyer_category, gst_or_license_no, district_id, mandal_id, address_line, latitude, longitude, whatsapp_number, preferred_product_ids, profile_completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId,
            data.businessName,
            data.buyerCategory,
            data.gstOrLicenseNo || null,
            data.districtId,
            data.mandalId || null,
            data.addressLine,
            lat,
            lng,
            data.whatsappNumber || mobileNumber,
            JSON.stringify(data.preferredProductIds || []),
          ]
        );

        const [fcRows] = await conn.query(
          `SELECT user_id FROM usr_user_mst WHERE role = 'FIELD_COORDINATOR' AND assigned_district_id = ? LIMIT 1`,
          [data.districtId]
        );
        await conn.execute(
          `INSERT INTO user_verification_t (user_id, verification_type, assigned_coordinator_id, verification_status)
           VALUES (?, 'BUYER_BUSINESS', ?, 'PENDING')`,
          [userId, fcRows[0]?.user_id || null]
        );
      }
    });
  },
};

module.exports = BuyerModel;
