const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { PassThrough } = require('node:stream');

const testDbPath = path.resolve(__dirname, `../database/test_ai_farming_${process.pid}_${Date.now()}.sqlite`);

process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = testDbPath;
process.env.OTP_DEV_ECHO = 'true';
process.env.OTP_REQUIRED = 'false';
process.env.AI_SERVICE_URL = '';
process.env.JWT_SECRET = 'test-secret-ai-farming';

const db = require('../src/config/db');
const app = require('../src/app');
const { seedDevelopmentData } = require('../database/seed_dev');

function dispatchHttp(method, endpoint, { token, jsonBody, rawBody, headers: extraHeaders = {} } = {}) {
  return new Promise((resolve, reject) => {
    const reqStream = new PassThrough();
    reqStream.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(reqStream);
    req.method = method.toUpperCase();
    req.url = endpoint;
    req.headers = { host: 'localhost', ...extraHeaders };
    if (token) req.headers.authorization = `Bearer ${token}`;

    let payload = null;
    if (jsonBody !== undefined) {
      payload = Buffer.from(JSON.stringify(jsonBody), 'utf8');
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(payload.length);
    } else if (rawBody) {
      payload = rawBody;
      req.headers['content-length'] = String(payload.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const mockSocket = new PassThrough();
    mockSocket.remoteAddress = '127.0.0.1';
    mockSocket.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
      if (typeof encoding === 'function') encoding();
      else if (typeof cb === 'function') cb();
      return true;
    };
    res.assignSocket(mockSocket);

    res.on('finish', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const idx = raw.indexOf('\r\n\r\n');
      const text = idx >= 0 ? raw.slice(idx + 4) : raw;
      try {
        resolve({ status: res.statusCode, data: text ? JSON.parse(text) : {} });
      } catch (err) {
        reject(new Error(`Invalid JSON (${res.statusCode}): ${text}`));
      }
    });

    app(req, res);
    if (payload) req.push(payload);
    req.push(null);
  });
}

function buildMultipart(fields = {}, files = []) {
  const boundary = `----AgriTestBoundary${Date.now()}`;
  const parts = [];
  for (const [key, value] of Object.entries(fields)) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
  }
  for (const f of files) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${f.field}"; filename="${f.filename}"\r\nContent-Type: ${f.mimetype}\r\n\r\n`
      )
    );
    parts.push(f.buffer);
    parts.push(Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    buffer: Buffer.concat(parts),
  };
}

let farmerToken = '';
let adminToken = '';
let chilliProductId = 1;
let savedDiseaseReportId = null;

test.before(async () => {
  await seedDevelopmentData();

  // Login Farmer (direct login with OTP_REQUIRED=false)
  const fRes = await dispatchHttp('POST', '/api/auth/direct-login', {
    jsonBody: { mobileNumber: '9848011111', role: 'FARMER', preferredLanguage: 'te' },
  });
  assert.equal(fRes.status, 200);
  farmerToken = fRes.data.token;

  // Login Admin
  const aRes = await dispatchHttp('POST', '/api/auth/login-password', {
    jsonBody: { mobileNumber: '9000000001', password: 'AgriDemo@123' },
  });
  assert.equal(aRes.status, 200);
  adminToken = aRes.data.token;

  const master = await dispatchHttp('GET', '/api/master/bootstrap');
  const chilli = master.data.products.find((p) => p.product_code === 'RED_CHILLI');
  if (chilli) chilliProductId = chilli.product_id;
});

test.after(async () => {
  await db.closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      if (fs.existsSync(testDbPath + suffix)) fs.unlinkSync(testDbPath + suffix);
    } catch {
      // ignore lock
    }
  }
});

test('1. AI Meta & Safety-First Disease/Pest/Nutrient Image Workflows (No Fake Predictions)', async () => {
  const meta = await dispatchHttp('GET', '/api/ai-farming/meta');
  assert.equal(meta.status, 200);
  assert.ok(meta.data.masters.diseases.length >= 6);
  assert.ok(meta.data.masters.pests.length >= 3);
  assert.ok(meta.data.masters.deficiencies.length >= 5);
  assert.ok(meta.data.masters.experts.length >= 2);

  // Minimal 1x1 valid PNG bytes
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const mp = buildMultipart(
    { productId: String(chilliProductId), cropStage: 'FRUITING', symptoms: 'Dark sunken spots', language: 'te' },
    [{ field: 'image', filename: 'chilli.png', mimetype: 'image/png', buffer: png }]
  );

  const disRes = await dispatchHttp('POST', '/api/ai-farming/disease-detection', {
    token: farmerToken,
    rawBody: mp.buffer,
    headers: { 'content-type': mp.contentType },
  });
  assert.equal(disRes.status, 201);
  assert.equal(disRes.data.modelConfigured, false);
  assert.equal(disRes.data.isLowConfidence, true);
  assert.equal(disRes.data.requiresExpertReview, true);
  assert.equal(disRes.data.diagnosis, null);
  assert.ok(disRes.data.configurationNotice.length > 10);
  savedDiseaseReportId = disRes.data.reportId;

  const mpNut = buildMultipart(
    { productId: String(chilliProductId), cropStage: 'VEGETATIVE', soilType: 'BLACK_COTTON', symptoms: 'Yellowing older leaves', language: 'hi' },
    [{ field: 'image', filename: 'leaf.png', mimetype: 'image/png', buffer: png }]
  );
  const nutRes = await dispatchHttp('POST', '/api/ai-farming/nutrient-analysis', {
    token: farmerToken,
    rawBody: mpNut.buffer,
    headers: { 'content-type': mpNut.contentType },
  });
  assert.equal(nutRes.status, 201);
  assert.ok(nutRes.data.disclaimer.includes('मिट्टी'));
});

