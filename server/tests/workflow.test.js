const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { PassThrough } = require('node:stream');

const testDbPath = path.resolve(__dirname, `../database/test_agriconnect_${process.pid}_${Date.now()}.sqlite`);

process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = testDbPath;
process.env.OTP_DEV_ECHO = 'true';
process.env.JWT_SECRET = 'test-secret-agriconnect';

const db = require('../src/config/db');
const app = require('../src/app');
const { seedDevelopmentData } = require('../database/seed_dev');

/**
 * Dispatches an HTTP request directly through Express without binding a TCP socket,
 * allowing full end-to-end API testing inside restricted sandboxes.
 */
function api(method, endpoint, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const reqStream = new PassThrough();
    reqStream.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(reqStream);
    req.method = method.toUpperCase();
    req.url = endpoint;
    req.headers = {
      host: 'localhost',
      'content-type': 'application/json',
    };
    if (token) req.headers.authorization = `Bearer ${token}`;

    const payload = body ? JSON.stringify(body) : null;
    if (payload) {
      req.headers['content-length'] = Buffer.byteLength(payload);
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
      const bodyStart = raw.indexOf('\r\n\r\n');
      const jsonText = bodyStart >= 0 ? raw.slice(bodyStart + 4) : raw;
      try {
        resolve({ status: res.statusCode, data: jsonText ? JSON.parse(jsonText) : {} });
      } catch (err) {
        reject(new Error(`Invalid JSON response (${res.statusCode}): ${jsonText}`));
      }
    });

    app(req, res);
    if (payload) {
      req.push(payload);
    }
    req.push(null);
  });
}

test.before(async () => {
  await seedDevelopmentData();
});

test.after(async () => {
  await db.closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      if (fs.existsSync(testDbPath + suffix)) fs.unlinkSync(testDbPath + suffix);
    } catch {
      // ignore Windows file lock during cleanup
    }
  }
});

test('1. Health & Master Bootstrap (Guntur, Krishna, Bapatla + Crops)', async () => {
  const health = await api('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.dbOk, true);

  const master = await api('GET', '/api/master/bootstrap');
  assert.equal(master.status, 200);
  assert.equal(master.data.districts.length, 3);
  assert.ok(master.data.mandals.length >= 15);
  assert.ok(master.data.villages.length >= 18);
  assert.ok(master.data.categories.length >= 6);
  assert.ok(master.data.products.length >= 12);
  assert.ok(master.data.units.length >= 4);
  assert.equal(master.data.grades.length, 4);
});

test('2. Farmer OTP Registration, Draft Save, Publish & Bidirectional Matching', async () => {
  const otpReq = await api('POST', '/api/auth/request-otp', {
    body: { mobileNumber: '9876543210', purpose: 'REGISTER' },
  });
  assert.equal(otpReq.status, 200);
  assert.ok(otpReq.data.devOtp);

  const badVerify = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9876543210', otp: '000000', role: 'FARMER' },
  });
  assert.equal(badVerify.status, 400);

  const verify = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9876543210', otp: otpReq.data.devOtp, role: 'FARMER', preferredLanguage: 'te' },
  });
  assert.equal(verify.status, 200);
  assert.ok(verify.data.token);
  assert.equal(verify.data.needsProfileCompletion, true);
  const farmerToken = verify.data.token;

  const master = await api('GET', '/api/master/bootstrap');
  const guntur = master.data.districts.find((d) => d.district_code === 'GNT');
  const mandal = master.data.mandals.find((m) => m.district_id === guntur.district_id);
  const village = master.data.villages.find((v) => v.mandal_id === mandal.mandal_id);
  const chilli = master.data.products.find((p) => p.product_code === 'RED_CHILLI');
  const variety = master.data.varieties.find((v) => v.product_id === chilli.product_id);
  const qtl = master.data.units.find((u) => u.unit_code === 'QUINTAL');
  const gradeA = master.data.grades.find((g) => g.grade_code === 'GRADE_A');

  const regRes = await api('POST', '/api/auth/register-farmer', {
    token: farmerToken,
    body: {
      fullName: 'నరసింహారావు (Narasimha Rao)',
      farmerCategory: 'INDIVIDUAL',
      districtId: guntur.district_id,
      mandalId: mandal.mandal_id,
      villageId: village.village_id,
      totalLandAcres: 5,
      preferredLanguage: 'te',
      consent: { sharePhoneWithBuyers: true, shareWhatsappWithBuyers: true, shareExactFarmGps: true },
    },
  });
  assert.equal(regRes.status, 200);
  assert.ok(regRes.data.farmerProfile.farmer_id);

  const draftRes = await api('POST', '/api/listings', {
    token: farmerToken,
    body: {
      categoryId: chilli.category_id,
      productId: chilli.product_id,
      varietyId: variety.variety_id,
      totalQuantity: 35,
      unitId: qtl.unit_id,
      expectedPrice: 18000,
      priceUnitId: qtl.unit_id,
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      gradeId: gradeA.grade_id,
      listingStatus: 'DRAFT',
    },
  });
  assert.equal(draftRes.status, 201);
  const listingId = draftRes.data.listingId;

  const pubRes = await api('PUT', `/api/listings/${listingId}`, {
    token: farmerToken,
    body: { listingStatus: 'ACTIVE', remarks: 'Published after drying' },
  });
  assert.equal(pubRes.status, 200);

  const matchRes = await api('GET', `/api/listings/${listingId}/matches`, { token: farmerToken });
  assert.equal(matchRes.status, 200);
  assert.ok(matchRes.data.matches.length >= 1);

  const partialRes = await api('PUT', `/api/listings/${listingId}`, {
    token: farmerToken,
    body: { availableQuantity: 20, listingStatus: 'PARTIALLY_SOLD', remarks: '15 quintals sold locally' },
  });
  assert.equal(partialRes.status, 200);

  const detailRes = await api('GET', `/api/listings/${listingId}`, { token: farmerToken });
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.data.listing.available_quantity, 20);
  assert.ok(detailRes.data.listing.history.length >= 3);

  // Farmer can also add a custom "Other Crop"
  const vegCat = master.data.categories.find((c) => c.category_code === 'VEGETABLES');
  const otherCropRes = await api('POST', '/api/listings', {
    token: farmerToken,
    body: {
      categoryId: vegCat.category_id,
      customProductName: 'క్యాబేజీ (Cabbage)',
      customVarietyText: 'Green Express',
      totalQuantity: 10,
      unitId: qtl.unit_id,
      expectedPrice: 1200,
      priceUnitId: qtl.unit_id,
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      gradeId: gradeA.grade_id,
      listingStatus: 'ACTIVE',
    },
  });
  assert.equal(otherCropRes.status, 201);
});

