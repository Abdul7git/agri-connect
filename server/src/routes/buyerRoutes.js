const express = require('express');
const { z } = require('zod');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const buyerController = require('../controllers/buyerController');

const router = express.Router();

const contactLogSchema = z.object({
  farmerId: z.coerce.number().int().positive(),
  listingId: z.coerce.number().int().positive().optional().nullable(),
  enquiryId: z.coerce.number().int().positive().optional().nullable(),
  channel: z.enum(['CALL', 'WHATSAPP', 'VIEW_PHONE']),
});

const reportSchema = z.object({
  listingId: z.coerce.number().int().positive().optional().nullable(),
  reportedUserId: z.coerce.number().int().positive().optional().nullable(),
  category: z.enum(['FAKE_LISTING', 'PRICE_MISMATCH', 'QUALITY_ISSUE', 'ABUSE', 'SPAM', 'OTHER']),
  description: z.string().min(5).max(1000),
});

router.get('/dashboard', authenticate, requireRole('BUYER'), buyerController.getDashboard);
router.get('/favourites', authenticate, requireRole('BUYER'), buyerController.listFavourites);
router.post('/favourites', authenticate, requireRole('BUYER'), buyerController.addFavourite);
router.delete('/favourites/:listingId', authenticate, requireRole('BUYER'), buyerController.removeFavourite);
router.post('/contact-log', authenticate, requireRole('BUYER'), validateBody(contactLogSchema), buyerController.logContact);
router.post('/report', authenticate, validateBody(reportSchema), buyerController.reportIssue);

module.exports = router;
