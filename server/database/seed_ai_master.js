const db = require('../src/config/db');

/**
 * Seeds curated, verified regional agronomic master data (ANGRAU / ICAR-NCIPM reference baseline)
 * for Diseases, Pests, Nutrient Deficiencies, Fertilizer Guidance, Weather Alert Rules, and Agri Experts.
 */
async function getProductIdByCode(code) {
  if (!code) return null;
  const [rows] = await db.query(`SELECT product_id FROM mst_products WHERE product_code = ?`, [code]);
  return rows[0]?.product_id || null;
}

const DISEASES = [
  {
    code: 'CHILLI_ANTHRACNOSE',
    productCode: 'RED_CHILLI',
    model_label: 'chilli_anthracnose_fruit_rot',
    name_en: 'Chilli Anthracnose (Die-back & Fruit Rot)',
    name_te: 'మిర్చి కాయ కుళ్ళు / కొమ్మ ఎండు తెగులు (ఆంత్రాక్నోస్)',
    name_hi: 'मिर्च का एन्थ्रेक्नोज (फल सड़न एवं टहनी सूखना)',
    pathogen_type: 'FUNGAL',
    description_en: 'Fungal disease (Colletotrichum capsici) causing sunken dark circular spots on ripe and green chillies and twig die-back during humid weather.',
    description_te: 'తేమ ఎక్కువగా ఉన్నప్పుడు మిర్చి కాయలపై నల్లని లోతైన మచ్చలు మరియు కొమ్మలు పైనుండి ఎండిపోవడానికి కారణమయ్యే శిలీంధ్ర తెగులు.',
    description_hi: 'अधिक नमी में मिर्च के फलों पर धंसे हुए काले धब्बे और टहनियों के सूखने का कारण बनने वाला फफूंद रोग।',
    symptoms_en: 'Sunken dark necrotic spots with concentric rings on fruits; blackening and drying of tender twigs from tip downwards.',
    symptoms_te: 'కాయలపై లోతైన గోధుమ/నలుపు మచ్చలు, వలయాకారపు మచ్చలు మరియు లేత కొమ్మలు కొన నుండి ఎండిపోవడం.',
    symptoms_hi: 'फलों पर गोल धंसे काले धब्बे और कोमल टहनियों का सिरे से नीचे की ओर सूखना।',
    causes_en: 'High humidity (>80%), warm temperatures (25-32°C), infected seed, and splash-borne spores during rain.',
    causes_te: 'అధిక తేమ (>80%), వెచ్చని వాతావరణం (25-32°C), తెగులు సోకిన విత్తనం మరియు వర్షపు నీటి ద్వారా వ్యాప్తి.',
    causes_hi: 'उच्च आर्द्रता (>80%), गर्म तापमान (25-32°C), संक्रमित बीज और बारिश के छींटों से फैलाव।',
    preventive_measures_en: 'Use disease-free seed, ensure good field drainage, maintain proper spacing, collect and destroy infected fruits cleanly.',
    preventive_measures_te: 'నాణ్యమైన ఆరోగ్యవంతమైన విత్తనం వాడండి, మురుగు నీరు పోయేలా చూడండి, తెగులు సోకిన కాయలను తీసి నాశనం చేయండి.',
    preventive_measures_hi: 'रोग-मुक्त बीज का उपयोग करें, जल निकासी अच्छी रखें और संक्रमित फलों को नष्ट करें।',
    next_steps_en: 'Consult your local Agricultural Officer or Field Expert before spraying registered copper/azoxystrobin fungicides per ANGRAU label.',
    next_steps_te: 'అంగ్రావ్ (ANGRAU) సిఫార్సుల ప్రకారం మందు పిచికారీ చేయడానికి ముందు వ్యవసాయ నిపుణుల సలహా తీసుకోండి.',
    next_steps_hi: 'अनुमोदित फफूंदनाशी के छिड़काव से पहले कृषि विशेषज्ञ की सलाह लें।',
    severity_default: 'HIGH',
  },
  {
    code: 'CHILLI_LEAF_CURL',
    productCode: 'RED_CHILLI',
    model_label: 'chilli_leaf_curl_virus',
    name_en: 'Chilli Leaf Curl (Murda Complex)',
    name_te: 'మిర్చి ముడత / బొబ్బర తెగులు (లీఫ్ కర్ల్)',
    name_hi: 'मिर्च पत्ती मरोड़ रोग (मुरदा)',
    pathogen_type: 'VIRAL_VECTOR',
    description_en: 'Upward or downward curling of leaves caused by Chilli Leaf Curl Virus (transmitted by whiteflies) or thrips/mites complex.',
    description_te: 'రసం పీల్చే పురుగులు (తామర పురుగులు, నల్లి, తెల్లదోమ) మరియు వైరస్ వలన ఆకులు పైకి లేదా క్రిందికి ముడుచుకుపోవడం.',
    description_hi: 'सफेद मक्खी, थ्रिप्स या माइट्स के कारण पत्तियों का ऊपर या नीचे मुड़ना एवं पौधे का बौना रह जाना।',
    symptoms_en: 'Crinkled, curled, thickened small leaves; stunted plant growth; flower and bud drop.',
    symptoms_te: 'ఆకులు ముడుచుకుపోయి చిన్నవిగా మారడం, పూత రాలిపోవడం మరియు మొక్క పెరుగుదల ఆగిపోవడం.',
    symptoms_hi: 'पत्तियां सिकुड़ी और छोटी हो जाती हैं, पौधे की बढ़वार रुकती है और फूल गिरते हैं।',
    causes_en: 'High vector populations (thrips, whiteflies, yellow mites) especially during dry warm spells.',
    causes_te: 'పొడి వెచ్చని వాతావరణంలో తామర పురుగులు, ఎర్రనల్లి, తెల్లదోమ ఉధృతి పెరగడం.',
    causes_hi: 'गर्म व शुष्क मौसम में थ्रिप्स, सफेद मक्खी और माइट्स का प्रकोप बढ़ना।',
    preventive_measures_en: 'Install yellow/blue sticky traps (12/acre), border crop with maize, remove severely virus-affected plants early.',
    preventive_measures_te: 'ఎకరాకు 12 పసుపు/నీలం జిగురు అట్టలు పెట్టండి, సరిహద్దు పంటగా మొక్కజొన్న వేయండి, వైరస్ సోకిన మొక్కలను తీసివేయండి.',
    preventive_measures_hi: 'प्रति एकड़ 12 पीले/नीले चिपचिपे ट्रैप लगाएं, सीमा पर मक्का लगाएं और रोगग्रस्त पौधे हटाएं।',
    next_steps_en: 'Verify whether curling is upward (thrips) or downward (mites) with an Agricultural Expert before selecting IPM action.',
    next_steps_te: 'ఆకులు పైకి ముడిచాయా లేదా క్రిందికి ముడిచాయా అనేది వ్యవసాయ నిపుణుడితో నిర్ధారించి నివారణ చర్యలు తీసుకోండి.',
    next_steps_hi: 'सटीक पहचान (थ्रिप्स बनाम माइट्स) और आईपीएम सलाह के लिए कृषि विशेषज्ञ से परामर्श करें।',
    severity_default: 'HIGH',
  },
  {
    code: 'PADDY_BLAST',
    productCode: 'PADDY',
    model_label: 'paddy_rice_blast',
    name_en: 'Paddy Blast (Leaf & Neck Blast)',
    name_te: 'వరి అగ్గి తెగులు (లీఫ్ / నెక్ బ్లాస్ట్)',
    name_hi: 'धान का झोंका रोग (ब्लास्ट)',
    pathogen_type: 'FUNGAL',
    description_en: 'Serious fungal disease (Pyricularia oryzae) producing spindle-shaped spots with grey centers on leaves and rotting panicle necks.',
    description_te: 'వరి ఆకులపై కంటి ఆకారంలో బూడిద రంగు మచ్చలు మరియు కంకి మెడ నల్లబడి వాలిపోయే ప్రధాన శిలీంధ్ర తెగులు.',
    description_hi: 'पत्तियों पर आंख के आकार के भूरे धब्बे और बाली की गर्दन सड़ने वाला गंभीर फफूंद रोग।',
    symptoms_en: 'Diamond/spindle-shaped lesions with greyish-white centers and brown margins on leaves; neck blackening at panicle emergence.',
    symptoms_te: 'ఆకులపై మధ్యలో బూడిద రంగు, అంచున గోధుమ రంగు కలిగిన మచ్చలు; కంకి మెడ విరిగిపోవడం.',
    symptoms_hi: 'पत्तियों पर नाव/आंख जैसे धब्बे और बालियों के तने का काला पड़कर टूटना।',
    causes_en: 'Excess nitrogen fertilizer, cloudy cool humid weather, night dew (>90% RH).',
    causes_te: 'అధిక నత్రజని (యూరియా) వాడకం, మబ్బులు పట్టిన చల్లని తేమ వాతావరణం మరియు రాత్రి మంచు.',
    causes_hi: 'अधिक नाइट्रोजन (यूरिया) का उपयोग, बादल वाला मौसम और रात की ओस (>90% नमी)।',
    preventive_measures_en: 'Avoid excess urea top-dressing, keep bunds weed-free, use resistant varieties like BPT 5204 management practices.',
    preventive_measures_te: 'యూరియా మోతాదుకు మించి వేయవద్దు, గట్లపై కలుపు లేకుండా శుభ్రంగా ఉంచండి.',
    preventive_measures_hi: 'यूरिया का अत्यधिक प्रयोग न करें, मेड़ों से खरपतवार हटाएं।',
    next_steps_en: 'Request an expert consultation immediately if panicle neck symptoms appear to prevent yield loss.',
    next_steps_te: 'కంకి మెడ దశలో లక్షణాలు కనిపిస్తే వెంటనే వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
    next_steps_hi: 'बाली की गर्दन पर लक्षण दिखने पर तुरंत कृषि विशेषज्ञ से सलाह लें।',
    severity_default: 'HIGH',
  },
  {
    code: 'PADDY_BLB',
    productCode: 'PADDY',
    model_label: 'paddy_bacterial_leaf_blight',
    name_en: 'Bacterial Leaf Blight (BLB)',
    name_te: 'వరి ఎండు ఆకు తెగులు (బ్యాక్టీరియల్ లీఫ్ బ్లైట్)',
    name_hi: 'धान का जीवाणु पत्ता झुलसा रोग (BLB)',
    pathogen_type: 'BACTERIAL',
    description_en: 'Bacterial infection (Xanthomonas oryzae) causing wavy yellow-to-straw drying along leaf margins.',
    description_te: 'ఆకుల అంచుల వెంబడి పసుపు నుండి గడ్డి రంగులోకి మారి అలల మాదిరిగా ఎండిపోయే బ్యాక్టీరియా తెగులు.',
    description_hi: 'पत्तियों के किनारों से लहरदार पीले होकर सूखने वाला जीवाणु रोग।',
    symptoms_en: 'Water-soaked stripes along leaf edges turning yellow-white; milky bacterial ooze droplets in early morning.',
    symptoms_te: 'ఆకుల అంచులపై నీటి మచ్చలు పసుపు-తెలుపు చారలుగా మారి ఎండిపోవడం; ఉదయం మంచులో తెల్లని స్రావం.',
    symptoms_hi: 'पत्तियों के किनारों पर पीली-सफेद लहरदार धारियां और सुबह दूधिया रिसाव।',
    causes_en: 'Cyclonic winds, leaf clipping injuries, stagnant water, and excess nitrogen.',
    causes_te: 'బలమైన గాలులు, పొలంలో నీరు నిల్వ ఉండటం మరియు అధిక నత్రజని ఎరువులు.',
    causes_hi: 'तेज हवाएं, खेत में जलभराव और अत्यधिक नाइट्रोजन खाद।',
    preventive_measures_en: 'Drain standing field water temporarily, withhold nitrogen fertilizer immediately.',
    preventive_measures_te: 'పొలం నుండి నీటిని తాత్కాలికంగా తీసివేయండి, యూరియా వేయడం ఆపండి.',
    preventive_measures_hi: 'खेत से खड़ा पानी निकालें और नाइट्रोजन खाद तुरंत रोक दें।',
    next_steps_en: 'Antibacterial management depends on field severity; consult an agricultural expert before chemical sprays.',
    next_steps_te: 'నివారణ కోసం వ్యవసాయ అధికారి సలహా మేరకు మాత్రమే మందులు వాడండి.',
    next_steps_hi: 'सटीक उपचार के लिए कृषि विशेषज्ञ से परामर्श लें।',
    severity_default: 'MEDIUM',
  },
  {
    code: 'TOMATO_EARLY_BLIGHT',
    productCode: 'TOMATO',
    model_label: 'tomato_early_blight',
    name_en: 'Tomato Early Blight',
    name_te: 'టమాటా ముందస్తు ఆకు మాడు తెగులు (ఎర్లీ బ్లైట్)',
    name_hi: 'टमाटर का अगेती झुलसा रोग (अर्ली ब्लाइट)',
    pathogen_type: 'FUNGAL',
    description_en: 'Alternaria solani fungus producing target-board concentric dark rings on older lower leaves.',
    description_te: 'టమాటా క్రింది ముదురు ఆకులపై గుండ్రని వలయాకారపు గోధుమ మచ్చలు ఏర్పరిచే శిలీంధ్ర తెగులు.',
    description_hi: 'निचली पुरानी पत्तियों पर गोल चक्राकार भूरे धब्बे पैदा करने वाला फफूंद रोग।',
    symptoms_en: 'Dark brown concentric target-like spots on lower leaves surrounded by yellow halo; stem collar cankers.',
    symptoms_te: 'క్రింది ఆకులపై వలయాకార మచ్చలు చుట్టూ పసుపు వలయం; ఆకులు రాలిపోవడం.',
    symptoms_hi: 'निचली पत्तियों पर पीले घेरे के साथ काले-भूरे चक्राकार धब्बे।',
    causes_en: 'Warm humid weather, wet foliage, overhead watering, and nutrient stress.',
    causes_te: 'వేడి-తేమ వాతావరణం, ఆకులపై నీటి తడి ఎక్కువగా ఉండటం, పోషక లోపం.',
    causes_hi: 'गर्म-आर्द्र मौसम, पत्तियों का गीला रहना और पोषक तत्वों की कमी।',
    preventive_measures_en: 'Prune heavily infected lower leaves carefully, avoid overhead irrigation in evenings, stake plants cleanly.',
    preventive_measures_te: 'బాగా దెబ్బతిన్న క్రింది ఆకులను తొలగించండి, సాయంత్రం పైనుండి నీరు పోయకండి, మొక్కలకు ఊత కర్రలు కట్టండి.',
    preventive_measures_hi: 'संक्रमित निचली पत्तियां हटाएं, शाम को ऊपर से सिंचाई न करें और पौधों को सहारा दें।',
    next_steps_en: 'Share clear close-ups of leaves and stems with an expert if spots spread upwards.',
    next_steps_te: 'మచ్చలు పై ఆకులకు వ్యాపిస్తే ఫోటోలతో నిపుణుల సలహా తీసుకోండి.',
    next_steps_hi: 'धब्बे ऊपर फैलने पर कृषि विशेषज्ञ से सलाह लें।',
    severity_default: 'MEDIUM',
  },
  {
    code: 'COTTON_ALTERNARIA',
    productCode: 'COTTON',
    model_label: 'cotton_alternaria_leaf_spot',
    name_en: 'Cotton Alternaria Leaf Spot',
    name_te: 'పత్తి ఆల్టర్నేరియా ఆకు మచ్చ తెగులు',
    name_hi: 'कपास का अल्टरनेरिया पत्ता धब्बा रोग',
    pathogen_type: 'FUNGAL',
    description_en: 'Circular brown necrotic spots with concentric rings on cotton leaves under humid conditions.',
    description_te: 'తేమతో కూడిన వాతావరణంలో పత్తి ఆకులపై గోధుమ రంగు వలయాకార మచ్చలు.',
    description_hi: 'नमी वाले मौसम में कपास की पत्तियों पर गोल भूरे धब्बे।',
    symptoms_en: 'Small pale-to-brown circular spots expanding with target rings; premature defoliation if severe.',
    symptoms_te: 'గోధుమ మచ్చలు పెద్దవై ఆకులు రాలిపోవడం.',
    symptoms_hi: 'भूरे गोल धब्बे बढ़ना और गंभीर स्थिति में पत्तियों का समय से पहले गिरना।',
    causes_en: 'High humidity and potassium/nutritional imbalance.',
    causes_te: 'అధిక తేమ మరియు పొటాష్ పోషక లోపం.',
    causes_hi: 'उच्च आर्द्रता और पोटाश की कमी।',
    preventive_measures_en: 'Maintain balanced NPK nutrition especially Potash, remove crop residues post harvest.',
    preventive_measures_te: 'సమతుల్య NPK ముఖ్యంగా పొటాష్ పోషకాలను అందించండి, పంట అవశేషాలను శుభ్రం చేయండి.',
    preventive_measures_hi: 'संतुलित एनपीके (विशेषकर पोटाश) दें और फसल अवशेष नष्ट करें।',
    next_steps_en: 'Inspect underside of leaves for sucking pests and consult expert for combined management.',
    next_steps_te: 'ఆకుల అడుగున రసం పీల్చే పురుగులను కూడా పరిశీలించి నిపుణుల సలహా తీసుకోండి.',
    next_steps_hi: 'पत्तियों के नीचे रस चूसने वाले कीटों की भी जांच करें और विशेषज्ञ से परामर्श लें।',
    severity_default: 'MEDIUM',
  },
];

