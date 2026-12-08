const fs = require('fs');
const path = require('path');
const db = require('../../config/db');
const env = require('../../config/env');
const { normalizeLang, pickLocalized, getDisclaimer } = require('./localization');

async function getAiMicroserviceStatus() {
  if (!env.aiFarming.serviceUrl) {
    return { configured: false, reachable: false, modelLoaded: false, llmConfigured: false };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${env.aiFarming.serviceUrl}/health`, { signal: controller.signal });
    if (!res.ok) return { configured: true, reachable: false, modelLoaded: false, llmConfigured: false };
    const data = await res.json();
    return {
      configured: true,
      reachable: true,
      modelLoaded: Boolean(data.model_loaded),
      modelVersion: data.model_version || 'unconfigured',
      llmConfigured: Boolean(data.llm_configured),
    };
  } catch {
    return { configured: true, reachable: false, modelLoaded: false, llmConfigured: false };
  } finally {
    clearTimeout(timer);
  }
}

async function callPythonVisionAnalyze({ filePath, mimetype, originalname, taskType, cropName, cropStage, symptoms, knowledgeCatalog }) {
  if (!env.aiFarming.serviceUrl) {
    return { serviceReachable: false, reason: 'AI_SERVICE_URL is not configured' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const fileBuf = fs.readFileSync(filePath);
    const formData = new FormData();
    formData.append('image', new Blob([fileBuf], { type: mimetype || 'image/jpeg' }), originalname || path.basename(filePath));
    formData.append('task_type', taskType);
    formData.append('crop_name', cropName || '');
    formData.append('crop_stage', cropStage || '');
    formData.append('symptoms', symptoms || '');
    formData.append('knowledge_catalog_json', JSON.stringify(knowledgeCatalog));

    const res = await fetch(`${env.aiFarming.serviceUrl}/analyze/image`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    if (!res.ok) {
      return { serviceReachable: false, reason: `AI microservice HTTP ${res.status}` };
    }
    const data = await res.json();
    return { serviceReachable: true, data };
  } catch (err) {
    return { serviceReachable: false, reason: err.message };
  } finally {
    clearTimeout(timer);
  }
}

function formatMasterItem(taskType, row, lang) {
  if (!row) return null;
  if (taskType === 'disease') {
    return {
      id: row.disease_id,
      code: row.disease_code,
      name: pickLocalized(row, 'name', lang),
      pathogenType: row.pathogen_type,
      description: pickLocalized(row, 'description', lang),
      symptoms: pickLocalized(row, 'symptoms', lang),
      causes: pickLocalized(row, 'causes', lang),
      preventiveMeasures: pickLocalized(row, 'preventive_measures', lang),
      nextSteps: pickLocalized(row, 'next_steps', lang),
      severity: row.severity_default,
    };
  }
  if (taskType === 'pest') {
    return {
      id: row.pest_id,
      code: row.pest_code,
      name: pickLocalized(row, 'name', lang),
      scientificName: row.scientific_name,
      symptoms: pickLocalized(row, 'symptoms', lang),
      potentialDamage: pickLocalized(row, 'potential_damage', lang),
      ipmRecommendations: pickLocalized(row, 'ipm_recommendations', lang),
      preventiveMeasures: pickLocalized(row, 'preventive_measures', lang),
      severity: row.severity_default,
    };
  }
  return {
    id: row.deficiency_id,
    code: row.deficiency_code,
    nutrientSymbol: row.nutrient_symbol,
    name: pickLocalized(row, 'name', lang),
    affectedParts: pickLocalized(row, 'affected_parts', lang),
    symptoms: pickLocalized(row, 'symptoms', lang),
    testingAdvice: pickLocalized(row, 'testing_advice', lang),
    correctiveMeasures: pickLocalized(row, 'corrective_measures', lang),
  };
}

async function analyzeCropImageWorkflow({ user, file, taskType, body }) {
  const lang = normalizeLang(body.language);
  const imageUrl = `/uploads/ai-farming/${path.basename(file.path)}`;

  let cropRow = null;
  if (body.productId) {
    const [pRows] = await db.query(`SELECT * FROM mst_products WHERE product_id = ?`, [Number(body.productId)]);
    cropRow = pRows[0] || null;
  }

  let masterRows = [];
  if (taskType === 'disease') {
    const [rows] = await db.query(
      `SELECT * FROM crop_disease_master WHERE is_active = 1 AND (? IS NULL OR product_id IS NULL OR product_id = ?)`,
      [body.productId ? Number(body.productId) : null, body.productId ? Number(body.productId) : null]
    );
    masterRows = rows;
  } else if (taskType === 'pest') {
    const [rows] = await db.query(
      `SELECT * FROM crop_pest_master WHERE is_active = 1 AND (? IS NULL OR product_id IS NULL OR product_id = ?)`,
      [body.productId ? Number(body.productId) : null, body.productId ? Number(body.productId) : null]
    );
    masterRows = rows;
  } else {
    const [rows] = await db.query(
      `SELECT * FROM crop_nutrient_deficiency_master WHERE is_active = 1 AND (? IS NULL OR product_id IS NULL OR product_id = ?)`,
      [body.productId ? Number(body.productId) : null, body.productId ? Number(body.productId) : null]
    );
    masterRows = rows;
  }

  const aiCall = await callPythonVisionAnalyze({
    filePath: file.path,
    mimetype: file.mimetype,
    originalname: file.originalname,
    taskType,
    cropName: cropRow?.product_name_en || '',
    cropStage: body.cropStage || '',
    symptoms: body.symptoms || '',
    knowledgeCatalog: masterRows.map((r) => ({
      model_label: r.model_label,
      code: r.disease_code || r.pest_code || r.deficiency_code,
      name_en: r.name_en,
    })),
  });

  const disclaimer = taskType === 'nutrient' ? getDisclaimer('soilTest', lang) : getDisclaimer('aiAdvisory', lang);
  const serviceReachable = aiCall.serviceReachable;
  const cv = serviceReachable ? aiCall.data.classification : null;
  const ver = serviceReachable ? aiCall.data.verification : null;

  const modelConfigured = Boolean(serviceReachable && cv?.model_configured);
  const isLowConfidence = !modelConfigured || Boolean(ver?.is_low_confidence);
  const requiresExpertReview = !modelConfigured || Boolean(ver?.requires_expert_review);
  const topPred = modelConfigured ? ver?.top_prediction : null;
  const matchedRaw = topPred ? masterRows.find((r) => r.model_label === topPred.label) : null;
  const formattedMatch = matchedRaw && !isLowConfidence ? formatMasterItem(taskType, matchedRaw, lang) : null;

  const analysisStatus = !serviceReachable
    ? 'AI_SERVICE_NOT_RUNNING'
    : !modelConfigured
    ? 'AI_MODEL_NOT_CONFIGURED'
    : isLowConfidence
    ? 'LOW_CONFIDENCE_EXPERT_RECOMMENDED'
    : 'COMPLETED';

  const configurationNotice = !modelConfigured ? getDisclaimer('modelUnconfigured', lang) : isLowConfidence ? getDisclaimer('lowConfidence', lang) : null;

  const advisoryPayload = {
    analysisStatus,
    aiServiceConfigured: serviceReachable,
    modelConfigured,
    modelVersion: cv?.model_version || 'unconfigured',
    confidenceScore: topPred?.confidence ?? null,
    isLowConfidence,
    requiresExpertReview,
    imageQuality: cv?.image_quality || null,
    safetyFlags: ver?.safety_flags || ['AI_IMAGE_MODEL_NOT_CONFIGURED', 'NO_FAKE_DIAGNOSIS_GENERATED'],
    configurationNotice,
    diagnosis: formattedMatch,
    // Non-diagnostic crop reference list so farmer can discuss known crop issues with an expert
    referenceTopics: masterRows.slice(0, 3).map((r) => formatMasterItem(taskType, r, lang)),
  };

  let reportId = null;
  if (taskType === 'disease') {
    const [ins] = await db.execute(
      `INSERT INTO ai_disease_reports
       (user_id, farmer_id, product_id, crop_stage, symptoms_text, image_url,
        district_id, mandal_id, village_id, latitude, longitude, language,
        top_disease_id, confidence_score, severity_level, is_low_confidence,
        requires_expert_review, analysis_status, advisory_json, ai_disclaimer, model_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.user_id,
        user.farmer_id || null,
        body.productId ? Number(body.productId) : null,
        body.cropStage || null,
        body.symptoms || null,
        imageUrl,
        body.districtId ? Number(body.districtId) : null,
        body.mandalId ? Number(body.mandalId) : null,
        body.villageId ? Number(body.villageId) : null,
        body.latitude ? Number(body.latitude) : null,
        body.longitude ? Number(body.longitude) : null,
        lang,
        matchedRaw?.disease_id || null,
        topPred?.confidence ?? null,
        formattedMatch?.severity || null,
        isLowConfidence ? 1 : 0,
        requiresExpertReview ? 1 : 0,
        analysisStatus,
        JSON.stringify(advisoryPayload),
        disclaimer,
        advisoryPayload.modelVersion,
      ]
    );
    reportId = ins.insertId;

    if (modelConfigured && Array.isArray(ver?.all_predictions)) {
      for (let i = 0; i < ver.all_predictions.length; i += 1) {
        const pred = ver.all_predictions[i];
        const mRow = masterRows.find((r) => r.model_label === pred.label);
        await db.execute(
          `INSERT INTO ai_disease_predictions
           (report_id, disease_id, predicted_label, confidence_score, rank_order, knowledge_verified, safety_flags_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            reportId,
            mRow?.disease_id || null,
            pred.label,
            pred.confidence,
            i + 1,
            mRow ? 1 : 0,
            JSON.stringify(advisoryPayload.safetyFlags),
          ]
        );
      }
    }
  } else if (taskType === 'pest') {
    const [ins] = await db.execute(
      `INSERT INTO ai_pest_reports
       (user_id, farmer_id, product_id, pest_id, symptoms_text, image_url,
        district_id, latitude, longitude, language, confidence_score, severity_level,
        is_low_confidence, requires_expert_review, analysis_status, advisory_json, ai_disclaimer, model_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.user_id,
        user.farmer_id || null,
        body.productId ? Number(body.productId) : null,
        matchedRaw?.pest_id || null,
        body.symptoms || null,
        imageUrl,
        body.districtId ? Number(body.districtId) : null,
        body.latitude ? Number(body.latitude) : null,
        body.longitude ? Number(body.longitude) : null,
        lang,
        topPred?.confidence ?? null,
        formattedMatch?.severity || null,
        isLowConfidence ? 1 : 0,
        requiresExpertReview ? 1 : 0,
        analysisStatus,
        JSON.stringify(advisoryPayload),
        disclaimer,
        advisoryPayload.modelVersion,
      ]
    );
    reportId = ins.insertId;
  } else {
    const [ins] = await db.execute(
      `INSERT INTO ai_nutrient_reports
       (user_id, farmer_id, product_id, deficiency_id, crop_stage, soil_type, symptoms_text,
        image_url, language, confidence_score, is_low_confidence, analysis_status, advisory_json,
        soil_test_disclaimer, model_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.user_id,
        user.farmer_id || null,
        body.productId ? Number(body.productId) : null,
        matchedRaw?.deficiency_id || null,
        body.cropStage || null,
        body.soilType || null,
        body.symptoms || null,
        imageUrl,
        lang,
        topPred?.confidence ?? null,
        isLowConfidence ? 1 : 0,
        analysisStatus,
        JSON.stringify(advisoryPayload),
        disclaimer,
        advisoryPayload.modelVersion,
      ]
    );
    reportId = ins.insertId;
  }

  return {
    success: true,
    reportType: taskType.toUpperCase(),
    reportId,
    imageUrl,
    cropName: cropRow ? (lang === 'te' ? cropRow.product_name_te : cropRow.product_name_en) : null,
    disclaimer,
    ...advisoryPayload,
  };
}

module.exports = {
  getAiMicroserviceStatus,
  analyzeCropImageWorkflow,
  formatMasterItem,
};
