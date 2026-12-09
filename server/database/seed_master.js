const db = require('../src/config/db');

const DISTRICTS = [
  { code: 'GNT', name_en: 'Guntur', name_te: 'గుంటూరు', lat: 16.3067, lng: 80.4365 },
  { code: 'KRS', name_en: 'Krishna', name_te: 'కృష్ణా', lat: 16.1755, lng: 81.1303 },
  { code: 'BPT', name_en: 'Bapatla', name_te: 'బాపట్ల', lat: 15.9044, lng: 80.4675 },
];

const MANDALS = [
  // Guntur
  { districtCode: 'GNT', code: 'GNT_TENALI', name_en: 'Tenali', name_te: 'తెనాలి', lat: 16.2379, lng: 80.6444 },
  { districtCode: 'GNT', code: 'GNT_MANGALAGIRI', name_en: 'Mangalagiri', name_te: 'మంగళగిరి', lat: 16.4307, lng: 80.5525 },
  { districtCode: 'GNT', code: 'GNT_TADIKONDA', name_en: 'Tadikonda', name_te: 'తాడికొండ', lat: 16.4152, lng: 80.4536 },
  { districtCode: 'GNT', code: 'GNT_PRATHIPADU', name_en: 'Prathipadu', name_te: 'ప్రత్తిపాడు', lat: 16.1835, lng: 80.3401 },
  { districtCode: 'GNT', code: 'GNT_PONNUR', name_en: 'Ponnur', name_te: 'పొన్నూరు', lat: 16.0667, lng: 80.5500 },
  // Krishna
  { districtCode: 'KRS', code: 'KRS_GUDIVADA', name_en: 'Gudivada', name_te: 'గుడివాడ', lat: 16.4355, lng: 80.9956 },
  { districtCode: 'KRS', code: 'KRS_VUYYURU', name_en: 'Vuyyuru', name_te: 'ఉయ్యూరు', lat: 16.3647, lng: 80.8442 },
  { districtCode: 'KRS', code: 'KRS_KANKIPADU', name_en: 'Kankipadu', name_te: 'కంకిపాడు', lat: 16.4339, lng: 80.7615 },
  { districtCode: 'KRS', code: 'KRS_AVANIGADDA', name_en: 'Avanigadda', name_te: 'అవనిగడ్డ', lat: 16.0218, lng: 80.9189 },
  { districtCode: 'KRS', code: 'KRS_MACHILIPATNAM', name_en: 'Machilipatnam', name_te: 'మచిలీపట్నం', lat: 16.1875, lng: 81.1389 },
  // Bapatla
  { districtCode: 'BPT', code: 'BPT_BAPATLA', name_en: 'Bapatla', name_te: 'బాపట్ల', lat: 15.9044, lng: 80.4675 },
  { districtCode: 'BPT', code: 'BPT_CHIRALA', name_en: 'Chirala', name_te: 'చీరాల', lat: 15.8238, lng: 80.3522 },
  { districtCode: 'BPT', code: 'BPT_REPALLE', name_en: 'Repalle', name_te: 'రేపల్లె', lat: 16.0196, lng: 80.8295 },
  { districtCode: 'BPT', code: 'BPT_PARCHUR', name_en: 'Parchur', name_te: 'పర్చూరు', lat: 15.9667, lng: 80.2667 },
  { districtCode: 'BPT', code: 'BPT_ADDANKI', name_en: 'Addanki', name_te: 'అద్దంకి', lat: 15.8117, lng: 79.9736 },
];

