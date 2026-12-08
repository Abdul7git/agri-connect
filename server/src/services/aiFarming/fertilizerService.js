const db = require('../../config/db');
const { normalizeLang, pickLocalized, safeJsonParse } = require('./localization');

const IRRIGATION_NOTES = {
  DRIP: {
    te: 'డ్రిప్ (బిందు సేద్యం): నీటిలో కరిగే ఎరువులను ఫెర్టిగేషన్ ద్వారా విడతలుగా ఇవ్వండి.',
    en: 'Drip Irrigation: Apply water-soluble nutrients in frequent split fertigation cycles.',
    hi: 'ड्रिप सिंचाई: पानी में घुलनशील उर्वरक को फर्टिगेशन के माध्यम से विभाजित खुराक में दें।',
  },
  CANAL: {
    te: 'కాలువ నీరు: పొలంలో నిల్వ నీరు బయటకు పోకుండా ఎరువులు వేసేటప్పుడు పల్చటి నీరు మాత్రమే ఉంచండి.',
    en: 'Canal Irrigation: Maintain thin water film during top-dressing and prevent runoff.',
    hi: 'नहर सिंचाई: टॉप ड्रेसिंग के समय खेत में हल्का पानी रखें और अपवाह रोकें।',
  },
  BOREWELL: {
    te: 'బోరు నీరు: ఎరువులు వేసిన వెంటనే తేలికపాటి తడి ఇవ్వండి.',
    en: 'Borewell Irrigation: Provide a light irrigation right after soil nutrient incorporation.',
    hi: 'बोरवेल सिंचाई: उर्वरक डालने के तुरंत बाद हल्की सिंचाई करें।',
  },
  RAINFED: {
    te: 'వర్షాధారం: నేలలో తగినంత తేమ ఉన్నప్పుడు మాత్రమే ఎరువులు వేయండి; భారీ వర్షానికి ముందు వద్దు.',
    en: 'Rainfed: Apply nutrients only when topsoil moisture is adequate; never apply ahead of heavy downpours.',
    hi: 'वर्षा आधारित: खेत में पर्याप्त नमी होने पर ही खाद दें; भारी बारिश से पहले नहीं।',
  },
};

async function generateFertilizerAdvisory({ user, input }) {
  const lang = normalizeLang(input.language);
  const productId = Number(input.productId);
  const acres = Number(input.cultivationAreaAcres || 1);

  const [cropRows] = await db.query(`SELECT * FROM mst_products WHERE product_id = ?`, [productId]);
  if (cropRows.length === 0) {
    const err = new Error('Selected crop was not found');
    err.status = 404;
    throw err;
  }
  const crop = cropRows[0];

  const [kbRows] = await db.query(
    `SELECT * FROM agri_knowledge_base
     WHERE topic_type = 'FERTILIZER_GUIDANCE' AND is_verified = 1 AND is_active = 1
       AND (product_id = ? OR product_id IS NULL)
     ORDER BY CASE WHEN product_id = ? THEN 0 ELSE 1 END, kb_id ASC LIMIT 1`,
    [productId, productId]
  );

  const kb = kbRows[0];
  const baseDosage = safeJsonParse(kb?.dosage_guidance_json, null);

  let calculatedTotal = null;
  if (baseDosage && baseDosage.nKgPerAcre !== undefined) {
    // Conservative Soil-Health-Card adjustment when soil test status is supplied
    const soilFactor = (level) => (level === 'HIGH' ? 0.75 : level === 'LOW' ? 1.15 : 1.0);
    const nPerAcre = Number((baseDosage.nKgPerAcre * soilFactor(input.soilTestN)).toFixed(1));
    const pPerAcre = Number((baseDosage.pKgPerAcre * soilFactor(input.soilTestP)).toFixed(1));
    const kPerAcre = Number((baseDosage.kKgPerAcre * soilFactor(input.soilTestK)).toFixed(1));

    calculatedTotal = {
      basis: 'VERIFIED_INSTITUTIONAL_BASELINE',
      perAcreActiveKg: { N: nPerAcre, P2O5: pPerAcre, K2O: kPerAcre },
      forCultivationAreaAcres: acres,
      totalActiveKg: {
        N: Number((nPerAcre * acres).toFixed(1)),
        P2O5: Number((pPerAcre * acres).toFixed(1)),
        K2O: Number((kPerAcre * acres).toFixed(1)),
      },
      splits: baseDosage.splits || [],
    };
  }

  const irrigationNote = IRRIGATION_NOTES[input.irrigationMethod]?.[lang] || IRRIGATION_NOTES.CANAL[lang];
  const guidanceText = pickLocalized(kb, 'guidance', lang);
  const safetyPrecautions = pickLocalized(kb, 'safety_precautions', lang);
  const sourceInstitution = kb?.source_authority || 'ANGRAU / ICAR Verified Guidance';

  const advisoryPayload = {
    cropName: lang === 'te' ? crop.product_name_te : crop.product_name_en,
    cropStage: input.cropStage,
    soilType: input.soilType,
    irrigationMethod: input.irrigationMethod,
    cultivationAreaAcres: acres,
    soilTestProvided: Boolean(input.soilTestN || input.soilTestP || input.soilTestK || input.soilPh),
    nutrientGuidance: guidanceText,
    dosageSchedule: calculatedTotal,
    dosageWithheldNotice: calculatedTotal
      ? null
      : lang === 'te'
      ? 'ఈ పంటకు ధృవీకరించబడిన కచ్చితమైన ఎరువుల మోతాదు పట్టిక లేదు — అందువల్ల ఊహాజనిత మోతాదు చూపబడలేదు. దయచేసి మీ సాయిల్ హెల్త్ కార్డ్ మరియు వ్యవసాయ అధికారి సలహా తీసుకోండి.'
      : lang === 'hi'
      ? 'इस फसल के लिए प्रमाणित सटीक उर्वरक मात्रा तालिका उपलब्ध नहीं है — अतः मनमानी खुराक नहीं दी गई है। कृपया मृदा स्वास्थ्य कार्ड व कृषि अधिकारी से परामर्श करें।'
      : 'Verified institutional dosage figures are not registered for this crop yet — no arbitrary dosage was invented. Follow your district Soil Health Card.',
    applicationMethod: irrigationNote,
    safetyPrecautions,
    sourceInstitution,
    sourceUrl: kb?.source_url || null,
  };

  const [ins] = await db.execute(
    `INSERT INTO fertilizer_advisories
     (user_id, farmer_id, product_id, variety_id, crop_stage, soil_type, soil_test_json,
      cultivation_area_acres, irrigation_method, district_id, language,
      source_institution, advisory_json, safety_precautions, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GENERATED')`,
    [
      user.user_id,
      user.farmer_id || null,
      productId,
      input.varietyId ? Number(input.varietyId) : null,
      input.cropStage,
      input.soilType,
      JSON.stringify({
        N: input.soilTestN || null,
        P: input.soilTestP || null,
        K: input.soilTestK || null,
        pH: input.soilPh || null,
      }),
      acres,
      input.irrigationMethod,
      input.districtId ? Number(input.districtId) : null,
      lang,
      sourceInstitution,
      JSON.stringify(advisoryPayload),
      safetyPrecautions,
    ]
  );

  return {
    success: true,
    advisoryId: ins.insertId,
    ...advisoryPayload,
  };
}

module.exports = { generateFertilizerAdvisory };
