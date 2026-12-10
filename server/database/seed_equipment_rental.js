const db = require('../src/config/db');

const EQUIPMENT_CATEGORIES = [
  { code: 'TRACTORS', en: 'Tractors', te: 'ట్రాక్టర్లు', descEn: 'Heavy & mini tractors (35–75 HP) for ploughing, haulage & farm ops', descTe: 'దున్నడం మరియు రవాణా కోసం ట్రాక్టర్లు', img: '/equipment/cat-tractors.jpg', order: 1 },
  { code: 'ROTAVATORS', en: 'Rotavators', te: 'రోటవేటర్లు', descEn: 'Rotary tillers for fast seedbed preparation', descTe: 'భూమిని త్వరగా చదును చేసే రోటవేటర్లు', img: '/equipment/cat-rotavators.jpg', order: 2 },
  { code: 'CULTIVATORS', en: 'Cultivators', te: 'కల్టివేటర్లు', descEn: '9-tine & 11-tine spring-loaded cultivators', descTe: 'మట్టి దున్నే కల్టివేటర్లు', img: '/equipment/cat-cultivators.jpg', order: 3 },
  { code: 'PLOUGHS', en: 'Ploughs', te: 'నాగళ్లు (ప్లౌస్)', descEn: 'MB ploughs, reversible & disc ploughs', descTe: 'లోతుగా దున్నే నాగళ్లు', img: '/equipment/cat-ploughs.jpg', order: 4 },
  { code: 'COMBINE_HARVESTERS', en: 'Combine Harvesters', te: 'కంబైన్ హార్వెస్టర్లు', descEn: 'Paddy, maize & pulse combine harvesters', descTe: 'వరి, మొక్కజొన్న కోత యంత్రాలు', img: '/equipment/cat-harvesters.jpg', order: 5 },
  { code: 'REAPERS', en: 'Reapers', te: 'రీపర్లు', descEn: 'Reaper binders & self-propelled crop cutters', descTe: 'పంట కోత మరియు కట్ట కట్టే రీపర్లు', img: '/equipment/cat-reapers.jpg', order: 6 },
  { code: 'THRESHERS', en: 'Threshers', te: 'త్రెషర్లు (నూర్పిడి యంత్రాలు)', descEn: 'Multi-crop, maize & paddy threshers', descTe: 'ధాన్యం నూర్పిడి యంత్రాలు', img: '/equipment/cat-threshers.jpg', order: 7 },
  { code: 'SEED_DRILLS', en: 'Seed Drills', te: 'సీడ్ డ్రిల్స్ (విత్తన యంత్రాలు)', descEn: 'Tractor-mounted seed cum fertilizer drills', descTe: 'విత్తనాలు మరియు ఎరువులు వేసే యంత్రాలు', img: '/equipment/cat-seed-drills.jpg', order: 8 },
  { code: 'TRANSPLANTERS', en: 'Transplanters', te: 'ట్రాన్స్‌ప్లాంటర్లు (నాటు యంత్రాలు)', descEn: '6-row & 8-row paddy transplanters', descTe: 'వరి నాట్లు వేసే యంత్రాలు', img: '/equipment/cat-transplanters.jpg', order: 9 },
  { code: 'POWER_SPRAYERS', en: 'Power Sprayers', te: 'పవర్ స్ప్రేయర్లు', descEn: 'Tractor-mounted boom & high-pressure sprayers', descTe: 'అధిక ఒత్తిడి పిచికారీ యంత్రాలు', img: '/equipment/cat-power-sprayers.jpg', order: 10 },
  { code: 'DRONE_SPRAYERS', en: 'Drone Sprayers', te: 'డ్రోన్ స్ప్రేయర్లు', descEn: 'DGCA-certified agri spraying drones (10–16L)', descTe: 'వ్యవసాయ మందుల పిచికారీ డ్రోన్లు', img: '/equipment/cat-drone-sprayers.jpg', order: 11 },
  { code: 'WATER_PUMPS', en: 'Water Pumps', te: 'నీటి పంపులు', descEn: 'High-head diesel & dewatering agricultural pumps', descTe: 'డీజిల్ మరియు సోలార్ నీటి పంపులు', img: '/equipment/cat-water-pumps.jpg', order: 12 },
  { code: 'TRACTOR_TRAILERS', en: 'Tractor Trailers', te: 'ట్రాక్టర్ ట్రాలీలు', descEn: 'Hydraulic tipping trailers for produce haulage', descTe: 'పంట రవాణా ట్రాలీలు', img: '/equipment/cat-trailers.jpg', order: 13 },
  { code: 'BRUSH_CUTTERS', en: 'Brush Cutters', te: 'బ్రష్ కట్టర్లు', descEn: 'Portable weed & bund clearing cutters', descTe: 'కలుపు మరియు గట్లపై గడ్డి కోసే యంత్రాలు', img: '/equipment/cat-brush-cutters.jpg', order: 14 },
  { code: 'POWER_WEEDERS', en: 'Power Weeders', te: 'పవర్ వీడర్లు', descEn: 'Inter-row mini tillers & orchard weeders', descTe: 'పంటల మధ్య కలుపు తీసే యంత్రాలు', img: '/equipment/cat-power-weeders.jpg', order: 15 },
  { code: 'OTHER_EQUIPMENT', en: 'Other Equipment', te: 'ఇతర యంత్రాలు', descEn: 'Post-hole diggers, balers, chaff cutters & custom tools', descTe: 'ఇతర ప్రత్యేక వ్యవసాయ పరికరాలు', img: '/equipment/cat-other.jpg', order: 16 },
];

