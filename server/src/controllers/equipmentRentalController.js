const db = require('../config/db');
const { haversineDistanceKm } = require('../utils/geo');
const { createAndSendNotification } = require('../services/notificationService');
const { logAdminAction } = require('../services/auditService');

function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function parseJsonSafe(raw, fallback = []) {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function toMinutes(timeStr = '08:00') {
  const [h, m] = String(timeStr || '08:00').split(':').map((n) => Number(n));
  if (Number.isNaN(h) || Number.isNaN(m)) return 480;
  return h * 60 + m;
}

function timesOverlap(startA, endA, startB, endB, unitA = 'HOUR', unitB = 'HOUR') {
  // Day/Acre/Operation bookings block the entire day unless explicitly slotted
  if (unitA === 'DAY' || unitB === 'DAY') return true;
  const sA = toMinutes(startA);
  const eA = Math.max(sA + 30, toMinutes(endA));
  const sB = toMinutes(startB);
  const eB = Math.max(sB + 30, toMinutes(endB));
  return sA < eB && eA > sB;
}

function getEffectiveRate(eq, unit) {
  const u = (unit || eq.primary_pricing_unit || 'HOUR').toUpperCase();
  const map = {
    HOUR: eq.rate_per_hour,
    DAY: eq.rate_per_day,
    ACRE: eq.rate_per_acre,
    OPERATION: eq.rate_per_operation,
  };
  const chosen = Number(map[u] || 0);
  if (chosen > 0) return { unit: u, rate: chosen };
  for (const k of ['HOUR', 'DAY', 'ACRE', 'OPERATION']) {
    if (Number(map[k] || 0) > 0) return { unit: k, rate: Number(map[k]) };
  }
  return { unit: u, rate: 0 };
}

function computeBookingPricing(eq, { durationValue = 1, durationUnit, operatorRequired = false, transportRequired = false, otherCharges = 0 }) {
  const dur = Math.max(0.5, Number(durationValue || 1));
  const { unit, rate } = getEffectiveRate(eq, durationUnit);
  const baseRentalAmount = Math.round(rate * dur * 100) / 100;

  let operatorChargeAmount = 0;
  if (operatorRequired && Number(eq.operator_available) === 1) {
    const rawOp = Number(eq.operator_charge || 0);
    operatorChargeAmount = unit === 'HOUR' ? Math.round(rawOp * dur * 100) / 100 : rawOp;
  }

  let transportChargeAmount = 0;
  if (transportRequired && Number(eq.delivery_available) === 1) {
    transportChargeAmount = Number(eq.transport_charge || 0);
  }

  const otherChargesAmount = Math.max(0, Number(otherCharges || 0));
  const totalRentalCharges = Math.round((baseRentalAmount + operatorChargeAmount + transportChargeAmount + otherChargesAmount) * 100) / 100;
  const securityDepositAmount = Math.max(0, Number(eq.security_deposit || 0));
  const grandPayableAmount = Math.round((totalRentalCharges + securityDepositAmount) * 100) / 100;

  return {
    durationUnit: unit,
    durationValue: dur,
    unitRate: rate,
    baseRentalAmount,
    operatorChargeAmount,
    transportChargeAmount,
    otherChargesAmount,
    totalRentalCharges,
    securityDepositAmount,
    grandPayableAmount,
  };
}

async function expireStaleRequests() {
  const t = todayStr();
  await db.execute(
    `UPDATE eq_rental_booking
     SET booking_status = 'EXPIRED', updated_at = ?
     WHERE booking_status = 'REQUESTED' AND rental_date < ?`,
    [nowSql(), t]
  );
}

async function attachMediaToListings(rows) {
  if (!rows || rows.length === 0) return [];
  const ids = rows.map((r) => r.equipment_id);
  const placeholders = ids.map(() => '?').join(',');
  const [mediaRows] = await db.query(
    `SELECT media_id, equipment_id, media_type, file_url, is_primary, display_order
     FROM eq_rental_media
     WHERE equipment_id IN (${placeholders})
     ORDER BY is_primary DESC, display_order ASC, media_id ASC`,
    ids
  );
  const mediaByEq = new Map();
  for (const m of mediaRows) {
    if (!mediaByEq.has(m.equipment_id)) mediaByEq.set(m.equipment_id, []);
    mediaByEq.get(m.equipment_id).push(m);
  }
  return rows.map((r) => {
    const media = mediaByEq.get(r.equipment_id) || [];
    const photos = media.filter((m) => m.media_type === 'IMAGE');
    const primaryPhoto = photos[0]?.file_url || r.category_image_url || '/equipment/cat-tractors.jpg';
    return {
      ...r,
      primary_photo_url: primaryPhoto,
      media,
      photos,
      available_time_slots: parseJsonSafe(r.available_time_slots_json, []),
      blocked_dates: parseJsonSafe(r.blocked_dates_json, []),
    };
  });
}

// ---------------------------------------------------------------------------
// 1. CATEGORIES
// ---------------------------------------------------------------------------
async function getCategories(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.user && ['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role);
    const [categories] = await db.query(
      `SELECT c.*,
              (SELECT COUNT(*) FROM eq_rental_listing l
               WHERE l.category_id = c.category_id
                 AND l.listing_status = 'ACTIVE'
                 AND l.admin_approval_status NOT IN ('REJECTED', 'SUSPENDED')) AS active_listings_count
       FROM eq_rental_category c
       ${includeInactive ? '' : 'WHERE c.is_active = 1'}
       ORDER BY c.display_order ASC, c.category_id ASC`
    );
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// 2. MARKETPLACE LISTINGS & HOME SECTIONS
// ---------------------------------------------------------------------------
function buildMarketplaceSql(q = {}) {
  let sql = `
    SELECT l.*,
           c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te, c.image_url AS category_image_url,
           d.district_name_en, d.district_name_te,
           m.mandal_name_en, m.mandal_name_te,
           v.village_name_en, v.village_name_te,
           u.full_name AS owner_name, u.mobile_number AS owner_mobile, u.verification_status AS user_verification_status
    FROM eq_rental_listing l
    JOIN eq_rental_category c ON c.category_id = l.category_id
    JOIN mst_district d ON d.district_id = l.district_id
    JOIN mst_mandal m ON m.mandal_id = l.mandal_id
    LEFT JOIN mst_village v ON v.village_id = l.village_id
    JOIN usr_user_mst u ON u.user_id = l.owner_user_id
    WHERE l.listing_status = 'ACTIVE'
      AND l.admin_approval_status NOT IN ('REJECTED', 'SUSPENDED')
      AND c.is_active = 1
  `;
  const params = [];

  if (q.categoryId) {
    sql += ` AND l.category_id = ?`;
    params.push(Number(q.categoryId));
  }
  if (q.categoryCode) {
    sql += ` AND c.category_code = ?`;
    params.push(q.categoryCode);
  }
  if (q.districtId) {
    sql += ` AND l.district_id = ?`;
    params.push(Number(q.districtId));
  }
  if (q.mandalId) {
    sql += ` AND l.mandal_id = ?`;
    params.push(Number(q.mandalId));
  }
  if (q.villageId) {
    sql += ` AND l.village_id = ?`;
    params.push(Number(q.villageId));
  }
  if (q.condition) {
    sql += ` AND l.condition_status = ?`;
    params.push(q.condition);
  }
  if (q.pricingUnit) {
    sql += ` AND l.primary_pricing_unit = ?`;
    params.push(q.pricingUnit);
  }
  if (q.operatorAvailable === 'true' || q.operatorAvailable === '1') {
    sql += ` AND l.operator_available = 1`;
  }
  if (q.deliveryAvailable === 'true' || q.deliveryAvailable === '1') {
    sql += ` AND l.delivery_available = 1`;
  }
  if (q.search) {
    const like = `%${String(q.search).trim()}%`;
    sql += ` AND (l.equipment_name LIKE ? OR l.brand LIKE ? OR l.model LIKE ? OR l.description_text LIKE ? OR c.name_en LIKE ? OR c.name_te LIKE ?)`;
    params.push(like, like, like, like, like, like);
  }

  return { sql, params };
}

function getDisplayPrice(row) {
  const { rate } = getEffectiveRate(row, row.primary_pricing_unit);
  return rate;
}

async function listMarketplaceEquipment(req, res, next) {
  try {
    await expireStaleRequests();
    const { minPrice, maxPrice, availableDate, sort = 'recent', lat, lng } = req.query;
    const { sql, params } = buildMarketplaceSql(req.query);
    const [rawRows] = await db.query(`${sql} ORDER BY l.created_at DESC, l.equipment_id DESC`, params);
    let items = await attachMediaToListings(rawRows);

    // Filter price range against effective price
    if (minPrice !== undefined && minPrice !== '') {
      const minP = Number(minPrice);
      items = items.filter((item) => getDisplayPrice(item) >= minP);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const maxP = Number(maxPrice);
      items = items.filter((item) => getDisplayPrice(item) <= maxP);
    }

    // Filter availableDate (not blocked, within range)
    if (availableDate) {
      items = items.filter((item) => {
        if (item.available_from_date && availableDate < item.available_from_date) return false;
        if (item.available_to_date && availableDate > item.available_to_date) return false;
        if (Array.isArray(item.blocked_dates) && item.blocked_dates.includes(availableDate)) return false;
        return true;
      });
    }

    // Compute distance if user location provided
    const userLat = lat ? Number(lat) : null;
    const userLng = lng ? Number(lng) : null;
    items = items.map((item) => ({
      ...item,
      effective_price: getDisplayPrice(item),
      distance_km: userLat && userLng ? haversineDistanceKm(userLat, userLng, item.latitude, item.longitude) : null,
    }));

    if (sort === 'price_asc') {
      items.sort((a, b) => a.effective_price - b.effective_price);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.effective_price - a.effective_price);
    } else if (sort === 'popular') {
      items.sort((a, b) => (b.bookings_count * 3 + b.views_count) - (a.bookings_count * 3 + a.views_count));
    } else if (sort === 'recommended') {
      items.sort((a, b) => (b.avg_rating * 10 + b.owner_verified * 5 + b.bookings_count) - (a.avg_rating * 10 + a.owner_verified * 5 + a.bookings_count));
    } else if (sort === 'nearby' && userLat && userLng) {
      items.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
    }

    res.json({ success: true, total: items.length, equipment: items });
  } catch (err) {
    next(err);
  }
}

async function getHomeSections(req, res, next) {
  try {
    const [categories] = await db.query(
      `SELECT c.*,
              (SELECT COUNT(*) FROM eq_rental_listing l
               WHERE l.category_id = c.category_id AND l.listing_status = 'ACTIVE' AND l.admin_approval_status NOT IN ('REJECTED', 'SUSPENDED')) AS active_listings_count
       FROM eq_rental_category c
       WHERE c.is_active = 1
       ORDER BY c.display_order ASC`
    );

    const { sql, params } = buildMarketplaceSql({});
    const [rawRows] = await db.query(`${sql} ORDER BY l.created_at DESC`, params);
    const all = (await attachMediaToListings(rawRows)).map((item) => ({
      ...item,
      effective_price: getDisplayPrice(item),
    }));

    const userLat = req.query.lat ? Number(req.query.lat) : null;
    const userLng = req.query.lng ? Number(req.query.lng) : null;

    const recentlyAdded = all.slice(0, 6);
    const popular = [...all].sort((a, b) => (b.bookings_count * 3 + b.views_count) - (a.bookings_count * 3 + a.views_count)).slice(0, 6);
    const recommended = [...all].sort((a, b) => (b.avg_rating * 10 + b.owner_verified * 5) - (a.avg_rating * 10 + a.owner_verified * 5)).slice(0, 6);
    const nearby = userLat && userLng
      ? [...all]
          .map((item) => ({ ...item, distance_km: haversineDistanceKm(userLat, userLng, item.latitude, item.longitude) }))
          .sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999))
          .slice(0, 6)
      : all.slice(0, 6);

    res.json({
      success: true,
      categories,
      sections: { recentlyAdded, nearby, popular, recommended },
    });
  } catch (err) {
    next(err);
  }
}

