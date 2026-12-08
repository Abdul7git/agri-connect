const db = require('../../config/db');
const env = require('../../config/env');
const { normalizeLang, pickLocalized, getDisclaimer } = require('./localization');
const { getWeatherAndCropAlerts } = require('./weatherService');

async function searchVerifiedKnowledge({ queryText, productId, language }) {
  const q = (queryText || '').toLowerCase();
  const [kbRows] = await db.query(
    `SELECT * FROM agri_knowledge_base WHERE is_verified = 1 AND is_active = 1
     ORDER BY CASE WHEN product_id = ? THEN 0 ELSE 1 END, kb_id ASC`,
    [productId ? Number(productId) : -1]
  );
  const [diseaseRows] = await db.query(`SELECT * FROM crop_disease_master WHERE is_active = 1`);
  const [pestRows] = await db.query(`SELECT * FROM crop_pest_master WHERE is_active = 1`);

  const matches = [];
  for (const row of kbRows) {
    const textBlob = `${row.title_en} ${row.title_te} ${row.title_hi} ${row.guidance_en}`.toLowerCase();
    const score =
      (productId && Number(row.product_id) === Number(productId) ? 2 : 0) +
      q.split(/\s+/).filter((w) => w.length > 2 && textBlob.includes(w)).length;
    if (score > 0 || matches.length < 2) {
      matches.push({
        type: 'KB',
        score,
        reference_code: row.reference_code,
        title: pickLocalized(row, 'title', language),
        guidance: pickLocalized(row, 'guidance', language),
        safety: pickLocalized(row, 'safety_precautions', language),
        source_authority: row.source_authority,
      });
    }
  }

  for (const d of diseaseRows) {
    const blob = `${d.name_en} ${d.name_te} ${d.name_hi} ${d.symptoms_en}`.toLowerCase();
    if (q.split(/\s+/).some((w) => w.length > 2 && blob.includes(w)) || (productId && Number(d.product_id) === Number(productId))) {
      matches.push({
        type: 'DISEASE',
        score: 2,
        reference_code: d.disease_code,
        title: pickLocalized(d, 'name', language),
        guidance: `${pickLocalized(d, 'symptoms', language)} — ${pickLocalized(d, 'preventive_measures', language)}`,
        safety: pickLocalized(d, 'next_steps', language),
        source_authority: 'ANGRAU / Crop Disease Master',
      });
    }
  }

  for (const p of pestRows) {
    const blob = `${p.name_en} ${p.name_te} ${p.name_hi} ${p.symptoms_en}`.toLowerCase();
    if (q.split(/\s+/).some((w) => w.length > 2 && blob.includes(w)) || (productId && Number(p.product_id) === Number(productId))) {
      matches.push({
        type: 'PEST',
        score: 2,
        reference_code: p.pest_code,
        title: pickLocalized(p, 'name', language),
        guidance: pickLocalized(p, 'ipm_recommendations', language),
        safety: pickLocalized(p, 'preventive_measures', language),
        source_authority: 'ICAR IPM Master',
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 5);
}

async function handleAssistantChat({ user, query, language = 'te', inputMode = 'TEXT', productId = null }) {
  const lang = normalizeLang(language);
  const disclaimer = getDisclaimer('aiAdvisory', lang);

  const isWeatherQuery = /weather|rain|temp|wind|వర్ష|వాతావరణ|ఎండ|గాలి|मौसम|बारिश|तापमान/i.test(query);
  let weatherContext = null;
  if (isWeatherQuery) {
    try {
      const w = await getWeatherAndCropAlerts({ user, language: lang, persistAlerts: false });
      if (w.weatherAvailable) {
        weatherContext = {
          location: w.location?.label,
          observedWeather: w.observedWeather,
          advisories: w.advisories,
        };
      }
    } catch {
      weatherContext = null;
    }
  }

  const matchedKb = await searchVerifiedKnowledge({ queryText: query, productId, language: lang });

  let replyText = null;
  let llmUsed = false;
  let llmProvider = null;

  if (env.aiFarming.serviceUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${env.aiFarming.serviceUrl}/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          language: lang,
          knowledge_entries: matchedKb,
          weather_context: weatherContext,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        if (data.llm_configured && data.reply) {
          replyText = data.reply;
          llmUsed = true;
          llmProvider = data.provider;
        }
      }
    } catch {
      // Fall back to grounded verified KB summary
    } finally {
      clearTimeout(timer);
    }
  }

  if (!replyText) {
    // Grounded institutional KB + weather response (never fabricates unverified prescriptions)
    const parts = [];
    if (weatherContext?.observedWeather) {
      const cw = weatherContext.observedWeather;
      if (lang === 'te') {
        parts.push(
          `ప్రస్తుత వాతావరణం (${weatherContext.location || 'మీ ప్రాంతం'}): ఉష్ణోగ్రత ${cw.temperatureC}°C, తేమ ${cw.humidityPct}%, గాలి ${cw.windSpeedKmh} కి.మీ/గం. ${weatherContext.advisories?.irrigationAdvisory || ''}`
        );
      } else if (lang === 'hi') {
        parts.push(
          `वर्तमान मौसम (${weatherContext.location || 'आपका क्षेत्र'}): तापमान ${cw.temperatureC}°C, आर्द्रता ${cw.humidityPct}%, हवा ${cw.windSpeedKmh} किमी/घंटा। ${weatherContext.advisories?.irrigationAdvisory || ''}`
        );
      } else {
        parts.push(
          `Current weather (${weatherContext.location || 'your area'}): ${cw.temperatureC}°C, Humidity ${cw.humidityPct}%, Wind ${cw.windSpeedKmh} km/h. ${weatherContext.advisories?.irrigationAdvisory || ''}`
        );
      }
    }

    if (matchedKb.length > 0) {
      const top = matchedKb[0];
      parts.push(`${top.title}: ${top.guidance}`);
      if (top.safety) parts.push(`${top.safety}`);
    }

    if (parts.length === 0) {
      parts.push(
        lang === 'te'
          ? 'మీ ప్రశ్నకు ధృవీకరించబడిన విజ్ఞాన ఆధారం నుండి ఖచ్చితమైన సమాచారం దొరకలేదు. దయచేసి పంట ఫోటోను అప్‌లోడ్ చేయండి లేదా "వ్యవసాయ నిపుణుడిని సంప్రదించండి" ద్వారా అడగండి.'
          : lang === 'hi'
          ? 'आपके प्रश्न के लिए प्रमाणित ज्ञान भंडार में सीधा उत्तर नहीं मिला। कृपया फसल की फोटो अपलोड करें या कृषि विशेषज्ञ से परामर्श लें।'
          : 'No exact verified institutional entry matched your question. Please upload a crop photograph or escalate directly to an Agricultural Expert.'
      );
    }
    replyText = parts.join('\n\n');
  }

  const [ins] = await db.execute(
    `INSERT INTO ai_chat_history
     (user_id, farmer_id, product_id, language, input_mode, user_message,
      assistant_response, tts_text, context_json, knowledge_refs_json, safety_disclaimer)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.user_id,
      user.farmer_id || null,
      productId ? Number(productId) : null,
      lang,
      inputMode === 'VOICE' ? 'VOICE' : 'TEXT',
      query,
      replyText,
      replyText,
      JSON.stringify({ llmUsed, llmProvider, weatherAttached: Boolean(weatherContext) }),
      JSON.stringify(matchedKb.map((k) => k.reference_code)),
      disclaimer,
    ]
  );

  return {
    success: true,
    chatId: ins.insertId,
    language: lang,
    llmUsed,
    llmProvider,
    reply: replyText,
    ttsText: replyText,
    knowledgeReferences: matchedKb,
    weatherContext,
    disclaimer,
  };
}

module.exports = { handleAssistantChat };
