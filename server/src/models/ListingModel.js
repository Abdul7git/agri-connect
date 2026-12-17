const db = require('../config/db');

const BASE_LISTING_SELECT = `
  SELECT l.*,
         c.category_code, c.category_name_en, c.category_name_te,
         p.product_code, p.product_name_en, p.product_name_te, p.image_url AS default_product_image,
         pv.variety_name_en, pv.variety_name_te,
         qu.unit_code, qu.unit_name_en, qu.unit_name_te, qu.kg_multiplier AS unit_kg,
         pu.unit_code AS price_unit_code, pu.unit_name_en AS price_unit_name_en, pu.unit_name_te AS price_unit_name_te,
         qg.grade_code, qg.grade_name_en, qg.grade_name_te,
         d.district_name_en, d.district_name_te,
         m.mandal_name_en, m.mandal_name_te,
         v.village_name_en, v.village_name_te,
         fp.farmer_category, fp.fpo_or_coop_name,
         u.user_id AS farmer_user_id, u.full_name AS farmer_name, u.verification_status AS farmer_verification_status,
         (SELECT file_url FROM farmer_listing_media_t fm WHERE fm.listing_id = l.listing_id ORDER BY fm.is_primary DESC, fm.display_order ASC LIMIT 1) AS primary_image_url
  FROM farmer_product_listing_t l
  JOIN mst_product_category c ON l.category_id = c.category_id
  JOIN mst_products p ON l.product_id = p.product_id
  LEFT JOIN mst_product_variety pv ON l.variety_id = pv.variety_id
  JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
  JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
  JOIN mst_quality_grade qg ON l.grade_id = qg.grade_id
  JOIN mst_district d ON l.district_id = d.district_id
  JOIN mst_mandal m ON l.mandal_id = m.mandal_id
  JOIN mst_village v ON l.village_id = v.village_id
  JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
  JOIN usr_user_mst u ON fp.user_id = u.user_id
`;

/**
 * Farmer crop & livestock listing data model (farmer_product_listing_t & media/history).
 */