test('3. Buyer Search, Requirement Matching, Enquiry & Consent-based Contact', async () => {
  const otpReq = await api('POST', '/api/auth/request-otp', {
    body: { mobileNumber: '9912011111', purpose: 'LOGIN' },
  });
  const login = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9912011111', otp: otpReq.data.devOtp },
  });
  assert.equal(login.status, 200);
  const buyerToken = login.data.token;

  const search = await api('GET', '/api/listings?lat=16.3067&lng=80.4365&distanceKm=100&sort=distance', {
    token: buyerToken,
  });
  assert.equal(search.status, 200);
  assert.ok(search.data.listings.length >= 3);
  const firstListing = search.data.listings[0];

  const favRes = await api('POST', '/api/buyers/favourites', {
    token: buyerToken,
    body: { listingId: firstListing.listing_id },
  });
  assert.equal(favRes.status, 200);

  const enqRes = await api('POST', '/api/enquiries', {
    token: buyerToken,
    body: {
      listingId: firstListing.listing_id,
      requestedQuantity: 10,
      unitId: firstListing.unit_id,
      offeredPrice: firstListing.expected_price,
      messageText: 'Can pick up tomorrow morning.',
      preferredContactMode: 'WHATSAPP',
    },
  });
  assert.equal(enqRes.status, 201);

  const contactRes = await api('POST', '/api/buyers/contact-log', {
    token: buyerToken,
    body: {
      farmerId: firstListing.farmer_id,
      listingId: firstListing.listing_id,
      channel: 'WHATSAPP',
    },
  });
  assert.equal(contactRes.status, 200);
  assert.ok(contactRes.data.whatsappUrl.startsWith('https://wa.me/91'));

  // Buyer posts requirement and matches farmer listings
  const master = await api('GET', '/api/master/bootstrap');
  const paddy = master.data.products.find((p) => p.product_code === 'PADDY');
  const bagUnit = master.data.units.find((u) => u.unit_code === 'BAG');
  const qtlUnit = master.data.units.find((u) => u.unit_code === 'QUINTAL');
  const krishna = master.data.districts.find((d) => d.district_code === 'KRS');

  const reqPost = await api('POST', '/api/requirements', {
    token: buyerToken,
    body: {
      categoryId: paddy.category_id,
      productId: paddy.product_id,
      requiredQuantity: 100,
      unitId: bagUnit.unit_id,
      minPrice: 2000,
      maxPrice: 2600,
      priceUnitId: qtlUnit.unit_id,
      requiredByDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      deliveryDistrictId: krishna.district_id,
      deliveryLocationText: 'Gudivada Rice Mill',
      maxDistanceKm: 100,
    },
  });
  assert.equal(reqPost.status, 201);
  assert.ok(reqPost.data.matchesCount >= 1);
});

