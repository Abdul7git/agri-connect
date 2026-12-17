const express = require('express');
const { z } = require('zod');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { cropImageUpload, livestockVideoUpload } = require('../middleware/upload');
const listingController = require('../controllers/listingController');

const router = express.Router();

const optionalNullableNum = (schema) =>
  z.preprocess(
    (v) => (v === undefined ? undefined : v === '' || v === null ? null : v),
    schema.nullable().optional()
  );

const createListingSchema = z
  .object({
    farmId: z.coerce.number().int().positive().optional().nullable(),
    categoryId: z.coerce.number().int().positive(),
    productId: z.coerce.number().int().positive().optional().nullable(),
    customProductName: z.string().trim().min(2).max(120).optional().nullable(),
    varietyId: z.coerce.number().int().positive().optional().nullable(),
    customVarietyText: z.string().max(120).optional().nullable(),
    milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
    pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
    calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
    purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
    animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
    animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
    animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
    priceNegotiable: z.boolean().optional().default(false),
    vaccinationStatus: z.string().max(120).optional().nullable(),
    healthNotes: z.string().max(500).optional().nullable(),
    videoUrl: z.string().max(500).optional().nullable(),
    totalQuantity: z.coerce.number().positive(),
    availableQuantity: z.coerce.number().min(0).optional(),
    unitId: z.coerce.number().int().positive(),
    expectedPrice: z.coerce.number().positive(),
    priceUnitId: z.coerce.number().int().positive(),
    harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']),
    expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
    gradeId: z.coerce.number().int().positive(),
    deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional().default('FARM_PICKUP'),
    descriptionText: z.string().max(1000).optional().nullable(),
    voiceNoteTranscript: z.string().max(1000).optional().nullable(),
    districtId: z.coerce.number().int().positive().optional(),
    mandalId: z.coerce.number().int().positive().optional(),
    villageId: z.coerce.number().int().positive().optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    listingStatus: z.enum(['DRAFT', 'ACTIVE']).optional().default('ACTIVE'),
    imageUrls: z.array(z.string().max(500)).optional().default([]),
  })
  .refine((d) => Boolean(d.productId || d.customProductName), {
    message: 'Select a crop or enter a custom crop name',
    path: ['productId'],
  });

const updateListingSchema = z.object({
  varietyId: z.coerce.number().int().positive().optional().nullable(),
  customVarietyText: z.string().max(120).optional().nullable(),
  milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
  pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
  calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
  purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
  animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
  animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
  animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
  priceNegotiable: z.boolean().optional(),
  vaccinationStatus: z.string().max(120).optional().nullable(),
  healthNotes: z.string().max(500).optional().nullable(),
  videoUrl: z.string().max(500).optional().nullable(),
  totalQuantity: z.coerce.number().positive().optional(),
  availableQuantity: z.coerce.number().min(0).optional(),
  unitId: z.coerce.number().int().positive().optional(),
  expectedPrice: z.coerce.number().positive().optional(),
  priceUnitId: z.coerce.number().int().positive().optional(),
  harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']).optional(),
  expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gradeId: z.coerce.number().int().positive().optional(),
  deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional(),
  descriptionText: z.string().max(1000).optional().nullable(),
  imageUrls: z.array(z.string().max(500)).optional(),
  listingStatus: z.enum(['DRAFT', 'ACTIVE', 'PARTIALLY_SOLD', 'FULLY_SOLD', 'INACTIVE']).optional(),
  remarks: z.string().max(255).optional(),
});

const batchListingItemSchema = z
  .object({
    productId: z.coerce.number().int().positive().optional().nullable(),
    customProductName: z.string().trim().min(2).max(120).optional().nullable(),
    varietyId: z.coerce.number().int().positive().optional().nullable(),
    customVarietyText: z.string().max(120).optional().nullable(),
    milkCapacityLiters: optionalNullableNum(z.coerce.number().min(0).max(100)),
    pregnancyMonths: optionalNullableNum(z.coerce.number().int().min(0).max(12)),
    calvingNumber: optionalNullableNum(z.coerce.number().int().min(0).max(25)),
    purposeOfSale: z.enum(['MILK_PRODUCTION', 'BREEDING', 'MEAT', 'OTHER']).optional().nullable(),
    animalAge: optionalNullableNum(z.coerce.number().min(0).max(50)),
    animalAgeUnit: z.enum(['YEARS', 'MONTHS']).optional().nullable(),
    animalGender: z.enum(['FEMALE', 'MALE']).optional().nullable(),
    priceNegotiable: z.boolean().optional().default(false),
    vaccinationStatus: z.string().max(120).optional().nullable(),
    healthNotes: z.string().max(500).optional().nullable(),
    videoUrl: z.string().max(500).optional().nullable(),
    totalQuantity: z.coerce.number().positive(),
    unitId: z.coerce.number().int().positive(),
    expectedPrice: z.coerce.number().positive(),
    priceUnitId: z.coerce.number().int().positive(),
    descriptionText: z.string().max(1000).optional().nullable(),
    imageUrls: z.array(z.string().max(500)).optional().default([]),
  })
  .refine((d) => Boolean(d.productId || d.customProductName), {
    message: 'Select an animal/product or enter a custom name for every listing',
    path: ['productId'],
  });

const batchListingsSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  harvestStatus: z.enum(['UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED']).optional().default('READY_FOR_HARVEST'),
  expectedHarvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  gradeId: z.coerce.number().int().positive(),
  deliveryOption: z.enum(['FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH']).optional().default('FARM_PICKUP'),
  districtId: z.coerce.number().int().positive().optional(),
  mandalId: z.coerce.number().int().positive().optional(),
  villageId: z.coerce.number().int().positive().optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  listingStatus: z.enum(['DRAFT', 'ACTIVE']).optional().default('ACTIVE'),
  items: z.array(batchListingItemSchema).min(1).max(25),
});

router.get('/', optionalAuth, listingController.searchListings);
router.get('/my', authenticate, requireRole('FARMER'), listingController.listMyListings);
router.post('/upload-images', authenticate, requireRole('FARMER'), cropImageUpload.array('images', 5), listingController.uploadImages);
router.post('/upload-video', authenticate, requireRole('FARMER'), livestockVideoUpload.single('video'), listingController.uploadVideo);
router.get('/:id', optionalAuth, listingController.getListingDetail);
router.post('/batch', authenticate, requireRole('FARMER'), validateBody(batchListingsSchema), listingController.createBatchListings);
router.post('/', authenticate, requireRole('FARMER'), validateBody(createListingSchema), listingController.createListing);
router.put('/:id', authenticate, requireRole('FARMER', 'ADMIN'), validateBody(updateListingSchema), listingController.updateListing);
router.get('/:id/matches', authenticate, requireRole('FARMER', 'ADMIN'), listingController.getMatches);

module.exports = router;