const ListingModel = {
  async searchActive(filters = {}) {
    const {
      categoryId,
      productId,
      varietyId,
      districtId,
      mandalId,
      villageId,
      harvestStatus,
      gradeId,
      minPrice,
      maxPrice,
      minQty,
      harvestBefore,
      q,
    } = filters;

    let sql = `${BASE_LISTING_SELECT} WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD') AND l.available_quantity > 0`;
    const params = [];

    if (categoryId) {
      sql += ` AND l.category_id = ?`;
      params.push(categoryId);
    }
    if (productId) {
      sql += ` AND l.product_id = ?`;
      params.push(productId);
    }
    if (varietyId) {
      sql += ` AND l.variety_id = ?`;
      params.push(varietyId);
    }
    if (districtId) {
      sql += ` AND l.district_id = ?`;
      params.push(districtId);
    }
    if (mandalId) {
      sql += ` AND l.mandal_id = ?`;
      params.push(mandalId);
    }
    if (villageId) {
      sql += ` AND l.village_id = ?`;
      params.push(villageId);
    }
    if (harvestStatus) {
      sql += ` AND l.harvest_status = ?`;
      params.push(harvestStatus);
    }
    if (gradeId) {
      sql += ` AND l.grade_id = ?`;
      params.push(gradeId);
    }
    if (minPrice) {
      sql += ` AND l.expected_price >= ?`;
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      sql += ` AND l.expected_price <= ?`;
      params.push(Number(maxPrice));
    }
    if (minQty) {
      sql += ` AND l.available_quantity >= ?`;
      params.push(Number(minQty));
    }
    if (harvestBefore) {
      sql += ` AND l.expected_harvest_date <= ?`;
      params.push(harvestBefore);
    }
    if (q) {
      const term = `%${String(q).toLowerCase()}%`;
      sql += ` AND (
        LOWER(p.product_name_en) LIKE ? OR p.product_name_te LIKE ?
        OR LOWER(COALESCE(pv.variety_name_en, '')) LIKE ? OR COALESCE(pv.variety_name_te, '') LIKE ?
        OR LOWER(d.district_name_en) LIKE ? OR LOWER(m.mandal_name_en) LIKE ? OR LOWER(v.village_name_en) LIKE ?
        OR LOWER(u.full_name) LIKE ?
      )`;
      params.push(term, `%${q}%`, term, `%${q}%`, term, term, term, term);
    }

    sql += ` ORDER BY l.created_at DESC`;
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async findByFarmer(farmerId, { status, harvestStatus } = {}) {
    let sql = `${BASE_LISTING_SELECT} WHERE l.farmer_id = ?`;
    const params = [farmerId];

    if (status) {
      sql += ` AND l.listing_status = ?`;
      params.push(status);
    }
    if (harvestStatus) {
      sql += ` AND l.harvest_status = ?`;
      params.push(harvestStatus);
    }
    sql += ` ORDER BY l.updated_at DESC, l.listing_id DESC`;

    const [rows] = await db.query(sql, params);
    return rows.map((r) => ({
      ...r,
      primary_image_url: r.primary_image_url || r.default_product_image,
    }));
  },

  async findDetailedById(listingId) {
    const [rows] = await db.query(`${BASE_LISTING_SELECT} WHERE l.listing_id = ?`, [listingId]);
    return rows[0] || null;
  },

  async findRawById(listingId) {
    const [rows] = await db.query(`SELECT * FROM farmer_product_listing_t WHERE listing_id = ?`, [listingId]);
    return rows[0] || null;
  },

  async incrementViews(listingId) {
    await db.execute(`UPDATE farmer_product_listing_t SET views_count = views_count + 1 WHERE listing_id = ?`, [
      listingId,
    ]);
  },

  async getListingMediaAndContact(listingId, farmerId, farmerUserId, buyerId = null) {
    const [media] = await db.query(
      `SELECT * FROM farmer_listing_media_t WHERE listing_id = ? ORDER BY is_primary DESC, display_order ASC`,
      [listingId]
    );
    const [consentRows] = await db.query(`SELECT * FROM user_consent_t WHERE user_id = ?`, [farmerUserId]);
    const [farmerUser] = await db.query(`SELECT mobile_number FROM usr_user_mst WHERE user_id = ?`, [farmerUserId]);
    const [farmerProfile] = await db.query(`SELECT whatsapp_number FROM farmer_profile_t WHERE farmer_id = ?`, [
      farmerId,
    ]);

    let isSaved = false;
    if (buyerId) {
      const [fav] = await db.query(`SELECT favourite_id FROM buyer_favourite_t WHERE buyer_id = ? AND listing_id = ?`, [
        buyerId,
        listingId,
      ]);
      isSaved = fav.length > 0;
    }

    return {
      media,
      consent: consentRows[0] || {
        share_phone_with_buyers: 1,
        share_whatsapp_with_buyers: 1,
        share_exact_farm_gps: 1,
      },
      mobileNumber: farmerUser[0]?.mobile_number || null,
      whatsappNumber: farmerProfile[0]?.whatsapp_number || farmerUser[0]?.mobile_number || null,
      isSaved,
    };
  },

  async getHistory(listingId) {
    const [rows] = await db.query(
      `SELECT h.*, u.full_name AS changed_by_name
       FROM listing_history_t h
       JOIN usr_user_mst u ON h.changed_by_user_id = u.user_id
       WHERE h.listing_id = ?
       ORDER BY h.created_at DESC`,
      [listingId]
    );
    return rows;
  },

  async insertSingleListing(conn, farmer, data) {
    const districtId = data.districtId || farmer.district_id;
    const mandalId = data.mandalId || farmer.mandal_id;
    const villageId = data.villageId || farmer.village_id;
    const lat = data.latitude ?? farmer.latitude ?? 16.3067;
    const lng = data.longitude ?? farmer.longitude ?? 80.4365;
    const availableQty = data.availableQuantity ?? data.totalQuantity;

    let resolvedProductId = data.productId;
    if (!resolvedProductId && data.customProductName) {
      const cleanName = data.customProductName.trim();
      const [existingProd] = await conn.query(
        `SELECT product_id FROM mst_products WHERE LOWER(product_name_en) = ? OR product_name_te = ? LIMIT 1`,
        [cleanName.toLowerCase(), cleanName]
      );
      if (existingProd.length > 0) {
        resolvedProductId = existingProd[0].product_id;
      } else {
        const [catRows] = await conn.query(`SELECT image_url FROM mst_product_category WHERE category_id = ?`, [
          data.categoryId,
        ]);
        const fallbackImg = catRows[0]?.image_url || '/crops/cat-livestock.svg';
        const code = `CUSTOM_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const [prodRes] = await conn.execute(
          `INSERT INTO mst_products (category_id, product_code, product_name_en, product_name_te, voice_keywords_te, image_url, default_unit_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [data.categoryId, code, cleanName, cleanName, cleanName, fallbackImg, data.unitId]
        );
        resolvedProductId = prodRes.insertId;
      }
    }

    if (resolvedProductId) {
      const [prodCodeRows] = await conn.query(`SELECT product_code FROM mst_products WHERE product_id = ?`, [
        resolvedProductId,
      ]);
      const productCode = prodCodeRows[0]?.product_code;
      if (data.listingStatus !== 'DRAFT' && (productCode === 'DAIRY_COW' || productCode === 'BUFFALO')) {
        const hasBreed = Boolean(data.varietyId || (data.customVarietyText && data.customVarietyText.trim()));
        const isMale = data.animalGender === 'MALE';
        const hasMilkingOrPreg =
          isMale ||
          (data.milkCapacityLiters !== null && data.milkCapacityLiters !== undefined && data.milkCapacityLiters > 0) ||
          (data.pregnancyMonths !== null && data.pregnancyMonths !== undefined && data.pregnancyMonths >= 0);
        const hasCalving =
          isMale || (data.calvingNumber !== null && data.calvingNumber !== undefined && data.calvingNumber >= 0);
        if (!hasBreed || !hasMilkingOrPreg || !hasCalving) {
          const err = new Error(
            'For Cow or Buffalo listings, Breed, Milking Capacity or Months Pregnant, and Calving Number are required.'
          );
          err.status = 400;
          err.en =
            'For Cow or Buffalo, please enter Breed, Milking Capacity (L/day) or Months Pregnant, and Calving Number.';
          err.te =
            'ఆవు లేదా గేదె అమ్మకానికి జాతి (Breed), పాలు ఇచ్చే సామర్థ్యం లేదా చూడి నెలలు మరియు ఈత సంఖ్య (Calving No.) తప్పనిసరిగా నమోదు చేయండి.';
          err.hi =
            'गाय या भैंस के लिए नस्ल (Breed), दूध देने की क्षमता या गाभिन माह और ब्यात संख्या (Calving No.) दर्ज करना आवश्यक है।';
          throw err;
        }
      }
    }

    const [resInsert] = await conn.execute(
      `INSERT INTO farmer_product_listing_t
       (farmer_id, farm_id, category_id, product_id, variety_id, custom_variety_text,
        milk_capacity_liters, pregnancy_months, calving_number,
        purpose_of_sale, animal_age, animal_age_unit, animal_gender,
        price_negotiable, vaccination_status, health_notes, video_url,
        total_quantity, available_quantity, unit_id, expected_price, price_unit_id,
        harvest_status, expected_harvest_date, grade_id, delivery_option,
        description_text, voice_note_transcript, district_id, mandal_id, village_id,
        latitude, longitude, listing_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        farmer.farmer_id,
        data.farmId || null,
        data.categoryId,
        resolvedProductId,
        data.varietyId || null,
        data.customVarietyText || null,
        data.milkCapacityLiters ?? null,
        data.pregnancyMonths ?? null,
        data.calvingNumber ?? null,
        data.purposeOfSale || null,
        data.animalAge ?? null,
        data.animalAgeUnit || null,
        data.animalGender || null,
        data.priceNegotiable ? 1 : 0,
        data.vaccinationStatus || null,
        data.healthNotes || null,
        data.videoUrl || null,
        data.totalQuantity,
        availableQty,
        data.unitId,
        data.expectedPrice,
        data.priceUnitId,
        data.harvestStatus,
        data.expectedHarvestDate,
        data.gradeId,
        data.deliveryOption,
        data.descriptionText || null,
        data.voiceNoteTranscript || null,
        districtId,
        mandalId,
        villageId,
        lat,
        lng,
        data.listingStatus,
      ]
    );

    const newId = resInsert.insertId;
    for (let i = 0; i < (data.imageUrls || []).length; i++) {
      await conn.execute(
        `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order)
         VALUES (?, 'IMAGE', ?, ?, ?)`,
        [newId, data.imageUrls[i], i === 0 ? 1 : 0, i]
      );
    }
    return newId;
  },

  async createSingle(farmer, data) {
    return db.transaction((conn) => this.insertSingleListing(conn, farmer, data));
  },

  async createBatch(farmer, body) {
    return db.transaction(async (conn) => {
      const results = [];
      for (const item of body.items) {
        const merged = {
          categoryId: body.categoryId,
          harvestStatus: body.harvestStatus,
          expectedHarvestDate: body.expectedHarvestDate,
          gradeId: body.gradeId,
          deliveryOption: body.deliveryOption,
          districtId: body.districtId,
          mandalId: body.mandalId,
          villageId: body.villageId,
          latitude: body.latitude,
          longitude: body.longitude,
          listingStatus: body.listingStatus,
          ...item,
        };
        const id = await this.insertSingleListing(conn, farmer, merged);
        results.push({ listingId: id, totalQuantity: item.totalQuantity, expectedPrice: item.expectedPrice });
      }
      return results;
    });
  },

  async updateListing(listingId, existing, data, nextStatus, nextAvailableQty) {
    await db.execute(
      `UPDATE farmer_product_listing_t
       SET variety_id = ?, custom_variety_text = ?, milk_capacity_liters = ?, pregnancy_months = ?, calving_number = ?,
           purpose_of_sale = ?, animal_age = ?, animal_age_unit = ?, animal_gender = ?,
           price_negotiable = ?, vaccination_status = ?, health_notes = ?, video_url = ?,
           total_quantity = ?, available_quantity = ?,
           unit_id = ?, expected_price = ?, price_unit_id = ?, harvest_status = ?,
           expected_harvest_date = ?, grade_id = ?, delivery_option = ?, description_text = ?,
           listing_status = ?
       WHERE listing_id = ?`,
      [
        data.varietyId !== undefined ? data.varietyId : existing.variety_id,
        data.customVarietyText !== undefined ? data.customVarietyText : existing.custom_variety_text,
        data.milkCapacityLiters !== undefined ? data.milkCapacityLiters : existing.milk_capacity_liters,
        data.pregnancyMonths !== undefined ? data.pregnancyMonths : existing.pregnancy_months,
        data.calvingNumber !== undefined ? data.calvingNumber : existing.calving_number,
        data.purposeOfSale !== undefined ? data.purposeOfSale : existing.purpose_of_sale,
        data.animalAge !== undefined ? data.animalAge : existing.animal_age,
        data.animalAgeUnit !== undefined ? data.animalAgeUnit : existing.animal_age_unit,
        data.animalGender !== undefined ? data.animalGender : existing.animal_gender,
        data.priceNegotiable !== undefined ? (data.priceNegotiable ? 1 : 0) : existing.price_negotiable,
        data.vaccinationStatus !== undefined ? data.vaccinationStatus : existing.vaccination_status,
        data.healthNotes !== undefined ? data.healthNotes : existing.health_notes,
        data.videoUrl !== undefined ? data.videoUrl : existing.video_url,
        data.totalQuantity ?? existing.total_quantity,
        nextAvailableQty,
        data.unitId ?? existing.unit_id,
        data.expectedPrice ?? existing.expected_price,
        data.priceUnitId ?? existing.price_unit_id,
        data.harvestStatus ?? existing.harvest_status,
        data.expectedHarvestDate ?? existing.expected_harvest_date,
        data.gradeId ?? existing.grade_id,
        data.deliveryOption ?? existing.delivery_option,
        data.descriptionText !== undefined ? data.descriptionText : existing.description_text,
        nextStatus,
        listingId,
      ]
    );

    if (Array.isArray(data.imageUrls)) {
      await db.execute(`DELETE FROM farmer_listing_media_t WHERE listing_id = ?`, [listingId]);
      for (let i = 0; i < data.imageUrls.length; i++) {
        await db.execute(
          `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order)
           VALUES (?, 'IMAGE', ?, ?, ?)`,
          [listingId, data.imageUrls[i], i === 0 ? 1 : 0, i]
        );
      }
    }
  },
};

module.exports = ListingModel;