const PESTS = [
  {
    code: 'CHILLI_THRIPS',
    productCode: 'RED_CHILLI',
    model_label: 'pest_scirtothrips_dorsalis',
    name_en: 'Chilli Thrips (Black Thrips / Scirtothrips)',
    name_te: 'మిర్చి తామర పురుగు / నల్ల తామర (థ్రిప్స్)',
    name_hi: 'मिर्च थ्रिप्स (रस चूसक कीट)',
    scientific_name: 'Scirtothrips dorsalis / Thrips parvispinus',
    symptoms_en: 'Upward boat-like curling of young leaves, silvery or bronze streaks on lower leaf surface, scarred flowers.',
    symptoms_te: 'లేత ఆకులు పడవ ఆకారంలో పైకి ముడుచుకోవడం, పూతలో నల్లని చిన్న పురుగులు కనిపించడం.',
    symptoms_hi: 'नई पत्तियों का नाव के आकार में ऊपर की ओर मुड़ना, फूलों में सूक्ष्म काले कीट दिखना।',
    potential_damage_en: 'Flower drop, deformed pods, severe yield reduction (30-70% if unchecked).',
    potential_damage_te: 'పూత రాలిపోవడం, వంకర కాయలు రావడం మరియు దిగుబడి భారీగా తగ్గిపోవడం.',
    potential_damage_hi: 'फूल झड़ना, टेढ़ी फलियां बनना और 30-70% तक उपज में कमी।',
    ipm_recommendations_en: '1. Install blue sticky traps (15/acre). 2. Spray Neem oil (Azadirachtin 1500 ppm @ 5 ml/L) as first eco-friendly line. 3. Grow maize barrier around field. 4. Avoid repeated synthetic pyrethroids which cause resurgence.',
    ipm_recommendations_te: '1. ఎకరాకు 15 నీలం రంగు జిగురు అట్టలు పెట్టండి. 2. మొదట వేప నూనె (Azadirachtin 1500 ppm @ 5 ml/లీటరు నీటికి) పిచికారీ చేయండి. 3. పొలం చుట్టూ మొక్కజొన్న రక్షణ పంట వేయండి. 4. ఒకే రసాయన మందు పదేపదే వాడవద్దు.',
    ipm_recommendations_hi: '1. प्रति एकड़ 15 नीले चिपचिपे ट्रैप लगाएं। 2. पहले चरण में नीम तेल (1500 ppm @ 5 मिली/लीटर) का छिड़काव करें। 3. खेत के चारों ओर मक्का लगाएं। 4. सिंथेटिक पाइरेथ्रॉइड के बार-बार उपयोग से बचें।',
    preventive_measures_en: 'Weed management around bunds, balanced nitrogen application, intercropping.',
    preventive_measures_te: 'గట్లపై కలుపు నియంత్రణ, తగినంత నత్రజని వాడకం మరియు అంతర పంటలు.',
    preventive_measures_hi: 'मेड़ों पर खरपतवार नियंत्रण, संतुलित नाइट्रोजन और अंतर-फसल प्रणाली।',
    severity_default: 'HIGH',
  },
  {
    code: 'PADDY_BPH',
    productCode: 'PADDY',
    model_label: 'pest_brown_planthopper',
    name_en: 'Brown Planthopper (BPH)',
    name_te: 'వరి సుడిదోమ (బ్రౌన్ ప్లాంట్ హాపర్)',
    name_hi: 'धान का भूरा फुदका कीट (BPH)',
    scientific_name: 'Nilaparvata lugens',
    symptoms_en: 'Small brown hoppers clustered at base of rice tillers near water level; circular yellow/dried patches (hopper burn).',
    symptoms_te: 'వరి దుబ్బుల అడుగుభాగంలో నీటి అంచు వద్ద గోధుమ రంగు పురుగులు గుంపులుగా ఉండటం; పొలంలో వృత్తాకారంగా పంట ఎండిపోవడం.',
    symptoms_hi: 'पौधे के तने के निचले हिस्से में भूरे कीड़ों का झुंड और खेत में गोल चकत्तों में फसल का सूखना (हॉपर बर्न)।',
    potential_damage_en: 'Rapid hopper-burn drying of standing crop near panicle/grain-filling stage.',
    potential_damage_te: 'గింజ పాలు పోసుకునే దశలో పంట అకస్మాత్తుగా గుండ్రంగా ఎండిపోవడం.',
    potential_damage_hi: 'दाना भरने की अवस्था में खड़ी फसल का तेजी से सूखना।',
    ipm_recommendations_en: '1. Drain field water for 3-4 days immediately. 2. Create 20 cm alleyways every 2 meters for aeration. 3. Conserve mirid bugs & spiders. 4. Only use registered CIBRC systemic IPM molecules with expert verification.',
    ipm_recommendations_te: '1. పొలంలో నీటిని 3-4 రోజులు తీసి ఆరబెట్టండి. 2. ప్రతి 2 మీటర్లకు ఒక బాట (కాలిబాట) తీయండి. 3. మిత్ర పురుగులను (సాలెపురుగులు) కాపాడండి. 4. నిపుణుల సలహాతో మాత్రమే సిఫార్సు చేసిన మందులు వాడండి.',
    ipm_recommendations_hi: '1. खेत से पानी 3-4 दिन के लिए निकाल दें। 2. हवा के लिए हर 2 मीटर पर 20 सेमी की पट्टी बनाएं। 3. मित्र कीटों (मकड़ी) को बचाएं। 4. विशेषज्ञ की पुष्टि के बाद ही अनुमोदित कीटनाशक का उपयोग करें।',
    preventive_measures_en: 'Form alleyways at transplanting, avoid excess urea, monitor tiller base weekly.',
    preventive_measures_te: 'నాట్లు వేసేటప్పుడే బాటలు తీయడం, అధిక యూరియా మానడం, వారానికొకసారి దుబ్బుల అడుగు భాగం పరిశీలించడం.',
    preventive_measures_hi: 'रोपाई के समय पट्टियां बनाएं, अधिक यूरिया से बचें और साप्ताहिक निगरानी करें।',
    severity_default: 'HIGH',
  },
  {
    code: 'COTTON_PINK_BOLLWORM',
    productCode: 'COTTON',
    model_label: 'pest_pink_bollworm',
    name_en: 'Pink Bollworm',
    name_te: 'పత్తి గులాబీ రంగు పురుగు (పింక్ బోల్‌వార్మ్)',
    name_hi: 'कपास का गुलाबी सुंडी कीट',
    scientific_name: 'Pectinophora gossypiella',
    symptoms_en: 'Rosette flowers (twisted petals failing to open), pinholes on green bolls, pink larvae feeding inside locules.',
    symptoms_te: 'గులాబీ రేకుల వలె మూసుకుపోయిన పూలు (రోజెట్ పూలు), కాయలపై చిన్న రంధ్రాలు, కాయ లోపల గులాబీ పురుగులు.',
    symptoms_hi: 'गुलाब जैसी बंद कली (रोसेट फूल), हरे टिंडों पर छोटे छेद और अंदर गुलाबी इल्ली।',
    potential_damage_en: 'Stained lint, premature boll opening, and severe boll rot.',
    potential_damage_te: 'పత్తి నాణ్యత దెబ్బతినడం, కాయలు ముందే పగలడం మరియు దిగుబడి నష్టం.',
    potential_damage_hi: 'रेशे का खराब होना, टिंडों का समय से पहले खुलना और भारी नुकसान।',
    ipm_recommendations_en: '1. Install pheromone traps (4-5/acre) at 45 days. 2. Remove & destroy rosette flowers. 3. Release Trichogramma egg parasitoids per ANGRAU/ICAR schedule. 4. Terminate crop cleanly on time without extending ratoon.',
    ipm_recommendations_te: '1. పంట 45 రోజుల దశలో ఎకరాకు 4-5 లింగాకర్షక బుట్టలు పెట్టండి. 2. రోజెట్ పూలను ఏరి నాశనం చేయండి. 3. ట్రైకోగ్రామా గుడ్ల పరాన్నజీవులను వదలండి. 4. పంట కాలాన్ని అనవసరంగా పొడిగించవద్దు.',
    ipm_recommendations_hi: '1. 45 दिनों पर 4-5 फेरोमोन ट्रैप/एकड़ लगाएं। 2. रोसेट फूल तोड़कर नष्ट करें। 3. ट्राइकोग्रामा परजीवी छोड़ें। 4. समय पर फसल समाप्त करें।',
    preventive_measures_en: 'Seed treatment, timely sowing, avoid storing unginned kapas in fields.',
    preventive_measures_te: 'విత్తన శుద్ధి, సకాలంలో విత్తడం మరియు పొలంలో పత్తి నిల్వ ఉంచకపోవడం.',
    preventive_measures_hi: 'बीज उपचार, समय पर बुवाई और खेत में कपास अवशेष न रखें।',
    severity_default: 'HIGH',
  },
];

