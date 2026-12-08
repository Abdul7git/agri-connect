const db = require('../config/db');
const { haversineDistanceKm } = require('../utils/geo');
const { createAndSendNotification } = require('./notificationService');

function computeNormalizedPricePerKg(price, kgMultiplier) {
  if (!price || !kgMultiplier || Number(kgMultiplier) <= 0) return null;
  return Number(price) / Number(kgMultiplier);
}

function evaluateMatchScore({ listing, requirement }) {
  // 1. Distance check
  const distanceKm = haversineDistanceKm(
    listing.latitude,
    listing.longitude,
    requirement.delivery_lat ?? requirement.district_lat,
    requirement.delivery_lng ?? requirement.district_lng
  );
  const maxDist = Number(requirement.max_distance_km || 100);
  if (distanceKm !== null && distanceKm > maxDist) {
    return null;
  }

  // 2. Price comparison (normalized per KG)
  const listingPricePerKg = computeNormalizedPricePerKg(listing.expected_price, listing.price_unit_kg);
  const reqMaxPricePerKg = computeNormalizedPricePerKg(requirement.max_price, requirement.req_price_unit_kg);
  const reqMinPricePerKg = requirement.min_price
    ? computeNormalizedPricePerKg(requirement.min_price, requirement.req_price_unit_kg)
    : 0;

  let priceScore = 0;
  if (listingPricePerKg !== null && reqMaxPricePerKg !== null) {
    // Allow up to 10% negotiation margin above max price for near-matches
    if (listingPricePerKg > reqMaxPricePerKg * 1.1) {
      return null;
    }
    priceScore = listingPricePerKg <= reqMaxPricePerKg ? 25 : 12;
    if (reqMinPricePerKg && listingPricePerKg >= reqMinPricePerKg && listingPricePerKg <= reqMaxPricePerKg) {
      priceScore = 28;
    }
  }

  // 3. Date comparison (expected harvest date should be on or before required_by_date + 3 days grace)
  const harvestMs = new Date(listing.expected_harvest_date).getTime();
  const reqByMs = new Date(requirement.required_by_date).getTime();
  const threeDaysMs = 3 * 86400000;
  if (!Number.isNaN(harvestMs) && !Number.isNaN(reqByMs) && harvestMs > reqByMs + threeDaysMs) {
    return null;
  }
  const dateScore = harvestMs <= reqByMs ? 20 : 10;

  // 4. Quantity comparison (normalized to KG)
  const availKg = Number(listing.available_quantity) * Number(listing.unit_kg || 1);
  const reqKg = Number(requirement.required_quantity) * Number(requirement.req_unit_kg || 1);
  const qtyRatio = reqKg > 0 ? Math.min(availKg / reqKg, 1) : 1;
  if (qtyRatio < 0.2) {
    // At least 20% of required volume
    return null;
  }
  const qtyScore = Math.round(qtyRatio * 20);

  // 5. Grade match
  let gradeScore = 10;
  if (requirement.preferred_grade_id) {
    if (Number(listing.grade_id) === Number(requirement.preferred_grade_id)) {
      gradeScore = 15;
    } else if (Number(listing.grade_rank) <= Number(requirement.req_grade_rank || 3)) {
      gradeScore = 12;
    } else {
      gradeScore = 4;
    }
  }

  // 6. Variety & Distance bonus
  const varietyScore =
    requirement.variety_id && Number(listing.variety_id) === Number(requirement.variety_id) ? 12 : 5;
  const distScore = distanceKm === null ? 5 : Math.max(0, Math.round(10 * (1 - distanceKm / (maxDist + 1))));

  const totalScore = Math.min(100, priceScore + dateScore + qtyScore + gradeScore + varietyScore + distScore);

  return {
    matchScore: totalScore,
    distanceKm,
    availableKg: Math.round(availKg),
    requiredKg: Math.round(reqKg),
    priceCompatible: listingPricePerKg !== null && reqMaxPricePerKg !== null ? listingPricePerKg <= reqMaxPricePerKg : true,
  };
}

