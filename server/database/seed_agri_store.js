const db = require('../src/config/db');

const STORE_CATEGORIES = [
  {
    code: 'SEEDS',
    name_en: 'Seeds',
    name_te: 'విత్తనాలు (Seeds)',
    desc_en: 'Certified, Hybrid & HYV Paddy, Chilli, Cotton, Maize & Vegetable Seeds',
    desc_te: 'వరి, మిర్చి, పత్తి, మొక్కజొన్న మరియు కూరగాయల నాణ్యమైన విత్తనాలు',
    order: 1,
  },
  {
    code: 'FERTILIZERS',
    name_en: 'Fertilizers',
    name_te: 'ఎరువులు (Fertilizers)',
    desc_en: 'Urea, DAP, NPK Complexes, Potash, Organic & Biofertilizers, Micronutrients',
    desc_te: 'యూరియా, DAP, NPK, పొటాష్, సేంద్రియ & జీవ ఎరువులు మరియు సూక్ష్మపోషకాలు',
    order: 2,
  },
  {
    code: 'PESTICIDES',
    name_en: 'Pesticides',
    name_te: 'పురుగుమందులు & తెగుళ్ల మందులు',
    desc_en: 'CIBRC-registered Insecticides, Fungicides, Herbicides & Biopesticides',
    desc_te: 'గుర్తింపు పొందిన కీటకనాశనులు, శిలీంధ్రనాశనులు మరియు జీవ పురుగుమందులు',
    order: 3,
  },
  {
    code: 'EQUIPMENT',
    name_en: 'Agricultural Equipment',
    name_te: 'వ్యవసాయ పరికరాలు (Equipment)',
    desc_en: 'Battery Sprayers, Drip Kits, Water Pumps, Weeders & Farming Tools',
    desc_te: 'బ్యాటరీ స్ప్రేయర్లు, డ్రిప్ పరికరాలు, నీటి పంపులు మరియు పనిముట్లు',
    order: 4,
  },
];