const DEFICIENCIES = [
  {
    code: 'DEF_NITROGEN',
    nutrient_symbol: 'N',
    productCode: null,
    model_label: 'deficiency_nitrogen',
    name_en: 'Suspected Nitrogen (N) Deficiency',
    name_te: 'నత్రజని (N) లోపం (అంచనా)',
    name_hi: 'नाइट्रोजन (N) की संभावित कमी',
    affected_parts_en: 'Older lower leaves first, progressing uniformly to whole plant.',
    affected_parts_te: 'మొదట క్రింది ముదురు ఆకులు, తర్వాత మొత్తం మొక్క.',
    affected_parts_hi: 'सबसे पहले नीचे की पुरानी पत्तियां, फिर पूरा पौधा।',
    symptoms_en: 'Uniform pale yellow-green coloration (chlorosis) starting at lower leaf tips and progressing in a V-shape or overall yellowing; stunted thin stems.',
    symptoms_te: 'క్రింది ముదురు ఆకులు లేత ఆకుపచ్చ నుండి పసుపు రంగులోకి మారడం, మొక్క ఎదుగుదల తగ్గడం.',
    symptoms_hi: 'निचली पत्तियों का एक समान हल्का पीला पड़ना और पौधे की बढ़वार धीमी होना।',
    testing_advice_en: 'Visual analysis cannot confirm exact soil N status. Collect a composite soil sample (0-15 cm depth) for Soil Health Card / KVK testing before heavy top-dressing.',
    testing_advice_te: 'ఫోటో ఆధారంగా నేలలో నత్రజని శాతాన్ని కచ్చితంగా చెప్పలేము. దగ్గరలోని సాయిల్ హెల్త్ / KVK కేంద్రంలో మట్టి పరీక్ష చేయించండి.',
    testing_advice_hi: 'केवल फोटो से मिट्टी में नाइट्रोजन की सटीक मात्रा की पुष्टि नहीं हो सकती। कृपया केवीके/मृदा परीक्षण प्रयोगशाला में मिट्टी जांच कराएं।',
    corrective_measures_en: 'Apply organic FYM/vermicompost, practice split nitrogen application according to soil test and crop stage (avoid applying during waterlogging).',
    corrective_measures_te: 'సేంద్రియ ఎరువులు/వర్మీకంపోస్ట్ వాడండి. మట్టి పరీక్ష మరియు పంట దశ ఆధారంగా నత్రజనిని విభజించి వేయండి.',
    corrective_measures_hi: 'गोबर/केंचुआ खाद का उपयोग करें और मृदा परीक्षण व फसल अवस्था के अनुसार नाइट्रोजन की विभाजित खुराक दें।',
  },
  {
    code: 'DEF_POTASSIUM',
    nutrient_symbol: 'K',
    productCode: null,
    model_label: 'deficiency_potassium',
    name_en: 'Suspected Potassium (K) Deficiency',
    name_te: 'పొటాషియం (K) లోపం (అంచనా)',
    name_hi: 'पोटाश (K) की संभावित कमी',
    affected_parts_en: 'Margins and tips of older leaves.',
    affected_parts_te: 'ముదురు ఆకుల అంచులు మరియు చివర్లు.',
    affected_parts_hi: 'पुरानी पत्तियों के किनारे और सिरे।',
    symptoms_en: 'Yellowing and scorching/browning (marginal necrosis) along edges of older lower leaves; weak stalks and poor fruit/grain filling.',
    symptoms_te: 'ముదురు ఆకుల అంచులు పసుపు రంగులోకి మారి మాడిపోయినట్లు ఎండిపోవడం; కాయ/గింజ నాణ్యత తగ్గడం.',
    symptoms_hi: 'पुरानी पत्तियों के किनारों का पीला और झुलसा हुआ होना; कमजोर तना और फल/दाना छोटा रहना।',
    testing_advice_en: 'Confirm exchangeable soil Potassium (kg/ha) through district Soil Testing Laboratory prior to MOP/SOP soil application.',
    testing_advice_te: 'MOP/SOP ఎరువులు వేసే ముందు మట్టి పరీక్ష ద్వారా పొటాష్ స్థాయిని నిర్ధారించుకోండి.',
    testing_advice_hi: 'पोटाश उर्वरक देने से पहले जिला मृदा परीक्षण प्रयोगशाला से जांच अवश्य कराएं।',
    corrective_measures_en: 'Apply basal Potash as recommended on Soil Health Card; foliar Potassium Nitrate (13-0-45) only under expert confirmation.',
    corrective_measures_te: 'సాయిల్ హెల్త్ కార్డ్ ప్రకారం పొటాష్ వేయండి; నిపుణుల సలహా మేరకు 13-0-45 పిచికారీ చేయవచ్చు.',
    corrective_measures_hi: 'मृदा स्वास्थ्य कार्ड के अनुसार पोटाश दें; विशेषज्ञ सलाह पर 13-0-45 का पर्णीय छिड़काव करें।',
  },
  {
    code: 'DEF_ZINC',
    nutrient_symbol: 'Zn',
    productCode: 'PADDY',
    model_label: 'deficiency_zinc',
    name_en: 'Suspected Zinc (Zn) Deficiency (Khaira in Paddy)',
    name_te: 'జింక్ (Zn) లోపం (వరిలో ఖైరా / ఇటుక రంగు మచ్చలు)',
    name_hi: 'जिंक (Zn) की संभावित कमी (धान का खैरा रोग)',
    affected_parts_en: 'Middle & younger leaves, active growing shoots.',
    affected_parts_te: 'మధ్య మరియు లేత ఆకులు, పెరుగుతున్న కొమ్మలు.',
    affected_parts_hi: 'मध्यम और नई पत्तियां व बढ़वार वाले हिस्से।',
    symptoms_en: 'Rusty-brown dusty spots on leaves, yellowing near midrib base, stunted tillering (rosetting).',
    symptoms_te: 'ఆకులపై తుప్పు లేదా ఇటుక రంగు మచ్చలు, మధ్య ఈనె వద్ద పసుపు రంగు, దుబ్బు కట్టకపోవడం.',
    symptoms_hi: 'पत्तियों पर जंग जैसे भूरे धब्बे, मध्य शिरा के पास पीलापन और कल्ले कम निकलना।',
    testing_advice_en: 'Confirm DTPA-extractable Zinc (<0.6 ppm critical limit) via Soil/Leaf laboratory testing.',
    testing_advice_te: 'మట్టి పరీక్షలో జింక్ స్థాయి (<0.6 ppm) ఉందో లేదో తనిఖీ చేయించుకోండి.',
    testing_advice_hi: 'मिट्टी/पत्ती परीक्षण से जिंक स्तर (<0.6 ppm) की पुष्टि कराएं।',
    corrective_measures_en: 'Do not mix Zinc Sulphate with Phosphatic fertilizers (DAP/SSP); follow ANGRAU spacing between basal P and Zinc application.',
    corrective_measures_te: 'జింక్ సల్ఫేట్‌ను భాస్వరం ఎరువులతో (DAP/SSP) కలిపి వేయవద్దు; నిపుణుల సూచన ప్రకారం విడిగా వాడండి.',
    corrective_measures_hi: 'जिंक सल्फेट को फॉस्फोरस खाद (DAP/SSP) के साथ मिलाकर न डालें; अलग से अनुमोदित समय पर दें।',
  },
  {
    code: 'DEF_IRON',
    nutrient_symbol: 'Fe',
    productCode: null,
    model_label: 'deficiency_iron',
    name_en: 'Suspected Iron (Fe) Deficiency',
    name_te: 'ఇనుము / ఐరన్ (Fe) లోపం (అంచనా)',
    name_hi: 'आयरन / लोहा (Fe) की संभावित कमी',
    affected_parts_en: 'Youngest upper leaves first.',
    affected_parts_te: 'మొదట పైనున్న లేత ఆకులు.',
    affected_parts_hi: 'सबसे पहले ऊपर की नई कोमल पत्तियां।',
    symptoms_en: 'Interveinal chlorosis: tissue between veins turns bright yellow/white while veins remain green on new leaves.',
    symptoms_te: 'లేత ఆకులలో ఈనెలు ఆకుపచ్చగా ఉండి, ఈనెల మధ్య భాగం పూర్తిగా పసుపు లేదా తెలుపు రంగులోకి మారడం.',
    symptoms_hi: 'नई पत्तियों की शिराएं हरी रहती हैं लेकिन शिराओं के बीच का भाग पीला या सफेद हो जाता है।',
    testing_advice_en: 'Check soil pH and calcareousness (high pH >7.8 locks up iron). Soil test needed before correction.',
    testing_advice_te: 'నేల pH (>7.8 క్షారత్వం ఉంటే ఐరన్ అందదు) పరీక్ష చేయించండి.',
    testing_advice_hi: 'मिट्टी का pH और चूनेदार प्रकृति की जांच कराएं (उच्च pH पर आयरन उपलब्ध नहीं होता)।',
    corrective_measures_en: 'Improve organic matter in soil; foliar chelated iron sprays only at institutional recommended strength.',
    corrective_measures_te: 'భూమిలో సేంద్రియ కర్బనాన్ని పెంచండి; సిఫార్సు చేసిన మోతాదులోనే పిచికారీ సలహా తీసుకోండి.',
    corrective_measures_hi: 'मिट्टी में जैविक कार्बन बढ़ाएं और प्रमाणित सलाह के अनुसार ही पर्णीय छिड़काव करें।',
  },
  {
    code: 'DEF_PHOSPHORUS',
    nutrient_symbol: 'P',
    productCode: null,
    model_label: 'deficiency_phosphorus',
    name_en: 'Suspected Phosphorus (P) Deficiency',
    name_te: 'భాస్వరం (P) లోపం (అంచనా)',
    name_hi: 'फॉस्फोरस (P) की संभावित कमी',
    affected_parts_en: 'Older leaves, petioles, and stems.',
    affected_parts_te: 'క్రింది ముదురు ఆకులు మరియు కాండం.',
    affected_parts_hi: 'पुरानी पत्तियां और तना।',
    symptoms_en: 'Dark green to purplish/reddish discoloration along lower leaf undersides and stems; weak root growth and delayed flowering.',
    symptoms_te: 'ముదురు ఆకుల అడుగున ఊదా లేదా ఎరుపు ఛాయ, వేరు వ్యవస్థ బలహీనంగా ఉండటం, పూత ఆలస్యం కావడం.',
    symptoms_hi: 'निचली पत्तियों पर गहरा हरा या बैंगनी-लाल रंग, कमजोर जड़ें और देरी से फूल आना।',
    testing_advice_en: 'Soil testing for Olsen-P required. Cold/waterlogged soils can show temporary purple tint even when soil P is sufficient.',
    testing_advice_te: 'మట్టిలో భాస్వరం (Olsen-P) పరీక్ష చేయించండి; చలి లేదా నీరు నిల్వ వల్ల కూడా తాత్కాలికంగా ఈ రంగు రావచ్చు.',
    testing_advice_hi: 'ओल्सेन-पी मृदा परीक्षण कराएं। ठंडे या जलभराव वाले खेतों में भी अस्थायी बैंगनी रंग दिख सकता है।',
    corrective_measures_en: 'Apply Phosphatic fertilizer at basal/sowing stage into root zone rather than late surface broadcast.',
    corrective_measures_te: 'భాస్వరం ఎరువులను విత్తే సమయంలోనే వేరు మండలంలో వేయడం ఉత్తమం.',
    corrective_measures_hi: 'फॉस्फोरस उर्वरक बुवाई/रोपाई के समय जड़ क्षेत्र में देना सबसे प्रभावी होता है।',
  },
];