async function getEquipmentDetail(req, res, next) {
  try {
    await expireStaleRequests();
    const id = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT l.*,
              c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te, c.image_url AS category_image_url,
              d.district_name_en, d.district_name_te,
              m.mandal_name_en, m.mandal_name_te,
              v.village_name_en, v.village_name_te,
              u.full_name AS owner_name, u.mobile_number AS owner_mobile, u.role AS owner_role, u.verification_status AS user_verification_status
       FROM eq_rental_listing l
       JOIN eq_rental_category c ON c.category_id = l.category_id
       JOIN mst_district d ON d.district_id = l.district_id
       JOIN mst_mandal m ON m.mandal_id = l.mandal_id
       LEFT JOIN mst_village v ON v.village_id = l.village_id
       JOIN usr_user_mst u ON u.user_id = l.owner_user_id
       WHERE l.equipment_id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Equipment listing not found' });
    }

    await db.execute(`UPDATE eq_rental_listing SET views_count = views_count + 1 WHERE equipment_id = ?`, [id]);
    const [item] = await attachMediaToListings(rows);

    const [reviews] = await db.query(
      `SELECT r.*, u.full_name AS reviewer_name
       FROM eq_rental_review r
       JOIN usr_user_mst u ON u.user_id = r.reviewer_user_id
       WHERE r.equipment_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
      [id]
    );

    const [bookedSlots] = await db.query(
      `SELECT booking_id, rental_date, start_time, end_time, duration_unit, booking_status
       FROM eq_rental_booking
       WHERE equipment_id = ? AND booking_status IN ('CONFIRMED', 'IN_PROGRESS', 'ACCEPTED') AND rental_date >= ?
       ORDER BY rental_date ASC, start_time ASC`,
      [id, todayStr()]
    );

    res.json({
      success: true,
      equipment: {
        ...item,
        effective_price: getDisplayPrice(item),
      },
      reviews,
      bookedSlots,
    });
  } catch (err) {
    next(err);
  }
}

async function calculateRentalCostEndpoint(req, res, next) {
  try {
    const { equipmentId, durationValue, durationUnit, operatorRequired, transportRequired, otherCharges } = req.body;
    const [rows] = await db.query(`SELECT * FROM eq_rental_listing WHERE equipment_id = ?`, [Number(equipmentId)]);
    if (rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Equipment not found' });
    }
    const breakdown = computeBookingPricing(rows[0], {
      durationValue,
      durationUnit,
      operatorRequired: Boolean(operatorRequired),
      transportRequired: Boolean(transportRequired),
      otherCharges,
    });
    res.json({ success: true, breakdown });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// 3. OWNER REGISTRATION & MANAGEMENT
// ---------------------------------------------------------------------------
function extractUploadedFiles(req) {
  const filesObj = req.files || {};
  const list = [];
  const pushType = (key, mediaType) => {
    const arr = Array.isArray(filesObj[key]) ? filesObj[key] : [];
    arr.forEach((f, idx) => {
      list.push({
        mediaType,
        fileUrl: `/uploads/equipment/${f.filename}`,
        isPrimary: mediaType === 'IMAGE' && idx === 0 ? 1 : 0,
        displayOrder: idx,
      });
    });
  };
  pushType('photos', 'IMAGE');
  pushType('videos', 'VIDEO');
  pushType('ownershipProof', 'OWNERSHIP_PROOF');
  pushType('registrationDocs', 'REGISTRATION_DOC');
  pushType('insuranceDocs', 'INSURANCE_DOC');
  return list;
}

async function createOwnerEquipment(req, res, next) {
  try {
    const b = req.body || {};
    const requiredFields = ['categoryId', 'equipmentName', 'brand', 'model', 'capacityHp', 'descriptionText', 'districtId', 'mandalId', 'pickupAddress'];
    for (const f of requiredFields) {
      if (!b[f] || String(b[f]).trim() === '') {
        return res.status(400).json({ error: true, message: `Missing required field: ${f}` });
      }
    }

    const rHour = b.ratePerHour ? Number(b.ratePerHour) : null;
    const rDay = b.ratePerDay ? Number(b.ratePerDay) : null;
    const rAcre = b.ratePerAcre ? Number(b.ratePerAcre) : null;
    const rOp = b.ratePerOperation ? Number(b.ratePerOperation) : null;
    if (!rHour && !rDay && !rAcre && !rOp) {
      return res.status(400).json({ error: true, message: 'Please provide at least one rental rate (hour, day, acre, or operation).' });
    }

    const saveAsDraft = b.saveAsDraft === true || b.saveAsDraft === 'true' || b.listingStatus === 'DRAFT';
    const listingStatus = saveAsDraft ? 'DRAFT' : 'ACTIVE';
    const slots = parseJsonSafe(b.availableTimeSlots, ['06:00-12:00', '12:00-18:00']);
    const blockedDates = parseJsonSafe(b.blockedDates, []);
    const ownerVerified = req.user.verification_status === 'VERIFIED' ? 1 : 0;
    const adminApprovalStatus = saveAsDraft ? 'PENDING' : 'APPROVED';

    const equipmentId = await db.transaction(async (conn) => {
      const [ins] = await conn.query(
        `INSERT INTO eq_rental_listing (
           owner_user_id, category_id, equipment_name, brand, model, manufacturing_year, capacity_hp,
           condition_status, registration_number, description_text,
           rate_per_hour, rate_per_day, rate_per_acre, rate_per_operation, primary_pricing_unit,
           min_rental_duration, min_duration_unit, security_deposit, operator_charge, operator_available,
           transport_charge, delivery_available, fuel_policy, price_negotiable,
           state_name, district_id, mandal_id, village_id, pickup_address, latitude, longitude, service_radius_km,
           available_from_date, available_to_date, available_time_slots_json, blocked_dates_json,
           listing_status, admin_approval_status, owner_verified
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.user_id,
          Number(b.categoryId),
          String(b.equipmentName).trim(),
          String(b.brand).trim(),
          String(b.model).trim(),
          b.manufacturingYear ? Number(b.manufacturingYear) : null,
          String(b.capacityHp).trim(),
          b.conditionStatus || 'GOOD',
          b.registrationNumber ? String(b.registrationNumber).trim() : null,
          String(b.descriptionText).trim(),
          rHour,
          rDay,
          rAcre,
          rOp,
          b.primaryPricingUnit || (rHour ? 'HOUR' : rDay ? 'DAY' : rAcre ? 'ACRE' : 'OPERATION'),
          Number(b.minRentalDuration || 1),
          b.minDurationUnit || b.primaryPricingUnit || 'HOUR',
          Number(b.securityDeposit || 0),
          Number(b.operatorCharge || 0),
          b.operatorAvailable === false || b.operatorAvailable === 'false' || b.operatorAvailable === '0' ? 0 : 1,
          Number(b.transportCharge || 0),
          b.deliveryAvailable === false || b.deliveryAvailable === 'false' || b.deliveryAvailable === '0' ? 0 : 1,
          b.fuelPolicy === 'INCLUDED' ? 'INCLUDED' : 'EXCLUDED',
          b.priceNegotiable === true || b.priceNegotiable === 'true' || b.priceNegotiable === '1' ? 1 : 0,
          b.stateName || 'Andhra Pradesh',
          Number(b.districtId),
          Number(b.mandalId),
          b.villageId ? Number(b.villageId) : null,
          String(b.pickupAddress).trim(),
          b.latitude ? Number(b.latitude) : null,
          b.longitude ? Number(b.longitude) : null,
          Number(b.serviceRadiusKm || 25),
          b.availableFromDate || todayStr(),
          b.availableToDate || null,
          JSON.stringify(slots),
          JSON.stringify(blockedDates),
          listingStatus,
          adminApprovalStatus,
          ownerVerified,
        ]
      );
      const newEqId = ins.insertId;
      const uploads = extractUploadedFiles(req);

      // Also fallback to category SVG if no photos uploaded yet
      const hasPhoto = uploads.some((u) => u.mediaType === 'IMAGE');
      if (!hasPhoto) {
        const [catRows] = await conn.query('SELECT image_url FROM eq_rental_category WHERE category_id = ?', [Number(b.categoryId)]);
        uploads.unshift({
          mediaType: 'IMAGE',
          fileUrl: catRows[0]?.image_url || '/equipment/cat-tractors.jpg',
          isPrimary: 1,
          displayOrder: 0,
        });
      }

      for (const m of uploads) {
        await conn.query(
          `INSERT INTO eq_rental_media (equipment_id, media_type, file_url, is_primary, display_order) VALUES (?, ?, ?, ?, ?)`,
          [newEqId, m.mediaType, m.fileUrl, m.isPrimary, m.displayOrder]
        );
      }
      return newEqId;
    });

    res.status(201).json({
      success: true,
      equipmentId,
      listingStatus,
      message: saveAsDraft ? 'Equipment saved as draft' : 'Equipment published to rental marketplace',
    });
  } catch (err) {
    next(err);
  }
}

