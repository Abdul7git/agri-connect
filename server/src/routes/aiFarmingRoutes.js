const express = require('express');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { aiImageUpload } = require('../middleware/upload');
const ctrl = require('../controllers/aiFarmingController');

const router = express.Router();

// Public metadata & AI status check
router.get('/meta', optionalAuth, ctrl.getMeta);

// Image & Diagnostic Workflows (authenticated Farmer / Expert / Admin)
router.post('/disease-detection', authenticate, aiImageUpload.single('image'), (req, res, next) =>
  ctrl.analyzeImageHandler('disease', req, res, next)
);
router.post('/pest-identification', authenticate, aiImageUpload.single('image'), (req, res, next) =>
  ctrl.analyzeImageHandler('pest', req, res, next)
);
router.post('/nutrient-analysis', authenticate, aiImageUpload.single('image'), (req, res, next) =>
  ctrl.analyzeImageHandler('nutrient', req, res, next)
);

// Verified Fertilizer Advisory
router.post('/fertilizer-advisory', authenticate, ctrl.fertilizerAdvisory);

// Live Weather & Predictive Crop Alerts
router.get('/weather', optionalAuth, ctrl.getWeather);
router.get('/crop-alerts', authenticate, ctrl.getCropAlerts);
router.post('/crop-alerts/:id/ack', authenticate, ctrl.acknowledgeAlert);

// Multilingual Voice / Text AI Assistant
router.post('/assistant/chat', authenticate, ctrl.assistantChat);
router.get('/assistant/chat', authenticate, ctrl.getChatHistory);

// Farmer Previous Reports Archive
router.get('/reports', authenticate, ctrl.getPreviousReports);

// Agricultural Expert Consultation System
router.post('/expert-consultation', authenticate, aiImageUpload.array('photos', 3), ctrl.createExpertConsultation);
router.get('/expert-consultation', authenticate, ctrl.listExpertConsultations);
router.post('/expert-consultation/respond', authenticate, ctrl.respondExpertConsultation);

// Admin & Field Coordinator AI Assistant Management
router.get('/admin/analytics', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.getAdminAiAnalytics);
router.post('/admin/knowledge-base', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateKnowledgeBase);
router.post('/admin/experts', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateExpert);
router.post('/admin/diseases', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateDiseaseMaster);
router.post('/admin/alert-rules', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateAlertRule);
router.patch('/admin/predictions/:id/review', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminReviewPrediction);

module.exports = router;