const WEATHER_ALERT_RULES = [
  {
    alert_type: 'HEAVY_RAINFALL',
    threshold: { rainMm24h: 35 },
    severity: 'HIGH',
    title_en: 'Heavy Rainfall Warning',
    title_te: 'భారీ వర్ష సూచన హెచ్చరిక',
    title_hi: 'भारी वर्षा की चेतावनी',
    message_en: 'Forecast shows >35mm rainfall. Clear field drainage channels and postpone chemical sprays & harvesting.',
    message_te: '35 మి.మీ కంటే ఎక్కువ వర్షం కురిసే అవకాశం ఉంది. పొలంలో నీటి కాలువలు శుభ్రం చేయండి; మందు పిచికారీ మరియు కోతలు వాయిదా వేయండి.',
    message_hi: '35 मिमी से अधिक वर्षा का अनुमान है। जल निकासी नालियां साफ करें और छिड़काव व कटाई टालें।',
    crop_risk_note_en: 'AI Risk Model: Standing water elevates Chilli Anthracnose, Root Wilt & Bacterial Blight risk.',
    crop_risk_note_te: 'AI అంచనా: నీరు నిల్వ ఉంటే మిర్చి వేరుకుళ్ళు మరియు వరి బ్యాక్టీరియా తెగులు ప్రమాదం పెరుగుతుంది.',
    crop_risk_note_hi: 'एआई जोखिम अनुमान: जलभराव से मिर्च सड़न और धान झुलसा रोग का खतरा बढ़ता है।',
  },
  {
    alert_type: 'HIGH_TEMPERATURE',
    threshold: { maxTempC: 38 },
    severity: 'HIGH',
    title_en: 'Heat Stress & High Temperature Alert',
    title_te: 'అధిక ఉష్ణోగ్రత మరియు వడగాలుల హెచ్చరిక',
    title_hi: 'उच्च तापमान एवं लू की चेतावनी',
    message_en: 'Daytime temperature expected >=38°C. Provide light irrigation during cool morning/evening hours.',
    message_te: 'ఉష్ణోగ్రత 38°C దాటే అవకాశం ఉంది. ఉదయం లేదా సాయంత్రం చల్లటి వేళల్లో తేలికపాటి తడి ఇవ్వండి.',
    message_hi: 'तापमान 38°C से अधिक रहने की संभावना है। सुबह या शाम के ठंडे समय में हल्की सिंचाई करें।',
    crop_risk_note_en: 'AI Risk Model: Dry heat favors Chilli Thrips, Mites & flower drop.',
    crop_risk_note_te: 'AI అంచనా: వేడి-పొడి వాతావరణంలో మిర్చి తామర పురుగు, నల్లి ఉధృతి మరియు పూత రాలడం పెరుగుతుంది.',
    crop_risk_note_hi: 'एआई जोखिम अनुमान: शुष्क गर्मी से मिर्च में थ्रिप्स, माइट्स और फूल गिरने की संभावना बढ़ती है।',
  },
  {
    alert_type: 'STRONG_WIND',
    threshold: { windKmh: 30 },
    severity: 'MEDIUM',
    title_en: 'Strong Wind Warning',
    title_te: 'బలమైన గాలుల హెచ్చరిక',
    title_hi: 'तेज हवा की चेतावनी',
    message_en: 'Wind gusts >=30 km/h forecast. Avoid pesticide spraying to prevent spray drift; check banana/tomato propping.',
    message_te: 'గంటకు 30 కి.మీ కంటే ఎక్కువ గాలులు వీస్తాయి. మందుల పిచికారీ వద్దు; అరటి, టమాటా మొక్కలకు ఊతాలు సరిచూసుకోండి.',
    message_hi: '30 किमी/घंटा से तेज हवा का अनुमान। छिड़काव न करें और केला व टमाटर को सहारा दें।',
    crop_risk_note_en: 'AI Risk Model: Strong wind causes lodging in mature paddy and tearing of banana leaves.',
    crop_risk_note_te: 'AI అంచనా: గాలుల వల్ల వరి పడిపోయే మరియు అరటి ఆకులు చీలిపోయే అవకాశం ఉంది.',
    crop_risk_note_hi: 'एआई जोखिम अनुमान: तेज हवा से पकी धान गिर सकती है और केले के पत्ते फट सकते हैं।',
  },
  {
    alert_type: 'FUNGAL_FAVORABLE',
    threshold: { humidityPct: 82, tempMinC: 20, tempMaxC: 32 },
    severity: 'MEDIUM',
    title_en: 'Fungal Disease Conducive Weather (AI Risk Prediction)',
    title_te: 'శిలీంధ్ర తెగుళ్లకు అనుకూల వాతావరణం (AI అంచనా)',
    title_hi: 'फफूंद रोगों के अनुकूल मौसम (एआई जोखिम अनुमान)',
    message_en: 'Observed humidity >82% at 20-32°C. Monitor lower leaves closely for Paddy Blast and Chilli Fruit Rot.',
    message_te: 'గాలిలో తేమ 82% పైగా మరియు 20-32°C ఉష్ణోగ్రత ఉంది. వరి అగ్గి తెగులు, మిర్చి కాయ కుళ్ళు లక్షణాల కోసం పంటను పరిశీలించండి.',
    message_hi: 'आर्द्रता 82% से अधिक और तापमान 20-32°C है। धान ब्लास्ट और मिर्च एन्थ्रेक्नोज के शुरुआती लक्षण देखें।',
    crop_risk_note_en: 'Predictive alert based on live weather thresholds — not a confirmed field infection.',
    crop_risk_note_te: 'ఇది వాతావరణ ఆధారిత ముందస్తు హెచ్చరిక మాత్రమే — పొలంలో పరీక్షించి నిర్ధారించుకోండి.',
    crop_risk_note_hi: 'यह मौसम आधारित पूर्वानुमान चेतावनी है — खेत में निरीक्षण अवश्य करें।',
  },
];

