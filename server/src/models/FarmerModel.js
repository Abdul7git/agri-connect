const db = require('../config/db');

/**
 * Farmer profile, farm plots, and KYC verification data model.
 */
const FarmerModel = {
  async findByFarmerId(farmerId) {
    const [rows] = await db.query(`SELECT * FROM farmer_profile_t WHERE farmer_id = ?`, [farmerId]);
    return rows[0] || null;
  },

  async findContactWithConsent(farmerId) {
    const [rows] = await db.query(
      `SELECT fp.farmer_id, fp.whatsapp_number, u.user_id, u.mobile_number, u.full_name,
              uc.share_phone_with_buyers, uc.share_whatsapp_with_buyers
       FROM farmer_profile_t fp
       JOIN usr_user_mst u ON fp.user_id = u.user_id
       LEFT JOIN user_consent_t uc ON uc.user_id = u.user_id
       WHERE fp.farmer_id = ?`,
      [farmerId]
    );
    return rows[0] || null;
  },

  async getDashboardStats(farmerId, userId) {
    const [listings] = await db.query(
      `SELECT listing_status, harvest_status FROM farmer_product_listing_t WHERE farmer_id = ?`,
      [farmerId]
    );
    const [enqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE farmer_id = ?`,
      [farmerId]
    );
    const [newEnqRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM buyer_listing_enquiry_t WHERE farmer_id = ? AND enquiry_status = 'NEW'`,
      [farmerId]
    );
    const [notifRows] = await db.query(
      `SELECT COUNT(*) AS cnt FROM notification_t WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    const activeStatuses = new Set(['ACTIVE', 'PARTIALLY_SOLD']);
    return {
      totalProducts: listings.filter((l) => l.listing_status !== 'DRAFT').length,
      upcomingHarvest: listings.filter((l) => activeStatuses.has(l.listing_status) && l.harvest_status === 'UPCOMING').length,
      availableForSale: listings.filter(
        (l) => activeStatuses.has(l.listing_status) && ['READY_FOR_HARVEST', 'ALREADY_HARVESTED'].includes(l.harvest_status)
      ).length,
      drafts: listings.filter((l) => l.listing_status === 'DRAFT').length,
      enquiriesCount: Number(enqRows[0]?.cnt || 0),
      newEnquiriesCount: Number(newEnqRows[0]?.cnt || 0),
      unreadNotifications: Number(notifRows[0]?.cnt || 0),
    };
  },

  async getFarms(farmerId) {
    const [farms] = await db.query(
      `SELECT f.*, d.district_name_en, d.district_name_te, m.mandal_name_en, m.mandal_name_te, v.village_name_en, v.village_name_te
       FROM farmer_farm_details_t f
       JOIN mst_district d ON f.district_id = d.district_id
       JOIN mst_mandal m ON f.mandal_id = m.mandal_id
       JOIN mst_village v ON f.village_id = v.village_id
       WHERE f.farmer_id = ? AND f.is_active = 1
       ORDER BY f.is_primary DESC, f.farm_id DESC`,
      [farmerId]
    );
    return farms;
  },

  async addFarm(farmerId, data) {
    if (data.isPrimary) {
      await db.execute(`UPDATE farmer_farm_details_t SET is_primary = 0 WHERE farmer_id = ?`, [farmerId]);
    }
    const [result] = await db.execute(
      `INSERT INTO farmer_farm_details_t
       (farmer_id, farm_name, district_id, mandal_id, village_id, survey_number, area_acres, irrigation_type, soil_type, latitude, longitude, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        farmerId,
        data.farmName,
        data.districtId,
        data.mandalId,
        data.villageId,
        data.surveyNumber || null,
        data.areaAcres ?? null,
        data.irrigationType,
        data.soilType || null,
        data.latitude,
        data.longitude,
        data.isPrimary ? 1 : 0,
      ]
    );
    return result.insertId;
  },

  async deactivateFarm(farmId, farmerId) {
    await db.execute(`UPDATE farmer_farm_details_t SET is_active = 0 WHERE farm_id = ? AND farmer_id = ?`, [
      farmId,
      farmerId,
    ]);
  },

  async submitVerificationDoc({ userId, verificationType, documentType, documentNumberMasked, docUrl }) {
    await db.execute(
      `INSERT INTO user_verification_t (user_id, verification_type, document_type, document_number_masked, document_url, verification_status)
       VALUES (?, ?, ?, ?, ?, 'UNDER_REVIEW')`,
      [userId, verificationType, documentType, documentNumberMasked, docUrl]
    );
    await db.execute(`UPDATE usr_user_mst SET verification_status = 'UNDER_REVIEW' WHERE user_id = ?`, [userId]);
  },

  async upsertProfileTransaction({ userId, mobileNumber, data, dbLang, lat, lng }) {
    await db.transaction(async (conn) => {
      await conn.execute(
        `UPDATE usr_user_mst
         SET full_name = ?, role = 'FARMER', preferred_language = ?, assigned_district_id = ?
         WHERE user_id = ?`,
        [data.fullName, dbLang, data.districtId, userId]
      );

      const [existingFarmer] = await conn.query(`SELECT farmer_id FROM farmer_profile_t WHERE user_id = ?`, [userId]);
      if (existingFarmer.length > 0) {
        const farmerId = existingFarmer[0].farmer_id;
        await conn.execute(
          `UPDATE farmer_profile_t
           SET farmer_category = ?, fpo_or_coop_name = ?, district_id = ?, mandal_id = ?, village_id = ?,
               address_line = ?, latitude = ?, longitude = ?, whatsapp_number = ?, total_land_acres = ?, profile_completed = 1
           WHERE farmer_id = ?`,
          [
            data.farmerCategory,
            data.fpoOrCoopName || null,
            data.districtId,
            data.mandalId,
            data.villageId,
            data.addressLine || null,
            lat,
            lng,
            data.whatsappNumber || mobileNumber,
            data.totalLandAcres ?? null,
            farmerId,
          ]
        );
      } else {
        const [fRes] = await conn.execute(
          `INSERT INTO farmer_profile_t
           (user_id, farmer_category, fpo_or_coop_name, district_id, mandal_id, village_id, address_line, latitude, longitude, whatsapp_number, total_land_acres, profile_completed)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId,
            data.farmerCategory,
            data.fpoOrCoopName || null,
            data.districtId,
            data.mandalId,
            data.villageId,
            data.addressLine || null,
            lat,
            lng,
            data.whatsappNumber || mobileNumber,
            data.totalLandAcres ?? null,
          ]
        );
        const farmerId = fRes.insertId;

        await conn.execute(
          `INSERT INTO farmer_farm_details_t
           (farmer_id, farm_name, district_id, mandal_id, village_id, area_acres, latitude, longitude, is_primary)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [farmerId, `${data.fullName}'s Farm`, data.districtId, data.mandalId, data.villageId, data.totalLandAcres ?? null, lat, lng]
        );

        const [fcRows] = await conn.query(
          `SELECT user_id FROM usr_user_mst WHERE role = 'FIELD_COORDINATOR' AND assigned_district_id = ? LIMIT 1`,
          [data.districtId]
        );
        await conn.execute(
          `INSERT INTO user_verification_t (user_id, verification_type, assigned_coordinator_id, verification_status)
           VALUES (?, 'FARMER_KYC', ?, 'PENDING')`,
          [userId, fcRows[0]?.user_id || null]
        );
      }

      if (data.consent) {
        await conn.execute(
          `UPDATE user_consent_t
           SET share_phone_with_buyers = ?, share_whatsapp_with_buyers = ?, share_exact_farm_gps = ?
           WHERE user_id = ?`,
          [
            data.consent.sharePhoneWithBuyers ? 1 : 0,
            data.consent.shareWhatsappWithBuyers ? 1 : 0,
            data.consent.shareExactFarmGps ? 1 : 0,
            userId,
          ]
        );
      }
    });
  },
};

module.exports = FarmerModel;