const VILLAGES = [
  { mandalCode: 'GNT_TENALI', code: 'V_ANGALAKUDURU', name_en: 'Angalakuduru', name_te: 'అంగలకుదురు', lat: 16.2245, lng: 80.6251, pincode: '522211' },
  { mandalCode: 'GNT_TENALI', code: 'V_KATEVARAM', name_en: 'Katevaram', name_te: 'కాటేవరం', lat: 16.2491, lng: 80.6682, pincode: '522202' },
  { mandalCode: 'GNT_MANGALAGIRI', code: 'V_NUTAKKI', name_en: 'Nutakki', name_te: 'నూతక్కి', lat: 16.4188, lng: 80.5881, pincode: '522303' },
  { mandalCode: 'GNT_MANGALAGIRI', code: 'V_PEDAVADLAPUDI', name_en: 'Pedavadlapudi', name_te: 'పెదవడ్లపూడి', lat: 16.4041, lng: 80.5944, pincode: '522302' },
  { mandalCode: 'GNT_TADIKONDA', code: 'V_LAM', name_en: 'Lam', name_te: 'లాం', lat: 16.3645, lng: 80.4359, pincode: '522034' },
  { mandalCode: 'GNT_TADIKONDA', code: 'V_PONNEKALLU', name_en: 'Ponnekallu', name_te: 'పొన్నెకల్లు', lat: 16.4112, lng: 80.4222, pincode: '522236' },
  { mandalCode: 'GNT_PRATHIPADU', code: 'V_GOTTIMUKKALA', name_en: 'Gottipadu', name_te: 'గొట్టిపాడు', lat: 16.1782, lng: 80.3289, pincode: '522019' },
  { mandalCode: 'GNT_PONNUR', code: 'V_NIDUBROLU', name_en: 'Nidubrolu', name_te: 'నిడుబ్రోలు', lat: 16.0681, lng: 80.5621, pincode: '522124' },

  { mandalCode: 'KRS_GUDIVADA', code: 'V_MOTURU', name_en: 'Moturu', name_te: 'మోటూరు', lat: 16.4254, lng: 80.9554, pincode: '521323' },
  { mandalCode: 'KRS_GUDIVADA', code: 'V_LINGAVARAM', name_en: 'Lingavaram', name_te: 'లింగవరం', lat: 16.4491, lng: 81.0124, pincode: '521301' },
  { mandalCode: 'KRS_VUYYURU', code: 'V_KADAVAKOLLU', name_en: 'Kadavakollu', name_te: 'కడవకొల్లు', lat: 16.3512, lng: 80.8221, pincode: '521165' },
  { mandalCode: 'KRS_KANKIPADU', code: 'V_PUNADIPADU', name_en: 'Punadipadu', name_te: 'పునాదిపాడు', lat: 16.4472, lng: 80.7429, pincode: '521151' },
  { mandalCode: 'KRS_AVANIGADDA', code: 'V_PULIGADDA', name_en: 'Puligadda', name_te: 'పులిగడ్డ', lat: 16.0114, lng: 80.9034, pincode: '521121' },
  { mandalCode: 'KRS_MACHILIPATNAM', code: 'V_CHILAKALAPUDI', name_en: 'Chilakalapudi', name_te: 'చిలకలపూడి', lat: 16.1972, lng: 81.1481, pincode: '521002' },

  { mandalCode: 'BPT_BAPATLA', code: 'V_VEDULLAPALLI', name_en: 'Vedullapalli', name_te: 'వేదుళ్ళపల్లి', lat: 15.9255, lng: 80.4519, pincode: '522101' },
  { mandalCode: 'BPT_BAPATLA', code: 'V_KARLAPALEM', name_en: 'Karlapalem', name_te: 'కర్లపాలెం', lat: 15.9522, lng: 80.5262, pincode: '522111' },
  { mandalCode: 'BPT_CHIRALA', code: 'V_VETAPALEM', name_en: 'Vetapalem', name_te: 'వేటపాలెం', lat: 15.7867, lng: 80.3125, pincode: '523187' },
  { mandalCode: 'BPT_REPALLE', code: 'V_PETERU', name_en: 'Peteru', name_te: 'పేటేరు', lat: 16.0389, lng: 80.8124, pincode: '522265' },
  { mandalCode: 'BPT_PARCHUR', code: 'V_INKOLLU', name_en: 'Inkollu', name_te: 'ఇంకొల్లు', lat: 15.8266, lng: 80.1932, pincode: '523167' },
  { mandalCode: 'BPT_ADDANKI', code: 'V_MEDARAMETLA', name_en: 'Medarametla', name_te: 'మేదరమెట్ల', lat: 15.7294, lng: 80.0251, pincode: '523212' },
];

