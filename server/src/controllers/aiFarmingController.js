const path = require('path');
const { z } = require('zod');
const db = require('../config/db');
const { logAdminAction } = require('../services/auditService');
const { createAndSendNotification } = require('../services/notificationService');
const { normalizeLang, safeJsonParse } = require('../services/aiFarming/localization');
const { getAiMicroserviceStatus, analyzeCropImageWorkflow } = require('../services/aiFarming/aiClientService');
const { generateFertilizerAdvisory } = require('../services/aiFarming/fertilizerService');
const { getWeatherAndCropAlerts } = require('../services/aiFarming/weatherService');
const { handleAssistantChat } = require('../services/aiFarming/assistantChatService');

const fertilizerSchema = z.object({
  productId: z.coerce.number().int().positive(),
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  cropStage: z.string().min(2).max(80),
  soilType: z.string().min(2).max(80),
  soilTestN: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().nullable(),
  soilTestP: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().nullable(),
  soilTestK: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().nullable(),
  soilPh: z.coerce.number().min(3).max(10).optional().nullable(),
  cultivationAreaAcres: z.coerce.number().positive().max(2000),
  irrigationMethod: z.enum(['DRIP', 'CANAL', 'BOREWELL', 'RAINFED', 'OTHER']),
  districtId: z.coerce.number().int().positive().optional().nullable(),
  language: z.enum(['te', 'en', 'hi']).optional().default('te'),
});

const chatSchema = z.object({
  query: z.string().min(2).max(2000),
  language: z.enum(['te', 'en', 'hi']).optional().default('te'),
  inputMode: z.enum(['TEXT', 'VOICE']).optional().default('TEXT'),
  productId: z.coerce.number().int().positive().optional().nullable(),
});

const consultationCreateSchema = z.object({
  productId: z.coerce.number().int().positive().optional().nullable(),
  relatedReportType: z.enum(['DISEASE', 'PEST', 'NUTRIENT', 'FERTILIZER']).optional().nullable(),
  relatedReportId: z.coerce.number().int().positive().optional().nullable(),
  districtId: z.coerce.number().int().positive().optional().nullable(),
  mandalId: z.coerce.number().int().positive().optional().nullable(),
  villageId: z.coerce.number().int().positive().optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  issueTitle: z.string().min(3).max(200),
  issueDescription: z.string().min(5).max(3000),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional().default('NORMAL'),
  aiSummaryJson: z.string().optional().nullable(),
});

const consultationRespondSchema = z.object({
  consultationId: z.coerce.number().int().positive(),
  verifiedDiagnosis: z.string().max(1000).optional().nullable(),
  diagnosisCorrected: z.boolean().optional().default(false),
  treatmentRecommendation: z.string().min(3).max(3000),
  preventiveAdvice: z.string().max(2000).optional().nullable(),
  status: z.enum(['Submitted', 'Under Review', 'Additional Information Required', 'Expert Responded', 'Resolved']),
});

async function isExpertOrStaff(user) {
  if (!user) return { allowed: false, expertId: null };
  if (['ADMIN', 'FIELD_COORDINATOR'].includes(user.role)) {
    const [ex] = await db.query(`SELECT expert_id FROM agri_expert_master WHERE user_id = ? AND is_active = 1`, [user.user_id]);
    return { allowed: true, expertId: ex[0]?.expert_id || null };
  }
  const [ex] = await db.query(`SELECT expert_id FROM agri_expert_master WHERE user_id = ? AND is_active = 1`, [user.user_id]);
  return { allowed: ex.length > 0, expertId: ex[0]?.expert_id || null };
}