const MASTER_CATALOG = [
  { code: 'SEED_CHILLI_TEJA', cat: 'SEEDS', crop_en: 'Chilli', crop_te: 'మిర్చి', name_en: 'Guntur Teja (S17) Chilli Seeds', name_te: 'గుంటూరు తేజ మిర్చి విత్తనాలు' },
  { code: 'SEED_PADDY_BPT5204', cat: 'SEEDS', crop_en: 'Paddy', crop_te: 'వరి', name_en: 'BPT 5204 Sona Masoori Certified Seed', name_te: 'సోనా మసూరి ధృవీకరించిన విత్తనం' },
  { code: 'SEED_COTTON_BGII', cat: 'SEEDS', crop_en: 'Cotton', crop_te: 'పత్తి', name_en: 'BG-II Cotton Hybrid Seed', name_te: 'BG-II హైబ్రిడ్ పత్తి విత్తనం' },
  { code: 'SEED_MAIZE_HYB', cat: 'SEEDS', crop_en: 'Maize', crop_te: 'మొక్కజొన్న', name_en: 'Hybrid Yellow Maize Seeds', name_te: 'హైబ్రిడ్ మొక్కజొన్న విత్తనాలు' },
  { code: 'FERT_NEEM_UREA', cat: 'FERTILIZERS', crop_en: 'All Crops', crop_te: 'అన్ని పంటలు', name_en: 'Neem Coated Urea (46% N)', name_te: 'వేప పూత యూరియా (46% N)', npk: '46-0-0' },
  { code: 'FERT_DAP_18_46', cat: 'FERTILIZERS', crop_en: 'All Crops', crop_te: 'అన్ని పంటలు', name_en: 'DAP 18-46-0 Granular', name_te: 'డి.ఎ.పి (DAP 18-46-0)', npk: '18-46-0' },
  { code: 'FERT_NPK_19_19_19', cat: 'FERTILIZERS', crop_en: 'All Crops', crop_te: 'అన్ని పంటలు', name_en: 'Water Soluble NPK 19-19-19', name_te: 'నీటిలో కరిగే 19-19-19 ఎరువు', npk: '19-19-19' },
  { code: 'FERT_ZINC_SULPHATE', cat: 'FERTILIZERS', crop_en: 'Paddy & Chilli', crop_te: 'వరి & మిర్చి', name_en: 'Zinc Sulphate Monohydrate (33% Zn)', name_te: 'జింక్ సల్ఫేట్ (33% Zn)', npk: '0-0-0 + 33% Zn' },
  {
    code: 'PEST_AZADIRACHTIN',
    cat: 'PESTICIDES',
    crop_en: 'Chilli & Cotton',
    crop_te: 'మిర్చి & పత్తి',
    name_en: 'Neem Biopesticide (Azadirachtin 1500 ppm)',
    name_te: 'వేప నూనె జీవ పురుగుమందు (1500 ppm)',
    ai: 'Azadirachtin 0.15% EC (1500 ppm)',
    formulation: 'EC',
    target_crop: 'Chilli, Cotton, Vegetables, Paddy',
    registered_uses: 'CIBRC approved botanical for Thrips, Whitefly, Aphids & early sucking pests.',
  },
  {
    code: 'PEST_COPPER_OXY',
    cat: 'PESTICIDES',
    crop_en: 'Chilli & Vegetables',
    crop_te: 'మిర్చి & కూరగాయలు',
    name_en: 'Copper Oxychloride 50% WP Fungicide',
    name_te: 'కాపర్ ఆక్సీక్లోరైడ్ 50% WP శిలీంధ్రనాశని',
    ai: 'Copper Oxychloride 50% WP',
    formulation: 'WP',
    target_crop: 'Chilli, Tomato, Citrus, Banana',
    registered_uses: 'CIBRC label recommended for fruit rot, leaf spots & bacterial blight management.',
  },
  { code: 'EQP_BATTERY_SPRAYER', cat: 'EQUIPMENT', crop_en: 'All Crops', crop_te: 'అన్ని పంటలు', name_en: '16L Heavy-Duty Battery Knapsack Sprayer', name_te: '16 లీటర్ల బ్యాటరీ స్ప్రేయర్' },
  { code: 'EQP_DRIP_KIT', cat: 'EQUIPMENT', crop_en: 'Horticulture & Chilli', crop_te: 'తోటలు & మిర్చి', name_en: '1-Acre Inline Drip Irrigation Kit (16mm)', name_te: '1 ఎకరం డ్రిప్ ఇరిగేషన్ కిట్' },
];