async function updateOwnerEquipment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [existingRows] = await db.query('SELECT * FROM eq_rental_listing WHERE equipment_id = ?', [id]);
    if (existingRows.length === 0) return res.status(404).json({ error: true, message: 'Equipment not found' });
    const existing = existingRows[0];
    if (existing.owner_user_id !== req.user.user_id && !['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role)) {
      return res.status(403).json({ error: true, message: 'Unauthorized to edit this equipment' });
    }

    const b = req.body || {};
    const saveAsDraft = b.saveAsDraft === true || b.saveAsDraft === 'true' || b.listingStatus === 'DRAFT';
    const nextStatus = b.listingStatus || (saveAsDraft ? 'DRAFT' : 'ACTIVE');
    const slots = b.availableTimeSlots ? parseJsonSafe(b.availableTimeSlots, []) : parseJsonSafe(existing.available_time_slots_json, []);
    const blockedDates = b.blockedDates ? parseJsonSafe(b.blockedDates, []) : parseJsonSafe(existing.blocked_dates_json, []);

    await db.transaction(async (conn) => {
      await conn.query(
        `UPDATE eq_rental_listing SET
           category_id = ?, equipment_name = ?, brand = ?, model = ?, manufacturing_year = ?, capacity_hp = ?,
           condition_status = ?, registration_number = ?, description_text = ?,
           rate_per_hour = ?, rate_per_day = ?, rate_per_acre = ?, rate_per_operation = ?, primary_pricing_unit = ?,
           min_rental_duration = ?, min_duration_unit = ?, security_deposit = ?, operator_charge = ?, operator_available = ?,
           transport_charge = ?, delivery_available = ?, fuel_policy = ?, price_negotiable = ?,
           state_name = ?, district_id = ?, mandal_id = ?, village_id = ?, pickup_address = ?, latitude = ?, longitude = ?, service_radius_km = ?,
           available_from_date = ?, available_to_date = ?, available_time_slots_json = ?, blocked_dates_json = ?,
           listing_status = ?, updated_at = ?
         WHERE equipment_id = ?`,
        [
          Number(b.categoryId || existing.category_id),
          b.equipmentName || existing.equipment_name,
          b.brand || existing.brand,
          b.model || existing.model,
          b.manufacturingYear ? Number(b.manufacturingYear) : existing.manufacturing_year,
          b.capacityHp || existing.capacity_hp,
          b.conditionStatus || existing.condition_status,
          b.registrationNumber !== undefined ? (b.registrationNumber || null) : existing.registration_number,
          b.descriptionText || existing.description_text,
          b.ratePerHour !== undefined ? (b.ratePerHour ? Number(b.ratePerHour) : null) : existing.rate_per_hour,
          b.ratePerDay !== undefined ? (b.ratePerDay ? Number(b.ratePerDay) : null) : existing.rate_per_day,
          b.ratePerAcre !== undefined ? (b.ratePerAcre ? Number(b.ratePerAcre) : null) : existing.rate_per_acre,
          b.ratePerOperation !== undefined ? (b.ratePerOperation ? Number(b.ratePerOperation) : null) : existing.rate_per_operation,
          b.primaryPricingUnit || existing.primary_pricing_unit,
          Number(b.minRentalDuration || existing.min_rental_duration),
          b.minDurationUnit || existing.min_duration_unit,
          Number(b.securityDeposit !== undefined ? b.securityDeposit : existing.security_deposit),
          Number(b.operatorCharge !== undefined ? b.operatorCharge : existing.operator_charge),
          b.operatorAvailable !== undefined ? (b.operatorAvailable === false || b.operatorAvailable === 'false' || b.operatorAvailable === '0' ? 0 : 1) : existing.operator_available,
          Number(b.transportCharge !== undefined ? b.transportCharge : existing.transport_charge),
          b.deliveryAvailable !== undefined ? (b.deliveryAvailable === false || b.deliveryAvailable === 'false' || b.deliveryAvailable === '0' ? 0 : 1) : existing.delivery_available,
          b.fuelPolicy || existing.fuel_policy,
          b.priceNegotiable !== undefined ? (b.priceNegotiable === true || b.priceNegotiable === 'true' || b.priceNegotiable === '1' ? 1 : 0) : existing.price_negotiable,
          b.stateName || existing.state_name,
          Number(b.districtId || existing.district_id),
          Number(b.mandalId || existing.mandal_id),
          b.villageId ? Number(b.villageId) : existing.village_id,
          b.pickupAddress || existing.pickup_address,
          b.latitude ? Number(b.latitude) : existing.latitude,
          b.longitude ? Number(b.longitude) : existing.longitude,
          Number(b.serviceRadiusKm || existing.service_radius_km),
          b.availableFromDate !== undefined ? b.availableFromDate : existing.available_from_date,
          b.availableToDate !== undefined ? b.availableToDate : existing.available_to_date,
          JSON.stringify(slots),
          JSON.stringify(blockedDates),
          nextStatus,
          nowSql(),
          id,
        ]
      );

      // Remove deleted media IDs if requested
      const removedIds = parseJsonSafe(b.removeMediaIds, []);
      if (Array.isArray(removedIds) && removedIds.length > 0) {
        const ph = removedIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM eq_rental_media WHERE equipment_id = ? AND media_id IN (${ph})`, [id, ...removedIds.map(Number)]);
      }

      const uploads = extractUploadedFiles(req);
      for (const m of uploads) {
        await conn.query(
          `INSERT INTO eq_rental_media (equipment_id, media_type, file_url, is_primary, display_order) VALUES (?, ?, ?, ?, ?)`,
          [id, m.mediaType, m.fileUrl, m.isPrimary, m.displayOrder]
        );
      }
    });

    res.json({ success: true, equipmentId: id, message: 'Equipment updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function toggleOwnerEquipmentStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { listingStatus } = req.body;
    if (!['ACTIVE', 'INACTIVE', 'DRAFT'].includes(listingStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid status value' });
    }
    const [rows] = await db.query('SELECT owner_user_id FROM eq_rental_listing WHERE equipment_id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Equipment not found' });
    if (rows[0].owner_user_id !== req.user.user_id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: true, message: 'Forbidden' });
    }
    await db.execute(`UPDATE eq_rental_listing SET listing_status = ?, updated_at = ? WHERE equipment_id = ?`, [listingStatus, nowSql(), id]);
    res.json({ success: true, listingStatus });
  } catch (err) {
    next(err);
  }
}

async function updateOwnerAvailability(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { availableFromDate, availableToDate, availableTimeSlots, blockedDates } = req.body;
    const [rows] = await db.query('SELECT owner_user_id FROM eq_rental_listing WHERE equipment_id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Equipment not found' });
    if (rows[0].owner_user_id !== req.user.user_id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: true, message: 'Forbidden' });
    }
    await db.execute(
      `UPDATE eq_rental_listing
       SET available_from_date = COALESCE(?, available_from_date),
           available_to_date = ?,
           available_time_slots_json = COALESCE(?, available_time_slots_json),
           blocked_dates_json = COALESCE(?, blocked_dates_json),
           updated_at = ?
       WHERE equipment_id = ?`,
      [
        availableFromDate || null,
        availableToDate || null,
        availableTimeSlots ? JSON.stringify(availableTimeSlots) : null,
        blockedDates ? JSON.stringify(blockedDates) : null,
        nowSql(),
        id,
      ]
    );
    res.json({ success: true, message: 'Availability updated' });
  } catch (err) {
    next(err);
  }
}

async function getOwnerDashboard(req, res, next) {
  try {
    await expireStaleRequests();
    const uid = req.user.user_id;
    const [eqRows] = await db.query(
      `SELECT l.*,
              c.category_code, c.name_en AS category_name_en, c.name_te AS category_name_te, c.image_url AS category_image_url,
              d.district_name_en, m.mandal_name_en, v.village_name_en
       FROM eq_rental_listing l
       JOIN eq_rental_category c ON c.category_id = l.category_id
       JOIN mst_district d ON d.district_id = l.district_id
       JOIN mst_mandal m ON m.mandal_id = l.mandal_id
       LEFT JOIN mst_village v ON v.village_id = l.village_id
       WHERE l.owner_user_id = ?
       ORDER BY l.created_at DESC`,
      [uid]
    );
    const equipment = await attachMediaToListings(eqRows);

    const [bookings] = await db.query(
      `SELECT b.*,
              l.equipment_name, l.brand, l.model,
              u.full_name AS renter_name, u.mobile_number AS renter_mobile,
              d.district_name_en, m.mandal_name_en
       FROM eq_rental_booking b
       JOIN eq_rental_listing l ON l.equipment_id = b.equipment_id
       JOIN usr_user_mst u ON u.user_id = b.renter_user_id
       LEFT JOIN mst_district d ON d.district_id = b.district_id
       LEFT JOIN mst_mandal m ON m.mandal_id = b.mandal_id
       WHERE b.owner_user_id = ?
       ORDER BY b.created_at DESC`,
      [uid]
    );

    const kpis = {
      totalEquipment: equipment.length,
      activeListings: equipment.filter((e) => e.listing_status === 'ACTIVE').length,
      pendingRequests: bookings.filter((b) => b.booking_status === 'REQUESTED').length,
      acceptedRequests: bookings.filter((b) => b.booking_status === 'ACCEPTED').length,
      confirmedBookings: bookings.filter((b) => b.booking_status === 'CONFIRMED').length,
      ongoingRentals: bookings.filter((b) => b.booking_status === 'IN_PROGRESS').length,
      completedRentals: bookings.filter((b) => b.booking_status === 'COMPLETED').length,
      rentalEarnings: bookings
        .filter((b) => b.booking_status === 'COMPLETED' || b.payment_status === 'PAID')
        .reduce((acc, b) => acc + Number(b.total_rental_charges || 0), 0),
    };

    res.json({ success: true, kpis, equipment, bookings });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// 4. BOOKINGS WORKFLOW (FARMER + OWNER + OVERLAP PREVENTION)
// ---------------------------------------------------------------------------
async function createBooking(req, res, next) {
  try {
    await expireStaleRequests();
    const {
      equipmentId,
      rentalDate,
      startTime = '08:00',
      endTime = '12:00',
      durationValue = 1,
      durationUnit,
      farmLocation,
      districtId,
      mandalId,
      villageId,
      requiredService,
      operatorRequired = false,
      transportRequired = false,
      additionalInstructions,
      otherCharges = 0,
    } = req.body || {};

    if (!equipmentId || !rentalDate || !farmLocation) {
      return res.status(400).json({ error: true, message: 'Equipment, rental date, and farm location are required.' });
    }
    if (rentalDate < todayStr()) {
      return res.status(400).json({ error: true, message: 'Rental date cannot be in the past.' });
    }

    const result = await db.transaction(async (conn) => {
      const [eqRows] = await conn.query(`SELECT * FROM eq_rental_listing WHERE equipment_id = ?`, [Number(equipmentId)]);
      if (eqRows.length === 0) {
        const err = new Error('Equipment not found');
        err.status = 404;
        throw err;
      }
      const eq = eqRows[0];
      if (eq.listing_status !== 'ACTIVE' || ['REJECTED', 'SUSPENDED'].includes(eq.admin_approval_status)) {
        const err = new Error('This equipment is currently unavailable for booking.');
        err.status = 400;
        throw err;
      }
      if (eq.owner_user_id === req.user.user_id) {
        const err = new Error('You cannot book your own equipment.');
        err.status = 400;
        throw err;
      }

      const blockedDates = parseJsonSafe(eq.blocked_dates_json, []);
      if (blockedDates.includes(rentalDate)) {
        const err = new Error('Selected date is marked unavailable by the equipment owner.');
        err.status = 409;
        throw err;
      }
      if ((eq.available_from_date && rentalDate < eq.available_from_date) || (eq.available_to_date && rentalDate > eq.available_to_date)) {
        const err = new Error('Selected date is outside the owner availability window.');
        err.status = 409;
        throw err;
      }

      // Check overlapping CONFIRMED or IN_PROGRESS bookings
      const [confBookings] = await conn.query(
        `SELECT booking_id, booking_code, start_time, end_time, duration_unit, booking_status
         FROM eq_rental_booking
         WHERE equipment_id = ? AND rental_date = ? AND booking_status IN ('CONFIRMED', 'IN_PROGRESS')`,
        [eq.equipment_id, rentalDate]
      );
      const chosenUnit = durationUnit || eq.primary_pricing_unit || 'HOUR';
      const conflict = confBookings.find((b) =>
        timesOverlap(startTime, endTime, b.start_time, b.end_time, chosenUnit, b.duration_unit)
      );
      if (conflict) {
        const err = new Error(
          `This equipment already has a ${conflict.booking_status.toLowerCase()} booking (${conflict.start_time}–${conflict.end_time}) on ${rentalDate}. Please pick another date or time slot.`
        );
        err.status = 409;
        throw err;
      }

      const pricing = computeBookingPricing(eq, {
        durationValue,
        durationUnit: chosenUnit,
        operatorRequired: Boolean(operatorRequired),
        transportRequired: Boolean(transportRequired),
        otherCharges,
      });

      const bookingCode = `EQB-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
      const [ins] = await conn.query(
        `INSERT INTO eq_rental_booking (
           booking_code, equipment_id, renter_user_id, owner_user_id,
           rental_date, start_time, end_time, duration_value, duration_unit,
           farm_location, district_id, mandal_id, village_id, required_service,
           operator_required, transport_required, additional_instructions,
           unit_rate, base_rental_amount, operator_charge_amount, transport_charge_amount, other_charges_amount,
           total_rental_charges, security_deposit_amount, grand_payable_amount,
           booking_status, payment_status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REQUESTED', 'PENDING')`,
        [
          bookingCode,
          eq.equipment_id,
          req.user.user_id,
          eq.owner_user_id,
          rentalDate,
          startTime,
          endTime,
          pricing.durationValue,
          pricing.durationUnit,
          String(farmLocation).trim(),
          districtId ? Number(districtId) : eq.district_id,
          mandalId ? Number(mandalId) : eq.mandal_id,
          villageId ? Number(villageId) : null,
          requiredService || null,
          operatorRequired && eq.operator_available ? 1 : 0,
          transportRequired && eq.delivery_available ? 1 : 0,
          additionalInstructions || null,
          pricing.unitRate,
          pricing.baseRentalAmount,
          pricing.operatorChargeAmount,
          pricing.transportChargeAmount,
          pricing.otherChargesAmount,
          pricing.totalRentalCharges,
          pricing.securityDepositAmount,
          pricing.grandPayableAmount,
        ]
      );

      await conn.query(
        `INSERT INTO eq_rental_status_log (booking_id, from_status, to_status, changed_by_user_id, remarks)
         VALUES (?, NULL, 'REQUESTED', ?, ?)`,
        [ins.insertId, req.user.user_id, 'Booking request submitted by farmer']
      );

      await conn.query(
        `UPDATE eq_rental_listing SET bookings_count = bookings_count + 1 WHERE equipment_id = ?`,
        [eq.equipment_id]
      );

      return { bookingId: ins.insertId, bookingCode, ownerUserId: eq.owner_user_id, equipmentName: eq.equipment_name, pricing };
    });

    try {
      await createAndSendNotification({
        userId: result.ownerUserId,
        type: 'NEW_ENQUIRY',
        titleEn: 'New Equipment Rental Request',
        titleTe: 'కొత్త యంత్ర అద్దె అభ్యర్థన',
        bodyEn: `${req.user.full_name} requested ${result.equipmentName} on ${rentalDate} (${result.bookingCode}).`,
        bodyTe: `${req.user.full_name} ${rentalDate} తేదీకి ${result.equipmentName} అద్దెకు అడిగారు (${result.bookingCode}).`,
        referenceType: 'EQUIPMENT_BOOKING',
        referenceId: result.bookingId,
      });
    } catch { /* non-fatal notification */ }

    res.status(201).json({
      success: true,
      bookingId: result.bookingId,
      bookingCode: result.bookingCode,
      pricing: result.pricing,
      message: 'Rental booking request submitted successfully!',
    });
  } catch (err) {
    next(err);
  }
}

