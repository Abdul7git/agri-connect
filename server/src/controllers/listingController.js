const ListingModel = require('../models/ListingModel');
const FarmerModel = require('../models/FarmerModel');
const { haversineDistanceKm } = require('../utils/geo');
const { getMsg } = require('../utils/i18n');
const { logListingHistory } = require('../services/auditService');
const { findMatchingRequirementsForListing } = require('../services/matchingService');

async function searchListings(req, res, next) {
  try {
    const { lat, lng, distanceKm, sort = 'newest', page = 1, limit = 20 } = req.query;
    const rows = await ListingModel.searchActive(req.query);

    const refLat = lat ? Number(lat) : null;
    const refLng = lng ? Number(lng) : null;
    const maxDist = distanceKm ? Number(distanceKm) : null;

    let enriched = rows.map((row) => {
      const dist = refLat !== null && refLng !== null ? haversineDistanceKm(refLat, refLng, row.latitude, row.longitude) : null;
      return {
        ...row,
        primary_image_url: row.primary_image_url || row.default_product_image,
        distance_km: dist,
      };
    });

    if (maxDist !== null && refLat !== null && refLng !== null) {
      enriched = enriched.filter((r) => r.distance_km === null || r.distance_km <= maxDist);
    }

    if (sort === 'distance' && refLat !== null) {
      enriched.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
    } else if (sort === 'price_asc') {
      enriched.sort((a, b) => Number(a.expected_price) - Number(b.expected_price));
    } else if (sort === 'price_desc') {
      enriched.sort((a, b) => Number(b.expected_price) - Number(a.expected_price));
    } else if (sort === 'harvest_date') {
      enriched.sort((a, b) => new Date(a.expected_harvest_date) - new Date(b.expected_harvest_date));
    }

    const total = enriched.length;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;
    const items = enriched.slice(offset, offset + limitNum);

    res.json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      listings: items,
    });
  } catch (err) {
    next(err);
  }
}

async function listMyListings(req, res, next) {
  try {
    if (!req.user.farmer_id) {
      return res.json({ success: true, listings: [] });
    }
    const listings = await ListingModel.findByFarmer(req.user.farmer_id, req.query);
    res.json({ success: true, listings });
  } catch (err) {
    next(err);
  }
}

function uploadImages(req, res, next) {
  try {
    const files = (req.files || []).map((f) => ({
      url: `/uploads/crops/${f.filename}`,
      sizeBytes: f.size,
    }));
    res.json({ success: true, files });
  } catch (err) {
    next(err);
  }
}

function uploadVideo(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: true, message: 'No video file uploaded.' });
    }
    res.json({ success: true, url: `/uploads/crops/${req.file.filename}`, sizeBytes: req.file.size });
  } catch (err) {
    next(err);
  }
}

