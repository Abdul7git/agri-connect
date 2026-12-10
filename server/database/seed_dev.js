/**
 * DEVELOPMENT SAMPLE DATA SEEDER
 * WARNING: For local development and demonstration only.
 * Never run this script against a production database.
 */
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');
const env = require('../src/config/env');
const { runMigrations } = require('./migrate');

async function seedDevelopmentData() {
  if (env.nodeEnv === 'production' && !process.argv.includes('--force-dev-seed')) {
    throw new Error('Refusing to insert development sample data in NODE_ENV=production.');
  }

  await runMigrations({ withMasterSeed: true });

  const [existingAdmin] = await db.query('SELECT user_id FROM usr_user_mst WHERE mobile_number = ?', ['9000000001']);
  if (existingAdmin.length > 0) {
    // Ensure new Livestock sample listings exist on already-seeded dev databases
    const [existingLivestock] = await db.query(
      `SELECT l.listing_id FROM farmer_product_listing_t l
       JOIN mst_product_category c ON c.category_id = l.category_id
       WHERE c.category_code = 'LIVESTOCK' LIMIT 1`
    );
    if (existingLivestock.length === 0) {
      const [farmers] = await db.query(
        `SELECT fp.farmer_id, fp.district_id, fp.mandal_id, fp.village_id,
                ff.farm_id, COALESCE(ff.latitude, 16.3067) AS latitude, COALESCE(ff.longitude, 80.4365) AS longitude
         FROM farmer_profile_t fp
         JOIN farmer_farm_details_t ff ON ff.farmer_id = fp.farmer_id
         ORDER BY fp.farmer_id ASC LIMIT 3`
      );
      const getProdRow = async (code) => (await db.query('SELECT product_id, category_id FROM mst_products WHERE product_code = ?', [code]))[0][0];
      const getUnitId = async (code) => (await db.query('SELECT unit_id FROM mst_quantity_unit WHERE unit_code = ?', [code]))[0][0]?.unit_id;
      const getGradeId = async (code) => (await db.query('SELECT grade_id FROM mst_quality_grade WHERE grade_code = ?', [code]))[0][0]?.grade_id;
      const getVarId = async (code) => (await db.query('SELECT variety_id FROM mst_product_variety WHERE variety_code = ?', [code]))[0][0]?.variety_id;
      const cow = await getProdRow('DAIRY_COW');
      const buf = await getProdRow('BUFFALO');
      const gt = await getProdRow('GOAT');
      const hUnit = await getUnitId('HEAD');
      const gA = await getGradeId('GRADE_A');
      if (farmers.length > 0 && cow && buf && gt && hUnit && gA) {
        const todayStr = new Date().toISOString().slice(0, 10);
        const samples = [
          { f: farmers[0], p: cow, v: await getVarId('COW_ONGOLE'), qty: 2, price: 78000, milk: 12, preg: null, calv: 2, desc: 'Healthy vaccinated Ongole breed dairy cows (2nd lactation, 12L/day milk yield) available in Guntur.', img: '/crops/prod-cow.svg' },
          { f: farmers[Math.min(2, farmers.length - 1)], p: buf, v: await getVarId('BUF_MURRAH'), qty: 3, price: 92000, milk: 14, preg: 4, calv: 3, desc: 'Pure Murrah graded buffaloes (14L/day high-fat milk, dewormed & FMD vaccinated) near Gudivada.', img: '/crops/prod-buffalo.svg' },
          { f: farmers[Math.min(1, farmers.length - 1)], p: gt, v: await getVarId('GOAT_OSMANABADI'), qty: 12, price: 11500, milk: null, preg: null, calv: null, desc: 'Healthy 8-month Osmanabadi farm-raised goats, vaccinated and ready for dairy/breeding.', img: '/crops/prod-goat.svg' },
        ];
        for (const s of samples) {
          const [ins] = await db.execute(
            `INSERT INTO farmer_product_listing_t
             (farmer_id, farm_id, category_id, product_id, variety_id, milk_capacity_liters, pregnancy_months, calving_number, total_quantity, available_quantity, unit_id, expected_price, price_unit_id, harvest_status, expected_harvest_date, grade_id, delivery_option, description_text, district_id, mandal_id, village_id, latitude, longitude, listing_status, approved_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'READY_FOR_HARVEST', ?, ?, 'FARM_PICKUP', ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`,
            [s.f.farmer_id, s.f.farm_id, s.p.category_id, s.p.product_id, s.v, s.milk, s.preg, s.calv, s.qty, s.qty, hUnit, s.price, hUnit, todayStr, gA, s.desc, s.f.district_id, s.f.mandal_id, s.f.village_id, s.f.latitude, s.f.longitude, existingAdmin[0].user_id]
          );
          await db.execute(
            `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order) VALUES (?, 'IMAGE', ?, 1, 0)`,
            [ins.insertId, s.img]
          );
        }
        console.log('[DEV-SAMPLE-DATA] Added Livestock sample listings to existing dev DB.');
      }
    } else {
      // Backfill dairy cattle attributes on any existing seeded Cow/Buffalo listings missing them
      await db.execute(
        `UPDATE farmer_product_listing_t
         SET milk_capacity_liters = COALESCE(milk_capacity_liters, 12),
             calving_number = COALESCE(calving_number, 2)
         WHERE product_id IN (SELECT product_id FROM mst_products WHERE product_code = 'DAIRY_COW')`
      );
      await db.execute(
        `UPDATE farmer_product_listing_t
         SET milk_capacity_liters = COALESCE(milk_capacity_liters, 14),
             pregnancy_months = COALESCE(pregnancy_months, 4),
             calving_number = COALESCE(calving_number, 3)
         WHERE product_id IN (SELECT product_id FROM mst_products WHERE product_code = 'BUFFALO')`
      );
    }
    console.log('[DEV-SAMPLE-DATA] Sample records already exist. Skipping duplicate seed.');
    return;
  }

  const demoPassHash = await bcrypt.hash('AgriDemo@123', 10);

  // Helper lookups
  const getDistrict = async (code) => (await db.query('SELECT district_id FROM mst_district WHERE district_code = ?', [code]))[0][0].district_id;
  const getMandal = async (code) => (await db.query('SELECT mandal_id FROM mst_mandal WHERE mandal_code = ?', [code]))[0][0].mandal_id;
  const getVillage = async (code) => (await db.query('SELECT village_id, latitude, longitude FROM mst_village WHERE village_code = ?', [code]))[0][0];
  const getProduct = async (code) => (await db.query('SELECT product_id, category_id FROM mst_products WHERE product_code = ?', [code]))[0][0];
  const getVariety = async (code) => (await db.query('SELECT variety_id FROM mst_product_variety WHERE variety_code = ?', [code]))[0][0].variety_id;
  const getUnit = async (code) => (await db.query('SELECT unit_id FROM mst_quantity_unit WHERE unit_code = ?', [code]))[0][0].unit_id;
  const getGrade = async (code) => (await db.query('SELECT grade_id FROM mst_quality_grade WHERE grade_code = ?', [code]))[0][0].grade_id;

  const gntId = await getDistrict('GNT');
  const krsId = await getDistrict('KRS');
  const bptId = await getDistrict('BPT');

  // 1. Admin & Field Coordinators
  const [adminRes] = await db.execute(
    `INSERT INTO usr_user_mst (mobile_number, full_name, role, password_hash, preferred_language, verification_status, account_status)
     VALUES (?, ?, 'ADMIN', ?, 'en', 'VERIFIED', 'ACTIVE')`,
    ['9000000001', 'AgriConnect State Admin', demoPassHash]
  );
  const adminUserId = adminRes.insertId;

  const [coordGnt] = await db.execute(
    `INSERT INTO usr_user_mst (mobile_number, full_name, role, password_hash, preferred_language, verification_status, assigned_district_id)
     VALUES (?, ?, 'FIELD_COORDINATOR', ?, 'te', 'VERIFIED', ?)`,
    ['9000000002', 'Srinivasa Rao (Guntur FC)', demoPassHash, gntId]
  );
  const [coordKrs] = await db.execute(
    `INSERT INTO usr_user_mst (mobile_number, full_name, role, password_hash, preferred_language, verification_status, assigned_district_id)
     VALUES (?, ?, 'FIELD_COORDINATOR', ?, 'te', 'VERIFIED', ?)`,
    ['9000000003', 'Padmavathi Devi (Krishna FC)', demoPassHash, krsId]
  );

  // 2. Sample Farmers
  const farmersSeed = [
    {
      mobile: '9848011111',
      name: 'రామారావు కొమ్మినేని (Ramarao Kommineni)',
      cat: 'INDIVIDUAL',
      dist: 'GNT',
      mandal: 'GNT_TADIKONDA',
      village: 'V_LAM',
      acres: 6.5,
      verified: 'VERIFIED',
      lang: 'te',
    },
    {
      mobile: '9848022222',
      name: 'వెంకటేశ్వర్లు నల్లమోతు (Venkateswarlu N)',
      cat: 'FPO',
      fpo: 'Tenali Rythu Mithra FPO',
      dist: 'GNT',
      mandal: 'GNT_TENALI',
      village: 'V_ANGALAKUDURU',
      acres: 18.0,
      verified: 'VERIFIED',
      lang: 'te',
    },
    {
      mobile: '9848033333',
      name: 'సుబ్బారావు మందపాటి (Subbarao M)',
      cat: 'INDIVIDUAL',
      dist: 'KRS',
      mandal: 'KRS_GUDIVADA',
      village: 'V_MOTURU',
      acres: 8.0,
      verified: 'VERIFIED',
      lang: 'te',
    },
    {
      mobile: '9848044444',
      name: 'లక్ష్మీ నారాయణ (Lakshmi Narayana)',
      cat: 'TENANT',
      dist: 'BPT',
      mandal: 'BPT_BAPATLA',
      village: 'V_VEDULLAPALLI',
      acres: 4.5,
      verified: 'PENDING',
      lang: 'te',
    },
  ];

  const farmerIds = [];
  for (const f of farmersSeed) {
    const dId = await getDistrict(f.dist);
    const mId = await getMandal(f.mandal);
    const vObj = await getVillage(f.village);
    const [uRes] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, preferred_language, verification_status, assigned_district_id)
       VALUES (?, ?, 'FARMER', ?, ?, ?)`,
      [f.mobile, f.name, f.lang, f.verified, dId]
    );
    const userId = uRes.insertId;
    await db.execute(
      `INSERT INTO user_consent_t (user_id, share_phone_with_buyers, share_whatsapp_with_buyers, share_exact_farm_gps)
       VALUES (?, 1, 1, 1)`,
      [userId]
    );
    const [fRes] = await db.execute(
      `INSERT INTO farmer_profile_t (user_id, farmer_category, fpo_or_coop_name, district_id, mandal_id, village_id, latitude, longitude, whatsapp_number, total_land_acres, profile_completed, verified_by_coordinator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [userId, f.cat, f.fpo || null, dId, mId, vObj.village_id, vObj.latitude, vObj.longitude, f.mobile, f.acres, f.verified === 'VERIFIED' ? coordGnt.insertId : null]
    );
    const farmerId = fRes.insertId;
    const [farmRes] = await db.execute(
      `INSERT INTO farmer_farm_details_t (farmer_id, farm_name, district_id, mandal_id, village_id, survey_number, area_acres, irrigation_type, latitude, longitude, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'CANAL', ?, ?, 1)`,
      [farmerId, `${f.village.replace('V_', '')} Main Farm`, dId, mId, vObj.village_id, '142/2A', f.acres, vObj.latitude, vObj.longitude]
    );
    await db.execute(
      `INSERT INTO user_verification_t (user_id, verification_type, document_type, document_number_masked, assigned_coordinator_id, verification_status)
       VALUES (?, 'FARMER_KYC', 'Pattadar Passbook', 'XXXX-4821', ?, ?)`,
      [userId, dId === krsId ? coordKrs.insertId : coordGnt.insertId, f.verified]
    );
    farmerIds.push({ farmerId, userId, farmId: farmRes.insertId, dId, mId, vObj });
  }

  // 3. Sample Buyers
  const buyersSeed = [
    {
      mobile: '9912011111',
      name: 'Ramesh Babu Grandhi',
      biz: 'Sri Lakshmi Chilli Exports Pvt Ltd',
      cat: 'EXPORTER',
      dist: gntId,
      addr: 'Mirchi Yard Road, Guntur',
      lat: 16.2995,
      lng: 80.4218,
      prefs: [1, 2],
    },
    {
      mobile: '9912022222',
      name: 'Satyanarayana Rice Mills',
      biz: 'Annapurna Agro & Rice Millers',
      cat: 'MILLER',
      dist: krsId,
      addr: 'Autonagar, Gudivada, Krishna',
      lat: 16.4355,
      lng: 80.9956,
      prefs: [3, 5],
    },
    {
      mobile: '9912033333',
      name: 'Kiran Kumar Trading',
      biz: 'Coastal Fresh Wholesale Mart',
      cat: 'WHOLESALER',
      dist: bptId,
      addr: 'Market Yard, Bapatla',
      lat: 15.9044,
      lng: 80.4675,
      prefs: [9, 11, 12],
    },
  ];

  const buyerIds = [];
  for (const b of buyersSeed) {
    const [uRes] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, preferred_language, verification_status, assigned_district_id)
       VALUES (?, ?, 'BUYER', 'en', 'VERIFIED', ?)`,
      [b.mobile, b.name, b.dist]
    );
    await db.execute(`INSERT INTO user_consent_t (user_id) VALUES (?)`, [uRes.insertId]);
    const [bRes] = await db.execute(
      `INSERT INTO buyer_profile_t (user_id, business_name, buyer_category, gst_or_license_no, district_id, address_line, latitude, longitude, whatsapp_number, preferred_product_ids, profile_completed)
       VALUES (?, ?, ?, '37AABCU9603R1ZM', ?, ?, ?, ?, ?, ?, 1)`,
      [uRes.insertId, b.biz, b.cat, b.dist, b.addr, b.lat, b.lng, b.mobile, JSON.stringify(b.prefs)]
    );
    buyerIds.push({ buyerId: bRes.insertId, userId: uRes.insertId, dist: b.dist, lat: b.lat, lng: b.lng });
  }

  // 4. Sample Product Listings
  const today = new Date();
  const addDays = (days) => {
    const d = new Date(today.getTime() + days * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const qtlUnit = await getUnit('QUINTAL');
  const bagUnit = await getUnit('BAG');
  const kgUnit = await getUnit('KG');
  const tonneUnit = await getUnit('TONNE');
  const headUnit = await getUnit('HEAD');
  const gradeA = await getGrade('GRADE_A');
  const gradeB = await getGrade('GRADE_B');
  const gradeOrg = await getGrade('ORGANIC');

  const chilli = await getProduct('RED_CHILLI');
  const turmeric = await getProduct('TURMERIC');
  const paddy = await getProduct('PADDY');
  const blackGram = await getProduct('BLACK_GRAM');
  const cotton = await getProduct('COTTON');
  const banana = await getProduct('BANANA');
  const dairyCow = await getProduct('DAIRY_COW');
  const buffalo = await getProduct('BUFFALO');
  const goat = await getProduct('GOAT');

  const listingsSeed = [
    {
      farmer: farmerIds[0],
      product: chilli,
      varietyId: await getVariety('CHILLI_TEJA'),
      qty: 45,
      avail: 45,
      unit: qtlUnit,
      price: 18500,
      priceUnit: qtlUnit,
      status: 'ALREADY_HARVESTED',
      date: addDays(-3),
      grade: gradeA,
      delivery: 'BOTH',
      desc: 'Sun-dried Guntur Teja S17 chilli, deep red colour, low moisture (10%), stored in clean gunny bags.',
      img: '/crops/prod-chilli.svg',
    },
    {
      farmer: farmerIds[1],
      product: turmeric,
      varietyId: await getVariety('TURM_DUGGIRALA'),
      qty: 80,
      avail: 65,
      unit: qtlUnit,
      price: 14200,
      priceUnit: qtlUnit,
      status: 'READY_FOR_HARVEST',
      date: addDays(2),
      grade: gradeOrg,
      delivery: 'FARM_PICKUP',
      desc: 'Natural farming Duggirala turmeric finger from Tenali FPO members.',
      img: '/crops/prod-turmeric.svg',
    },
    {
      farmer: farmerIds[2],
      product: paddy,
      varietyId: await getVariety('PADDY_BPT5204'),
      qty: 250,
      avail: 250,
      unit: bagUnit,
      price: 2350,
      priceUnit: qtlUnit,
      status: 'UPCOMING',
      date: addDays(14),
      grade: gradeA,
      delivery: 'FARM_PICKUP',
      desc: 'BPT 5204 Sona Masoori paddy crop ready in 2 weeks near Gudivada.',
      img: '/crops/prod-paddy.svg',
    },
    {
      farmer: farmerIds[1],
      product: blackGram,
      varietyId: await getVariety('BG_LBG752'),
      qty: 30,
      avail: 30,
      unit: qtlUnit,
      price: 7800,
      priceUnit: qtlUnit,
      status: 'ALREADY_HARVESTED',
      date: addDays(-5),
      grade: gradeB,
      delivery: 'LOCAL_DELIVERY',
      desc: 'Clean LBG 752 Black Gram harvested and machine graded.',
      img: '/crops/prod-pulses.svg',
    },
    {
      farmer: farmerIds[0],
      product: cotton,
      varietyId: await getVariety('COTTON_MCU5'),
      qty: 40,
      avail: 40,
      unit: qtlUnit,
      price: 7100,
      priceUnit: qtlUnit,
      status: 'READY_FOR_HARVEST',
      date: addDays(4),
      grade: gradeA,
      delivery: 'FARM_PICKUP',
      desc: 'First-picking MCU-5 long staple cotton, bright white bolls.',
      img: '/crops/prod-cotton.svg',
    },
    {
      farmer: farmerIds[3],
      product: banana,
      varietyId: await getVariety('BAN_CHAKKARAKELI'),
      qty: 12,
      avail: 12,
      unit: tonneUnit,
      price: 22,
      priceUnit: kgUnit,
      status: 'UPCOMING',
      date: addDays(10),
      grade: gradeA,
      delivery: 'BOTH',
      desc: 'Fresh Karpura Chakkarakeli banana bunches from Bapatla coastal belt.',
      img: '/crops/prod-banana.svg',
    },
    {
      farmer: farmerIds[0],
      product: dairyCow,
      varietyId: await getVariety('COW_ONGOLE'),
      milk: 12,
      preg: null,
      calv: 2,
      qty: 2,
      avail: 2,
      unit: headUnit,
      price: 78000,
      priceUnit: headUnit,
      status: 'READY_FOR_HARVEST',
      date: addDays(0),
      grade: gradeA,
      delivery: 'FARM_PICKUP',
      desc: 'Healthy vaccinated Ongole breed dairy cows (2nd lactation, 12L/day milk yield) available in Guntur.',
      img: '/crops/prod-cow.svg',
    },
    {
      farmer: farmerIds[2],
      product: buffalo,
      varietyId: await getVariety('BUF_MURRAH'),
      milk: 14,
      preg: 4,
      calv: 3,
      qty: 3,
      avail: 3,
      unit: headUnit,
      price: 92000,
      priceUnit: headUnit,
      status: 'READY_FOR_HARVEST',
      date: addDays(0),
      grade: gradeA,
      delivery: 'FARM_PICKUP',
      desc: 'Pure Murrah graded buffaloes (14L/day high-fat milk, dewormed & FMD vaccinated) near Gudivada.',
      img: '/crops/prod-buffalo.svg',
    },
    {
      farmer: farmerIds[1],
      product: goat,
      varietyId: await getVariety('GOAT_OSMANABADI'),
      qty: 12,
      avail: 12,
      unit: headUnit,
      price: 11500,
      priceUnit: headUnit,
      status: 'READY_FOR_HARVEST',
      date: addDays(0),
      grade: gradeA,
      delivery: 'BOTH',
      desc: 'Healthy 8-month Osmanabadi farm-raised goats, vaccinated and ready for dairy/breeding.',
      img: '/crops/prod-goat.svg',
    },
  ];

  const listingIds = [];
  for (const l of listingsSeed) {
    const [res] = await db.execute(
      `INSERT INTO farmer_product_listing_t
       (farmer_id, farm_id, category_id, product_id, variety_id, milk_capacity_liters, pregnancy_months, calving_number, total_quantity, available_quantity, unit_id, expected_price, price_unit_id, harvest_status, expected_harvest_date, grade_id, delivery_option, description_text, district_id, mandal_id, village_id, latitude, longitude, listing_status, approved_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`,
      [
        l.farmer.farmerId,
        l.farmer.farmId,
        l.product.category_id,
        l.product.product_id,
        l.varietyId,
        l.milk ?? null,
        l.preg ?? null,
        l.calv ?? null,
        l.qty,
        l.avail,
        l.unit,
        l.price,
        l.priceUnit,
        l.status,
        l.date,
        l.grade,
        l.delivery,
        l.desc,
        l.farmer.dId,
        l.farmer.mId,
        l.farmer.vObj.village_id,
        l.farmer.vObj.latitude,
        l.farmer.vObj.longitude,
        adminUserId,
      ]
    );
    await db.execute(
      `INSERT INTO farmer_listing_media_t (listing_id, media_type, file_url, is_primary, display_order)
       VALUES (?, 'IMAGE', ?, 1, 0)`,
      [res.insertId, l.img]
    );
    listingIds.push(res.insertId);
  }

  // 5. Sample Buyer Requirements
  const [req1] = await db.execute(
    `INSERT INTO buyer_requirement_t
     (buyer_id, category_id, product_id, variety_id, required_quantity, unit_id, min_price, max_price, price_unit_id, preferred_grade_id, required_by_date, delivery_district_id, delivery_location_text, delivery_lat, delivery_lng, max_distance_km, notes)
     VALUES (?, ?, ?, ?, 30, ?, 17500, 19500, ?, ?, ?, ?, 'Guntur Mirchi Yard', 16.2995, 80.4218, 100, 'Need export quality Teja S17 dry chilli')`,
    [buyerIds[0].buyerId, chilli.category_id, chilli.product_id, await getVariety('CHILLI_TEJA'), qtlUnit, qtlUnit, gradeA, addDays(15), gntId]
  );

  await db.execute(
    `INSERT INTO buyer_requirement_t
     (buyer_id, category_id, product_id, variety_id, required_quantity, unit_id, min_price, max_price, price_unit_id, preferred_grade_id, required_by_date, delivery_district_id, delivery_location_text, delivery_lat, delivery_lng, max_distance_km, notes)
     VALUES (?, ?, ?, ?, 200, ?, 2100, 2500, ?, ?, ?, ?, 'Gudivada Rice Mill', 16.4355, 80.9956, 100, 'Looking for BPT 5204 Sona Masoori fresh harvest')`,
    [buyerIds[1].buyerId, paddy.category_id, paddy.product_id, await getVariety('PADDY_BPT5204'), bagUnit, qtlUnit, gradeA, addDays(25), krsId]
  );

  // 6. Sample Enquiry, Favourite, Notification, Audit Log
  await db.execute(
    `INSERT INTO buyer_listing_enquiry_t
     (listing_id, buyer_id, farmer_id, requested_quantity, unit_id, offered_price, message_text, preferred_contact_mode, enquiry_status)
     VALUES (?, ?, ?, 25, ?, 18300, 'Interested in inspecting 25 Quintals Teja chilli this Friday.', 'WHATSAPP', 'NEW')`,
    [listingIds[0], buyerIds[0].buyerId, farmerIds[0].farmerId, qtlUnit]
  );
  await db.execute(`UPDATE farmer_product_listing_t SET enquiries_count = 1 WHERE listing_id = ?`, [listingIds[0]]);

  await db.execute(
    `INSERT INTO buyer_favourite_t (buyer_id, listing_id, farmer_id) VALUES (?, ?, ?)`,
    [buyerIds[0].buyerId, listingIds[0], farmerIds[0].farmerId]
  );

  await db.execute(
    `INSERT INTO notification_t (user_id, notification_type, title_en, title_te, body_en, body_te, reference_type, reference_id)
     VALUES (?, 'NEW_ENQUIRY', 'New Buyer Enquiry Received', 'కొత్త కొనుగోలుదారు విచారణ వచ్చింది',
     'Sri Lakshmi Chilli Exports requested 25 Quintals of Dry Red Chilli.',
     'శ్రీ లక్ష్మి చిల్లీ ఎక్స్‌పోర్ట్స్ వారు 25 క్వింటాళ్ల ఎండు మిర్చి కోసం విచారణ పంపారు.',
     'LISTING', ?)`,
    [farmerIds[0].userId, listingIds[0]]
  );

  await db.execute(
    `INSERT INTO notification_t (user_id, notification_type, title_en, title_te, body_en, body_te, reference_type, reference_id)
     VALUES (?, 'MATCH_FOUND', 'Matching Farmer Listing Found', 'మీ అవసరానికి సరిపోయే రైతు పంట దొరికింది',
     '1 farmer listing in Guntur matches your Dry Red Chilli requirement.',
     'గుంటూరులో మీ ఎండు మిర్చి అవసరానికి సరిపోయే రైతు పంట అందుబాటులో ఉంది.',
     'REQUIREMENT', ?)`,
    [buyerIds[0].userId, req1.insertId]
  );

  await db.execute(
    `INSERT INTO admin_action_log_t (actor_user_id, actor_role, action_type, target_table, target_id, details_json)
     VALUES (?, 'ADMIN', 'DEV_SEED', 'usr_user_mst', ?, ?)`,
    [adminUserId, adminUserId, JSON.stringify({ note: 'Initial development sample dataset loaded' })]
  );

  const { seedEquipmentRental } = require('./seed_equipment_rental');
  await seedEquipmentRental();

  console.log('[DEV-SAMPLE-DATA] Development seed data inserted successfully.');
}

if (require.main === module) {
  seedDevelopmentData()
    .then(async () => {
      await db.closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[DEV-SAMPLE-DATA] Seed failed:', err);
      await db.closeDb();
      process.exit(1);
    });
}

module.exports = { seedDevelopmentData };