const CATEGORIES = [
  {
    code: 'SPICES',
    name_en: 'Chilli & Spices',
    name_te: 'మిర్చి & సుగంధ ద్రవ్యాలు',
    desc_en: 'Guntur Mirchi, Turmeric and aromatic spices',
    desc_te: 'గుంటూరు మిర్చి, పసుపు మరియు సుగంధ ద్రవ్యాలు',
    image_url: '/crops/cat-spices.svg',
    order: 1,
  },
  {
    code: 'GRAINS',
    name_en: 'Paddy & Grains',
    name_te: 'వరి & ధాన్యాలు',
    desc_en: 'Sona Masoori, Swarna paddy, Maize and millets',
    desc_te: 'సోనా మసూరి, స్వర్ణ వరి, మొక్కజొన్న మరియు చిరుధాన్యాలు',
    image_url: '/crops/cat-grains.svg',
    order: 2,
  },
  {
    code: 'PULSES',
    name_en: 'Pulses',
    name_te: 'పప్పుధాన్యాలు',
    desc_en: 'Black gram, Green gram, Bengal gram and Red gram',
    desc_te: 'మినుములు, పెసలు, శనగలు మరియు కందులు',
    image_url: '/crops/cat-pulses.svg',
    order: 3,
  },
  {
    code: 'COMMERCIAL',
    name_en: 'Cotton & Oilseeds',
    name_te: 'పత్తి & నూనెగింజలు',
    desc_en: 'Cotton kapas, Groundnut and Sugarcane',
    desc_te: 'పత్తి, వేరుశనగ మరియు చెరకు',
    image_url: '/crops/cat-commercial.svg',
    order: 4,
  },
  {
    code: 'VEGETABLES',
    name_en: 'Vegetables',
    name_te: 'కూరగాయలు',
    desc_en: 'Fresh Tomato, Brinjal, Okra and Onion',
    desc_te: 'టమాటా, వంకాయ, బెండకాయ మరియు ఉల్లిపాయలు',
    image_url: '/crops/cat-vegetables.svg',
    order: 5,
  },
  {
    code: 'FRUITS',
    name_en: 'Fruits & Plantation',
    name_te: 'పండ్లు & తోటలు',
    desc_en: 'Banana, Mango, Coconut and Papaya',
    desc_te: 'అరటి, మామిడి, కొబ్బరి మరియు బొప్పాయి',
    image_url: '/crops/cat-fruits.svg',
    order: 6,
  },
  {
    code: 'LIVESTOCK',
    name_en: 'Livestock & Dairy',
    name_te: 'పశుసంపద & పాడి',
    desc_en: 'Dairy Cows, Murrah Buffaloes, Goats, Sheep & Poultry',
    desc_te: 'ఆవులు, గేదెలు, మేకలు, గొర్రెలు మరియు కోళ్లు',
    image_url: '/crops/cat-livestock.svg',
    order: 7,
  },
];

const UNITS = [
  { code: 'KG', name_en: 'KG', name_te: 'కిలో (KG)', kg_multiplier: 1 },
  { code: 'QUINTAL', name_en: 'Quintal (100 KG)', name_te: 'క్వింటాల్ (100 కిలోలు)', kg_multiplier: 100 },
  { code: 'TONNE', name_en: 'Tonne (1000 KG)', name_te: 'టన్ను (1000 కిలోలు)', kg_multiplier: 1000 },
  { code: 'BAG', name_en: 'Bag (50 KG)', name_te: 'బస్తా (50 కిలోలు)', kg_multiplier: 50 },
  { code: 'HEAD', name_en: 'Head (Per Animal)', name_te: 'పశువు / తల (1)', kg_multiplier: 1 },
  { code: 'PAIR', name_en: 'Pair (2 Animals)', name_te: 'జత (2 పశువులు)', kg_multiplier: 2 },
  { code: 'BIRD', name_en: 'Bird (Per Poultry)', name_te: 'కోడి / పక్షి (1)', kg_multiplier: 1 },
];

const GRADES = [
  {
    code: 'GRADE_A',
    name_en: 'Grade A (Export / Best)',
    name_te: 'గ్రేడ్ A (ఉత్తమ నాణ్యత)',
    desc_en: 'Uniform size, clean, low moisture, premium quality',
    desc_te: 'ఒకే పరిమాణం, శుభ్రమైన, తక్కువ తేమ ఉన్న ఉత్తమ పంట',
    rank: 1,
  },
  {
    code: 'GRADE_B',
    name_en: 'Grade B (Standard)',
    name_te: 'గ్రేడ్ B (మంచి నాణ్యత)',
    desc_en: 'Good marketable quality suitable for wholesale',
    desc_te: 'హోల్‌సేల్ మార్కెట్‌కు అనుకూలమైన మంచి పంట',
    rank: 2,
  },
  {
    code: 'GRADE_C',
    name_en: 'Grade C (Economy)',
    name_te: 'గ్రేడ్ C (సాధారణ నాణ్యత)',
    desc_en: 'Mixed size or slight blemishes, processing grade',
    desc_te: 'మిశ్రమ పరిమాణం, ప్రాసెసింగ్‌కు అనుకూలం',
    rank: 3,
  },
  {
    code: 'ORGANIC',
    name_en: 'Organic / Natural Farming',
    name_te: 'సేంద్రియ / ప్రకృతి వ్యవసాయం',
    desc_en: 'Grown without synthetic chemical pesticides',
    desc_te: 'రసాయన పురుగుమందులు లేకుండా పండించిన పంట',
    rank: 1,
  },
];

