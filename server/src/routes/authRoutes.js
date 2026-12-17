const express = require('express');
const { z } = require('zod');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { otpRequestLimiter, otpVerifyLimiter } = require('../middleware/rateLimit');
const authController = require('../controllers/authController');

const router = express.Router();

const mobileRegex = /^[6-9]\d{9}$/;

const requestOtpSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
  purpose: z.enum(['LOGIN', 'REGISTER', 'VERIFY_PHONE']).optional().default('LOGIN'),
});

const verifyOtpSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit mobile number'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  role: z.enum(['FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN']).optional(),
  preferredLanguage: z.enum(['te', 'en', 'hi']).optional().default('te'),
});

const directLoginSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex, 'Enter a valid 10-digit mobile number'),
  role: z.enum(['FARMER', 'BUYER', 'AGRI_SELLER']).optional(),
  preferredLanguage: z.enum(['te', 'en', 'hi']).optional().default('te'),
});

const registerFarmerSchema = z.object({
  fullName: z.string().min(2).max(150),
  farmerCategory: z.enum(['INDIVIDUAL', 'TENANT', 'FPO', 'COOPERATIVE']).default('INDIVIDUAL'),
  fpoOrCoopName: z.string().max(150).optional().nullable(),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive(),
  villageId: z.coerce.number().int().positive(),
  addressLine: z.string().max(255).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  whatsappNumber: z.string().regex(mobileRegex).optional().nullable(),
  totalLandAcres: z.coerce.number().min(0).max(5000).optional().nullable(),
  preferredLanguage: z.enum(['te', 'en', 'hi']).optional().default('te'),
  consent: z
    .object({
      sharePhoneWithBuyers: z.boolean().optional().default(true),
      shareWhatsappWithBuyers: z.boolean().optional().default(true),
      shareExactFarmGps: z.boolean().optional().default(true),
    })
    .optional(),
});

const registerBuyerSchema = z.object({
  fullName: z.string().min(2).max(150),
  businessName: z.string().min(2).max(180),
  buyerCategory: z.enum(['WHOLESALER', 'RETAILER', 'MILLER', 'EXPORTER', 'AGGREGATOR', 'PROCESSOR', 'RETAIL_CHAIN']),
  gstOrLicenseNo: z.string().max(50).optional().nullable(),
  districtId: z.coerce.number().int().positive(),
  mandalId: z.coerce.number().int().positive().optional().nullable(),
  addressLine: z.string().min(3).max(255),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  whatsappNumber: z.string().regex(mobileRegex).optional().nullable(),
  preferredProductIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  preferredLanguage: z.enum(['te', 'en', 'hi']).optional().default('en'),
});

const passwordLoginSchema = z.object({
  mobileNumber: z.string().regex(mobileRegex),
  password: z.string().min(6),
});

router.get('/config', authController.getConfig);
router.post('/direct-login', validateBody(directLoginSchema), authController.directLogin);
router.post('/request-otp', otpRequestLimiter, validateBody(requestOtpSchema), authController.requestOtp);
router.post('/verify-otp', otpVerifyLimiter, validateBody(verifyOtpSchema), authController.verifyOtp);
router.post('/login-password', otpVerifyLimiter, validateBody(passwordLoginSchema), authController.loginPassword);
router.post('/register-farmer', authenticate, validateBody(registerFarmerSchema), authController.registerFarmer);
router.post('/register-buyer', authenticate, validateBody(registerBuyerSchema), authController.registerBuyer);
router.get('/me', authenticate, authController.getMe);
router.patch('/language', authenticate, authController.updateLanguage);
router.patch('/consent', authenticate, authController.updateConsent);
router.post('/fcm-token', authenticate, authController.registerFcmToken);

module.exports = router;