const KNOWLEDGE_BASE = [
  {
    reference_code: 'ANGRAU_CHILLI_FERT_2025',
    topic_type: 'FERTILIZER_GUIDANCE',
    productCode: 'RED_CHILLI',
    title_en: 'ANGRAU Recommended Nutrient Management for Irrigated Chilli (N-P-K)',
    title_te: 'నీటి ఆధారిత మిర్చి పంటకు ANGRAU సిఫార్సు చేసిన పోషక యాజమాన్యం',
    title_hi: 'सिंचित मिर्च के लिए ANGRAU अनुशंसित पोषक तत्व प्रबंधन (N-P-K)',
    guidance_en: 'Standard ANGRAU general guidance for irrigated Guntur Chilli (1 acre): 120 kg N, 24 kg P2O5, 48 kg K2O per acre (subject to Soil Health Card correction). Apply 100% P & 50% K basally; apply N in 3-4 split doses at 30, 60, 90 DAT along with remaining K at 60 DAT.',
    guidance_te: 'నీటి ఆధారిత మిర్చికి ఎకరాకు సాధారణ ANGRAU సిఫార్సు (మట్టి పరీక్ష ఆధారంగా మార్పు చేసుకోవాలి): 120 కిలోల నత్రజని, 24 కిలోల భాస్వరం, 48 కిలోల పొటాష్. మొత్తం భాస్వరం మరియు సగం పొటాష్ దుక్కిలో వేయండి; నత్రజనిని 30, 60, 90 రోజుల వద్ద విడతల వారీగా వేయండి.',
    guidance_hi: 'सिंचित मिर्च के लिए मानक सामान्य सलाह (1 एकड़): 120 किग्रा नाइट्रोजन, 24 किग्रा फॉस्फोरस, 48 किग्रा पोटाश (मृदा परीक्षण के अनुसार समायोजित करें)। पूरा फॉस्फोरस व आधा पोटाश बुवाई/रोपाई के समय दें और नाइट्रोजन 3-4 बार में दें।',
    dosage_guidance: {
      nKgPerAcre: 120,
      pKgPerAcre: 24,
      kKgPerAcre: 48,
      unit: 'kg/acre (active nutrient)',
      splits: ['Basal / Transplanting', '30 DAT', '60 DAT', '90 DAT'],
    },
    safety_precautions_en: 'Adjust strictly per Soil Test values. Excess nitrogen triggers Thrips & Anthracnose. Wear gloves when handling chemical fertilizers.',
    safety_precautions_te: 'సాయిల్ హెల్త్ కార్డ్ ప్రకారం మార్పు చేయండి. అధిక నత్రజని వల్ల తామర పురుగు మరియు కుళ్ళు తెగులు పెరుగుతాయి.',
    safety_precautions_hi: 'मृदा परीक्षण रिपोर्ट के अनुसार ही मात्रा बदलें। अधिक यूरिया से थ्रिप्स व सड़न रोग बढ़ते हैं।',
    source_authority: 'Acharya N.G. Ranga Agricultural University (ANGRAU) - Vyavasaya Panchangam',
    source_url: 'https://angrau.ac.in',
  },
  {
    reference_code: 'ANGRAU_PADDY_FERT_2025',
    topic_type: 'FERTILIZER_GUIDANCE',
    productCode: 'PADDY',
    title_en: 'ANGRAU Recommended Nutrient Management for Kharif/Rabi Paddy',
    title_te: 'వరి పంటకు ANGRAU సిఫార్సు చేసిన ఎరువుల యాజమాన్యం',
    title_hi: 'धान की फसल के लिए ANGRAU अनुशंसित उर्वरक प्रबंधन',
    guidance_en: 'Standard ANGRAU general guidance for transplanted Paddy (1 acre): 32-48 kg N (depending on duration), 24 kg P2O5, 16-24 kg K2O per acre. Apply N in 3 equal splits (Basal, Active Tillering, Panicle Initiation). Keep water thin during top-dressing and drain only where noted.',
    guidance_te: 'నాట్లు వేసిన వరికి ఎకరాకు సాధారణ సిఫార్సు: 32-48 కిలోల నత్రజని, 24 కిలోల భాస్వరం, 16-24 కిలోల పొటాష్. నత్రజనిని 3 సమ భాగాలుగా (దుక్కి, దుబ్బు దశ, అంకురం దశ) వేయండి.',
    guidance_hi: 'रोपाई वाले धान के लिए सामान्य सलाह (1 एकड़): 32-48 किग्रा नाइट्रोजन, 24 किग्रा फॉस्फोरस, 16-24 किग्रा पोटाश। नाइट्रोजन 3 बराबर भागों (रोपाई, कल्ले निकलते समय, बाली बनते समय) में दें।',
    dosage_guidance: {
      nKgPerAcre: 40,
      pKgPerAcre: 24,
      kKgPerAcre: 20,
      unit: 'kg/acre (active nutrient)',
      splits: ['Basal', 'Active Tillering (25 DAT)', 'Panicle Initiation (45-50 DAT)'],
    },
    safety_precautions_en: 'Avoid applying urea if Bacterial Leaf Blight or Blast symptoms are visible. Use Leaf Colour Chart (LCC) before top dressing.',
    safety_precautions_te: 'అగ్గి తెగులు లేదా ఎండు తెగులు కనిపించినప్పుడు యూరియా వేయవద్దు. లీఫ్ కలర్ చార్ట్ (LCC) ఉపయోగించండి.',
    safety_precautions_hi: 'ब्लास्ट या बीएलबी रोग दिखने पर यूरिया न डालें। पत्ता रंग चार्ट (LCC) का उपयोग करें।',
    source_authority: 'ANGRAU / ICAR-IIRR Paddy Package of Practices',
    source_url: 'https://angrau.ac.in',
  },
  {
    reference_code: 'ICAR_COTTON_FERT_2025',
    topic_type: 'FERTILIZER_GUIDANCE',
    productCode: 'COTTON',
    title_en: 'ICAR / ANGRAU Nutrient Management for Cotton Hybrids',
    title_te: 'హైబ్రిడ్ పత్తి పంటకు పోషక యాజమాన్యం',
    title_hi: 'कपास संकर फसल के लिए पोषक तत्व प्रबंधन',
    guidance_en: 'Standard guidance for irrigated Cotton hybrids (1 acre): 48 kg N, 24 kg P2O5, 24 kg K2O per acre. Apply P basally; split N & K at 30, 60 and 90 DAS.',
    guidance_te: 'నీటి ఆధారిత హైబ్రిడ్ పత్తికి ఎకరాకు సాధారణ సిఫార్సు: 48 కిలోల N, 24 కిలోల P2O5, 24 కిలోల K2O. నత్రజని & పొటాష్‌ను 30, 60, 90 రోజుల వద్ద విడతలుగా వేయండి.',
    guidance_hi: 'सिंचित कपास के लिए सामान्य सलाह (1 एकड़): 48 किग्रा N, 24 किग्रा P2O5, 24 किग्रा K2O। फॉस्फोरस आधार में और N व K को 30, 60, 90 दिनों पर दें।',
    dosage_guidance: {
      nKgPerAcre: 48,
      pKgPerAcre: 24,
      kKgPerAcre: 24,
      unit: 'kg/acre (active nutrient)',
      splits: ['Basal (P)', '30 DAS', '60 DAS', '90 DAS'],
    },
    safety_precautions_en: 'Verify with soil test. Excessive N promotes vegetative rank growth and sucking pests.',
    safety_precautions_te: 'మట్టి పరీక్షతో సరిచూసుకోండి. అధిక నత్రజని రసం పీల్చే పురుగులను పెంచుతుంది.',
    safety_precautions_hi: 'मृदा परीक्षण से पुष्टि करें। अधिक नाइट्रोजन से रस चूसक कीट बढ़ते हैं।',
    source_authority: 'ICAR-CICR / ANGRAU Package of Practices',
    source_url: 'https://cicr.org.in',
  },
  {
    reference_code: 'GENERAL_SOIL_FERT_DEFAULT',
    topic_type: 'FERTILIZER_GUIDANCE',
    productCode: null,
    title_en: 'General Balanced Nutrient & Soil Test Principle',
    title_te: 'సమతుల్య పోషకాలు మరియు మట్టి పరీక్ష సూత్రాలు',
    title_hi: 'संतुलित पोषक तत्व एवं मृदा परीक्षण सिद्धांत',
    guidance_en: 'Specific chemical fertilizer dosages for this crop/stage must be anchored to your district Soil Health Card test values and KVK/Mandal Agricultural Officer guidance. Focus on FYM/compost basal enrichment (4-5 tonnes/acre) and split application.',
    guidance_te: 'ఈ పంట/దశకు కచ్చితమైన రసాయన ఎరువుల మోతాదును మీ సాయిల్ హెల్త్ కార్డ్ మరియు మండల వ్యవసాయ అధికారి (MAO) సలహా మేరకు నిర్ణయించాలి. ఎకరాకు 4-5 టన్నుల సేంద్రియ ఎరువు ప్రాథమికంగా వేయడం అన్ని పంటలకు మేలు.',
    guidance_hi: 'इस फसल के लिए सटीक रासायनिक उर्वरक मात्रा केवल मृदा स्वास्थ्य कार्ड और कृषि अधिकारी/केवीके सलाह के आधार पर तय करें। आधार में 4-5 टन प्रति एकड़ सड़ी गोबर खाद लाभदायक है।',
    dosage_guidance: null,
    safety_precautions_en: 'Never apply unverified arbitrary chemical fertilizer dosages. Do not spray or top-dress prior to heavy rain.',
    safety_precautions_te: 'అధికారిక మట్టి పరీక్ష లేకుండా ఊహాజనిత మోతాదులు వేయవద్దు. భారీ వర్షానికి ముందు ఎరువులు వేయవద్దు.',
    safety_precautions_hi: 'बिना मृदा परीक्षण के मनमानी खाद मात्रा का प्रयोग न करें। भारी बारिश से पहले खाद न डालें।',
    source_authority: 'ICAR / Soil Health Card National Guidelines',
    source_url: 'https://soilhealth.dac.gov.in',
  },
];

