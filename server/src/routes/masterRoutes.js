const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Reference APMC / Mandi price benchmarks for Guntur, Krishna & Bapatla crops (INR)
const MANDI_BENCHMARKS = {
  RED_CHILLI: { min: 16500, max: 19800, avg: 18200, unitCode: 'QUINTAL', mandiEn: 'Guntur Mirchi Yard', mandiTe: 'గుంటూరు మిర్చి యార్డ్' },
  TURMERIC: { min: 12800, max: 15500, avg: 14100, unitCode: 'QUINTAL', mandiEn: 'Duggirala Market', mandiTe: 'దుగ్గిరాల మార్కెట్' },
  GINGER: { min: 7500, max: 9800, avg: 8600, unitCode: 'QUINTAL', mandiEn: 'Vijayawada Rythu Mandi', mandiTe: 'విజయవాడ రైతు మార్కెట్' },
  CORIANDER: { min: 7200, max: 9000, avg: 8100, unitCode: 'QUINTAL', mandiEn: 'Guntur Spice Yard', mandiTe: 'గుంటూరు మసాలా యార్డ్' },
  PADDY: { min: 2180, max: 2450, avg: 2320, unitCode: 'QUINTAL', mandiEn: 'Gudivada Rice Mandi', mandiTe: 'గుడివాడ ధాన్యం మార్కెట్' },
  MAIZE: { min: 2050, max: 2380, avg: 2220, unitCode: 'QUINTAL', mandiEn: 'Tenali Grain Yard', mandiTe: 'తెనాలి మార్కెట్' },
  BLACK_GRAM: { min: 7200, max: 8600, avg: 7900, unitCode: 'QUINTAL', mandiEn: 'Tenali Pulses Yard', mandiTe: 'తెనాలి పప్పుల మార్కెట్' },
  BENGAL_GRAM: { min: 5600, max: 6600, avg: 6100, unitCode: 'QUINTAL', mandiEn: 'Parchur Mandi', mandiTe: 'పర్చూరు మార్కెట్' },
  GREEN_GRAM: { min: 7400, max: 8700, avg: 8050, unitCode: 'QUINTAL', mandiEn: 'Krishna Delta Mandi', mandiTe: 'కృష్ణా మార్కెట్' },
  RED_GRAM: { min: 9200, max: 10800, avg: 10000, unitCode: 'QUINTAL', mandiEn: 'Guntur Yard', mandiTe: 'గుంటూరు మార్కెట్' },
  COTTON: { min: 6800, max: 7600, avg: 7200, unitCode: 'QUINTAL', mandiEn: 'Guntur Cotton Yard', mandiTe: 'గుంటూరు పత్తి యార్డ్' },
  GROUNDNUT: { min: 6100, max: 7200, avg: 6650, unitCode: 'QUINTAL', mandiEn: 'Addanki Yard', mandiTe: 'అద్దంకి మార్కెట్' },
  SUGARCANE: { min: 3100, max: 3550, avg: 3320, unitCode: 'TONNE', mandiEn: 'Vuyyuru Sugar Zone', mandiTe: 'ఉయ్యూరు చక్కెర కర్మాగారం' },
  TOMATO: { min: 18, max: 32, avg: 24, unitCode: 'KG', mandiEn: 'Vijayawada Veg Market', mandiTe: 'విజయవాడ కూరగాయల మార్కెట్' },
  OKRA: { min: 24, max: 38, avg: 30, unitCode: 'KG', mandiEn: 'Tenali Veg Mandi', mandiTe: 'తెనాలి కూరగాయల మార్కెట్' },
  BRINJAL: { min: 20, max: 35, avg: 27, unitCode: 'KG', mandiEn: 'Guntur Rythu Bazar', mandiTe: 'గుంటూరు రైతు బజార్' },
  ONION: { min: 2400, max: 3400, avg: 2900, unitCode: 'QUINTAL', mandiEn: 'Vijayawada Onion Yard', mandiTe: 'విజయవాడ ఉల్లి యార్డ్' },
  GREEN_CHILLI: { min: 30, max: 48, avg: 38, unitCode: 'KG', mandiEn: 'Guntur Veg Yard', mandiTe: 'గుంటూరు మార్కెట్' },
  BOTTLE_GOURD: { min: 14, max: 24, avg: 18, unitCode: 'KG', mandiEn: 'Local Rythu Bazar', mandiTe: 'స్థానిక రైతు బజార్' },
  RIDGE_GOURD: { min: 26, max: 40, avg: 32, unitCode: 'KG', mandiEn: 'Local Rythu Bazar', mandiTe: 'స్థానిక రైతు బజార్' },
  DRUMSTICK: { min: 35, max: 60, avg: 46, unitCode: 'KG', mandiEn: 'Guntur Veg Market', mandiTe: 'గుంటూరు మార్కెట్' },
  BANANA: { min: 18000, max: 26000, avg: 22000, unitCode: 'TONNE', mandiEn: 'Avanigadda Banana Yard', mandiTe: 'అవనిగడ్డ అరటి మార్కెట్' },
  MANGO: { min: 38000, max: 56000, avg: 46000, unitCode: 'TONNE', mandiEn: 'Nuzvid / Krishna Belt', mandiTe: 'నూజివీడు / కృష్ణా మార్కెట్' },
  PAPAYA: { min: 12000, max: 18000, avg: 15000, unitCode: 'TONNE', mandiEn: 'Bapatla Fruit Mandi', mandiTe: 'బాపట్ల పండ్ల మార్కెట్' },
  GUAVA: { min: 32, max: 50, avg: 40, unitCode: 'KG', mandiEn: 'Tenali Fruit Market', mandiTe: 'తెనాలి పండ్ల మార్కెట్' },
  COCONUT: { min: 22000, max: 29000, avg: 25500, unitCode: 'TONNE', mandiEn: 'Repalle Coastal Market', mandiTe: 'రేపల్లె మార్కెట్' },
  WATERMELON: { min: 10000, max: 16000, avg: 13000, unitCode: 'TONNE', mandiEn: 'Chirala Fruit Yard', mandiTe: 'చీరాల మార్కెట్' },
  DAIRY_COW: { min: 55000, max: 95000, avg: 75000, unitCode: 'HEAD', mandiEn: 'Guntur Cattle Shandy', mandiTe: 'గుంటూరు పశువుల సంత' },
  BUFFALO: { min: 70000, max: 115000, avg: 90000, unitCode: 'HEAD', mandiEn: 'Gudivada Buffalo Market', mandiTe: 'గుడివాడ పశువుల సంత' },
  GOAT: { min: 9000, max: 18000, avg: 12500, unitCode: 'HEAD', mandiEn: 'Tenali Goat Yard', mandiTe: 'తెనాలి మేకల సంత' },
  SHEEP: { min: 8000, max: 15000, avg: 11000, unitCode: 'HEAD', mandiEn: 'Nellore Sheep Market', mandiTe: 'గొర్రెల సంత' },
  POULTRY: { min: 350, max: 650, avg: 480, unitCode: 'BIRD', mandiEn: 'Local Poultry Market', mandiTe: 'కోళ్ల మార్కెట్' },
};

