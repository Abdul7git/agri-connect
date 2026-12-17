const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'));

router.get('/analytics', adminController.getAnalytics);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', requireRole('ADMIN'), adminController.updateUserStatus);
router.get('/verifications', adminController.listVerifications);
router.patch('/verifications/:id', adminController.reviewVerification);
router.get('/listings', adminController.listListings);
router.patch('/listings/:id/approval', adminController.updateListingApproval);
router.get('/requirements', adminController.listRequirements);
router.get('/enquiries', adminController.listEnquiries);
router.get('/complaints', adminController.listComplaints);
router.patch('/complaints/:id', adminController.resolveComplaint);
router.get('/coordinators', adminController.listCoordinators);
router.post('/coordinators', requireRole('ADMIN'), adminController.createCoordinator);
router.post('/masters/categories', requireRole('ADMIN'), adminController.createCategory);
router.post('/masters/products', requireRole('ADMIN'), adminController.createProduct);
router.post('/masters/varieties', requireRole('ADMIN'), adminController.createVariety);
router.post('/masters/locations', requireRole('ADMIN'), adminController.createLocation);
router.get('/roles', requireRole('ADMIN'), adminController.listRoles);
router.put('/roles', requireRole('ADMIN'), adminController.updateRolePermission);
router.get('/audit-logs', adminController.listAuditLogs);
router.get('/reports/export', adminController.exportReport);

module.exports = router;
