const express = require('express');
const { z } = require('zod');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const enquiryController = require('../controllers/enquiryController');

const router = express.Router();

const createEnquirySchema = z.object({
  listingId: z.coerce.number().int().positive(),
  requestedQuantity: z.coerce.number().min(0).optional().nullable(),
  unitId: z.coerce.number().int().positive(),
  offeredPrice: z.coerce.number().positive().optional().nullable(),
  messageText: z.string().max(1000).optional().nullable(),
  preferredContactMode: z.enum(['CALL', 'WHATSAPP', 'IN_APP']).optional().default('CALL'),
});

router.post('/', authenticate, requireRole('BUYER'), validateBody(createEnquirySchema), enquiryController.createEnquiry);
router.get('/farmer', authenticate, requireRole('FARMER'), enquiryController.listFarmerEnquiries);
router.get('/buyer', authenticate, requireRole('BUYER'), enquiryController.listBuyerEnquiries);
router.patch('/:id/status', authenticate, requireRole('FARMER', 'ADMIN'), enquiryController.updateEnquiryStatus);

module.exports = router;