async function enrichProductsWithMarketPrices(products) {
  const [liveStats] = await db.query(`
    SELECT product_id,
           MIN(expected_price) AS live_min,
           ROUND(AVG(expected_price), 0) AS live_avg,
           MAX(expected_price) AS live_max,
           COUNT(*) AS sample_count
    FROM farmer_product_listing_t
    WHERE listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
    GROUP BY product_id
  `);
  const statsMap = new Map(liveStats.map((s) => [Number(s.product_id), s]));

  return products.map((p) => {
    const bench = MANDI_BENCHMARKS[p.product_code] || {
      min: 2000,
      max: 3500,
      avg: 2750,
      unitCode: 'QUINTAL',
      mandiEn: 'Regional APMC Mandi',
      mandiTe: 'ప్రాంతీయ మార్కెట్ ధర',
    };
    const live = statsMap.get(Number(p.product_id));
    return {
      ...p,
      market_price_min: bench.min,
      market_price_max: bench.max,
      market_price_avg: live?.live_avg ? Number(live.live_avg) : bench.avg,
      market_price_unit_code: bench.unitCode,
      mandi_name_en: bench.mandiEn,
      mandi_name_te: bench.mandiTe,
      live_listings_count: live ? Number(live.sample_count) : 0,
      live_min_price: live ? Number(live.live_min) : null,
      live_avg_price: live ? Number(live.live_avg) : null,
      live_max_price: live ? Number(live.live_max) : null,
    };
  });
}

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const [districts] = await db.query(`SELECT * FROM mst_district WHERE is_active = 1 ORDER BY district_name_en`);
    const [mandals] = await db.query(`SELECT * FROM mst_mandal WHERE is_active = 1 ORDER BY mandal_name_en`);
    const [villages] = await db.query(`SELECT * FROM mst_village WHERE is_active = 1 ORDER BY village_name_en`);
    const [categories] = await db.query(`SELECT * FROM mst_product_category WHERE is_active = 1 ORDER BY display_order`);
    const [rawProducts] = await db.query(`SELECT * FROM mst_products WHERE is_active = 1 ORDER BY product_name_en`);
    const [varieties] = await db.query(`SELECT * FROM mst_product_variety WHERE is_active = 1 ORDER BY variety_name_en`);
    const [units] = await db.query(`SELECT * FROM mst_quantity_unit WHERE is_active = 1 ORDER BY unit_id`);
    const [grades] = await db.query(`SELECT * FROM mst_quality_grade WHERE is_active = 1 ORDER BY grade_rank, grade_id`);

    const products = await enrichProductsWithMarketPrices(rawProducts);

    res.json({
      success: true,
      districts,
      mandals,
      villages,
      categories,
      products,
      varieties,
      units,
      grades,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/market-prices', async (req, res, next) => {
  try {
    const { productId } = req.query;
    const sql = productId
      ? `SELECT * FROM mst_products WHERE is_active = 1 AND product_id = ?`
      : `SELECT * FROM mst_products WHERE is_active = 1 ORDER BY product_name_en`;
    const [rawProducts] = await db.query(sql, productId ? [productId] : []);
    const prices = await enrichProductsWithMarketPrices(rawProducts);
    res.json({ success: true, prices });
  } catch (err) {
    next(err);
  }
});