async function getMeta(_req, res, next) {
  try {
    const aiStatus = await getAiMicroserviceStatus();
    const [diseases] = await db.query(`SELECT * FROM crop_disease_master WHERE is_active = 1 ORDER BY disease_id`);
    const [pests] = await db.query(`SELECT * FROM crop_pest_master WHERE is_active = 1 ORDER BY pest_id`);
    const [deficiencies] = await db.query(`SELECT * FROM crop_nutrient_deficiency_master WHERE is_active = 1 ORDER BY deficiency_id`);
    const [experts] = await db.query(`SELECT * FROM agri_expert_master WHERE is_active = 1 ORDER BY expert_id`);
    const [weatherRules] = await db.query(`SELECT * FROM weather_alerts WHERE is_active = 1 ORDER BY alert_rule_id`);

    res.json({
      success: true,
      aiService: aiStatus,
      supportedLanguages: ['te', 'en', 'hi'],
      growthStages: ['NURSERY', 'VEGETATIVE', 'FLOWERING', 'FRUITING', 'HARVEST_NEAR'],
      soilTypes: ['BLACK_COTTON', 'RED_LOAM', 'CLAY_LOAM', 'SANDY_LOAM', 'ALLUVIAL'],
      irrigationMethods: ['DRIP', 'CANAL', 'BOREWELL', 'RAINFED', 'OTHER'],
      consultationStatuses: ['Submitted', 'Under Review', 'Additional Information Required', 'Expert Responded', 'Resolved'],
      masters: { diseases, pests, deficiencies, experts, weatherRules },
    });
  } catch (err) {
    next(err);
  }
}

async function analyzeImageHandler(taskType, req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: true,
        en: 'Please upload or capture a clear crop photograph.',
        te: 'దయచేసి స్పష్టమైన పంట ఫోటోను అప్‌లోడ్ చేయండి.',
        hi: 'कृपया फसल की एक स्पष्ट फोटो अपलोड करें।',
        message: 'Image file is required.',
      });
    }
    const language = normalizeLang(req.body.language || req.headers['accept-language']);
    const result = await analyzeCropImageWorkflow({
      user: req.user,
      file: req.file,
      taskType,
      body: { ...req.body, language },
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function fertilizerAdvisory(req, res, next) {
  try {
    const parsed = fertilizerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: true,
        message: 'Invalid fertilizer advisory inputs',
        details: parsed.error.issues,
      });
    }
    const advisory = await generateFertilizerAdvisory({ user: req.user, input: parsed.data });
    res.status(201).json(advisory);
  } catch (err) {
    next(err);
  }
}

