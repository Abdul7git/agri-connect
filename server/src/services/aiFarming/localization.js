const VALID_LANGS = new Set(['te', 'en', 'hi']);

function normalizeLang(lang) {
  return VALID_LANGS.has(lang) ? lang : 'te';
}

function pickLocalized(row, prefix, lang = 'te') {
  if (!row) return '';
  const l = normalizeLang(lang);
  return row[`${prefix}_${l}`] || row[`${prefix}_en`] || row[`${prefix}_te`] || '';
}

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

const DISCLAIMERS = {
  aiAdvisory: {
    te: 'AI గమనిక: ఇది కేవలం సహాయక అంచనా మాత్రమే, తుది ప్రయోగశాల/నిపుణుల నిర్ధారణ కాదు. పిచికారీ లేదా ఎరువుల ముందు వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
    en: 'AI Notice: This is an AI-assisted advisory only, not a confirmed field or lab diagnosis. Verify with an Agricultural Expert before chemical application.',
    hi: 'एआई सूचना: यह केवल एक सहायक सलाह है, अंतिम प्रयोगशाला जांच नहीं। किसी भी रासायनिक छिड़काव से पहले कृषि विशेषज्ञ से परामर्श करें।',
  },
  soilTest: {
    te: 'ముఖ్య గమనిక: కేవలం మొక్క ఫోటో ద్వారా నేలలోని పోషక స్థితిని కచ్చితంగా నిర్ధారించలేము. దయచేసి సాయిల్ హెల్త్ కార్డ్ / మట్టి పరీక్ష చేయించండి.',
    en: 'Important: Image analysis alone cannot confirm exact soil nutrient levels. Confirm with Soil Health Card / laboratory soil & leaf testing.',
    hi: 'महत्वपूर्ण: केवल फोटो विश्लेषण से मिट्टी के सटीक पोषक स्तर की पुष्टि नहीं की जा सकती। कृपया मृदा स्वास्थ्य कार्ड / प्रयोगशाला परीक्षण अवश्य कराएं।',
  },
  weatherSeparation: {
    te: 'వాతావరణ గణాంకాలు (Temperature, Humidity, Rain) ప్రత్యక్ష వాతావరణ API నుండి వచ్చినవి; పంట తెగుళ్ల హెచ్చరికలు AI/నియమాల ఆధారిత ముందస్తు అంచనాలు మాత్రమే.',
    en: 'Weather values are live meteorological observations/forecasts; crop disease warnings below are predictive risk advisories, not confirmed outbreaks.',
    hi: 'मौसम के आंकड़े लाइव मौसम सेवा से प्राप्त हैं; फसल रोग चेतावनियां केवल पूर्वानुमान जोखिम सलाह हैं, पुष्ट संक्रमण नहीं।',
  },
  modelUnconfigured: {
    te: 'AI చిత్ర విశ్లేషణ నమూనా (PyTorch Crop Vision Model) ప్రస్తుతం ఈ సర్వర్‌లో కన్ఫిగర్ చేయబడలేదు. తప్పుడు ఫలితాలు చూపకుండా మీ ఫోటోను భద్రపరిచాము — దయచేసి వ్యవసాయ నిపుణుల పరిశీలన కోసం పంపండి.',
    en: 'The trained PyTorch crop image classification microservice is not currently configured/reachable. Rather than generating fake results, your photograph has been saved so you can refer this case directly to an Agricultural Expert.',
    hi: 'प्रशिक्षित फसल चित्र विश्लेषण मॉडल वर्तमान में इस सर्वर पर कॉन्फ़िगर या उपलब्ध नहीं है। गलत परिणाम देने के बजाय आपकी फोटो सहेज ली गई है — कृपया इसे कृषि विशेषज्ञ को भेजें।',
  },
  lowConfidence: {
    te: 'AI విశ్వాస స్థాయి తక్కువగా ఉంది (<65%). కచ్చితమైన నిర్ధారణ అందించలేము. దయచేసి పగటి వెలుతురులో దగ్గరగా స్పష్టమైన ఫోటో తీసి మళ్లీ ప్రయత్నించండి లేదా వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
    en: 'AI confidence score is below the safety threshold (65%). We cannot provide a definitive diagnosis. Please capture a sharper daylight close-up photograph or escalate this case to an Agricultural Expert.',
    hi: 'एआई विश्वास स्तर सुरक्षा सीमा (65%) से कम है। सटीक निदान नहीं दिया जा सकता। कृपया दिन के उजाले में साफ नजदीकी फोटो लें या कृषि विशेषज्ञ से परामर्श करें।',
  },
};

function getDisclaimer(type, lang = 'te') {
  const l = normalizeLang(lang);
  return DISCLAIMERS[type]?.[l] || DISCLAIMERS[type]?.en || '';
}

module.exports = {
  normalizeLang,
  pickLocalized,
  safeJsonParse,
  getDisclaimer,
};