router.get('/districts', async (_req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT * FROM mst_district WHERE is_active = 1 ORDER BY district_name_en`);
    res.json({ success: true, districts: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/mandals', async (req, res, next) => {
  try {
    const { districtId } = req.query;
    const sql = districtId
      ? `SELECT * FROM mst_mandal WHERE is_active = 1 AND district_id = ? ORDER BY mandal_name_en`
      : `SELECT * FROM mst_mandal WHERE is_active = 1 ORDER BY mandal_name_en`;
    const [rows] = await db.query(sql, districtId ? [districtId] : []);
    res.json({ success: true, mandals: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/villages', async (req, res, next) => {
  try {
    const { mandalId } = req.query;
    const sql = mandalId
      ? `SELECT * FROM mst_village WHERE is_active = 1 AND mandal_id = ? ORDER BY village_name_en`
      : `SELECT * FROM mst_village WHERE is_active = 1 ORDER BY village_name_en`;
    const [rows] = await db.query(sql, mandalId ? [mandalId] : []);
    res.json({ success: true, villages: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT * FROM mst_product_category WHERE is_active = 1 ORDER BY display_order`);
    res.json({ success: true, categories: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { categoryId, q } = req.query;
    let sql = `SELECT * FROM mst_products WHERE is_active = 1`;
    const params = [];
    if (categoryId) {
      sql += ` AND category_id = ?`;
      params.push(categoryId);
    }
    if (q) {
      sql += ` AND (LOWER(product_name_en) LIKE ? OR product_name_te LIKE ? OR LOWER(COALESCE(voice_keywords_te, '')) LIKE ?)`;
      const term = `%${String(q).toLowerCase()}%`;
      params.push(term, `%${q}%`, term);
    }
    sql += ` ORDER BY product_name_en`;
    const [rawRows] = await db.query(sql, params);
    const rows = await enrichProductsWithMarketPrices(rawRows);
    res.json({ success: true, products: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/varieties', async (req, res, next) => {
  try {
    const { productId } = req.query;
    const sql = productId
      ? `SELECT * FROM mst_product_variety WHERE is_active = 1 AND product_id = ? ORDER BY variety_name_en`
      : `SELECT * FROM mst_product_variety WHERE is_active = 1 ORDER BY variety_name_en`;
    const [rows] = await db.query(sql, productId ? [productId] : []);
    res.json({ success: true, varieties: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/units', async (_req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT * FROM mst_quantity_unit WHERE is_active = 1 ORDER BY unit_id`);
    res.json({ success: true, units: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/grades', async (_req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT * FROM mst_quality_grade WHERE is_active = 1 ORDER BY grade_rank`);
    res.json({ success: true, grades: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