async function getListingDetail(req, res, next) {
  try {
    const listingId = req.params.id;
    const listing = await ListingModel.findDetailedById(listingId);
    if (!listing) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }

    if (!req.user || req.user.user_id !== listing.farmer_user_id) {
      await ListingModel.incrementViews(listingId);
    }

    const { media, consent, mobileNumber, whatsappNumber, isSaved } = await ListingModel.getListingMediaAndContact(
      listingId,
      listing.farmer_id,
      listing.farmer_user_id,
      req.user?.buyer_id
    );

    const isOwnerOrAdmin =
      req.user &&
      (req.user.user_id === listing.farmer_user_id || ['ADMIN', 'FIELD_COORDINATOR'].includes(req.user.role));

    const canSeeContact = Boolean(req.user && (isOwnerOrAdmin || consent.share_phone_with_buyers));
    const canSeeWhatsapp = Boolean(req.user && (isOwnerOrAdmin || consent.share_whatsapp_with_buyers));

    const history = isOwnerOrAdmin ? await ListingModel.getHistory(listingId) : [];

    res.json({
      success: true,
      listing: {
        ...listing,
        primary_image_url: listing.primary_image_url || listing.default_product_image,
        media: media.length > 0 ? media : [{ file_url: listing.default_product_image, is_primary: 1 }],
        contactVisibility: {
          phoneAllowed: Boolean(consent.share_phone_with_buyers),
          whatsappAllowed: Boolean(consent.share_whatsapp_with_buyers),
          phoneMasked: mobileNumber ? `${mobileNumber.slice(0, 2)}XXXXXX${mobileNumber.slice(-2)}` : null,
          phoneNumber: canSeeContact ? mobileNumber : null,
          whatsappNumber: canSeeWhatsapp ? whatsappNumber : null,
        },
        isSaved,
        history,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createBatchListings(req, res, next) {
  try {
    if (!req.user.farmer_id) {
      return res.status(400).json({
        error: true,
        en: 'Please complete your farmer profile first.',
        te: 'దయచేసి ముందుగా మీ రైతు ప్రొఫైల్‌ను పూర్తి చేయండి.',
        hi: 'कृपया पहले अपनी किसान प्रोफ़ाइल पूरी करें।',
        message: 'Farmer profile incomplete.',
      });
    }

    const body = req.validatedBody;
    const farmer = await FarmerModel.findByFarmerId(req.user.farmer_id);
    const created = await ListingModel.createBatch(farmer, body);

    let totalMatches = 0;
    for (const r of created) {
      await logListingHistory({
        listingId: r.listingId,
        changedByUserId: req.user.user_id,
        changeType: body.listingStatus === 'DRAFT' ? 'DRAFT_CREATED' : 'PUBLISHED',
        newValues: { totalQuantity: r.totalQuantity, expectedPrice: r.expectedPrice, listingStatus: body.listingStatus },
      });
      if (body.listingStatus === 'ACTIVE') {
        const matched = await findMatchingRequirementsForListing(r.listingId, { notifyBuyers: true });
        totalMatches += matched.length;
      }
    }

    res.status(201).json({
      success: true,
      createdCount: created.length,
      listingIds: created.map((c) => c.listingId),
      matchedBuyersCount: totalMatches,
      en: `${created.length} independent livestock listings published successfully.`,
      te: `${created.length} వేర్వేరు పశుసంపద జాబితాలు విజయవంతంగా నమోదు చేయబడ్డాయి.`,
      hi: `${created.length} स्वतंत्र पशुधन सूचियाँ सफलतापूर्वक प्रकाशित हुईं।`,
    });
  } catch (err) {
    next(err);
  }
}

async function createListing(req, res, next) {
  try {
    if (!req.user.farmer_id) {
      return res.status(400).json({
        error: true,
        en: 'Please complete your farmer profile first.',
        te: 'దయచేసి ముందుగా మీ రైతు ప్రొఫైల్‌ను పూర్తి చేయండి.',
        hi: 'कृपया पहले अपनी किसान प्रोफ़ाइल पूरी करें।',
        message: 'Farmer profile incomplete.',
      });
    }

    const data = req.validatedBody;
    const farmer = await FarmerModel.findByFarmerId(req.user.farmer_id);
    const listingId = await ListingModel.createSingle(farmer, data);

    await logListingHistory({
      listingId,
      changedByUserId: req.user.user_id,
      changeType: data.listingStatus === 'DRAFT' ? 'DRAFT_CREATED' : 'PUBLISHED',
      newValues: { totalQuantity: data.totalQuantity, expectedPrice: data.expectedPrice, listingStatus: data.listingStatus },
    });

    let matchedRequirements = [];
    if (data.listingStatus === 'ACTIVE') {
      matchedRequirements = await findMatchingRequirementsForListing(listingId, { notifyBuyers: true });
    }

    const msgKey = data.listingStatus === 'DRAFT' ? 'LISTING_DRAFT_SAVED' : 'LISTING_CREATED';
    res.status(201).json({
      success: true,
      listingId,
      matchedBuyersCount: matchedRequirements.length,
      ...getMsg(msgKey, req.user.preferred_language || 'te'),
    });
  } catch (err) {
    next(err);
  }
}

async function updateListing(req, res, next) {
  try {
    const listingId = req.params.id;
    const existing = await ListingModel.findRawById(listingId);
    if (!existing) {
      return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    }
    if (req.user.role === 'FARMER' && existing.farmer_id !== req.user.farmer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    const data = req.validatedBody;
    const nextStatus = data.listingStatus ?? existing.listing_status;
    let nextAvailableQty = data.availableQuantity ?? existing.available_quantity;
    if (nextStatus === 'FULLY_SOLD') {
      nextAvailableQty = 0;
    }

    await ListingModel.updateListing(listingId, existing, data, nextStatus, nextAvailableQty);

    await logListingHistory({
      listingId: Number(listingId),
      changedByUserId: req.user.user_id,
      changeType: data.listingStatus && data.listingStatus !== existing.listing_status ? `STATUS_${nextStatus}` : 'UPDATED',
      previousValues: {
        availableQuantity: existing.available_quantity,
        expectedPrice: existing.expected_price,
        listingStatus: existing.listing_status,
        expectedHarvestDate: existing.expected_harvest_date,
      },
      newValues: {
        availableQuantity: nextAvailableQty,
        expectedPrice: data.expectedPrice ?? existing.expected_price,
        listingStatus: nextStatus,
        expectedHarvestDate: data.expectedHarvestDate ?? existing.expected_harvest_date,
      },
      remarks: data.remarks || null,
    });

    if (existing.listing_status === 'DRAFT' && nextStatus === 'ACTIVE') {
      await findMatchingRequirementsForListing(Number(listingId), { notifyBuyers: true });
    }

    res.json({
      success: true,
      en: 'Listing updated successfully.',
      te: 'పంట వివరాలు విజయవంతంగా నవీకరించబడ్డాయి.',
      hi: 'फसल सूची सफलतापूर्वक अपडेट हो गई।',
    });
  } catch (err) {
    next(err);
  }
}

async function getMatches(req, res, next) {
  try {
    const matches = await findMatchingRequirementsForListing(req.params.id, { notifyBuyers: false });
    res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  searchListings,
  listMyListings,
  uploadImages,
  uploadVideo,
  getListingDetail,
  createBatchListings,
  createListing,
  updateListing,
  getMatches,
};
