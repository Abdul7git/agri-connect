const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { agriStoreUpload } = require('../middleware/upload');
const ctrl = require('../controllers/agriSellerController');

const router = express.Router();

// Seller onboarding / registration (transitions authenticated OTP/Direct user to AGRI_SELLER)
router.post(
  '/register',
  authenticate,
  agriStoreUpload.fields([
    { name: 'shopPhoto', maxCount: 1 },
    { name: 'licenceDocs', maxCount: 4 },
  ]),
  ctrl.registerSeller
);

// Authenticated Agricultural Input Seller endpoints
router.get('/profile', authenticate, requireRole('AGRI_SELLER'), ctrl.getSellerProfile);
router.put('/profile', authenticate, requireRole('AGRI_SELLER'), agriStoreUpload.single('shopPhoto'), ctrl.updateSellerProfile);
router.post('/licences', authenticate, requireRole('AGRI_SELLER'), agriStoreUpload.single('document'), ctrl.addSellerLicence);
router.get('/dashboard', authenticate, requireRole('AGRI_SELLER'), ctrl.getSellerDashboard);

router.post('/products', authenticate, requireRole('AGRI_SELLER'), agriStoreUpload.array('images', 5), ctrl.createSellerProduct);
router.get('/products', authenticate, requireRole('AGRI_SELLER'), ctrl.listSellerProducts);
router.put('/products/:id', authenticate, requireRole('AGRI_SELLER'), ctrl.updateSellerProduct);
router.delete('/products/:id', authenticate, requireRole('AGRI_SELLER'), ctrl.deleteSellerProduct);

router.get('/inventory', authenticate, requireRole('AGRI_SELLER'), ctrl.getSellerInventory);
router.post('/inventory', authenticate, requireRole('AGRI_SELLER'), ctrl.adjustSellerInventory);

router.get('/enquiries', authenticate, requireRole('AGRI_SELLER'), ctrl.listSellerEnquiries);
router.put('/enquiries/:id', authenticate, requireRole('AGRI_SELLER'), ctrl.updateSellerEnquiry);

router.get('/orders', authenticate, requireRole('AGRI_SELLER'), ctrl.listSellerOrders);
router.put('/orders/:id', authenticate, requireRole('AGRI_SELLER'), ctrl.updateSellerOrderStatus);

router.get('/reports', authenticate, requireRole('AGRI_SELLER'), ctrl.getSellerSalesReports);
router.get('/notifications', authenticate, requireRole('AGRI_SELLER'), ctrl.getSellerNotifications);

// Admin & Field Coordinator Agricultural Input Seller Management
router.get('/admin/overview', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminGetOverview);
router.patch('/admin/sellers/:id/approval', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminUpdateSellerApproval);
router.patch('/admin/licences/:id/verify', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminVerifyLicence);
router.patch('/admin/products/:id/approval', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminApproveProduct);
router.post('/admin/categories', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateCategory);

module.exports = router;
