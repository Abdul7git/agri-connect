const RequirementModel = require('../models/RequirementModel');
const MasterModel = require('../models/MasterModel');
const { getMsg } = require('../utils/i18n');
const { findMatchingListingsForRequirement } = require('../services/matchingService');

async function listRequirements(req, res, next) {
  try {
    const { mine, productId, districtId } = req.query;
    const mineBuyerId = mine === 'true' && req.user.buyer_id ? req.user.buyer_id : null;
    const requirements = await RequirementModel.list({ mineBuyerId, productId, districtId });
    res.json({ success: true, requirements });
  } catch (err) {
    next(err);
  }
}

async function createRequirement(req, res, next) {
  try {
    if (!req.user.buyer_id) {
      return res.status(400).json({ error: true, message: 'Please complete your buyer profile first.' });
    }
    const data = req.validatedBody;
    const district = await MasterModel.getDistrictCoords(data.deliveryDistrictId);
    const lat = data.deliveryLat ?? district?.center_lat ?? 16.3067;
    const lng = data.deliveryLng ?? district?.center_lng ?? 80.4365;

    const requirementId = await RequirementModel.create(req.user.buyer_id, data, lat, lng);
    const matches = await findMatchingListingsForRequirement(requirementId, { notifyFarmers: true });

    res.status(201).json({
      success: true,
      requirementId,
      matchesCount: matches.length,
      matches,
      ...getMsg('REQUIREMENT_POSTED', req.user.preferred_language || 'en'),
    });
  } catch (err) {
    next(err);
  }
}

async function updateRequirement(req, res, next) {
  try {
    const existing = await RequirementModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: true, ...getMsg('NOT_FOUND') });
    if (req.user.role === 'BUYER' && existing.buyer_id !== req.user.buyer_id) {
      return res.status(403).json({ error: true, ...getMsg('FORBIDDEN') });
    }

    await RequirementModel.update(req.params.id, existing, req.body);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function getMatches(req, res, next) {
  try {
    const matches = await findMatchingListingsForRequirement(req.params.id, { notifyFarmers: false });
    res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listRequirements,
  createRequirement,
  updateRequirement,
  getMatches,
};