test('4. Admin RBAC, Analytics & Verification Workflow', async () => {
  const fOtp = await api('POST', '/api/auth/request-otp', { body: { mobileNumber: '9848011111' } });
  const fLogin = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9848011111', otp: fOtp.data.devOtp },
  });
  const forbidden = await api('GET', '/api/admin/analytics', { token: fLogin.data.token });
  assert.equal(forbidden.status, 403);

  const adminLogin = await api('POST', '/api/auth/login-password', {
    body: { mobileNumber: '9000000001', password: 'AgriDemo@123' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const analytics = await api('GET', '/api/admin/analytics', { token: adminToken });
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.kpis.totalFarmers >= 4);
  assert.ok(analytics.data.kpis.totalBuyers >= 3);
  assert.equal(analytics.data.districtRegistrations.length, 3);

  const verifs = await api('GET', '/api/admin/verifications?status=PENDING', { token: adminToken });
  assert.equal(verifs.status, 200);
  if (verifs.data.verifications.length > 0) {
    const vId = verifs.data.verifications[0].verification_id;
    const approve = await api('PATCH', `/api/admin/verifications/${vId}`, {
      token: adminToken,
      body: { verificationStatus: 'VERIFIED', reviewerNotes: 'Verified by Guntur FC' },
    });
    assert.equal(approve.status, 200);
  }
});