async function seedEquipmentRental() {
  for (const c of EQUIPMENT_CATEGORIES) {
    const [existing] = await db.query(
      'SELECT category_id FROM eq_rental_category WHERE category_code = ?',
      [c.code]
    );
    if (existing.length === 0) {
      await db.execute(
        `INSERT INTO eq_rental_category (category_code, name_en, name_te, description_en, description_te, image_url, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [c.code, c.en, c.te, c.descEn, c.descTe, c.img, c.order]
      );
    } else {
      await db.execute(
        `UPDATE eq_rental_category SET image_url = ? WHERE category_id = ? AND image_url LIKE '%.svg'`,
        [c.img, existing[0].category_id]
      );
    }
  }

  // Seed realistic sample equipment listings only if table is empty
  const [countRows] = await db.query('SELECT COUNT(*) AS cnt FROM eq_rental_listing');
  if (Number(countRows[0]?.cnt || 0) > 0) {
    return;
  }

  const [users] = await db.query(
    `SELECT u.user_id, u.full_name, u.mobile_number, u.role,
            COALESCE(fp.district_id, asm.district_id, bp.district_id) AS district_id,
            COALESCE(fp.mandal_id, asm.mandal_id) AS mandal_id,
            COALESCE(fp.village_id, asm.village_id) AS village_id
     FROM usr_user_mst u
     LEFT JOIN farmer_profile_t fp ON fp.user_id = u.user_id
     LEFT JOIN agri_seller_master asm ON asm.user_id = u.user_id
     LEFT JOIN buyer_profile_t bp ON bp.user_id = u.user_id
     WHERE u.role IN ('FARMER', 'AGRI_SELLER')
     ORDER BY u.user_id ASC`
  );
  const [districts] = await db.query('SELECT district_id, center_lat, center_lng FROM mst_district ORDER BY district_id ASC');
  const [mandals] = await db.query('SELECT mandal_id, district_id FROM mst_mandal ORDER BY mandal_id ASC');
  const [villages] = await db.query('SELECT village_id, mandal_id, latitude, longitude FROM mst_village ORDER BY village_id ASC');
  const [catRows] = await db.query('SELECT category_id, category_code, image_url FROM eq_rental_category');

  if (users.length === 0 || districts.length === 0 || mandals.length === 0) return;

  const catMap = new Map(catRows.map((c) => [c.category_code, c]));
  const today = new Date();
  const fmtDate = (d) => d.toISOString().slice(0, 10);
  const availFrom = fmtDate(today);
  const plus90 = new Date(today.getTime() + 90 * 86400000);
  const availTo = fmtDate(plus90);

  const pickLoc = (idx) => {
    const d = districts[idx % districts.length];
    const m = mandals.find((x) => x.district_id === d.district_id) || mandals[0];
    const v = villages.find((x) => x.mandal_id === m.mandal_id) || villages[0];
    return {
      districtId: d.district_id,
      mandalId: m.mandal_id,
      villageId: v?.village_id || null,
      lat: v?.latitude || d.center_lat || 16.3067,
      lng: v?.longitude || d.center_lng || 80.4365,
    };
  };

  const samples = [
    {
      cat: 'TRACTORS',
      name: 'Mahindra Arjun Novo 605 DI-i 4WD Tractor',
      brand: 'Mahindra',
      model: 'Arjun Novo 605 DI-i',
      year: 2023,
      hp: '57 HP',
      cond: 'EXCELLENT',
      reg: 'AP-07-AG-4512',
      desc: 'Well-maintained 57 HP 4WD tractor ideal for deep ploughing, laser levelling, and heavy trailer haulage. Includes dual-clutch PTO and trained driver.',
      hr: 850,
      day: 5200,
      acre: 1100,
      op: null,
      unit: 'HOUR',
      minDur: 2,
      minUnit: 'HOUR',
      dep: 2000,
      opChg: 150,
      opAvail: 1,
      trChg: 400,
      deliv: 1,
      fuel: 'INCLUDED',
      neg: 1,
      views: 148,
      bookings: 19,
      rating: 4.8,
      revCount: 6,
      img: '/equipment/cat-tractors.jpg',
    },
    {
      cat: 'ROTAVATORS',
      name: 'Shaktiman Regular Light 7 Feet Rotavator',
      brand: 'Shaktiman',
      model: 'SRT-7',
      year: 2024,
      hp: '45–60 HP Compatible',
      cond: 'EXCELLENT',
      reg: 'AP-07-RT-112',
      desc: 'Heavy-duty 42 L-blade 7ft rotavator for fine puddle preparation in paddy and chilli fields.',
      hr: 650,
      day: 3800,
      acre: 900,
      op: null,
      unit: 'ACRE',
      minDur: 1,
      minUnit: 'ACRE',
      dep: 1000,
      opChg: 0,
      opAvail: 1,
      trChg: 300,
      deliv: 1,
      fuel: 'EXCLUDED',
      neg: 1,
      views: 92,
      bookings: 12,
      rating: 4.6,
      revCount: 4,
      img: '/equipment/cat-rotavators.jpg',
    },
    {
      cat: 'COMBINE_HARVESTERS',
      name: 'Kubota DC-68G King Paddy Combine Harvester',
      brand: 'Kubota',
      model: 'DC-68G',
      year: 2022,
      hp: '68 HP Turbo Diesel',
      cond: 'GOOD',
      reg: 'AP-16-HV-8820',
      desc: 'Track-type paddy combine harvester suited for wet and muddy Krishna delta fields with minimal grain loss (<1.5%).',
      hr: 2200,
      day: 14000,
      acre: 2400,
      op: null,
      unit: 'ACRE',
      minDur: 2,
      minUnit: 'ACRE',
      dep: 5000,
      opChg: 300,
      opAvail: 1,
      trChg: 800,
      deliv: 1,
      fuel: 'INCLUDED',
      neg: 1,
      views: 215,
      bookings: 27,
      rating: 4.9,
      revCount: 9,
      img: '/equipment/cat-harvesters.jpg',
    },
    {
      cat: 'DRONE_SPRAYERS',
      name: 'Garuda Kisan Agri Drone Sprayer (10L Tank)',
      brand: 'Garuda Aerospace',
      model: 'Kisan Drone V3',
      year: 2024,
      hp: '10 Litre / 25 Acres Day',
      cond: 'EXCELLENT',
      reg: 'DGCA-UIN-99412',
      desc: 'Precision DGCA-certified agricultural drone with radar terrain following and certified pilot. Covers 1 acre in 8 minutes using 80% less water.',
      hr: null,
      day: 6500,
      acre: 450,
      op: 450,
      unit: 'ACRE',
      minDur: 3,
      minUnit: 'ACRE',
      dep: 1000,
      opChg: 0,
      opAvail: 1,
      trChg: 250,
      deliv: 1,
      fuel: 'INCLUDED',
      neg: 0,
      views: 310,
      bookings: 34,
      rating: 4.9,
      revCount: 11,
      img: '/equipment/cat-drone-sprayers.jpg',
    },
    {
      cat: 'SEED_DRILLS',
      name: 'John Deere 9-Row Zero-Till Seed Cum Fertilizer Drill',
      brand: 'John Deere',
      model: 'SD-1009',
      year: 2023,
      hp: '35–50 HP Tractor Hitch',
      cond: 'GOOD',
      reg: 'AP-21-SD-209',
      desc: 'Accurate metering seed & DAP fertilizer drill for Bengal gram, black gram, maize, and groundnut sowing.',
      hr: 500,
      day: 2800,
      acre: 650,
      op: null,
      unit: 'ACRE',
      minDur: 2,
      minUnit: 'ACRE',
      dep: 800,
      opChg: 0,
      opAvail: 0,
      trChg: 200,
      deliv: 1,
      fuel: 'EXCLUDED',
      neg: 1,
      views: 64,
      bookings: 8,
      rating: 4.5,
      revCount: 2,
      img: '/equipment/cat-seed-drills.jpg',
    },
    {
      cat: 'POWER_SPRAYERS',
      name: 'Honda WB30X Tractor Mounted Boom Power Sprayer',
      brand: 'Honda / Aspee',
      model: 'HTP-Boom 400L',
      year: 2024,
      hp: '400L Tank / 12m Boom',
      cond: 'EXCELLENT',
      reg: '',
      desc: 'High-pressure crop sprayer with 12m folding boom nozzles ideal for cotton, chilli, and turmeric plantations.',
      hr: 450,
      day: 2200,
      acre: 350,
      op: null,
      unit: 'DAY',
      minDur: 1,
      minUnit: 'DAY',
      dep: 1000,
      opChg: 200,
      opAvail: 1,
      trChg: 250,
      deliv: 1,
      fuel: 'EXCLUDED',
      neg: 1,
      views: 78,
      bookings: 11,
      rating: 4.7,
      revCount: 3,
      img: '/equipment/cat-power-sprayers.jpg',
    },
    {
      cat: 'POWER_WEEDERS',
      name: 'VST Shakti 5 HP Inter-Row Power Weeder',
      brand: 'VST Tillers',
      model: 'FT-50',
      year: 2023,
      hp: '5.5 HP Petrol',
      cond: 'GOOD',
      reg: '',
      desc: 'Compact power weeder for vegetable rows, chilli, banana, and cotton inter-cultivation.',
      hr: 300,
      day: 1500,
      acre: 700,
      op: null,
      unit: 'DAY',
      minDur: 1,
      minUnit: 'DAY',
      dep: 1000,
      opChg: 300,
      opAvail: 1,
      trChg: 150,
      deliv: 1,
      fuel: 'EXCLUDED',
      neg: 1,
      views: 55,
      bookings: 7,
      rating: 4.4,
      revCount: 2,
      img: '/equipment/cat-power-weeders.jpg',
    },
    {
      cat: 'WATER_PUMPS',
      name: 'Kirloskar 8 HP Diesel Agricultural Water Pump',
      brand: 'Kirloskar',
      model: 'KP-8D-30',
      year: 2022,
      hp: '8 HP / 3-inch Suction',
      cond: 'GOOD',
      reg: '',
      desc: 'Reliable high-discharge diesel pump set with 120ft delivery pipe included for canal & borewell irrigation.',
      hr: 250,
      day: 1200,
      acre: null,
      op: null,
      unit: 'DAY',
      minDur: 1,
      minUnit: 'DAY',
      dep: 1500,
      opChg: 0,
      opAvail: 0,
      trChg: 200,
      deliv: 1,
      fuel: 'EXCLUDED',
      neg: 1,
      views: 49,
      bookings: 6,
      rating: 4.6,
      revCount: 2,
      img: '/equipment/cat-water-pumps.jpg',
    },
  ];

  const insertedIds = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const owner = users[i % users.length];
    const loc = owner.district_id && owner.mandal_id
      ? { districtId: owner.district_id, mandalId: owner.mandal_id, villageId: owner.village_id, lat: 16.3067 + i * 0.03, lng: 80.4365 + i * 0.02 }
      : pickLoc(i);
    const cat = catMap.get(s.cat);
    if (!cat) continue;

    const [ins] = await db.execute(
      `INSERT INTO eq_rental_listing (
         owner_user_id, category_id, equipment_name, brand, model, manufacturing_year, capacity_hp,
         condition_status, registration_number, description_text,
         rate_per_hour, rate_per_day, rate_per_acre, rate_per_operation, primary_pricing_unit,
         min_rental_duration, min_duration_unit, security_deposit, operator_charge, operator_available,
         transport_charge, delivery_available, fuel_policy, price_negotiable,
         state_name, district_id, mandal_id, village_id, pickup_address, latitude, longitude, service_radius_km,
         available_from_date, available_to_date, available_time_slots_json, blocked_dates_json,
         listing_status, admin_approval_status, owner_verified, views_count, bookings_count, avg_rating, reviews_count
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Andhra Pradesh', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'APPROVED', 1, ?, ?, ?, ?)`,
      [
        owner.user_id,
        cat.category_id,
        s.name,
        s.brand,
        s.model,
        s.year,
        s.hp,
        s.cond,
        s.reg || null,
        s.desc,
        s.hr,
        s.day,
        s.acre,
        s.op,
        s.unit,
        s.minDur,
        s.minUnit,
        s.dep,
        s.opChg,
        s.opAvail,
        s.trChg,
        s.deliv,
        s.fuel,
        s.neg,
        loc.districtId,
        loc.mandalId,
        loc.villageId,
        'Near Main Agricultural Market Yard Road',
        loc.lat,
        loc.lng,
        35,
        availFrom,
        availTo,
        JSON.stringify(['06:00-12:00', '12:00-18:00', '06:00-18:00']),
        JSON.stringify([]),
        s.views,
        s.bookings,
        s.rating,
        s.revCount,
      ]
    );
    const eqId = ins.insertId;
    insertedIds.push({ eqId, ownerUserId: owner.user_id, loc, s });

    await db.execute(
      `INSERT INTO eq_rental_media (equipment_id, media_type, file_url, is_primary, display_order)
       VALUES (?, 'IMAGE', ?, 1, 0)`,
      [eqId, s.img || cat.image_url]
    );
  }

  // Seed 2 realistic bookings (one COMPLETED with review, one CONFIRMED) using another farmer
  const [renters] = await db.query(
    `SELECT user_id FROM usr_user_mst WHERE role = 'FARMER' ORDER BY user_id DESC LIMIT 2`
  );
  if (insertedIds.length > 0 && renters.length > 0) {
    const first = insertedIds[0];
    const renterId = renters[0].user_id !== first.ownerUserId ? renters[0].user_id : (renters[1]?.user_id || renters[0].user_id);
    if (renterId) {
      const yesterday = fmtDate(new Date(today.getTime() - 2 * 86400000));
      const tomorrow = fmtDate(new Date(today.getTime() + 2 * 86400000));
      const threeDaysAgo = new Date(today.getTime() - 3 * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const twoDaysAgo = new Date(today.getTime() - 2 * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const nowSql = today.toISOString().slice(0, 19).replace('T', ' ');

      const [b1] = await db.execute(
        `INSERT INTO eq_rental_booking (
           booking_code, equipment_id, renter_user_id, owner_user_id,
           rental_date, start_time, end_time, duration_value, duration_unit,
           farm_location, district_id, mandal_id, village_id, required_service,
           operator_required, transport_required, additional_instructions,
           unit_rate, base_rental_amount, operator_charge_amount, transport_charge_amount, other_charges_amount,
           total_rental_charges, security_deposit_amount, grand_payable_amount,
           booking_status, payment_status, renter_handover_confirmed, renter_return_confirmed, owner_handover_confirmed,
           accepted_at, confirmed_at, started_at, completed_at
         ) VALUES ('EQB-1001', ?, ?, ?, ?, '07:00', '11:00', 4, 'HOUR',
           'Pedakakani Paddy Block 4', ?, ?, ?, 'Deep Ploughing', 1, 1, 'Please arrive by 7 AM sharp',
           850, 3400, 600, 400, 0, 4400, 2000, 6400,
           'COMPLETED', 'PAID', 1, 1, 1, ?, ?, ?, ?)`,
        [first.eqId, renterId, first.ownerUserId, yesterday, first.loc.districtId, first.loc.mandalId, first.loc.villageId, threeDaysAgo, threeDaysAgo, twoDaysAgo, twoDaysAgo]
      );
      await db.execute(
        `INSERT INTO eq_rental_review (booking_id, equipment_id, reviewer_user_id, owner_user_id, rating, owner_rating, review_text)
         VALUES (?, ?, ?, ?, 5, 5, 'Very powerful 4WD tractor and punctual operator. Completed 4 acres smoothly.')`,
        [b1.insertId, first.eqId, renterId, first.ownerUserId]
      );

      await db.execute(
        `INSERT INTO eq_rental_booking (
           booking_code, equipment_id, renter_user_id, owner_user_id,
           rental_date, start_time, end_time, duration_value, duration_unit,
           farm_location, district_id, mandal_id, village_id, required_service,
           operator_required, transport_required, additional_instructions,
           unit_rate, base_rental_amount, operator_charge_amount, transport_charge_amount, other_charges_amount,
           total_rental_charges, security_deposit_amount, grand_payable_amount,
           booking_status, payment_status, accepted_at, confirmed_at
         ) VALUES ('EQB-1002', ?, ?, ?, ?, '08:00', '14:00', 6, 'HOUR',
           'Tadikonda Chilli Plot 2', ?, ?, ?, 'Land Preparation', 1, 1, 'Call on arrival',
           850, 5100, 900, 400, 0, 6400, 2000, 8400,
           'CONFIRMED', 'PENDING', ?, ?)`,
        [first.eqId, renterId, first.ownerUserId, tomorrow, first.loc.districtId, first.loc.mandalId, first.loc.villageId, nowSql, nowSql]
      );
    }
  }
}

module.exports = { seedEquipmentRental };