async function getWeather(req, res, next) {
  try {
    const language = normalizeLang(req.query.language || req.headers['accept-language']);
    const result = await getWeatherAndCropAlerts({
      user: req.user,
      lat: req.query.lat,
      lng: req.query.lng,
      districtId: req.query.districtId,
      language,
      persistAlerts: true,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getCropAlerts(req, res, next) {
  try {
    const [alerts] = await db.query(
      `SELECT * FROM farmer_crop_alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`,
      [req.user.user_id]
    );
    res.json({ success: true, alerts });
  } catch (err) {
    next(err);
  }
}

async function acknowledgeAlert(req, res, next) {
  try {
    await db.execute(
      `UPDATE farmer_crop_alerts SET is_acknowledged = 1, acknowledged_at = CURRENT_TIMESTAMP
       WHERE farmer_alert_id = ? AND user_id = ?`,
      [Number(req.params.id), req.user.user_id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function assistantChat(req, res, next) {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: true, message: 'Invalid chat message', details: parsed.error.issues });
    }
    const result = await handleAssistantChat({
      user: req.user,
      query: parsed.data.query,
      language: parsed.data.language,
      inputMode: parsed.data.inputMode,
      productId: parsed.data.productId,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function getChatHistory(req, res, next) {
  try {
    const [messages] = await db.query(
      `SELECT chat_id, product_id, language, input_mode, user_message, assistant_response, tts_text,
              knowledge_refs_json, safety_disclaimer, created_at
       FROM ai_chat_history WHERE user_id = ? ORDER BY chat_id DESC LIMIT 30`,
      [req.user.user_id]
    );
    res.json({ success: true, messages: messages.reverse() });
  } catch (err) {
    next(err);
  }
}

async function getPreviousReports(req, res, next) {
  try {
    const uid = req.user.user_id;
    const [diseaseReports] = await db.query(
      `SELECT r.*, p.product_name_en, p.product_name_te, d.name_en AS disease_name_en, d.name_te AS disease_name_te, d.name_hi AS disease_name_hi
       FROM ai_disease_reports r
       LEFT JOIN mst_products p ON r.product_id = p.product_id
       LEFT JOIN crop_disease_master d ON r.top_disease_id = d.disease_id
       WHERE r.user_id = ? ORDER BY r.report_id DESC LIMIT 30`,
      [uid]
    );
    const [pestReports] = await db.query(
      `SELECT r.*, p.product_name_en, p.product_name_te, pm.name_en AS pest_name_en, pm.name_te AS pest_name_te, pm.name_hi AS pest_name_hi
       FROM ai_pest_reports r
       LEFT JOIN mst_products p ON r.product_id = p.product_id
       LEFT JOIN crop_pest_master pm ON r.pest_id = pm.pest_id
       WHERE r.user_id = ? ORDER BY r.pest_report_id DESC LIMIT 30`,
      [uid]
    );
    const [nutrientReports] = await db.query(
      `SELECT r.*, p.product_name_en, p.product_name_te, dm.name_en AS deficiency_name_en, dm.name_te AS deficiency_name_te, dm.name_hi AS deficiency_name_hi
       FROM ai_nutrient_reports r
       LEFT JOIN mst_products p ON r.product_id = p.product_id
       LEFT JOIN crop_nutrient_deficiency_master dm ON r.deficiency_id = dm.deficiency_id
       WHERE r.user_id = ? ORDER BY r.nutrient_report_id DESC LIMIT 30`,
      [uid]
    );
    const [fertilizerAdvisories] = await db.query(
      `SELECT f.*, p.product_name_en, p.product_name_te
       FROM fertilizer_advisories f
       LEFT JOIN mst_products p ON f.product_id = p.product_id
       WHERE f.user_id = ? ORDER BY f.advisory_id DESC LIMIT 30`,
      [uid]
    );

    res.json({
      success: true,
      diseaseReports: diseaseReports.map((r) => ({ ...r, advisory: safeJsonParse(r.advisory_json) })),
      pestReports: pestReports.map((r) => ({ ...r, advisory: safeJsonParse(r.advisory_json) })),
      nutrientReports: nutrientReports.map((r) => ({ ...r, advisory: safeJsonParse(r.advisory_json) })),
      fertilizerAdvisories: fertilizerAdvisories.map((r) => ({ ...r, advisory: safeJsonParse(r.advisory_json) })),
    });
  } catch (err) {
    next(err);
  }
}

async function createExpertConsultation(req, res, next) {
  try {
    const parsed = consultationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: true, message: 'Invalid consultation request', details: parsed.error.issues });
    }
    const d = parsed.data;
    const photos = (req.files || []).map((f) => `/uploads/ai-farming/${path.basename(f.path)}`);

    // Resolve farmer location fallback from profile if omitted
    let districtId = d.districtId || null;
    let mandalId = d.mandalId || null;
    let villageId = d.villageId || null;
    let latitude = d.latitude || null;
    let longitude = d.longitude || null;

    if (req.user.farmer_id) {
      const [fp] = await db.query(
        `SELECT district_id, mandal_id, village_id, latitude, longitude FROM farmer_profile_t WHERE farmer_id = ?`,
        [req.user.farmer_id]
      );
      if (fp[0]) {
        districtId = districtId || fp[0].district_id;
        mandalId = mandalId || fp[0].mandal_id;
        villageId = villageId || fp[0].village_id;
        latitude = latitude || fp[0].latitude;
        longitude = longitude || fp[0].longitude;
      }
    }

    const [experts] = await db.query(
      `SELECT expert_id, user_id FROM agri_expert_master WHERE is_active = 1
       ORDER BY CASE WHEN district_id = ? THEN 0 ELSE 1 END, expert_id ASC LIMIT 1`,
      [districtId || 0]
    );
    const assignedExpertId = experts[0]?.expert_id || null;

    const [ins] = await db.execute(
      `INSERT INTO expert_consultation_requests
       (user_id, farmer_id, product_id, related_report_type, related_report_id,
        district_id, mandal_id, village_id, latitude, longitude,
        issue_title, issue_description, photos_json, ai_summary_json, assigned_expert_id, status, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)`,
      [
        req.user.user_id,
        req.user.farmer_id || null,
        d.productId || null,
        d.relatedReportType || null,
        d.relatedReportId || null,
        districtId,
        mandalId,
        villageId,
        latitude,
        longitude,
        d.issueTitle,
        d.issueDescription,
        JSON.stringify(photos),
        d.aiSummaryJson || null,
        assignedExpertId,
        d.priority,
      ]
    );

    if (experts[0]?.user_id) {
      await createAndSendNotification({
        userId: experts[0].user_id,
        type: 'EXPERT_CONSULTATION_NEW',
        titleEn: `New Farmer Consultation: ${d.issueTitle}`,
        titleTe: `కొత్త రైతు నిపుణుల అభ్యర్థన: ${d.issueTitle}`,
        bodyEn: d.issueDescription.slice(0, 140),
        bodyTe: d.issueDescription.slice(0, 140),
        referenceType: 'CONSULTATION',
        referenceId: ins.insertId,
      });
    }

    res.status(201).json({
      success: true,
      consultationId: ins.insertId,
      status: 'Submitted',
      assignedExpertId,
    });
  } catch (err) {
    next(err);
  }
}

async function listExpertConsultations(req, res, next) {
  try {
    const access = await isExpertOrStaff(req.user);
    const { status, districtId } = req.query;

    let sql = `
      SELECT c.*, u.full_name AS farmer_name, u.mobile_number AS farmer_mobile,
             p.product_name_en, p.product_name_te,
             d.district_name_en, d.district_name_te,
             m.mandal_name_en, v.village_name_en,
             ex.full_name AS expert_name, ex.qualification AS expert_qualification
      FROM expert_consultation_requests c
      JOIN usr_user_mst u ON c.user_id = u.user_id
      LEFT JOIN mst_products p ON c.product_id = p.product_id
      LEFT JOIN mst_district d ON c.district_id = d.district_id
      LEFT JOIN mst_mandal m ON c.mandal_id = m.mandal_id
      LEFT JOIN mst_village v ON c.village_id = v.village_id
      LEFT JOIN agri_expert_master ex ON c.assigned_expert_id = ex.expert_id
      WHERE 1=1
    `;
    const params = [];

    if (!access.allowed) {
      sql += ` AND c.user_id = ?`;
      params.push(req.user.user_id);
    }
    if (status) {
      sql += ` AND c.status = ?`;
      params.push(status);
    }
    if (districtId) {
      sql += ` AND c.district_id = ?`;
      params.push(Number(districtId));
    }
    sql += ` ORDER BY c.consultation_id DESC LIMIT 100`;

    const [rows] = await db.query(sql, params);
    const consultationIds = rows.map((r) => r.consultation_id);

    let responseMap = new Map();
    if (consultationIds.length > 0) {
      const placeholders = consultationIds.map(() => '?').join(',');
      const [respRows] = await db.query(
        `SELECT r.*, u.full_name AS responder_name, u.role AS responder_role
         FROM expert_consultation_responses r
         JOIN usr_user_mst u ON r.responder_user_id = u.user_id
         WHERE r.consultation_id IN (${placeholders})
         ORDER BY r.response_id ASC`,
        consultationIds
      );
      for (const rr of respRows) {
        const list = responseMap.get(rr.consultation_id) || [];
        list.push(rr);
        responseMap.set(rr.consultation_id, list);
      }
    }

    res.json({
      success: true,
      viewerIsExpertOrStaff: access.allowed,
      consultations: rows.map((r) => ({
        ...r,
        photos: safeJsonParse(r.photos_json, []),
        aiSummary: safeJsonParse(r.ai_summary_json, null),
        responses: responseMap.get(r.consultation_id) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function respondExpertConsultation(req, res, next) {
  try {
    const access = await isExpertOrStaff(req.user);
    if (!access.allowed) {
      return res.status(403).json({
        error: true,
        message: 'Only registered Agricultural Experts, Field Coordinators, or Admins can respond.',
      });
    }

    const parsed = consultationRespondSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: true, message: 'Invalid response data', details: parsed.error.issues });
    }
    const d = parsed.data;

    const [existing] = await db.query(
      `SELECT * FROM expert_consultation_requests WHERE consultation_id = ?`,
      [d.consultationId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ error: true, message: 'Consultation request not found' });
    }

    const [ins] = await db.execute(
      `INSERT INTO expert_consultation_responses
       (consultation_id, responder_user_id, expert_id, verified_diagnosis,
        diagnosis_corrected, treatment_recommendation, preventive_advice, status_after_response)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.consultationId,
        req.user.user_id,
        access.expertId,
        d.verifiedDiagnosis || null,
        d.diagnosisCorrected ? 1 : 0,
        d.treatmentRecommendation,
        d.preventiveAdvice || null,
        d.status,
      ]
    );

    await db.execute(
      `UPDATE expert_consultation_requests
       SET status = ?, assigned_expert_id = COALESCE(assigned_expert_id, ?), updated_at = CURRENT_TIMESTAMP
       WHERE consultation_id = ?`,
      [d.status, access.expertId, d.consultationId]
    );

    await createAndSendNotification({
      userId: existing[0].user_id,
      type: 'EXPERT_CONSULTATION_UPDATED',
      titleEn: `Agricultural Expert Update (${d.status})`,
      titleTe: `వ్యవసాయ నిపుణుల స్పందన (${d.status})`,
      bodyEn: d.treatmentRecommendation.slice(0, 140),
      bodyTe: d.treatmentRecommendation.slice(0, 140),
      referenceType: 'CONSULTATION',
      referenceId: d.consultationId,
    });

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'EXPERT_CONSULTATION_RESPOND',
      targetTable: 'expert_consultation_requests',
      targetId: d.consultationId,
      details: { status: d.status, diagnosisCorrected: d.diagnosisCorrected },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, responseId: ins.insertId, status: d.status });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// ADMIN ANALYTICS & MASTER MANAGEMENT
// ============================================================================

async function getAdminAiAnalytics(_req, res, next) {
  try {
    const [kpis] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM ai_disease_reports) AS totalDiseaseReports,
        (SELECT COUNT(*) FROM ai_pest_reports) AS totalPestReports,
        (SELECT COUNT(*) FROM ai_nutrient_reports) AS totalNutrientReports,
        (SELECT COUNT(*) FROM fertilizer_advisories) AS totalFertilizerAdvisories,
        (SELECT COUNT(*) FROM expert_consultation_requests) AS totalConsultations,
        (SELECT COUNT(*) FROM expert_consultation_requests WHERE status IN ('Submitted', 'Under Review', 'Additional Information Required')) AS pendingConsultations,
        (SELECT COUNT(*) FROM expert_consultation_requests WHERE status = 'Resolved') AS resolvedConsultations
    `);

    const [cropDiseaseDistribution] = await db.query(`
      SELECT COALESCE(p.product_name_en, 'General') AS cropName,
             COUNT(r.report_id) AS reportCount
      FROM ai_disease_reports r
      LEFT JOIN mst_products p ON r.product_id = p.product_id
      GROUP BY cropName
      ORDER BY reportCount DESC
    `);

    const [districtDiseaseDistribution] = await db.query(`
      SELECT COALESCE(d.district_name_en, 'Unspecified') AS districtName,
             COUNT(r.report_id) AS reportCount
      FROM ai_disease_reports r
      LEFT JOIN mst_district d ON r.district_id = d.district_id
      GROUP BY districtName
      ORDER BY reportCount DESC
    `);

    const [villageDiseaseDistribution] = await db.query(`
      SELECT COALESCE(v.village_name_en, 'Unspecified') AS villageName,
             COUNT(r.report_id) AS reportCount
      FROM ai_disease_reports r
      LEFT JOIN mst_village v ON r.village_id = v.village_id
      GROUP BY villageName
      ORDER BY reportCount DESC
      LIMIT 15
    `);

    const [commonProblems] = await db.query(`
      SELECT COALESCE(dm.name_en, r.analysis_status) AS problemName,
             COUNT(*) AS occurrences
      FROM ai_disease_reports r
      LEFT JOIN crop_disease_master dm ON r.top_disease_id = dm.disease_id
      GROUP BY problemName
      ORDER BY occurrences DESC
      LIMIT 10
    `);

    const [predictions] = await db.query(`
      SELECT pr.*, r.image_url, r.crop_stage, u.full_name AS farmer_name
      FROM ai_disease_predictions pr
      JOIN ai_disease_reports r ON pr.report_id = r.report_id
      JOIN usr_user_mst u ON r.user_id = u.user_id
      ORDER BY pr.prediction_id DESC LIMIT 30
    `);

    const [kbItems] = await db.query(`SELECT * FROM agri_knowledge_base ORDER BY kb_id DESC`);
    const [experts] = await db.query(`SELECT * FROM agri_expert_master ORDER BY expert_id DESC`);
    const [diseases] = await db.query(`SELECT * FROM crop_disease_master ORDER BY disease_id DESC`);
    const [pests] = await db.query(`SELECT * FROM crop_pest_master ORDER BY pest_id DESC`);
    const [deficiencies] = await db.query(`SELECT * FROM crop_nutrient_deficiency_master ORDER BY deficiency_id DESC`);
    const [weatherRules] = await db.query(`SELECT * FROM weather_alerts ORDER BY alert_rule_id DESC`);

    res.json({
      success: true,
      kpis: kpis[0],
      cropDiseaseDistribution,
      districtDiseaseDistribution,
      villageDiseaseDistribution,
      commonProblems,
      predictions,
      masters: { kbItems, experts, diseases, pests, deficiencies, weatherRules },
    });
  } catch (err) {
    next(err);
  }
}

async function adminCreateKnowledgeBase(req, res, next) {
  try {
    const b = req.body;
    const [ins] = await db.execute(
      `INSERT INTO agri_knowledge_base
       (topic_type, product_id, reference_code, title_en, title_te, title_hi,
        guidance_en, guidance_te, guidance_hi, dosage_guidance_json,
        safety_precautions_en, safety_precautions_te, safety_precautions_hi, source_authority, source_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.topicType || 'CROP_ADVISORY',
        b.productId ? Number(b.productId) : null,
        b.referenceCode || `KB_${Date.now()}`,
        b.titleEn,
        b.titleTe || b.titleEn,
        b.titleHi || b.titleEn,
        b.guidanceEn,
        b.guidanceTe || b.guidanceEn,
        b.guidanceHi || b.guidanceEn,
        b.dosageGuidanceJson ? JSON.stringify(b.dosageGuidanceJson) : null,
        b.safetyPrecautionsEn || 'Follow official label instructions and consult an expert.',
        b.safetyPrecautionsTe || b.safetyPrecautionsEn || 'అధికారిక లేబుల్ సూచనలను పాటించండి.',
        b.safetyPrecautionsHi || b.safetyPrecautionsEn || 'आधिकारिक लेबल निर्देशों का पालन करें।',
        b.sourceAuthority || 'ANGRAU / ICAR Verified',
        b.sourceUrl || null,
      ]
    );
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_AI_KB',
      targetTable: 'agri_knowledge_base',
      targetId: ins.insertId,
      details: { referenceCode: b.referenceCode, titleEn: b.titleEn },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, kbId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

async function adminCreateExpert(req, res, next) {
  try {
    const b = req.body;
    const [ins] = await db.execute(
      `INSERT INTO agri_expert_master
       (full_name, qualification, specialization_en, specialization_te, specialization_hi, district_id, mobile_number, languages_csv)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.fullName,
        b.qualification,
        b.specializationEn,
        b.specializationTe || b.specializationEn,
        b.specializationHi || b.specializationEn,
        b.districtId ? Number(b.districtId) : null,
        b.mobileNumber,
        b.languagesCsv || 'te,en,hi',
      ]
    );
    res.status(201).json({ success: true, expertId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

async function adminCreateDiseaseMaster(req, res, next) {
  try {
    const b = req.body;
    const [ins] = await db.execute(
      `INSERT INTO crop_disease_master
       (disease_code, product_id, name_en, name_te, name_hi, pathogen_type,
        description_en, description_te, description_hi,
        symptoms_en, symptoms_te, symptoms_hi,
        causes_en, causes_te, causes_hi,
        preventive_measures_en, preventive_measures_te, preventive_measures_hi,
        next_steps_en, next_steps_te, next_steps_hi, severity_default, model_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.diseaseCode || `DIS_${Date.now()}`,
        b.productId ? Number(b.productId) : null,
        b.nameEn,
        b.nameTe || b.nameEn,
        b.nameHi || b.nameEn,
        b.pathogenType || 'FUNGAL',
        b.descriptionEn || '',
        b.descriptionTe || b.descriptionEn || '',
        b.descriptionHi || b.descriptionEn || '',
        b.symptomsEn || '',
        b.symptomsTe || b.symptomsEn || '',
        b.symptomsHi || b.symptomsEn || '',
        b.causesEn || '',
        b.causesTe || b.causesEn || '',
        b.causesHi || b.causesEn || '',
        b.preventiveMeasuresEn || '',
        b.preventiveMeasuresTe || b.preventiveMeasuresEn || '',
        b.preventiveMeasuresHi || b.preventiveMeasuresEn || '',
        b.nextStepsEn || 'Consult an Agricultural Expert.',
        b.nextStepsTe || 'వ్యవసాయ నిపుణుడిని సంప్రదించండి.',
        b.nextStepsHi || 'कृषि विशेषज्ञ से परामर्श लें।',
        b.severityDefault || 'MEDIUM',
        b.modelLabel || null,
      ]
    );
    res.status(201).json({ success: true, diseaseId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

async function adminCreateAlertRule(req, res, next) {
  try {
    const b = req.body;
    const [ins] = await db.execute(
      `INSERT INTO weather_alerts
       (district_id, alert_type, threshold_json, severity,
        title_en, title_te, title_hi, message_en, message_te, message_hi,
        crop_risk_note_en, crop_risk_note_te, crop_risk_note_hi)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.districtId ? Number(b.districtId) : null,
        b.alertType,
        JSON.stringify(b.threshold || {}),
        b.severity || 'MEDIUM',
        b.titleEn,
        b.titleTe || b.titleEn,
        b.titleHi || b.titleEn,
        b.messageEn,
        b.messageTe || b.messageEn,
        b.messageHi || b.messageEn,
        b.cropRiskNoteEn || '',
        b.cropRiskNoteTe || b.cropRiskNoteEn || '',
        b.cropRiskNoteHi || b.cropRiskNoteEn || '',
      ]
    );
    res.status(201).json({ success: true, alertRuleId: ins.insertId });
  } catch (err) {
    next(err);
  }
}

async function adminReviewPrediction(req, res, next) {
  try {
    const { reviewStatus, reviewNotes } = req.body;
    await db.execute(
      `UPDATE ai_disease_predictions SET reviewed_by = ?, review_status = ?, review_notes = ? WHERE prediction_id = ?`,
      [req.user.user_id, reviewStatus || 'VERIFIED', reviewNotes || '', Number(req.params.id)]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMeta,
  analyzeImageHandler,
  fertilizerAdvisory,
  getWeather,
  getCropAlerts,
  acknowledgeAlert,
  assistantChat,
  getChatHistory,
  getPreviousReports,
  createExpertConsultation,
  listExpertConsultations,
  respondExpertConsultation,
  getAdminAiAnalytics,
  adminCreateKnowledgeBase,
  adminCreateExpert,
  adminCreateDiseaseMaster,
  adminCreateAlertRule,
  adminReviewPrediction,
};