const PRODUCTS = [
  {
    cat: 'SPICES',
    code: 'RED_CHILLI',
    name_en: 'Dry Red Chilli',
    name_te: 'ఎండు మిర్చి',
    keywords: 'మిర్చి, ఎండు మిర్చి, గుంటూరు మిర్చి, mirchi, chilli',
    image_url: '/crops/prod-chilli.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'CHILLI_TEJA', name_en: 'Teja (S17)', name_te: 'తేజ (S17)' },
      { code: 'CHILLI_BYADGI', name_en: 'Byadgi (355)', name_te: 'బ్యాడగి (355)' },
      { code: 'CHILLI_SANNAM', name_en: 'Sannam (S4 / 334)', name_te: 'సన్నం (S4 / 334)' },
      { code: 'CHILLI_WONDERHOT', name_en: 'Wonder Hot', name_te: 'వండర్ హాట్' },
    ],
  },
  {
    cat: 'SPICES',
    code: 'TURMERIC',
    name_en: 'Turmeric',
    name_te: 'పసుపు',
    keywords: 'పసుపు, దుగ్గిరాల పసుపు, pasupu, turmeric',
    image_url: '/crops/prod-turmeric.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'TURM_DUGGIRALA', name_en: 'Duggirala Finger', name_te: 'దుగ్గిరాల కొమ్ము' },
      { code: 'TURM_MYDUKUR', name_en: 'Mydukur', name_te: 'మైదుకూరు' },
    ],
  },
  {
    cat: 'GRAINS',
    code: 'PADDY',
    name_en: 'Paddy (Rice)',
    name_te: 'వరి ధాన్యం',
    keywords: 'వరి, వడ్లు, ధాన్యం, సోనా మసూరి, vari, paddy, rice',
    image_url: '/crops/prod-paddy.svg',
    defaultUnit: 'BAG',
    varieties: [
      { code: 'PADDY_BPT5204', name_en: 'BPT 5204 (Sona Masoori)', name_te: 'BPT 5204 (సోనా మసూరి)' },
      { code: 'PADDY_SWARNA', name_en: 'MTU 7029 (Swarna)', name_te: 'MTU 7029 (స్వర్ణ)' },
      { code: 'PADDY_MTU1010', name_en: 'MTU 1010 (Cottondora)', name_te: 'MTU 1010 (కాటన్‌దొర)' },
      { code: 'PADDY_1121', name_en: 'RNR 15048 (Telangana Sona)', name_te: 'RNR 15048 (తెలంగాణ సోనా)' },
    ],
  },
  {
    cat: 'GRAINS',
    code: 'MAIZE',
    name_en: 'Maize (Corn)',
    name_te: 'మొక్కజొన్న',
    keywords: 'మొక్కజొన్న, కంకులు, maize, corn',
    image_url: '/crops/prod-maize.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'MAIZE_YELLOW', name_en: 'Hybrid Yellow Maize', name_te: 'హైబ్రిడ్ పసుపు మొక్కజొన్న' },
      { code: 'MAIZE_SWEET', name_en: 'Sweet Corn', name_te: 'స్వీట్ కార్న్' },
    ],
  },
  {
    cat: 'PULSES',
    code: 'BLACK_GRAM',
    name_en: 'Black Gram',
    name_te: 'మినుములు',
    keywords: 'మినుములు, మినపప్పు, black gram, minumulu',
    image_url: '/crops/prod-pulses.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'BG_LBG752', name_en: 'LBG 752 (Lam)', name_te: 'LBG 752 (లాం)' },
      { code: 'BG_PU31', name_en: 'PU 31', name_te: 'PU 31' },
    ],
  },
  {
    cat: 'PULSES',
    code: 'BENGAL_GRAM',
    name_en: 'Bengal Gram (Chickpea)',
    name_te: 'శనగలు',
    keywords: 'శనగలు, bengal gram, sanagalu',
    image_url: '/crops/prod-pulses.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'CHICKPEA_JG11', name_en: 'JG 11 (Desi)', name_te: 'JG 11 (దేశీ)' },
      { code: 'CHICKPEA_KAK2', name_en: 'KAK 2 (Kabuli)', name_te: 'KAK 2 (కాబూలీ)' },
    ],
  },
  {
    cat: 'COMMERCIAL',
    code: 'COTTON',
    name_en: 'Cotton',
    name_te: 'పత్తి',
    keywords: 'పత్తి, దూది, cotton, patti',
    image_url: '/crops/prod-cotton.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'COTTON_MCU5', name_en: 'MCU-5 Long Staple', name_te: 'MCU-5 పొడవు పింజ' },
      { code: 'COTTON_BT', name_en: 'Bt Bunny Hybrid', name_te: 'Bt బన్నీ హైబ్రిడ్' },
    ],
  },
  {
    cat: 'COMMERCIAL',
    code: 'GROUNDNUT',
    name_en: 'Groundnut',
    name_te: 'వేరుశనగ',
    keywords: 'వేరుశనగ, పల్లీలు, groundnut, peanut',
    image_url: '/crops/prod-groundnut.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'GN_K6', name_en: 'Kadiri 6 (K6)', name_te: 'కదిరి 6 (K6)' },
      { code: 'GN_TAG24', name_en: 'TAG 24', name_te: 'TAG 24' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'TOMATO',
    name_en: 'Tomato',
    name_te: 'టమాటా',
    keywords: 'టమాటా, టొమాటో, tomato',
    image_url: '/crops/prod-tomato.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'TOM_HYBRID', name_en: 'Arka Rakshak Hybrid', name_te: 'అర్క రక్షక్ హైబ్రిడ్' },
      { code: 'TOM_DESI', name_en: 'Naatu / Desi Tomato', name_te: 'నాటు టమాటా' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'OKRA',
    name_en: 'Okra (Lady Finger)',
    name_te: 'బెండకాయ',
    keywords: 'బెండకాయ, బెండ, okra, bendakaya',
    image_url: '/crops/prod-okra.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'OKRA_MAHYCO', name_en: 'Hybrid Green Okra', name_te: 'హైబ్రిడ్ పచ్చ బెండ' },
    ],
  },
  {
    cat: 'FRUITS',
    code: 'BANANA',
    name_en: 'Banana',
    name_te: 'అరటి',
    keywords: 'అరటి, అరటిపండు, చక్కెరకేళి, banana, arati',
    image_url: '/crops/prod-banana.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'BAN_CHAKKARAKELI', name_en: 'Karpura Chakkarakeli', name_te: 'కర్పూర చక్కెరకేళి' },
      { code: 'BAN_G9', name_en: 'Grand Naine (G9)', name_te: 'గ్రాండ్ నైన్ (G9)' },
    ],
  },
  {
    code: 'MANGO',
    cat: 'FRUITS',
    name_en: 'Mango',
    name_te: 'మామిడి',
    keywords: 'మామిడి, బంగినపల్లి, mango, mamidi',
    image_url: '/crops/prod-mango.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'MAN_BANGANAPALLI', name_en: 'Banganapalli (Benishan)', name_te: 'బంగినపల్లి' },
      { code: 'MAN_TOTAPURI', name_en: 'Totapuri (Collector)', name_te: 'తోతాపురి' },
    ],
  },
  {
    cat: 'SPICES',
    code: 'GINGER',
    name_en: 'Ginger',
    name_te: 'అల్లం',
    keywords: 'అల్లం, ginger, allam',
    image_url: '/crops/prod-ginger.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'GING_NADIA', name_en: 'Nadia / Fresh Ginger', name_te: 'పచ్చి అల్లం' },
    ],
  },
  {
    cat: 'SPICES',
    code: 'CORIANDER',
    name_en: 'Coriander Seeds',
    name_te: 'ధనియాలు',
    keywords: 'ధనియాలు, కొత్తిమీర, coriander, dhaniyalu',
    image_url: '/crops/cat-spices.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'COR_DESI', name_en: 'Desi Dhaniya', name_te: 'దేశీ ధనియాలు' },
    ],
  },
  {
    cat: 'PULSES',
    code: 'GREEN_GRAM',
    name_en: 'Green Gram',
    name_te: 'పెసలు',
    keywords: 'పెసలు, పెసరపప్పు, green gram, pesalu',
    image_url: '/crops/prod-pulses.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'GG_LGG460', name_en: 'LGG 460', name_te: 'LGG 460' },
      { code: 'GG_IPM02', name_en: 'IPM 02-14', name_te: 'IPM 02-14' },
    ],
  },
  {
    cat: 'PULSES',
    code: 'RED_GRAM',
    name_en: 'Red Gram (Toor)',
    name_te: 'కందులు',
    keywords: 'కందులు, కందిపప్పు, red gram, toor, kandulu',
    image_url: '/crops/prod-pulses.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'RG_LRG52', name_en: 'LRG 52 (Amaravati)', name_te: 'LRG 52 (అమరావతి)' },
    ],
  },
  {
    cat: 'COMMERCIAL',
    code: 'SUGARCANE',
    name_en: 'Sugarcane',
    name_te: 'చెరకు',
    keywords: 'చెరకు, sugarcane, cheruku',
    image_url: '/crops/prod-sugarcane.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'SC_86032', name_en: 'Co 86032', name_te: 'Co 86032' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'BRINJAL',
    name_en: 'Brinjal (Eggplant)',
    name_te: 'వంకాయ',
    keywords: 'వంకాయ, గుత్తి వంకాయ, brinjal, eggplant, vankaya',
    image_url: '/crops/prod-brinjal.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'BRIN_GUTTI', name_en: 'Gutti Vankaya (Purple)', name_te: 'గుత్తి వంకాయ' },
      { code: 'BRIN_GREEN', name_en: 'Green Long Brinjal', name_te: 'పచ్చ పొడవు వంకాయ' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'ONION',
    name_en: 'Onion',
    name_te: 'ఉల్లిపాయ',
    keywords: 'ఉల్లిపాయ, ఉల్లిగడ్డ, onion, ullipaya',
    image_url: '/crops/prod-onion.svg',
    defaultUnit: 'QUINTAL',
    varieties: [
      { code: 'ONI_RED', name_en: 'Red Onion (Kurnool)', name_te: 'ఎర్ర ఉల్లి' },
      { code: 'ONI_BELLARY', name_en: 'Bellary Red', name_te: 'బళ్ళారి ఉల్లి' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'GREEN_CHILLI',
    name_en: 'Green Chilli',
    name_te: 'పచ్చిమిర్చి',
    keywords: 'పచ్చిమిర్చి, green chilli, pachimirchi',
    image_url: '/crops/prod-greenchilli.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'GC_G4', name_en: 'G4 Green Chilli', name_te: 'G4 పచ్చిమిర్చి' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'BOTTLE_GOURD',
    name_en: 'Bottle Gourd',
    name_te: 'సొరకాయ / ఆనపకాయ',
    keywords: 'సొరకాయ, ఆనపకాయ, bottle gourd, sorakaya',
    image_url: '/crops/prod-gourd.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'BG_HYBRID', name_en: 'Long Green Hybrid', name_te: 'పొడవు సొరకాయ' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'RIDGE_GOURD',
    name_en: 'Ridge Gourd',
    name_te: 'బీరకాయ',
    keywords: 'బీరకాయ, ridge gourd, beerakaya',
    image_url: '/crops/prod-gourd.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'RIDGE_HYBRID', name_en: 'Hybrid Beerakaya', name_te: 'హైబ్రిడ్ బీరకాయ' },
    ],
  },
  {
    cat: 'VEGETABLES',
    code: 'DRUMSTICK',
    name_en: 'Drumstick (Moringa)',
    name_te: 'మునగకాయ',
    keywords: 'మునగకాయ, మునగ, drumstick, moringa, munagakaya',
    image_url: '/crops/prod-okra.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'DRUM_PKM1', name_en: 'PKM-1', name_te: 'PKM-1' },
    ],
  },
  {
    cat: 'FRUITS',
    code: 'PAPAYA',
    name_en: 'Papaya',
    name_te: 'బొప్పాయి',
    keywords: 'బొప్పాయి, papaya, boppai',
    image_url: '/crops/prod-papaya.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'PAP_REDLADY', name_en: 'Red Lady (Taiwan 786)', name_te: 'రెడ్ లేడీ (786)' },
    ],
  },
  {
    cat: 'FRUITS',
    code: 'GUAVA',
    name_en: 'Guava',
    name_te: 'జామకాయ',
    keywords: 'జామకాయ, జామ, guava, jamakaya',
    image_url: '/crops/prod-guava.svg',
    defaultUnit: 'KG',
    varieties: [
      { code: 'GUA_TAIWAN', name_en: 'Taiwan Pink', name_te: 'తైవాన్ పింక్ జామ' },
      { code: 'GUA_ALLAHABAD', name_en: 'Allahabad Safeda', name_te: 'తెల్ల జామ' },
    ],
  },
  {
    cat: 'FRUITS',
    code: 'COCONUT',
    name_en: 'Coconut',
    name_te: 'కొబ్బరి',
    keywords: 'కొబ్బరి, కొబ్బరికాయ, coconut, kobbari',
    image_url: '/crops/prod-coconut.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'COC_ECT', name_en: 'East Coast Tall', name_te: 'ఈస్ట్ కోస్ట్ టాల్' },
    ],
  },
  {
    cat: 'FRUITS',
    code: 'WATERMELON',
    name_en: 'Watermelon',
    name_te: 'పుచ్చకాయ',
    keywords: 'పుచ్చకాయ, కర్బూజా, watermelon, puchakaya',
    image_url: '/crops/prod-watermelon.svg',
    defaultUnit: 'TONNE',
    varieties: [
      { code: 'WM_KIRAN', name_en: 'Kiran / Black Magic', name_te: 'కిరణ్ పుచ్చకాయ' },
    ],
  },
  {
    cat: 'LIVESTOCK',
    code: 'DAIRY_COW',
    name_en: 'Cow (Dairy & Ongole)',
    name_te: 'ఆవు (పాడి & ఒంగోలు జాతి)',
    keywords: 'ఆవు, ఒంగోలు ఆవు, జెర్సీ, cow, cattle, dairy cow, aavu, livestock',
    image_url: '/crops/prod-cow.svg',
    defaultUnit: 'HEAD',
    varieties: [
      { code: 'COW_ONGOLE', name_en: 'Ongole Breed', name_te: 'ఒంగోలు జాతి' },
      { code: 'COW_JERSEY', name_en: 'Jersey Cross (High Milk)', name_te: 'జెర్సీ క్రాస్' },
      { code: 'COW_HF', name_en: 'HF (Holstein Friesian)', name_te: 'హెచ్‌ఎఫ్ (HF) ఆవు' },
      { code: 'COW_SAHIWAL', name_en: 'Sahiwal / Gir', name_te: 'సాహివాల్ / గిర్ ఆవు' },
    ],
  },
  {
    cat: 'LIVESTOCK',
    code: 'BUFFALO',
    name_en: 'Buffalo (Murrah / Dairy)',
    name_te: 'గేదె / బర్రె (ముర్రా జాతి)',
    keywords: 'గేదె, బర్రె, ముర్రా, buffalo, murrah, barre, gede, livestock',
    image_url: '/crops/prod-buffalo.svg',
    defaultUnit: 'HEAD',
    varieties: [
      { code: 'BUF_MURRAH', name_en: 'Murrah Buffalo', name_te: 'ముర్రా జాతి గేదె' },
      { code: 'BUF_GRADED', name_en: 'Graded Murrah (High Yield)', name_te: 'గ్రేడెడ్ ముర్రా' },
      { code: 'BUF_DESI', name_en: 'Local / Desi Buffalo', name_te: 'దేశీయ గేదె' },
    ],
  },
  {
    cat: 'LIVESTOCK',
    code: 'GOAT',
    name_en: 'Goat',
    name_te: 'మేక',
    keywords: 'మేక, మేకలు, బోయర్, goat, meka, meka pilla, livestock',
    image_url: '/crops/prod-goat.svg',
    defaultUnit: 'HEAD',
    varieties: [
      { code: 'GOAT_OSMANABADI', name_en: 'Osmanabadi', name_te: 'ఉస్మానాబాది' },
      { code: 'GOAT_BOER', name_en: 'Boer Cross', name_te: 'బోయర్ క్రాస్' },
      { code: 'GOAT_DESI', name_en: 'Black Bengal / Desi Goat', name_te: 'నాటు మేక' },
    ],
  },
  {
    cat: 'LIVESTOCK',
    code: 'SHEEP',
    name_en: 'Sheep',
    name_te: 'గొర్రె',
    keywords: 'గొర్రె, గొర్రెలు, నెల్లూరు జాతి, sheep, gorre, livestock',
    image_url: '/crops/prod-sheep.svg',
    defaultUnit: 'HEAD',
    varieties: [
      { code: 'SHEEP_NELLORE_JODIPI', name_en: 'Nellore Jodipi', name_te: 'నెల్లూరు జోడిపి' },
      { code: 'SHEEP_NELLORE_BROWN', name_en: 'Nellore Brown', name_te: 'నెల్లూరు బ్రౌన్' },
      { code: 'SHEEP_DECCANI', name_en: 'Deccani', name_te: 'దక్కని గొర్రె' },
    ],
  },
  {
    cat: 'LIVESTOCK',
    code: 'POULTRY',
    name_en: 'Poultry / Country Chicken',
    name_te: 'కోళ్లు (నాటు కోళ్లు & బ్రాయిలర్)',
    keywords: 'కోడి, నాటు కోడి, కోళ్లు, poultry, hen, chicken, natu kodi, livestock',
    image_url: '/crops/prod-poultry.svg',
    defaultUnit: 'BIRD',
    varieties: [
      { code: 'POULTRY_NATU', name_en: 'Natu Kodi (Country Hen)', name_te: 'నాటు కోడి' },
      { code: 'POULTRY_COCK', name_en: 'Country Cock / Rooster (Punju)', name_te: 'నాటు కోడి పుంజు' },
      { code: 'POULTRY_ASEEL', name_en: 'Aseel Cock / Fighting Rooster', name_te: 'అసీల్ కోడి పుంజు' },
      { code: 'POULTRY_KADAKNATH', name_en: 'Kadaknath', name_te: 'కడక్‌నాథ్ కోడి' },
      { code: 'POULTRY_VANARAJA', name_en: 'Vanaraja / Giriraja', name_te: 'వనరాజా / గిరిరాజా' },
    ],
  },
];