test('2. Verified Institutional Fertilizer Advisory & Multilingual Assistant Chat (TE/EN/HI)', async () => {
  const fertChilli = await dispatchHttp('POST', '/api/ai-farming/fertilizer-advisory', {
    token: farmerToken,
    jsonBody: {
      productId: chilliProductId,
      cropStage: 'VEGETATIVE',
      soilType: 'BLACK_COTTON',
      cultivationAreaAcres: 3,
      irrigationMethod: 'DRIP',
      soilTestN: 'MEDIUM',
      language: 'en',
    },
  });
  assert.equal(fertChilli.status, 201);
  assert.ok(fertChilli.data.sourceInstitution.includes('ANGRAU'));
  assert.equal(fertChilli.data.dosageSchedule.totalActiveKg.N, 360);

  // Assistant chat in Telugu & Hindi
  const chatTe = await dispatchHttp('POST', '/api/ai-farming/assistant/chat', {
    token: farmerToken,
    jsonBody: { query: 'మిర్చి ముడత తెగులు నివారణ ఎలా?', language: 'te', inputMode: 'VOICE', productId: chilliProductId },
  });
  assert.equal(chatTe.status, 201);
  assert.ok(chatTe.data.reply.length > 15);
  assert.ok(chatTe.data.ttsText.length > 15);

  const chatHi = await dispatchHttp('POST', '/api/ai-farming/assistant/chat', {
    token: farmerToken,
    jsonBody: { query: 'मिर्च उर्वरक सलाह बताएं', language: 'hi', inputMode: 'TEXT', productId: chilliProductId },
  });
  assert.equal(chatHi.status, 201);
  assert.equal(chatHi.data.language, 'hi');

  const reports = await dispatchHttp('GET', '/api/ai-farming/reports', { token: farmerToken });
  assert.equal(reports.status, 200);
  assert.ok(reports.data.diseaseReports.length >= 1);
  assert.ok(reports.data.nutrientReports.length >= 1);
  assert.ok(reports.data.fertilizerAdvisories.length >= 1);
});

test('3. Expert Consultation Workflow & Admin AI Analytics', async () => {
  const createMp = buildMultipart({
    productId: String(chilliProductId),
    relatedReportType: 'DISEASE',
    relatedReportId: String(savedDiseaseReportId),
    issueTitle: 'Black spots on Guntur Chilli pods',
    issueDescription: 'Spreading rapidly after morning dew.',
    priority: 'HIGH',
  });
  const cRes = await dispatchHttp('POST', '/api/ai-farming/expert-consultation', {
    token: farmerToken,
    rawBody: createMp.buffer,
    headers: { 'content-type': createMp.contentType },
  });
  assert.equal(cRes.status, 201);
  assert.equal(cRes.data.status, 'Submitted');
  const consultationId = cRes.data.consultationId;

  // Farmer must NOT be able to impersonate Expert response
  const forbiddenResp = await dispatchHttp('POST', '/api/ai-farming/expert-consultation/respond', {
    token: farmerToken,
    jsonBody: {
      consultationId,
      treatmentRecommendation: 'Unauthorized test',
      status: 'Expert Responded',
    },
  });
  assert.equal(forbiddenResp.status, 403);

  // Admin / Expert responds cleanly
  const expResp = await dispatchHttp('POST', '/api/ai-farming/expert-consultation/respond', {
    token: adminToken,
    jsonBody: {
      consultationId,
      verifiedDiagnosis: 'Confirmed Chilli Anthracnose in fruiting stage',
      diagnosisCorrected: false,
      treatmentRecommendation: 'Remove infected pods cleanly and follow ANGRAU copper/azoxystrobin schedule with PHI compliance.',
      preventiveAdvice: 'Ensure proper furrow drainage.',
      status: 'Expert Responded',
    },
  });
  assert.equal(expResp.status, 201);
  assert.equal(expResp.data.status, 'Expert Responded');

  // Verify Farmer receives updated consultation & Admin Analytics KPIs reflect all entries
  const listRes = await dispatchHttp('GET', '/api/ai-farming/expert-consultation', { token: farmerToken });
  assert.equal(listRes.status, 200);
  const item = listRes.data.consultations.find((c) => c.consultation_id === consultationId);
  assert.equal(item.status, 'Expert Responded');
  assert.equal(item.responses.length, 1);

  const analyticsRes = await dispatchHttp('GET', '/api/ai-farming/admin/analytics', { token: adminToken });
  assert.equal(analyticsRes.status, 200);
  assert.ok(analyticsRes.data.kpis.totalDiseaseReports >= 1);
  assert.ok(analyticsRes.data.kpis.totalConsultations >= 1);
});