async function findMatchingRequirementsForListing(listingId, { notifyBuyers = false } = {}) {
  const [lRows] = await db.query(
    `SELECT l.*,
            qu.kg_multiplier AS unit_kg,
            pu.kg_multiplier AS price_unit_kg,
            qg.grade_rank,
            p.product_name_en, p.product_name_te,
            d.district_name_en, d.district_name_te
     FROM farmer_product_listing_t l
     JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
     JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
     JOIN mst_quality_grade qg ON l.grade_id = qg.grade_id
     JOIN mst_products p ON l.product_id = p.product_id
     JOIN mst_district d ON l.district_id = d.district_id
     WHERE l.listing_id = ?`,
    [listingId]
  );

  if (lRows.length === 0) return [];
  const listing = lRows[0];
  if (!['ACTIVE', 'PARTIALLY_SOLD'].includes(listing.listing_status)) return [];

  const [reqs] = await db.query(
    `SELECT r.*,
            qu.kg_multiplier AS req_unit_kg,
            qu.unit_name_en AS req_unit_name_en,
            qu.unit_name_te AS req_unit_name_te,
            pu.kg_multiplier AS req_price_unit_kg,
            pu.unit_name_en AS price_unit_name_en,
            qg.grade_rank AS req_grade_rank,
            bp.user_id AS buyer_user_id,
            bp.business_name,
            bp.buyer_category,
            u.full_name AS buyer_name,
            u.mobile_number AS buyer_mobile,
            d.district_name_en,
            d.district_name_te,
            d.center_lat AS district_lat,
            d.center_lng AS district_lng
     FROM buyer_requirement_t r
     JOIN mst_quantity_unit qu ON r.unit_id = qu.unit_id
     JOIN mst_quantity_unit pu ON r.price_unit_id = pu.unit_id
     LEFT JOIN mst_quality_grade qg ON r.preferred_grade_id = qg.grade_id
     JOIN buyer_profile_t bp ON r.buyer_id = bp.buyer_id
     JOIN usr_user_mst u ON bp.user_id = u.user_id
     JOIN mst_district d ON r.delivery_district_id = d.district_id
     WHERE r.requirement_status = 'OPEN' AND r.product_id = ?`,
    [listing.product_id]
  );

  const matches = [];
  for (const req of reqs) {
    const evaluation = evaluateMatchScore({ listing, requirement: req });
    if (!evaluation) continue;
    matches.push({
      requirement_id: req.requirement_id,
      buyer_id: req.buyer_id,
      buyer_user_id: req.buyer_user_id,
      business_name: req.business_name,
      buyer_name: req.buyer_name,
      buyer_category: req.buyer_category,
      required_quantity: req.required_quantity,
      unit_name_en: req.req_unit_name_en,
      unit_name_te: req.req_unit_name_te,
      max_price: req.max_price,
      price_unit_name_en: req.price_unit_name_en,
      required_by_date: req.required_by_date,
      delivery_location_text: req.delivery_location_text,
      district_name_en: req.district_name_en,
      district_name_te: req.district_name_te,
      ...evaluation,
    });

    if (notifyBuyers) {
      await createAndSendNotification({
        userId: req.buyer_user_id,
        type: 'MATCH_FOUND',
        titleEn: `New ${listing.product_name_en} Match Found`,
        titleTe: `కొత్త ${listing.product_name_te} పంట అందుబాటులో ఉంది`,
        bodyEn: `A farmer in ${listing.district_name_en} listed ${listing.available_quantity} ${listing.product_name_en} matching your requirement.`,
        bodyTe: `${listing.district_name_te} జిల్లాలో మీ అవసరానికి సరిపోయే ${listing.product_name_te} పంట రైతు వద్ద ఉంది.`,
        referenceType: 'LISTING',
        referenceId: listing.listing_id,
      });
    }
  }

  return matches.sort((a, b) => b.matchScore - a.matchScore);
}