test('5. Buffalo & Cow Livestock Validation (Breed, Milking/Pregnant & Calving No.)', async () => {
  const fOtp = await api('POST', '/api/auth/request-otp', { body: { mobileNumber: '9848011111' } });
  const fLogin = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9848011111', otp: fOtp.data.devOtp },
  });
  const farmerToken = fLogin.data.token;

  const master = await api('GET', '/api/master/bootstrap');
  const livestockCat = master.data.categories.find((c) => c.category_code === 'LIVESTOCK');
  const buffalo = master.data.products.find((p) => p.product_code === 'BUFFALO');
  const murrah = master.data.varieties.find((v) => v.variety_code === 'BUF_MURRAH');
  const headUnit = master.data.units.find((u) => u.unit_code === 'HEAD');
  const gradeA = master.data.grades[0];
  assert.ok(livestockCat && buffalo && murrah && headUnit);

  // Missing dairy cattle details must fail with 400
  const invalidRes = await api('POST', '/api/listings', {
    token: farmerToken,
    body: {
      categoryId: livestockCat.category_id,
      productId: buffalo.product_id,
      totalQuantity: 1,
      unitId: headUnit.unit_id,
      expectedPrice: 90000,
      priceUnitId: headUnit.unit_id,
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: '2026-12-07',
      gradeId: gradeA.grade_id,
      listingStatus: 'ACTIVE',
    },
  });
  assert.equal(invalidRes.status, 400);

  // Valid Buffalo with Breed, Milking Capacity, Pregnancy Months & Calving Number succeeds
  const validRes = await api('POST', '/api/listings', {
    token: farmerToken,
    body: {
      categoryId: livestockCat.category_id,
      productId: buffalo.product_id,
      varietyId: murrah.variety_id,
      milkCapacityLiters: 14,
      pregnancyMonths: 5,
      calvingNumber: 3,
      totalQuantity: 1,
      unitId: headUnit.unit_id,
      expectedPrice: 95000,
      priceUnitId: headUnit.unit_id,
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: '2026-12-07',
      gradeId: gradeA.grade_id,
      listingStatus: 'ACTIVE',
    },
  });
  assert.equal(validRes.status, 201);

  const detail = await api('GET', `/api/listings/${validRes.data.listingId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.listing.variety_name_en, 'Murrah Buffalo');
  assert.equal(Number(detail.data.listing.milk_capacity_liters), 14);
  assert.equal(Number(detail.data.listing.pregnancy_months), 5);
  assert.equal(Number(detail.data.listing.calving_number), 3);
});

test('6. Multiple Livestock Batch Creation & Independent Per-Listing Management', async () => {
  const fOtp = await api('POST', '/api/auth/request-otp', { body: { mobileNumber: '9848011111' } });
  const fLogin = await api('POST', '/api/auth/verify-otp', {
    body: { mobileNumber: '9848011111', otp: fOtp.data.devOtp },
  });
  const farmerToken = fLogin.data.token;

  const master = await api('GET', '/api/master/bootstrap');
  const livestockCat = master.data.categories.find((c) => c.category_code === 'LIVESTOCK');
  const buffalo = master.data.products.find((p) => p.product_code === 'BUFFALO');
  const poultry = master.data.products.find((p) => p.product_code === 'POULTRY');
  const murrah = master.data.varieties.find((v) => v.variety_code === 'BUF_MURRAH');
  const aseel = master.data.varieties.find((v) => v.variety_code === 'POULTRY_ASEEL');
  const cock = master.data.varieties.find((v) => v.variety_code === 'POULTRY_COCK');
  const headUnit = master.data.units.find((u) => u.unit_code === 'HEAD');
  const birdUnit = master.data.units.find((u) => u.unit_code === 'BIRD');
  const gradeA = master.data.grades[0];
  assert.ok(livestockCat && buffalo && poultry && murrah && aseel && cock && headUnit && birdUnit);

  // Batch publish 2 individual Buffaloes at different prices + 2 distinct Cock breed groups
  const batchRes = await api('POST', '/api/listings/batch', {
    token: farmerToken,
    body: {
      categoryId: livestockCat.category_id,
      harvestStatus: 'READY_FOR_HARVEST',
      expectedHarvestDate: '2026-12-08',
      gradeId: gradeA.grade_id,
      listingStatus: 'ACTIVE',
      items: [
        {
          productId: buffalo.product_id,
          varietyId: murrah.variety_id,
          milkCapacityLiters: 15,
          calvingNumber: 2,
          purposeOfSale: 'MILK_PRODUCTION',
          animalAge: 4,
          animalAgeUnit: 'YEARS',
          animalGender: 'FEMALE',
          priceNegotiable: true,
          vaccinationStatus: 'FMD Vaccinated, Dewormed',
          totalQuantity: 1,
          unitId: headUnit.unit_id,
          expectedPrice: 98000,
          priceUnitId: headUnit.unit_id,
          imageUrls: ['/crops/prod-buffalo.svg'],
          descriptionText: 'Buffalo #1 High milk yield',
        },
        {
          productId: buffalo.product_id,
          varietyId: murrah.variety_id,
          milkCapacityLiters: 11,
          calvingNumber: 1,
          totalQuantity: 1,
          unitId: headUnit.unit_id,
          expectedPrice: 81000,
          priceUnitId: headUnit.unit_id,
          imageUrls: ['/crops/cat-livestock.svg'],
          descriptionText: 'Buffalo #2 First lactation',
        },
        {
          productId: poultry.product_id,
          varietyId: aseel.variety_id,
          totalQuantity: 4,
          unitId: birdUnit.unit_id,
          expectedPrice: 2400,
          priceUnitId: birdUnit.unit_id,
          descriptionText: '4 Aseel cocks',
        },
        {
          productId: poultry.product_id,
          varietyId: cock.variety_id,
          totalQuantity: 6,
          unitId: birdUnit.unit_id,
          expectedPrice: 1350,
          priceUnitId: birdUnit.unit_id,
          descriptionText: '6 Country cocks',
        },
      ],
    },
  });

  assert.equal(batchRes.status, 201);
  assert.equal(batchRes.data.createdCount, 4);
  assert.equal(batchRes.data.listingIds.length, 4);

  const [buf1Id, buf2Id, aseelId] = batchRes.data.listingIds;

  // Edit Buffalo #1 independently — verify Buffalo #2 price remains untouched
  const editRes = await api('PUT', `/api/listings/${buf1Id}`, {
    token: farmerToken,
    body: {
      expectedPrice: 102000,
      milkCapacityLiters: 16,
      imageUrls: ['/uploads/crops/custom-buf1.jpg'],
    },
  });
  assert.equal(editRes.status, 200);

  const b1 = await api('GET', `/api/listings/${buf1Id}`);
  const b2 = await api('GET', `/api/listings/${buf2Id}`);
  const a1 = await api('GET', `/api/listings/${aseelId}`);
  assert.equal(Number(b1.data.listing.expected_price), 102000);
  assert.equal(Number(b1.data.listing.milk_capacity_liters), 16);
  assert.equal(b1.data.listing.purpose_of_sale, 'MILK_PRODUCTION');
  assert.equal(Number(b1.data.listing.animal_age), 4);
  assert.equal(b1.data.listing.animal_gender, 'FEMALE');
  assert.equal(Number(b1.data.listing.price_negotiable), 1);
  assert.equal(b1.data.listing.vaccination_status, 'FMD Vaccinated, Dewormed');
  assert.equal(b1.data.listing.primary_image_url, '/uploads/crops/custom-buf1.jpg');
  assert.equal(Number(b2.data.listing.expected_price), 81000);
  assert.equal(a1.data.listing.variety_name_en, 'Aseel Cock / Fighting Rooster');
  assert.equal(Number(a1.data.listing.available_quantity), 4);
});