async function transitionBookingWithLock({ bookingId, nextStatus, actorUserId, remarks = null, paymentStatus = null, extraUpdate = {} }) {
  const ts = nowSql();
  return db.transaction(async (conn) => {
    const [bRows] = await conn.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    if (bRows.length === 0) {
      const err = new Error('Booking not found');
      err.status = 404;
      throw err;
    }
    const booking = bRows[0];

    // Prevent overlapping CONFIRMED / IN_PROGRESS bookings at acceptance & confirmation time
    if (['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'].includes(nextStatus)) {
      const [conflicts] = await conn.query(
        `SELECT booking_id, booking_code, start_time, end_time, duration_unit, booking_status
         FROM eq_rental_booking
         WHERE equipment_id = ? AND rental_date = ? AND booking_id != ? AND booking_status IN ('CONFIRMED', 'IN_PROGRESS')`,
        [booking.equipment_id, booking.rental_date, bookingId]
      );
      const hit = conflicts.find((c) =>
        timesOverlap(booking.start_time, booking.end_time, c.start_time, c.end_time, booking.duration_unit, c.duration_unit)
      );
      if (hit) {
        const err = new Error(
          `Cannot mark ${nextStatus}: overlaps with ${hit.booking_code} (${hit.start_time}–${hit.end_time}) on ${booking.rental_date}.`
        );
        err.status = 409;
        throw err;
      }
    }

    const acceptedAt = nextStatus === 'ACCEPTED' ? ts : booking.accepted_at;
    const confirmedAt = nextStatus === 'CONFIRMED' ? ts : booking.confirmed_at;
    const startedAt = nextStatus === 'IN_PROGRESS' ? ts : booking.started_at;
    const completedAt = nextStatus === 'COMPLETED' ? ts : booking.completed_at;
    const cancelledAt = nextStatus === 'CANCELLED' ? ts : booking.cancelled_at;

    await conn.query(
      `UPDATE eq_rental_booking SET
         booking_status = ?,
         payment_status = COALESCE(?, payment_status),
         owner_remarks = COALESCE(?, owner_remarks),
         cancellation_reason = COALESCE(?, cancellation_reason),
         cancelled_by_user_id = COALESCE(?, cancelled_by_user_id),
         dispute_reason = COALESCE(?, dispute_reason),
         renter_handover_confirmed = COALESCE(?, renter_handover_confirmed),
         renter_return_confirmed = COALESCE(?, renter_return_confirmed),
         owner_handover_confirmed = COALESCE(?, owner_handover_confirmed),
         accepted_at = ?, confirmed_at = ?, started_at = ?, completed_at = ?, cancelled_at = ?,
         updated_at = ?
       WHERE booking_id = ?`,
      [
        nextStatus,
        paymentStatus || null,
        extraUpdate.ownerRemarks ?? null,
        extraUpdate.cancellationReason ?? null,
        extraUpdate.cancelledByUserId ?? null,
        extraUpdate.disputeReason ?? null,
        extraUpdate.renterHandover ?? null,
        extraUpdate.renterReturn ?? null,
        extraUpdate.ownerHandover ?? null,
        acceptedAt,
        confirmedAt,
        startedAt,
        completedAt,
        cancelledAt,
        ts,
        bookingId,
      ]
    );

    await conn.query(
      `INSERT INTO eq_rental_status_log (booking_id, from_status, to_status, changed_by_user_id, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [bookingId, booking.booking_status, nextStatus, actorUserId, remarks]
    );

    return { booking, nextStatus };
  });
}

async function ownerUpdateBookingStatus(req, res, next) {
  try {
    const bookingId = Number(req.params.id);
    const { status, ownerRemarks, paymentStatus } = req.body || {};
    const valid = ['ACCEPTED', 'REJECTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: true, message: 'Invalid status transition' });
    }

    const [rows] = await db.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Booking not found' });
    const booking = rows[0];
    if (booking.owner_user_id !== req.user.user_id && !['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role)) {
      return res.status(403).json({ error: true, message: 'Unauthorized' });
    }

    // Validate workflow transitions
    const allowedFrom = {
      ACCEPTED: ['REQUESTED'],
      REJECTED: ['REQUESTED', 'ACCEPTED'],
      CONFIRMED: ['REQUESTED', 'ACCEPTED'],
      IN_PROGRESS: ['CONFIRMED', 'ACCEPTED'],
      COMPLETED: ['IN_PROGRESS', 'CONFIRMED'],
    };
    if (!allowedFrom[status].includes(booking.booking_status)) {
      return res.status(400).json({ error: true, message: `Cannot change status from ${booking.booking_status} to ${status}` });
    }

    await transitionBookingWithLock({
      bookingId,
      nextStatus: status,
      actorUserId: req.user.user_id,
      remarks: ownerRemarks || `Owner set booking to ${status}`,
      paymentStatus,
      extraUpdate: {
        ownerRemarks,
        ownerHandover: status === 'IN_PROGRESS' ? 1 : null,
      },
    });

    try {
      await createAndSendNotification({
        userId: booking.renter_user_id,
        type: 'LISTING_APPROVED',
        titleEn: `Equipment Booking ${status}`,
        titleTe: `యంత్ర అద్దె స్థితి: ${status}`,
        bodyEn: `Your rental booking ${booking.booking_code} is now ${status}.`,
        bodyTe: `మీ యంత్ర అద్దె బుకింగ్ ${booking.booking_code} స్థితి ${status} కు మార్చబడింది.`,
        referenceType: 'EQUIPMENT_BOOKING',
        referenceId: bookingId,
      });
    } catch { /* non-fatal */ }

    res.json({ success: true, bookingStatus: status, message: `Booking ${booking.booking_code} updated to ${status}` });
  } catch (err) {
    next(err);
  }
}

async function renterUpdateBooking(req, res, next) {
  try {
    const bookingId = Number(req.params.id);
    const { action, cancellationReason, disputeReason } = req.body || {};
    const [rows] = await db.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Booking not found' });
    const booking = rows[0];
    if (booking.renter_user_id !== req.user.user_id && !['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role)) {
      return res.status(403).json({ error: true, message: 'Unauthorized' });
    }

    if (action === 'CONFIRM_BOOKING') {
      if (booking.booking_status !== 'ACCEPTED') {
        return res.status(400).json({ error: true, message: 'Only ACCEPTED bookings can be confirmed by the farmer.' });
      }
      await transitionBookingWithLock({
        bookingId,
        nextStatus: 'CONFIRMED',
        actorUserId: req.user.user_id,
        remarks: 'Confirmed by farmer after owner acceptance',
      });
      return res.json({ success: true, bookingStatus: 'CONFIRMED' });
    }

    if (action === 'CONFIRM_HANDOVER') {
      if (!['CONFIRMED', 'IN_PROGRESS'].includes(booking.booking_status)) {
        return res.status(400).json({ error: true, message: 'Booking must be CONFIRMED to confirm handover.' });
      }
      await transitionBookingWithLock({
        bookingId,
        nextStatus: 'IN_PROGRESS',
        actorUserId: req.user.user_id,
        remarks: 'Equipment handover confirmed by farmer',
        extraUpdate: { renterHandover: 1 },
      });
      return res.json({ success: true, bookingStatus: 'IN_PROGRESS' });
    }

    if (action === 'CONFIRM_RETURN') {
      if (booking.booking_status !== 'IN_PROGRESS') {
        return res.status(400).json({ error: true, message: 'Only IN_PROGRESS rentals can confirm return completion.' });
      }
      await transitionBookingWithLock({
        bookingId,
        nextStatus: 'COMPLETED',
        actorUserId: req.user.user_id,
        remarks: 'Equipment return & completion confirmed by farmer',
        extraUpdate: { renterReturn: 1 },
      });
      return res.json({ success: true, bookingStatus: 'COMPLETED' });
    }

    if (action === 'CANCEL') {
      if (!['REQUESTED', 'ACCEPTED', 'CONFIRMED'].includes(booking.booking_status)) {
        return res.status(400).json({ error: true, message: 'Completed, in-progress, or already closed bookings cannot be cancelled directly.' });
      }
      await transitionBookingWithLock({
        bookingId,
        nextStatus: 'CANCELLED',
        actorUserId: req.user.user_id,
        remarks: cancellationReason || 'Cancelled by farmer',
        extraUpdate: {
          cancellationReason: cancellationReason || 'Cancelled by renter',
          cancelledByUserId: req.user.user_id,
        },
      });
      return res.json({ success: true, bookingStatus: 'CANCELLED' });
    }

    if (action === 'DISPUTE') {
      if (!['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.booking_status)) {
        return res.status(400).json({ error: true, message: 'Disputes can only be raised for confirmed, active, or completed rentals.' });
      }
      await transitionBookingWithLock({
        bookingId,
        nextStatus: 'DISPUTED',
        actorUserId: req.user.user_id,
        remarks: disputeReason || 'Dispute raised by farmer',
        extraUpdate: { disputeReason: disputeReason || 'Dispute raised regarding rental service' },
      });
      return res.json({ success: true, bookingStatus: 'DISPUTED' });
    }

    return res.status(400).json({ error: true, message: 'Unknown booking action' });
  } catch (err) {
    next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    await expireStaleRequests();
    const uid = req.user.user_id;
    const [bookings] = await db.query(
      `SELECT b.*,
              l.equipment_name, l.brand, l.model, l.capacity_hp, l.fuel_policy,
              c.name_en AS category_name_en, c.name_te AS category_name_te, c.image_url AS category_image_url,
              ou.full_name AS owner_name, ou.mobile_number AS owner_mobile,
              d.district_name_en, m.mandal_name_en,
              r.review_id, r.rating AS my_rating, r.review_text AS my_review_text,
              (SELECT file_url FROM eq_rental_media WHERE equipment_id = l.equipment_id AND media_type = 'IMAGE' ORDER BY is_primary DESC, media_id ASC LIMIT 1) AS equipment_photo
       FROM eq_rental_booking b
       JOIN eq_rental_listing l ON l.equipment_id = b.equipment_id
       JOIN eq_rental_category c ON c.category_id = l.category_id
       JOIN usr_user_mst ou ON ou.user_id = b.owner_user_id
       LEFT JOIN mst_district d ON d.district_id = b.district_id
       LEFT JOIN mst_mandal m ON m.mandal_id = b.mandal_id
       LEFT JOIN eq_rental_review r ON r.booking_id = b.booking_id
       WHERE b.renter_user_id = ?
       ORDER BY b.created_at DESC`,
      [uid]
    );

    const kpis = {
      requested: bookings.filter((b) => b.booking_status === 'REQUESTED').length,
      accepted: bookings.filter((b) => b.booking_status === 'ACCEPTED').length,
      confirmed: bookings.filter((b) => b.booking_status === 'CONFIRMED').length,
      active: bookings.filter((b) => b.booking_status === 'IN_PROGRESS').length,
      completed: bookings.filter((b) => b.booking_status === 'COMPLETED').length,
      cancelled: bookings.filter((b) => ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.booking_status)).length,
      disputed: bookings.filter((b) => b.booking_status === 'DISPUTED').length,
    };

    res.json({ success: true, kpis, bookings });
  } catch (err) {
    next(err);
  }
}

async function submitBookingReview(req, res, next) {
  try {
    const bookingId = Number(req.params.id);
    const { rating, ownerRating, reviewText } = req.body || {};
    const numRating = Math.min(5, Math.max(1, Number(rating || 5)));
    const numOwnerRating = Math.min(5, Math.max(1, Number(ownerRating || numRating)));

    const [rows] = await db.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Booking not found' });
    const booking = rows[0];
    if (booking.renter_user_id !== req.user.user_id) {
      return res.status(403).json({ error: true, message: 'Only the renter can review this booking.' });
    }
    if (booking.booking_status !== 'COMPLETED') {
      return res.status(400).json({ error: true, message: 'Reviews can only be submitted after rental completion.' });
    }

    await db.transaction(async (conn) => {
      const [existing] = await conn.query(`SELECT review_id FROM eq_rental_review WHERE booking_id = ?`, [bookingId]);
      if (existing.length > 0) {
        await conn.query(
          `UPDATE eq_rental_review SET rating = ?, owner_rating = ?, review_text = ? WHERE booking_id = ?`,
          [numRating, numOwnerRating, reviewText || null, bookingId]
        );
      } else {
        await conn.query(
          `INSERT INTO eq_rental_review (booking_id, equipment_id, reviewer_user_id, owner_user_id, rating, owner_rating, review_text)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [bookingId, booking.equipment_id, req.user.user_id, booking.owner_user_id, numRating, numOwnerRating, reviewText || null]
        );
      }

      const [agg] = await conn.query(
        `SELECT COUNT(*) AS cnt, ROUND(AVG(rating), 2) AS avgRating FROM eq_rental_review WHERE equipment_id = ?`,
        [booking.equipment_id]
      );
      await conn.query(
        `UPDATE eq_rental_listing SET avg_rating = ?, reviews_count = ? WHERE equipment_id = ?`,
        [Number(agg[0]?.avgRating || numRating), Number(agg[0]?.cnt || 1), booking.equipment_id]
      );
    });

    res.json({ success: true, message: 'Thank you for submitting your rating and review!' });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// 5. ADMIN DASHBOARD & ANALYTICS REPORTS