async function findMatchingListingsForRequirement(requirementId, { notifyFarmers = false } = {}) {
  const [rRows] = await db.query(
    `SELECT r.*,
            qu.kg_multiplier AS req_unit_kg,
            pu.kg_multiplier AS req_price_unit_kg,
            qg.grade_rank AS req_grade_rank,
            p.product_name_en, p.product_name_te,
            d.center_lat AS district_lat,
            d.center_lng AS district_lng
     FROM buyer_requirement_t r
     JOIN mst_quantity_unit qu ON r.unit_id = qu.unit_id
     JOIN mst_quantity_unit pu ON r.price_unit_id = pu.unit_id
     LEFT JOIN mst_quality_grade qg ON r.preferred_grade_id = qg.grade_id
     JOIN mst_products p ON r.product_id = p.product_id
     JOIN mst_district d ON r.delivery_district_id = d.district_id
     WHERE r.requirement_id = ?`,
    [requirementId]
  );

  if (rRows.length === 0) return [];
  const requirement = rRows[0];

  const [listings] = await db.query(
    `SELECT l.*,
            qu.kg_multiplier AS unit_kg,
            qu.unit_name_en, qu.unit_name_te,
            pu.kg_multiplier AS price_unit_kg,
            pu.unit_name_en AS price_unit_name_en,
            pu.unit_name_te AS price_unit_name_te,
            qg.grade_rank, qg.grade_name_en, qg.grade_name_te,
            p.product_name_en, p.product_name_te,
            pv.variety_name_en, pv.variety_name_te,
            fp.user_id AS farmer_user_id,
            u.full_name AS farmer_name,
            u.verification_status AS farmer_verification_status,
            d.district_name_en, d.district_name_te,
            m.mandal_name_en, m.mandal_name_te,
            v.village_name_en, v.village_name_te,
            (SELECT file_url FROM farmer_listing_media_t fm WHERE fm.listing_id = l.listing_id ORDER BY fm.is_primary DESC, fm.display_order ASC LIMIT 1) AS primary_image_url
     FROM farmer_product_listing_t l
     JOIN mst_quantity_unit qu ON l.unit_id = qu.unit_id
     JOIN mst_quantity_unit pu ON l.price_unit_id = pu.unit_id
     JOIN mst_quality_grade qg ON l.grade_id = qg.grade_id
     JOIN mst_products p ON l.product_id = p.product_id
     LEFT JOIN mst_product_variety pv ON l.variety_id = pv.variety_id
     JOIN farmer_profile_t fp ON l.farmer_id = fp.farmer_id
     JOIN usr_user_mst u ON fp.user_id = u.user_id
     JOIN mst_district d ON l.district_id = d.district_id
     JOIN mst_mandal m ON l.mandal_id = m.mandal_id
     JOIN mst_village v ON l.village_id = v.village_id
     WHERE l.listing_status IN ('ACTIVE', 'PARTIALLY_SOLD')
       AND l.available_quantity > 0
       AND l.product_id = ?`,
    [requirement.product_id]
  );

  const matches = [];
  const notifiedFarmers = new Set();

  for (const listing of listings) {
    const evaluation = evaluateMatchScore({ listing, requirement });
    if (!evaluation) continue;

    matches.push({
      listing_id: listing.listing_id,
      farmer_id: listing.farmer_id,
      farmer_user_id: listing.farmer_user_id,
      farmer_name: listing.farmer_name,
      farmer_verification_status: listing.farmer_verification_status,
      product_name_en: listing.product_name_en,
      product_name_te: listing.product_name_te,
      variety_name_en: listing.variety_name_en,
      variety_name_te: listing.variety_name_te,
      available_quantity: listing.available_quantity,
      unit_name_en: listing.unit_name_en,
      unit_name_te: listing.unit_name_te,
      expected_price: listing.expected_price,
      price_unit_name_en: listing.price_unit_name_en,
      price_unit_name_te: listing.price_unit_name_te,
      expected_harvest_date: listing.expected_harvest_date,
      harvest_status: listing.harvest_status,
      grade_name_en: listing.grade_name_en,
      grade_name_te: listing.grade_name_te,
      district_name_en: listing.district_name_en,
      district_name_te: listing.district_name_te,
      mandal_name_en: listing.mandal_name_en,
      village_name_en: listing.village_name_en,
      primary_image_url: listing.primary_image_url,
      ...evaluation,
    });

    if (notifyFarmers && !notifiedFarmers.has(listing.farmer_user_id)) {
      notifiedFarmers.add(listing.farmer_user_id);
      await createAndSendNotification({
        userId: listing.farmer_user_id,
        type: 'MATCH_FOUND',
        titleEn: `Buyer Looking for ${requirement.product_name_en}`,
        titleTe: `${requirement.product_name_te} కొనుగోలుదారు ఉన్నారు`,
        bodyEn: `A buyer needs ${requirement.required_quantity} units near ${requirement.delivery_location_text}. Check matching requirements!`,
        bodyTe: `${requirement.delivery_location_text} సమీపంలో ఒక కొనుగోలుదారుకు ${requirement.required_quantity} యూనిట్ల పంట అవసరం ఉంది.`,
        referenceType: 'REQUIREMENT',
        referenceId: requirement.requirement_id,
      });
    }
  }

  return matches.sort((a, b) => b.matchScore - a.matchScore);
}

module.exports = {
  evaluateMatchScore,
  findMatchingRequirementsForListing,
  findMatchingListingsForRequirement,
};
