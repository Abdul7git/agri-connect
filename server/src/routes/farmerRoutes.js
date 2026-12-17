const express = require('express');
const { z } = require('zod');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { verificationDocUpload } = require('../middleware/upload');
const farmerController = require('../controllers/farmerController');

const router = express.Router();

const farmSchema = z.object({
  farmName: z.string().min(2).max(150),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive(),
  villageId: z.coerce.number().int().positive(),
  surveyNumber: z.string().max(60).optional().nullable(),
  areaAcres: z.coerce.number().min(0).max(5000).optional().nullable(),
  irrigationType: z.enum(['CANAL', 'BOREWELL', 'DRIP', 'RAINFED', 'OTHER']).default('CANAL'),
  soilType: z.string().max(80).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  isPrimary: z.boolean().optional().default(false),
});

router.get('/dashboard', authenticate, requireRole('FARMER'), farmerController.getDashboard);
router.get('/farms', authenticate, requireRole('FARMER'), farmerController.listFarms);
router.post('/farms', authenticate, requireRole('FARMER'), validateBody(farmSchema), farmerController.createFarm);
router.delete('/farms/:farmId', authenticate, requireRole('FARMER'), farmerController.deleteFarm);
router.post(
  '/verification',
  authenticate,
  requireRole('FARMER', 'BUYER'),
  verificationDocUpload.single('document'),
  farmerController.submitVerification
);

module.exports = router;