async function seedAiMasterData() {
  for (const d of DISEASES) {
    const productId = await getProductIdByCode(d.productCode);
    const [exists] = await db.query(`SELECT disease_id FROM crop_disease_master WHERE disease_code = ?`, [d.code]);
    if (exists.length === 0) {
      await db.execute(
        `INSERT INTO crop_disease_master
         (disease_code, product_id, name_en, name_te, name_hi, pathogen_type,
          description_en, description_te, description_hi,
          symptoms_en, symptoms_te, symptoms_hi,
          causes_en, causes_te, causes_hi,
          preventive_measures_en, preventive_measures_te, preventive_measures_hi,
          next_steps_en, next_steps_te, next_steps_hi,
          severity_default, model_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          d.code, productId, d.name_en, d.name_te, d.name_hi, d.pathogen_type,
          d.description_en, d.description_te, d.description_hi,
          d.symptoms_en, d.symptoms_te, d.symptoms_hi,
          d.causes_en, d.causes_te, d.causes_hi,
          d.preventive_measures_en, d.preventive_measures_te, d.preventive_measures_hi,
          d.next_steps_en, d.next_steps_te, d.next_steps_hi,
          d.severity_default, d.model_label,
        ]
      );
    }
  }

  for (const p of PESTS) {
    const productId = await getProductIdByCode(p.productCode);
    const [exists] = await db.query(`SELECT pest_id FROM crop_pest_master WHERE pest_code = ?`, [p.code]);
    if (exists.length === 0) {
      await db.execute(
        `INSERT INTO crop_pest_master
         (pest_code, product_id, name_en, name_te, name_hi, scientific_name,
          symptoms_en, symptoms_te, symptoms_hi,
          potential_damage_en, potential_damage_te, potential_damage_hi,
          ipm_recommendations_en, ipm_recommendations_te, ipm_recommendations_hi,
          preventive_measures_en, preventive_measures_te, preventive_measures_hi,
          severity_default, model_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.code, productId, p.name_en, p.name_te, p.name_hi, p.scientific_name,
          p.symptoms_en, p.symptoms_te, p.symptoms_hi,
          p.potential_damage_en, p.potential_damage_te, p.potential_damage_hi,
          p.ipm_recommendations_en, p.ipm_recommendations_te, p.ipm_recommendations_hi,
          p.preventive_measures_en, p.preventive_measures_te, p.preventive_measures_hi,
          p.severity_default, p.model_label,
        ]
      );
    }
  }

  for (const n of DEFICIENCIES) {
    const productId = await getProductIdByCode(n.productCode);
    const [exists] = await db.query(`SELECT deficiency_id FROM crop_nutrient_deficiency_master WHERE deficiency_code = ?`, [n.code]);
    if (exists.length === 0) {
      await db.execute(
        `INSERT INTO crop_nutrient_deficiency_master
         (deficiency_code, nutrient_symbol, product_id, name_en, name_te, name_hi,
          affected_parts_en, affected_parts_te, affected_parts_hi,
          symptoms_en, symptoms_te, symptoms_hi,
          testing_advice_en, testing_advice_te, testing_advice_hi,
          corrective_measures_en, corrective_measures_te, corrective_measures_hi, model_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          n.code, n.nutrient_symbol, productId, n.name_en, n.name_te, n.name_hi,
          n.affected_parts_en, n.affected_parts_te, n.affected_parts_hi,
          n.symptoms_en, n.symptoms_te, n.symptoms_hi,
          n.testing_advice_en, n.testing_advice_te, n.testing_advice_hi,
          n.corrective_measures_en, n.corrective_measures_te, n.corrective_measures_hi, n.model_label,
        ]
      );
    }
  }

  const [existingRules] = await db.query(`SELECT COUNT(*) AS cnt FROM weather_alerts`);
  if (Number(existingRules[0]?.cnt || 0) === 0) {
    for (const w of WEATHER_ALERT_RULES) {
      await db.execute(
        `INSERT INTO weather_alerts
         (district_id, alert_type, threshold_json, severity,
          title_en, title_te, title_hi,
          message_en, message_te, message_hi,
          crop_risk_note_en, crop_risk_note_te, crop_risk_note_hi)
         VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          w.alert_type, JSON.stringify(w.threshold), w.severity,
          w.title_en, w.title_te, w.title_hi,
          w.message_en, w.message_te, w.message_hi,
          w.crop_risk_note_en, w.crop_risk_note_te, w.crop_risk_note_hi,
        ]
      );
    }
  }

  for (const kb of KNOWLEDGE_BASE) {
    const productId = await getProductIdByCode(kb.productCode);
    const [exists] = await db.query(`SELECT kb_id FROM agri_knowledge_base WHERE reference_code = ?`, [kb.reference_code]);
    if (exists.length === 0) {
      await db.execute(
        `INSERT INTO agri_knowledge_base
         (topic_type, product_id, reference_code,
          title_en, title_te, title_hi,
          guidance_en, guidance_te, guidance_hi,
          dosage_guidance_json,
          safety_precautions_en, safety_precautions_te, safety_precautions_hi,
          source_authority, source_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          kb.topic_type, productId, kb.reference_code,
          kb.title_en, kb.title_te, kb.title_hi,
          kb.guidance_en, kb.guidance_te, kb.guidance_hi,
          kb.dosage_guidance ? JSON.stringify(kb.dosage_guidance) : null,
          kb.safety_precautions_en, kb.safety_precautions_te, kb.safety_precautions_hi,
          kb.source_authority, kb.source_url,
        ]
      );
    }
  }

  const [existingExperts] = await db.query(`SELECT COUNT(*) AS cnt FROM agri_expert_master`);
  if (Number(existingExperts[0]?.cnt || 0) === 0) {
    const [gntRow] = await db.query(`SELECT district_id FROM mst_district WHERE district_code = 'GNT'`);
    const [krsRow] = await db.query(`SELECT district_id FROM mst_district WHERE district_code = 'KRS'`);
    const [coordUser] = await db.query(`SELECT user_id FROM usr_user_mst WHERE mobile_number = '9000000002'`);

    await db.execute(
      `INSERT INTO agri_expert_master
       (user_id, full_name, qualification, specialization_en, specialization_te, specialization_hi, district_id, mobile_number, languages_csv)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        coordUser[0]?.user_id || null,
        'Dr. K. Venkata Subbaiah',
        'Ph.D. Plant Pathology (ANGRAU)',
        'Chilli & Vegetable Diseases, IPM',
        'మిర్చి & కూరగాయల తెగుళ్లు, సమగ్ర సస్యరక్షణ',
        'मिर्च एवं सब्जी रोग विशेषज्ञ (आईपीएम)',
        gntRow[0]?.district_id || 1,
        '9849001122',
        'te,en,hi',
      ]
    );
    await db.execute(
      `INSERT INTO agri_expert_master
       (user_id, full_name, qualification, specialization_en, specialization_te, specialization_hi, district_id, mobile_number, languages_csv)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        null,
        'Dr. P. Lakshmi Narayana',
        'M.Sc. Soil Science & Agronomy',
        'Paddy Nutrition, Soil Health & Water Management',
        'వరి పోషకాలు, భూసార పరీక్ష & నీటి యాజమాన్యం',
        'धान पोषण एवं मृदा स्वास्थ्य विशेषज्ञ',
        krsRow[0]?.district_id || 2,
        '9849003344',
        'te,en',
      ]
    );
  }

  console.log('[AgriConnect] AI Farming Assistant master data seeded.');
}

if (require.main === module) {
  seedAiMasterData()
    .then(async () => {
      await db.closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err);
      await db.closeDb();
      process.exit(1);
    });
}

module.exports = { seedAiMasterData };