// ---------------------------------------------------------------------------
async function adminGetOverview(_req, res, next) {
  try {
    await expireStaleRequests();
    const [categories] = await db.query(
      `SELECT c.*,
              (SELECT COUNT(*) FROM eq_rental_listing l WHERE l.category_id = c.category_id) AS total_listings
       FROM eq_rental_category c
       ORDER BY c.display_order ASC, c.category_id ASC`
    );

    const [eqRows] = await db.query(
      `SELECT l.*,
              c.name_en AS category_name_en, c.image_url AS category_image_url,
              d.district_name_en, m.mandal_name_en, v.village_name_en,
              u.full_name AS owner_name, u.mobile_number AS owner_mobile, u.verification_status AS owner_user_status
       FROM eq_rental_listing l
       JOIN eq_rental_category c ON c.category_id = l.category_id
       JOIN mst_district d ON d.district_id = l.district_id
       JOIN mst_mandal m ON m.mandal_id = l.mandal_id
       LEFT JOIN mst_village v ON v.village_id = l.village_id
       JOIN usr_user_mst u ON u.user_id = l.owner_user_id
       ORDER BY l.created_at DESC`
    );
    const equipment = await attachMediaToListings(eqRows);

    const [bookings] = await db.query(
      `SELECT b.*,
              l.equipment_name, l.brand, l.model,
              c.name_en AS category_name_en,
              d.district_name_en,
              ru.full_name AS renter_name, ru.mobile_number AS renter_mobile,
              ou.full_name AS owner_name, ou.mobile_number AS owner_mobile
       FROM eq_rental_booking b
       JOIN eq_rental_listing l ON l.equipment_id = b.equipment_id
       JOIN eq_rental_category c ON c.category_id = l.category_id
       LEFT JOIN mst_district d ON d.district_id = l.district_id
       JOIN usr_user_mst ru ON ru.user_id = b.renter_user_id
       JOIN usr_user_mst ou ON ou.user_id = b.owner_user_id
       ORDER BY b.created_at DESC`
    );

    // 6 Admin Reports
    const [districtReport] = await db.query(
      `SELECT d.district_id, d.district_name_en, d.district_name_te,
              COUNT(l.equipment_id) AS totalListings,
              SUM(CASE WHEN l.listing_status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeListings,
              COALESCE(SUM(l.bookings_count), 0) AS totalBookings
       FROM mst_district d
       LEFT JOIN eq_rental_listing l ON l.district_id = d.district_id
       GROUP BY d.district_id, d.district_name_en, d.district_name_te
       ORDER BY totalListings DESC, d.district_name_en ASC`
    );

    const [categoryReport] = await db.query(
      `SELECT c.category_id, c.name_en, c.name_te,
              COUNT(DISTINCT l.equipment_id) AS equipmentCount,
              COUNT(b.booking_id) AS bookingsCount,
              SUM(CASE WHEN b.booking_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedCount,
              COALESCE(SUM(CASE WHEN b.booking_status IN ('CONFIRMED','IN_PROGRESS','COMPLETED') THEN b.total_rental_charges ELSE 0 END), 0) AS rentalVolume
       FROM eq_rental_category c
       LEFT JOIN eq_rental_listing l ON l.category_id = c.category_id
       LEFT JOIN eq_rental_booking b ON b.equipment_id = l.equipment_id
       GROUP BY c.category_id, c.name_en, c.name_te
       ORDER BY bookingsCount DESC, equipmentCount DESC`
    );

    const [ownerReport] = await db.query(
      `SELECT u.user_id, u.full_name AS ownerName, u.mobile_number AS ownerMobile, u.verification_status AS userVerificationStatus,
              COUNT(DISTINCT l.equipment_id) AS equipmentCount,
              MAX(l.owner_verified) AS ownerVerified,
              COUNT(b.booking_id) AS totalBookings,
              COALESCE(SUM(CASE WHEN b.booking_status = 'COMPLETED' OR b.payment_status = 'PAID' THEN b.total_rental_charges ELSE 0 END), 0) AS earnings
       FROM eq_rental_listing l
       JOIN usr_user_mst u ON u.user_id = l.owner_user_id
       LEFT JOIN eq_rental_booking b ON b.equipment_id = l.equipment_id
       GROUP BY u.user_id, u.full_name, u.mobile_number, u.verification_status
       ORDER BY earnings DESC, totalBookings DESC`
    );

    const totalRequests = bookings.length;
    const acceptedCount = bookings.filter((b) => ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.booking_status)).length;
    const confirmedCount = bookings.filter((b) => ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.booking_status)).length;
    const completedCount = bookings.filter((b) => b.booking_status === 'COMPLETED').length;
    const disputedCount = bookings.filter((b) => b.booking_status === 'DISPUTED').length;
    const bookingConversion = {
      totalRequests,
      acceptedCount,
      confirmedCount,
      completedCount,
      disputedCount,
      cancelledOrRejected: bookings.filter((b) => ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.booking_status)).length,
      conversionRatePct: totalRequests > 0 ? Math.round((confirmedCount / totalRequests) * 1000) / 10 : 0,
      completionRatePct: totalRequests > 0 ? Math.round((completedCount / totalRequests) * 1000) / 10 : 0,
    };

    const availabilityReport = {
      total: equipment.length,
      active: equipment.filter((e) => e.listing_status === 'ACTIVE').length,
      draft: equipment.filter((e) => e.listing_status === 'DRAFT').length,
      inactive: equipment.filter((e) => e.listing_status === 'INACTIVE').length,
      suspendedOrRejected: equipment.filter((e) => ['SUSPENDED', 'REJECTED'].includes(e.admin_approval_status) || ['SUSPENDED', 'REJECTED'].includes(e.listing_status)).length,
      operatorProvided: equipment.filter((e) => Number(e.operator_available) === 1).length,
      deliveryProvided: equipment.filter((e) => Number(e.delivery_available) === 1).length,
    };

    const transactionReport = bookings.map((b) => ({
      booking_id: b.booking_id,
      booking_code: b.booking_code,
      rental_date: b.rental_date,
      equipment_name: b.equipment_name,
      renter_name: b.renter_name,
      owner_name: b.owner_name,
      total_rental_charges: b.total_rental_charges,
      security_deposit_amount: b.security_deposit_amount,
      grand_payable_amount: b.grand_payable_amount,
      booking_status: b.booking_status,
      payment_status: b.payment_status,
    }));

    res.json({
      success: true,
      kpis: {
        totalCategories: categories.length,
        totalEquipment: equipment.length,
        pendingApprovals: equipment.filter((e) => e.admin_approval_status === 'PENDING').length,
        totalBookings: bookings.length,
        disputedBookings: disputedCount,
        totalRentalGmv: bookings
          .filter((b) => ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.booking_status))
          .reduce((acc, b) => acc + Number(b.total_rental_charges || 0), 0),
      },
      categories,
      equipment,
      bookings,
      reports: {
        districtReport,
        categoryReport,
        ownerReport,
        bookingConversion,
        availabilityReport,
        transactionReport,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function adminCreateCategory(req, res, next) {
  try {
    const { categoryCode, nameEn, nameTe, descriptionEn, descriptionTe, imageUrl, displayOrder } = req.body || {};
    if (!categoryCode || !nameEn) {
      return res.status(400).json({ error: true, message: 'Category code and English name are required.' });
    }
    const code = String(categoryCode).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const [ins] = await db.execute(
      `INSERT INTO eq_rental_category (category_code, name_en, name_te, description_en, description_te, image_url, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        code,
        nameEn,
        nameTe || nameEn,
        descriptionEn || null,
        descriptionTe || null,
        imageUrl || '/equipment/cat-other.jpg',
        Number(displayOrder || 99),
      ]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_EQUIPMENT_CATEGORY',
      targetTable: 'eq_rental_category',
      targetId: ins.insertId,
      details: { code, nameEn },
    });
    res.status(201).json({ success: true, categoryId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateCategory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { nameEn, nameTe, descriptionEn, descriptionTe, imageUrl, displayOrder, isActive } = req.body || {};
    await db.execute(
      `UPDATE eq_rental_category SET
         name_en = COALESCE(?, name_en),
         name_te = COALESCE(?, name_te),
         description_en = COALESCE(?, description_en),
         description_te = COALESCE(?, description_te),
         image_url = COALESCE(?, image_url),
         display_order = COALESCE(?, display_order),
         is_active = COALESCE(?, is_active),
         updated_at = ?
       WHERE category_id = ?`,
      [
        nameEn || null,
        nameTe || null,
        descriptionEn !== undefined ? descriptionEn : null,
        descriptionTe !== undefined ? descriptionTe : null,
        imageUrl || null,
        displayOrder !== undefined ? Number(displayOrder) : null,
        isActive !== undefined ? (isActive ? 1 : 0) : null,
        nowSql(),
        id,
      ]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function adminModerateEquipment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { adminApprovalStatus, listingStatus, ownerVerified, approvalRemarks } = req.body || {};
    const [rows] = await db.query(`SELECT * FROM eq_rental_listing WHERE equipment_id = ?`, [id]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Equipment not found' });

    const nextApproval = adminApprovalStatus || rows[0].admin_approval_status;
    let nextListingStatus = listingStatus || rows[0].listing_status;
    if (nextApproval === 'REJECTED') nextListingStatus = 'REJECTED';
    if (nextApproval === 'SUSPENDED') nextListingStatus = 'SUSPENDED';
    if (nextApproval === 'APPROVED' && ['PENDING_APPROVAL', 'REJECTED', 'SUSPENDED'].includes(rows[0].listing_status) && !listingStatus) {
      nextListingStatus = 'ACTIVE';
    }

    await db.execute(
      `UPDATE eq_rental_listing SET
         admin_approval_status = ?,
         listing_status = ?,
         owner_verified = COALESCE(?, owner_verified),
         approval_remarks = COALESCE(?, approval_remarks),
         approved_by = ?,
         approved_at = ?,
         updated_at = ?
       WHERE equipment_id = ?`,
      [
        nextApproval,
        nextListingStatus,
        ownerVerified !== undefined ? (ownerVerified ? 1 : 0) : null,
        approvalRemarks || null,
        req.user.user_id,
        nowSql(),
        nowSql(),
        id,
      ]
    );

    if (ownerVerified) {
      await db.execute(`UPDATE usr_user_mst SET verification_status = 'VERIFIED' WHERE user_id = ?`, [rows[0].owner_user_id]);
    }

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'MODERATE_EQUIPMENT_LISTING',
      targetTable: 'eq_rental_listing',
      targetId: id,
      details: { nextApproval, nextListingStatus, ownerVerified, approvalRemarks },
    });

    res.json({ success: true, adminApprovalStatus: nextApproval, listingStatus: nextListingStatus });
  } catch (err) {
    next(err);
  }
}

async function adminModerateBooking(req, res, next) {
  try {
    const bookingId = Number(req.params.id);
    const { bookingStatus, disputeResolutionNotes, adminNotes, paymentStatus } = req.body || {};
    const [rows] = await db.query(`SELECT * FROM eq_rental_booking WHERE booking_id = ?`, [bookingId]);
    if (rows.length === 0) return res.status(404).json({ error: true, message: 'Booking not found' });

    const targetStatus = bookingStatus || rows[0].booking_status;
    await transitionBookingWithLock({
      bookingId,
      nextStatus: targetStatus,
      actorUserId: req.user.user_id,
      remarks: adminNotes || disputeResolutionNotes || `Admin updated booking to ${targetStatus}`,
      paymentStatus,
    });
    await db.execute(
      `UPDATE eq_rental_booking SET dispute_resolution_notes = COALESCE(?, dispute_resolution_notes), admin_notes = COALESCE(?, admin_notes) WHERE booking_id = ?`,
      [disputeResolutionNotes || null, adminNotes || null, bookingId]
    );

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'MODERATE_EQUIPMENT_BOOKING',
      targetTable: 'eq_rental_booking',
      targetId: bookingId,
      details: { targetStatus, disputeResolutionNotes, adminNotes, paymentStatus },
    });

    res.json({ success: true, bookingStatus: targetStatus });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCategories,
  listMarketplaceEquipment,
  getHomeSections,
  getEquipmentDetail,
  calculateRentalCostEndpoint,
  createOwnerEquipment,
  updateOwnerEquipment,
  toggleOwnerEquipmentStatus,
  updateOwnerAvailability,
  getOwnerDashboard,
  createBooking,
  ownerUpdateBookingStatus,
  renterUpdateBooking,
  getMyBookings,
  submitBookingReview,
  adminGetOverview,
  adminCreateCategory,
  adminUpdateCategory,
  adminModerateEquipment,
  adminModerateBooking,
};
