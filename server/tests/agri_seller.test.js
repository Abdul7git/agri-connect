const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { PassThrough } = require('node:stream');

const testDbPath = path.resolve(__dirname, `../database/test_agri_seller_${process.pid}_${Date.now()}.sqlite`);

process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = testDbPath;
process.env.OTP_DEV_ECHO = 'true';
process.env.OTP_REQUIRED = 'false';
process.env.JWT_SECRET = 'test-secret-agri-seller';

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
  const boundary = `----SellerTestBoundary${Date.now()}`;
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
let newSellerToken = '';
let newSellerId = null;

test.before(async () => {
  await seedDevelopmentData();

  const fRes = await dispatch('POST', '/api/auth/direct-login', {
    jsonBody: { mobileNumber: '9848011111', role: 'FARMER' },
  });
  farmerToken = fRes.data.token;

  const aRes = await dispatch('POST', '/api/auth/login-password', {
    jsonBody: { mobileNumber: '9000000001', password: 'AgriDemo@123' },
  });
  adminToken = aRes.data.token;
});

test.after(async () => {
  await db.closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      if (fs.existsSync(testDbPath + suffix)) fs.unlinkSync(testDbPath + suffix);
    } catch {
      // ignore
    }
  }
});

test('1. Seller Registration, Admin Verification Gate & Licence Checks', async () => {
  const loginRes = await dispatch('POST', '/api/auth/direct-login', {
    jsonBody: { mobileNumber: '9701099887', role: 'AGRI_SELLER' },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.needsProfileCompletion, true);

  const mp = buildMultipart({
    businessName: 'Guntur Kisan Agro Kendra',
    ownerName: 'Subba Rao K.',
    email: 'kisan@example.in',
    businessType: 'RETAILER',
    gstNumber: '37AAKCK1234F1Z2',
    districtId: '1',
    mandalId: '1',
    villageId: '1',
    shopAddress: 'Station Road, Tenali',
    seedLicenceNo: 'AP-SEED-2026-991',
    seedLicenceValidUntil: '2028-12-31',
    pesticideLicenceNo: 'AP-PEST-2026-552',
    pesticideLicenceValidUntil: '2028-12-31',
  });

  const regRes = await dispatch('POST', '/api/agri-seller/register', {
    token: loginRes.data.token,
    rawBody: mp.buffer,
    headers: { 'content-type': mp.contentType },
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.user.role, 'AGRI_SELLER');
  assert.equal(regRes.data.sellerProfile.approval_status, 'PENDING');
  assert.equal(regRes.data.sellerLicences.length, 2);

  newSellerToken = regRes.data.token;
  newSellerId = regRes.data.sellerProfile.seller_id;

  // Unapproved seller cannot upload products yet
  const blockedProd = await dispatch('POST', '/api/agri-seller/products', {
    token: newSellerToken,
    jsonBody: {
      categoryCode: 'SEEDS',
      productNameEn: 'Blocked Unapproved Seed',
      brand: 'Mahyco',
      manufacturer: 'Mahyco',
      packSize: '1 KG',
      sellingPrice: 500,
      availableStock: 20,
    },
  });
  assert.equal(blockedProd.status, 403);

  // Admin verifies licences & approves seller
  for (const lic of regRes.data.sellerLicences) {
    const lVer = await dispatch('PATCH', `/api/agri-seller/admin/licences/${lic.licence_id}/verify`, {
      token: adminToken,
      jsonBody: { verificationStatus: 'VERIFIED' },
    });
    assert.equal(lVer.status, 200);
  }
  const sApp = await dispatch('PATCH', `/api/agri-seller/admin/sellers/${newSellerId}/approval`, {
    token: adminToken,
    jsonBody: { approvalStatus: 'APPROVED', approvalRemarks: 'Licences verified' },
  });
  assert.equal(sApp.status, 200);
});

test('2. Product Upload Regulatory Validation, Stock Constraints & Admin Product Approval', async () => {
  // Attempt Pesticide without required Active Ingredient / Target Crop / Approved Label Info -> 400
  const invalidPest = await dispatch('POST', '/api/agri-seller/products', {
    token: newSellerToken,
    jsonBody: {
      categoryCode: 'PESTICIDES',
      productNameEn: 'Generic Bug Killer',
      brand: 'TestBrand',
      manufacturer: 'TestMfg',
      packSize: '500 ml',
      sellingPrice: 380,
      availableStock: 10,
    },
  });
  assert.equal(invalidPest.status, 400);

  // Valid Seed product upload with batch & expiry
  const seedRes = await dispatch('POST', '/api/agri-seller/products', {
    token: newSellerToken,
    jsonBody: {
      categoryCode: 'SEEDS',
      productNameEn: 'BPT 5204 Sona Masoori Certified Seed',
      cropName: 'Paddy',
      varietyName: 'BPT 5204',
      brand: 'Nuziveedu',
      manufacturer: 'Nuziveedu Seeds',
      seedClass: 'Certified',
      germinationPct: 88,
      purityPct: 99,
      packSize: '25 KG Bag',
      sellingPrice: 1250,
      availableStock: 15,
      batchNumber: 'NVZ-BPT-01',
      mfgDate: '2026-02-01',
      expiryDate: '2027-08-01',
    },
  });
  assert.equal(seedRes.status, 201);
  assert.equal(seedRes.data.approvalStatus, 'APPROVED');
  const listingId = seedRes.data.listingId;

  // Prevent negative stock adjustment
  const negRes = await dispatch('POST', '/api/agri-seller/inventory', {
    token: newSellerToken,
    jsonBody: {
      listingId,
      movementType: 'ADJUSTMENT',
      qtyDelta: -25,
      notes: 'Invalid negative stock test',
    },
  });
  assert.equal(negRes.status, 400);

  // Add stock cleanly
  const addRes = await dispatch('POST', '/api/agri-seller/inventory', {
    token: newSellerToken,
    jsonBody: {
      listingId,
      movementType: 'ADD_STOCK',
      qtyDelta: 10,
      batchNumber: 'NVZ-BPT-02',
      expiryDate: '2027-10-01',
    },
  });
  assert.equal(addRes.status, 200);
  assert.equal(addRes.data.availableStock, 25);

  // Admin approves listing
  const pApp = await dispatch('PATCH', `/api/agri-seller/admin/products/${listingId}/approval`, {
    token: adminToken,
    jsonBody: { approvalStatus: 'APPROVED' },
  });
  assert.equal(pApp.status, 200);
});

test('3. Farmer Store Discovery, Enquiry Flow, Order Conversion & Stock Deduction', async () => {
  const storeRes = await dispatch('GET', '/api/agri-store/products?category=SEEDS&search=BPT&sort=price_asc', {
    token: farmerToken,
  });
  assert.equal(storeRes.status, 200);
  const bptProd = storeRes.data.products.find((p) => p.product_name_en.includes('BPT 5204'));
  assert.ok(bptProd);

  // Farmer sends enquiry for 5 bags
  const enqRes = await dispatch('POST', '/api/agri-store/enquiries', {
    token: farmerToken,
    jsonBody: {
      listingId: bptProd.listing_id,
      requiredQuantity: 5,
      expectedPrice: 1200,
      messageText: 'Can I pick up 5 bags tomorrow morning?',
    },
  });
  assert.equal(enqRes.status, 201);
  const enquiryId = enqRes.data.enquiryId;

  // Seller responds and converts enquiry to order (atomic stock deduction 25 -> 20)
  const convRes = await dispatch('PUT', `/api/agri-seller/enquiries/${enquiryId}`, {
    token: newSellerToken,
    jsonBody: {
      status: 'Converted',
      sellerResponsePrice: 1200,
      sellerResponseNote: 'Confirmed 5 bags at Rs. 1200/bag.',
      availabilityConfirmed: true,
      convertToOrder: true,
    },
  });
  assert.equal(convRes.status, 200);
  assert.ok(convRes.data.orderId);

  const dash = await dispatch('GET', '/api/agri-seller/dashboard', { token: newSellerToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.stats.ordersReceived, 1);
  assert.equal(dash.data.stats.totalRevenue, 6000);

  const inv = await dispatch('GET', '/api/agri-seller/inventory', { token: newSellerToken });
  const updatedProd = inv.data.products.find((p) => p.listing_id === bptProd.listing_id);
  assert.equal(updatedProd.available_stock, 20);
});
