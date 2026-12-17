const db = require('../config/db');

/**
 * User, OTP session, consent, and FCM token data model (usr_user_mst & related tables).
 */
const UserModel = {
  async findByMobile(mobileNumber) {
    const [rows] = await db.query(`SELECT * FROM usr_user_mst WHERE mobile_number = ?`, [mobileNumber]);
    return rows[0] || null;
  },

  async findById(userId) {
    const [rows] = await db.query(`SELECT * FROM usr_user_mst WHERE user_id = ?`, [userId]);
    return rows[0] || null;
  },

  async createUserWithConsent({ mobileNumber, fullName, role, preferredLanguage = 'te' }) {
    const [uRes] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, preferred_language, verification_status, account_status)
       VALUES (?, ?, ?, ?, 'PENDING', 'ACTIVE')`,
      [mobileNumber, fullName, role, preferredLanguage]
    );
    await db.execute(`INSERT INTO user_consent_t (user_id) VALUES (?)`, [uRes.insertId]);
    return this.findById(uRes.insertId);
  },

  async updateLastLogin(userId) {
    await db.execute(`UPDATE usr_user_mst SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = ?`, [userId]);
  },

  async updateLanguage(userId, language) {
    await db.execute(`UPDATE usr_user_mst SET preferred_language = ? WHERE user_id = ?`, [language, userId]);
  },

  async updateConsent(userId, { sharePhoneWithBuyers, shareWhatsappWithBuyers, shareExactFarmGps }) {
    await db.execute(
      `UPDATE user_consent_t
       SET share_phone_with_buyers = ?, share_whatsapp_with_buyers = ?, share_exact_farm_gps = ?
       WHERE user_id = ?`,
      [sharePhoneWithBuyers ? 1 : 0, shareWhatsappWithBuyers ? 1 : 0, shareExactFarmGps ? 1 : 0, userId]
    );
  },

  async upsertFcmToken(userId, deviceToken, platform = 'ANDROID') {
    const [existing] = await db.query(
      `SELECT token_id FROM fcm_device_token_t WHERE user_id = ? AND device_token = ?`,
      [userId, deviceToken]
    );
    if (existing.length === 0) {
      await db.execute(
        `INSERT INTO fcm_device_token_t (user_id, device_token, platform, is_active) VALUES (?, ?, ?, 1)`,
        [userId, deviceToken, platform]
      );
    } else {
      await db.execute(`UPDATE fcm_device_token_t SET is_active = 1 WHERE token_id = ?`, [existing[0].token_id]);
    }
  },

  async createOtpSession({ mobileNumber, otpHash, purpose, expiresAt }) {
    await db.execute(
      `INSERT INTO otp_session_t (mobile_number, otp_hash, purpose, expires_at)
       VALUES (?, ?, ?, ?)`,
      [mobileNumber, otpHash, purpose, expiresAt]
    );
  },

  async getLatestUnusedOtp(mobileNumber) {
    const [sessions] = await db.query(
      `SELECT * FROM otp_session_t
       WHERE mobile_number = ? AND is_used = 0
       ORDER BY otp_id DESC LIMIT 1`,
      [mobileNumber]
    );
    return sessions[0] || null;
  },

  async incrementOtpAttempts(otpId) {
    await db.execute(`UPDATE otp_session_t SET attempts = attempts + 1 WHERE otp_id = ?`, [otpId]);
  },

  async markOtpUsed(otpId) {
    await db.execute(`UPDATE otp_session_t SET is_used = 1 WHERE otp_id = ?`, [otpId]);
  },

  async fetchFullContext(userId) {
    const [users] = await db.query(
      `SELECT user_id, mobile_number, country_code, full_name, role, preferred_language,
              profile_photo_url, verification_status, account_status, assigned_district_id, last_login_at, created_at
       FROM usr_user_mst WHERE user_id = ?`,
      [userId]
    );
    if (users.length === 0) return null;
    const user = users[0];

    const [farmerRows] = await db.query(
      `SELECT fp.*, d.district_name_en, d.district_name_te,
              m.mandal_name_en, m.mandal_name_te,
              v.village_name_en, v.village_name_te
       FROM farmer_profile_t fp
       JOIN mst_district d ON fp.district_id = d.district_id
       JOIN mst_mandal m ON fp.mandal_id = m.mandal_id
       JOIN mst_village v ON fp.village_id = v.village_id
       WHERE fp.user_id = ?`,
      [userId]
    );

    const [buyerRows] = await db.query(
      `SELECT bp.*, d.district_name_en, d.district_name_te
       FROM buyer_profile_t bp
       JOIN mst_district d ON bp.district_id = d.district_id
       WHERE bp.user_id = ?`,
      [userId]
    );

    const [consentRows] = await db.query(`SELECT * FROM user_consent_t WHERE user_id = ?`, [userId]);

    const buyerProfile = buyerRows[0] || null;
    if (buyerProfile && typeof buyerProfile.preferred_product_ids === 'string') {
      try {
        buyerProfile.preferred_product_ids = JSON.parse(buyerProfile.preferred_product_ids);
      } catch {
        buyerProfile.preferred_product_ids = [];
      }
    }

    const [sellerRows] = await db.query(
      `SELECT asm.*, d.district_name_en, d.district_name_te,
              m.mandal_name_en, m.mandal_name_te,
              v.village_name_en, v.village_name_te
       FROM agri_seller_master asm
       JOIN mst_district d ON asm.district_id = d.district_id
       JOIN mst_mandal m ON asm.mandal_id = m.mandal_id
       JOIN mst_village v ON asm.village_id = v.village_id
       WHERE asm.user_id = ?`,
      [userId]
    );
    let sellerLicences = [];
    if (sellerRows[0]) {
      const [lics] = await db.query(
        `SELECT * FROM agri_seller_licences WHERE seller_id = ? ORDER BY licence_id DESC`,
        [sellerRows[0].seller_id]
      );
      sellerLicences = lics;
    }

    return {
      user,
      farmerProfile: farmerRows[0] || null,
      buyerProfile,
      sellerProfile: sellerRows[0] || null,
      sellerLicences,
      consent: consentRows[0] || null,
    };
  },
};

module.exports = UserModel;
