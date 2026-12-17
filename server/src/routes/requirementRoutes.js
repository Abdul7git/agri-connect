const express = require('express');
const { z } = require('zod');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const requirementController = require('../controllers/requirementController');

const router = express.Router();

const createRequirementSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  productId: z.coerce.number().int().positive(),
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  requiredQuantity: z.coerce.number().positive(),
  unitId: z.coerce.number().int().positive(),
  minPrice: z.coerce.number().min(0).optional().nullable(),
  maxPrice: z.coerce.number().positive(),
  priceUnitId: z.coerce.number().int().positive(),
  preferredGradeId: z.coerce.number().int().positive().optional().nullable(),
  requiredByDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deliveryDistrictId: z.coerce.number().int().positive(),
  deliveryLocationText: z.string().min(2).max(255),
  deliveryLat: z.coerce.number().min(-90).max(90).optional().nullable(),
  deliveryLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  maxDistanceKm: z.coerce.number().int().min(10).max(500).optional().default(100),
  notes: z.string().max(1000).optional().nullable(),
});

router.get('/', authenticate, requirementController.listRequirements);
router.post('/', authenticate, requireRole('BUYER'), validateBody(createRequirementSchema), requirementController.createRequirement);
router.put('/:id', authenticate, requireRole('BUYER', 'ADMIN'), requirementController.updateRequirement);
router.get('/:id/matches', authenticate, requirementController.getMatches);

module.exports = router;