async function seedAgriStoreMaster() {
  for (const c of STORE_CATEGORIES) {
    const [exists] = await db.query(`SELECT category_id FROM agri_product_category WHERE category_code = ?`, [c.code]);
    if (exists.length === 0) {
      await db.execute(
        `INSERT INTO agri_product_category (category_code, name_en, name_te, description_en, description_te, display_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [c.code, c.name_en, c.name_te, c.desc_en, c.desc_te, c.order]
      );
    }
  }

  for (const m of MASTER_CATALOG) {
    const [exists] = await db.query(`SELECT master_id FROM agri_product_master WHERE product_code = ?`, [m.code]);
    if (exists.length === 0) {
      const [catRows] = await db.query(`SELECT category_id FROM agri_product_category WHERE category_code = ?`, [m.cat]);
      const catId = catRows[0]?.category_id;
      if (!catId) continue;
      await db.execute(
        `INSERT INTO agri_product_master
         (category_id, product_code, crop_name_en, crop_name_te, name_en, name_te, active_ingredient, formulation, npk_composition, target_crop, registered_uses, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [catId, m.code, m.crop_en, m.crop_te, m.name_en, m.name_te, m.ai || null, m.formulation || null, m.npk || null, m.target_crop || null, m.registered_uses || null]
      );
    }
  }

  // Seed one sample approved Agri Input Seller & initial catalog for local dev discovery
  const [sellerUser] = await db.query(`SELECT user_id FROM usr_user_mst WHERE mobile_number = '9701011111'`);
  if (sellerUser.length === 0) {
    const [distRow] = await db.query(`SELECT district_id FROM mst_district WHERE district_code = 'GNT'`);
    const [mandalRow] = await db.query(`SELECT mandal_id FROM mst_mandal WHERE mandal_code = 'GNT_TENALI'`);
    const [villRow] = await db.query(`SELECT village_id, latitude, longitude FROM mst_village WHERE village_code = 'V_ANGALAKUDURU'`);
    const distId = distRow[0]?.district_id || 1;
    const mandalId = mandalRow[0]?.mandal_id || 1;
    const villId = villRow[0]?.village_id || 1;

    const [uRes] = await db.execute(
      `INSERT INTO usr_user_mst (mobile_number, full_name, role, preferred_language, verification_status, account_status, assigned_district_id)
       VALUES ('9701011111', 'Sri Sai Agri Inputs & Seeds', 'AGRI_SELLER', 'te', 'VERIFIED', 'ACTIVE', ?)`,
      [distId]
    );
    const uid = uRes.insertId;
    await db.execute(`INSERT INTO user_consent_t (user_id) VALUES (?)`, [uid]).catch(() => {});

    const [sRes] = await db.execute(
      `INSERT INTO agri_seller_master
       (user_id, business_name, owner_name, mobile_number, email, business_type, gst_number,
        district_id, mandal_id, village_id, shop_address, latitude, longitude, approval_status, profile_completed)
       VALUES (?, 'Sri Sai Agri Inputs & Seeds', 'Nageswara Rao T.', '9701011111', 'srisai.agri@example.in',
               'DISTRIBUTOR_RETAIL', '37AABCS1429B1Z5', ?, ?, ?, 'Main Market Yard Road, Tenali', ?, ?, 'APPROVED', 1)`,
      [uid, distId, mandalId, villId, villRow[0]?.latitude || 16.2379, villRow[0]?.longitude || 80.6444]
    );
    const sid = sRes.insertId;

    const [licSeed] = await db.execute(
      `INSERT INTO agri_seller_licences (seller_id, licence_type, licence_number, issuing_authority, valid_from, valid_until, verification_status)
       VALUES (?, 'SEED', 'AP-GNT-SEED-2026-104', 'Dept of Agriculture AP', '2025-01-01', '2028-12-31', 'VERIFIED')`,
      [sid]
    );
    const [licFert] = await db.execute(
      `INSERT INTO agri_seller_licences (seller_id, licence_type, licence_number, issuing_authority, valid_from, valid_until, verification_status)
       VALUES (?, 'FERTILIZER', 'AP-GNT-FERT-2026-221', 'Dept of Agriculture AP', '2025-01-01', '2028-12-31', 'VERIFIED')`,
      [sid]
    );
    const [licPest] = await db.execute(
      `INSERT INTO agri_seller_licences (seller_id, licence_type, licence_number, issuing_authority, valid_from, valid_until, verification_status)
       VALUES (?, 'PESTICIDE', 'AP-GNT-PEST-2026-089', 'Dept of Agriculture AP', '2025-01-01', '2028-12-31', 'VERIFIED')`,
      [sid]
    );

    const sampleProducts = [
      {
        catCode: 'SEEDS',
        nameEn: 'Teja S17 F1 Hybrid Chilli Seeds',
        nameTe: 'తేజ S17 F1 హైబ్రిడ్ మిర్చి విత్తనాలు',
        crop: 'Chilli',
        variety: 'Teja S17',
        brand: 'Mahyco',
        mfg: 'Mahyco Seeds Ltd',
        seedClass: 'F1 Hybrid',
        germ: 85,
        purity: 98,
        pack: '10g Pouch',
        price: 540,
        stock: 120,
        batch: 'BATCH-CH-2026A',
        mfgDate: '2026-01-15',
        expDate: '2027-07-15',
        licId: licSeed.insertId,
        img: '/crops/prod-chilli.svg',
      },
      {
        catCode: 'FERTILIZERS',
        nameEn: 'NPK 19-19-19 Water Soluble Complex',
        nameTe: 'NPK 19-19-19 నీటిలో కరిగే ఎరువు',
        crop: 'All Crops',
        brand: 'IFFCO',
        mfg: 'IFFCO Cooperative',
        npk: '19-19-19',
        pType: 'Water Soluble',
        pack: '1 KG Bag',
        price: 145,
        stock: 80,
        batch: 'BATCH-FERT-882',
        mfgDate: '2026-02-01',
        expDate: '2028-02-01',
        licId: licFert.insertId,
        img: '/crops/cat-commercial.svg',
      },
      {
        catCode: 'PESTICIDES',
        nameEn: 'Azadirachtin 1500 ppm Botanical Neem Spray',
        nameTe: 'వేప నూనె (Azadirachtin 1500 ppm)',
        crop: 'Chilli, Paddy, Cotton',
        brand: 'Coromandel Neem',
        mfg: 'Coromandel International',
        pType: 'Biopesticide',
        ai: 'Azadirachtin 0.15% EC',
        formulation: 'EC',
        targetCrop: 'Chilli, Cotton, Vegetables',
        uses: 'Foliar IPM spray for Thrips & Whitefly per ANGRAU label (5 ml/L water).',
        labelInfo: 'Green Triangle / Safe IPM Biopesticide; Pre-harvest interval 3 days.',
        pack: '1 Litre Bottle',
        price: 420,
        stock: 45,
        batch: 'BATCH-NEEM-310',
        mfgDate: '2026-03-01',
        expDate: '2027-09-01',
        licId: licPest.insertId,
        img: '/crops/cat-spices.svg',
      },
      {
        catCode: 'EQUIPMENT',
        nameEn: '16L Double-Motor Battery Knapsack Sprayer',
        nameTe: '16 లీటర్ల డబుల్ మోటార్ బ్యాటరీ స్ప్రేయర్',
        crop: 'All Crops',
        brand: 'KisanCraft',
        mfg: 'KisanCraft Agrotech',
        model: 'KC-BS-16D',
        warranty: 12,
        pack: '1 Unit Box',
        price: 3450,
        stock: 15,
        batch: 'BATCH-EQ-2026',
        mfgDate: '2026-01-10',
        expDate: null,
        licId: null,
        img: '/crops/cat-grains.svg',
      },
    ];

    for (const sp of sampleProducts) {
      const [cRow] = await db.query(`SELECT category_id FROM agri_product_category WHERE category_code = ?`, [sp.catCode]);
      const catId = cRow[0]?.category_id;
      if (!catId) continue;
      const [pIns] = await db.execute(
        `INSERT INTO agri_product_listings
         (seller_id, category_id, product_name_en, product_name_te, crop_name, variety_name, brand, manufacturer,
          seed_class, germination_pct, purity_pct, npk_composition, product_type, active_ingredient, formulation,
          target_crop, registered_uses, approved_label_info, equipment_model, warranty_months,
          pack_size, selling_price, available_stock, low_stock_threshold, approval_status, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, 'APPROVED', 1)`,
        [
          sid, catId, sp.nameEn, sp.nameTe, sp.crop || null, sp.variety || null, sp.brand, sp.mfg,
          sp.seedClass || null, sp.germ ?? null, sp.purity ?? null, sp.npk || null, sp.pType || null,
          sp.ai || null, sp.formulation || null, sp.targetCrop || null, sp.uses || null, sp.labelInfo || null,
          sp.model || null, sp.warranty ?? null, sp.pack, sp.price, sp.stock,
        ]
      );
      const lid = pIns.insertId;
      const [bIns] = await db.execute(
        `INSERT INTO agri_product_batches (listing_id, seller_id, batch_number, mfg_date, expiry_date, initial_qty, remaining_qty, licence_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [lid, sid, sp.batch, sp.mfgDate, sp.expDate, sp.stock, sp.stock, sp.licId]
      );
      await db.execute(
        `INSERT INTO agri_product_inventory (listing_id, batch_id, seller_id, movement_type, qty_delta, balance_after, notes, created_by_user_id)
         VALUES (?, ?, ?, 'OPENING', ?, ?, 'Initial seeded store stock', ?)`,
        [lid, bIns.insertId, sid, sp.stock, sp.stock, uid]
      );
      await db.execute(
        `INSERT INTO agri_product_images (listing_id, image_url, is_primary, display_order) VALUES (?, ?, 1, 0)`,
        [lid, sp.img]
      );
    }
  }

  console.log('[AgriConnect] Agricultural Input Seller & Store catalog seeded.');
}

module.exports = { seedAgriStoreMaster };
