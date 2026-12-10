const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { PassThrough } = require('node:stream');

const testDbPath = path.resolve(__dirname, `../database/test_eq_rental_${process.pid}_${Date.now()}.sqlite`);

process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = testDbPath;
process.env.OTP_DEV_ECHO = 'true';
process.env.OTP_REQUIRED = 'false';
process.env.JWT_SECRET = 'test-secret-eq-rental';

const db = require('../src/config/db');
const app = require('../src/app');
const { seedDevelopmentData } = require('../database/seed_dev');

function dispatch(method, endpoint, { token, jsonBody, rawBody, headers: extraHeaders = {} } = {}) {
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
    mockSocket.end = () => {};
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

let farmerOwnerToken = '';
let renterFarmerToken = '';
let adminToken = '';
let districtId = 1;
let mandalId = 1;
let createdEquipmentId = 0;

test.before(async () => {
  await seedDevelopmentData();

  const [farmers] = await db.query(
    `SELECT u.mobile_number, fp.district_id, fp.mandal_id
     FROM usr_user_mst u
     JOIN farmer_profile_t fp ON fp.user_id = u.user_id
     WHERE u.role = 'FARMER'
     ORDER BY u.user_id ASC LIMIT 2`
  );
  assert.ok(farmers.length >= 2, 'Expected at least 2 seeded farmers');
  districtId = farmers[0].district_id;
  mandalId = farmers[0].mandal_id;

  const r1 = await dispatch('POST', '/api/auth/direct-login', {
    jsonBody: { mobileNumber: farmers[0].mobile_number, role: 'FARMER' },
  });
  assert.equal(r1.status, 200);
  farmerOwnerToken = r1.data.token;

  const r2 = await dispatch('POST', '/api/auth/direct-login', {
    jsonBody: { mobileNumber: farmers[1].mobile_number, role: 'FARMER' },
  });
  assert.equal(r2.status, 200);
  renterFarmerToken = r2.data.token;

  const rAdm = await dispatch('POST', '/api/auth/login-password', {
    jsonBody: { mobileNumber: '9000000001', password: process.env.ADMIN_DEMO_PASSWORD || 'AgriDemo@123' },
  });
  assert.equal(rAdm.status, 200);
  adminToken = rAdm.data.token;
});

test.after(async () => {
  await db.closeDb();
  for (const suffix of ['', '-shm', '-wal']) {
    const f = `${testDbPath}${suffix}`;
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
});

test('1. Categories & Marketplace Home Sections Load All 16 Equipment Categories', async () => {
  const catRes = await dispatch('GET', '/api/equipment-rental/categories');
  assert.equal(catRes.status, 200);
  assert.equal(catRes.data.categories.length, 16);

  const homeRes = await dispatch('GET', '/api/equipment-rental/listings/home-sections');
  assert.equal(homeRes.status, 200);
  assert.ok(homeRes.data.sections.recentlyAdded.length >= 1);
});

test('2. Owner Registration, Cost Calculation, Transaction-Safe Overlap Prevention & Lifecycle', async () => {
  const cats = await dispatch('GET', '/api/equipment-rental/categories');
  const droneCat = cats.data.categories.find((c) => c.category_code === 'DRONE_SPRAYERS');
  assert.ok(droneCat);

  const blockedDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const bookingDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const createRes = await dispatch('POST', '/api/equipment-rental/owner/equipment', {
    token: farmerOwnerToken,
    jsonBody: {
      categoryId: droneCat.category_id,
      equipmentName: 'Test Agri Drone V4',
      brand: 'Marut',
      model: 'AG-365',
      manufacturingYear: 2024,
      capacityHp: '12L Spray Tank',
      conditionStatus: 'EXCELLENT',
      registrationNumber: 'DGCA-TEST-101',
      descriptionText: 'High efficiency pesticide spraying drone',
      ratePerHour: 900,
      ratePerAcre: 450,
      primaryPricingUnit: 'HOUR',
      minRentalDuration: 2,
      minDurationUnit: 'HOUR',
      securityDeposit: 1500,
      operatorCharge: 100,
      operatorAvailable: true,
      transportCharge: 200,
      deliveryAvailable: true,
      fuelPolicy: 'INCLUDED',
      priceNegotiable: false,
      districtId,
      mandalId,
      pickupAddress: 'Test Mandal Center',
      serviceRadiusKm: 30,
      blockedDates: [blockedDate],
    },
  });
  assert.equal(createRes.status, 201);
  createdEquipmentId = createRes.data.equipmentId;

  // Blocked date must reject booking
  const blockedRes = await dispatch('POST', '/api/equipment-rental/bookings', {
    token: renterFarmerToken,
    jsonBody: {
      equipmentId: createdEquipmentId,
      rentalDate: blockedDate,
      startTime: '08:00',
      endTime: '10:00',
      durationValue: 2,
      durationUnit: 'HOUR',
      farmLocation: 'Guntur Plot 1',
      operatorRequired: true,
      transportRequired: true,
    },
  });
  assert.equal(blockedRes.status, 409);

  // Valid booking request: 3 hours * 900 + op (100*3) + tr (200) = 3200 rental + 1500 deposit = 4700
  const b1 = await dispatch('POST', '/api/equipment-rental/bookings', {
    token: renterFarmerToken,
    jsonBody: {
      equipmentId: createdEquipmentId,
      rentalDate: bookingDate,
      startTime: '08:00',
      endTime: '11:00',
      durationValue: 3,
      durationUnit: 'HOUR',
      farmLocation: 'Guntur Plot 1',
      requiredService: 'Spraying',
      operatorRequired: true,
      transportRequired: true,
    },
  });
  assert.equal(b1.status, 201);
  assert.equal(b1.data.pricing.baseRentalAmount, 2700);
  assert.equal(b1.data.pricing.operatorChargeAmount, 300);
  assert.equal(b1.data.pricing.transportChargeAmount, 200);
  assert.equal(b1.data.pricing.totalRentalCharges, 3200);
  assert.equal(b1.data.pricing.securityDepositAmount, 1500);

  // Second overlapping request before confirm can still be submitted, or let's confirm b1 first
  const accRes = await dispatch('PATCH', `/api/equipment-rental/owner/bookings/${b1.data.bookingId}/status`, {
    token: farmerOwnerToken,
    jsonBody: { status: 'ACCEPTED' },
  });
  assert.equal(accRes.status, 200);

  const confRes = await dispatch('PATCH', `/api/equipment-rental/bookings/${b1.data.bookingId}/action`, {
    token: renterFarmerToken,
    jsonBody: { action: 'CONFIRM_BOOKING' },
  });
  assert.equal(confRes.status, 200);

  // Overlapping booking against CONFIRMED slot must fail with 409 Conflict!
  const overlapRes = await dispatch('POST', '/api/equipment-rental/bookings', {
    token: renterFarmerToken,
    jsonBody: {
      equipmentId: createdEquipmentId,
      rentalDate: bookingDate,
      startTime: '09:30',
      endTime: '12:30',
      durationValue: 3,
      durationUnit: 'HOUR',
      farmLocation: 'Guntur Plot 2',
    },
  });
  assert.equal(overlapRes.status, 409);

  // Non-overlapping slot same day (13:00-15:00) succeeds!
  const nonOverlapRes = await dispatch('POST', '/api/equipment-rental/bookings', {
    token: renterFarmerToken,
    jsonBody: {
      equipmentId: createdEquipmentId,
      rentalDate: bookingDate,
      startTime: '13:00',
      endTime: '15:00',
      durationValue: 2,
      durationUnit: 'HOUR',
      farmLocation: 'Guntur Plot 3',
    },
  });
  assert.equal(nonOverlapRes.status, 201);

  // Handover -> Return Complete -> Review
  const handRes = await dispatch('PATCH', `/api/equipment-rental/owner/bookings/${b1.data.bookingId}/status`, {
    token: farmerOwnerToken,
    jsonBody: { status: 'IN_PROGRESS' },
  });
  assert.equal(handRes.status, 200);

  const retRes = await dispatch('PATCH', `/api/equipment-rental/bookings/${b1.data.bookingId}/action`, {
    token: renterFarmerToken,
    jsonBody: { action: 'CONFIRM_RETURN' },
  });
  assert.equal(retRes.status, 200);

  const revRes = await dispatch('POST', `/api/equipment-rental/bookings/${b1.data.bookingId}/review`, {
    token: renterFarmerToken,
    jsonBody: { rating: 5, ownerRating: 5, reviewText: 'Fast drone spray!' },
  });
  assert.equal(revRes.status, 200);
});

test('3. Admin Category Management, Equipment Moderation & All 6 Reports', async () => {
  const catCreate = await dispatch('POST', '/api/equipment-rental/admin/categories', {
    token: adminToken,
    jsonBody: { categoryCode: 'BALER_MACHINE', nameEn: 'Straw Baler', nameTe: 'బేలర్ యంత్రం' },
  });
  assert.equal(catCreate.status, 201);

  const modEq = await dispatch('PATCH', `/api/equipment-rental/admin/equipment/${createdEquipmentId}/moderation`, {
    token: adminToken,
    jsonBody: { adminApprovalStatus: 'APPROVED', ownerVerified: true },
  });
  assert.equal(modEq.status, 200);

  const adminOverview = await dispatch('GET', '/api/equipment-rental/admin/overview', { token: adminToken });
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.data.reports.districtReport.length > 0);
  assert.ok(adminOverview.data.reports.categoryReport.length >= 17);
  assert.ok(adminOverview.data.reports.ownerReport.length >= 1);
  assert.ok(adminOverview.data.reports.bookingConversion.totalRequests >= 1);
  assert.ok(adminOverview.data.reports.availabilityReport.total >= 1);
  assert.ok(adminOverview.data.reports.transactionReport.length >= 1);
});