const ROLE_PERMISSIONS = [
  ['FARMER', 'listings', 1, 1, 1, 0, 0],
  ['FARMER', 'enquiries', 1, 0, 1, 0, 0],
  ['FARMER', 'farms', 1, 1, 1, 1, 0],
  ['BUYER', 'listings', 1, 0, 0, 0, 0],
  ['BUYER', 'requirements', 1, 1, 1, 1, 0],
  ['BUYER', 'enquiries', 1, 1, 0, 0, 0],
  ['FIELD_COORDINATOR', 'verifications', 1, 1, 1, 0, 1],
  ['FIELD_COORDINATOR', 'listings', 1, 0, 1, 0, 1],
  ['ADMIN', 'all_modules', 1, 1, 1, 1, 1],
];

async function upsertIgnore(sql, params) {
  await db.execute(sql, params);
}

async function seedMasterData() {
  for (const d of DISTRICTS) {
    const [existing] = await db.query('SELECT district_id FROM mst_district WHERE district_code = ?', [d.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_district (district_code, district_name_en, district_name_te, center_lat, center_lng)
         VALUES (?, ?, ?, ?, ?)`,
        [d.code, d.name_en, d.name_te, d.lat, d.lng]
      );
    }
  }

  for (const m of MANDALS) {
    const [dRows] = await db.query('SELECT district_id FROM mst_district WHERE district_code = ?', [m.districtCode]);
    if (dRows.length === 0) continue;
    const [existing] = await db.query('SELECT mandal_id FROM mst_mandal WHERE mandal_code = ?', [m.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_mandal (district_id, mandal_code, mandal_name_en, mandal_name_te, center_lat, center_lng)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [dRows[0].district_id, m.code, m.name_en, m.name_te, m.lat, m.lng]
      );
    }
  }

  for (const v of VILLAGES) {
    const [mRows] = await db.query('SELECT mandal_id FROM mst_mandal WHERE mandal_code = ?', [v.mandalCode]);
    if (mRows.length === 0) continue;
    const [existing] = await db.query('SELECT village_id FROM mst_village WHERE village_code = ?', [v.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_village (mandal_id, village_code, village_name_en, village_name_te, latitude, longitude, pincode)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [mRows[0].mandal_id, v.code, v.name_en, v.name_te, v.lat, v.lng, v.pincode]
      );
    }
  }

  for (const u of UNITS) {
    const [existing] = await db.query('SELECT unit_id FROM mst_quantity_unit WHERE unit_code = ?', [u.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_quantity_unit (unit_code, unit_name_en, unit_name_te, kg_multiplier)
         VALUES (?, ?, ?, ?)`,
        [u.code, u.name_en, u.name_te, u.kg_multiplier]
      );
    }
  }

  for (const g of GRADES) {
    const [existing] = await db.query('SELECT grade_id FROM mst_quality_grade WHERE grade_code = ?', [g.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_quality_grade (grade_code, grade_name_en, grade_name_te, description_en, description_te, grade_rank)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [g.code, g.name_en, g.name_te, g.desc_en, g.desc_te, g.rank]
      );
    }
  }

  for (const c of CATEGORIES) {
    const [existing] = await db.query('SELECT category_id FROM mst_product_category WHERE category_code = ?', [c.code]);
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_product_category (category_code, category_name_en, category_name_te, description_en, description_te, image_url, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [c.code, c.name_en, c.name_te, c.desc_en, c.desc_te, c.image_url, c.order]
      );
    }
  }

  for (const p of PRODUCTS) {
    const [catRows] = await db.query('SELECT category_id FROM mst_product_category WHERE category_code = ?', [p.cat]);
    const [unitRows] = await db.query('SELECT unit_id FROM mst_quantity_unit WHERE unit_code = ?', [p.defaultUnit]);
    if (catRows.length === 0) continue;

    let [pRows] = await db.query('SELECT product_id FROM mst_products WHERE product_code = ?', [p.code]);
    if (pRows.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_products (category_id, product_code, product_name_en, product_name_te, voice_keywords_te, image_url, default_unit_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          catRows[0].category_id,
          p.code,
          p.name_en,
          p.name_te,
          p.keywords,
          p.image_url,
          unitRows[0]?.unit_id || null,
        ]
      );
      [pRows] = await db.query('SELECT product_id FROM mst_products WHERE product_code = ?', [p.code]);
    }

    const productId = pRows[0].product_id;
    for (const vr of p.varieties) {
      const [vExisting] = await db.query('SELECT variety_id FROM mst_product_variety WHERE variety_code = ?', [vr.code]);
      if (vExisting.length === 0) {
        await upsertIgnore(
          `INSERT INTO mst_product_variety (product_id, variety_code, variety_name_en, variety_name_te)
           VALUES (?, ?, ?, ?)`,
          [productId, vr.code, vr.name_en, vr.name_te]
        );
      }
    }
  }

  for (const [role, resource, v, c, e, d, a] of ROLE_PERMISSIONS) {
    const [existing] = await db.query(
      'SELECT permission_id FROM mst_role_permission WHERE role = ? AND resource_key = ?',
      [role, resource]
    );
    if (existing.length === 0) {
      await upsertIgnore(
        `INSERT INTO mst_role_permission (role, resource_key, can_view, can_create, can_edit, can_delete, can_approve)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [role, resource, v, c, e, d, a]
      );
    }
  }

  console.log('[AgriConnect] Master data seeded (Guntur, Krishna, Bapatla + crops + units + grades).');
}

module.exports = { seedMasterData };
