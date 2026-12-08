const express = require('express');
const { authenticate, optionalAuth } = require('../middleware/auth');
const ctrl = require('../controllers/agriSellerController');

const router = express.Router();

// Public / Farmer-facing Store Discovery
router.get('/categories', ctrl.getStoreCategories);
router.get('/products', optionalAuth, ctrl.listStoreProducts);
router.get('/products/:id', optionalAuth, ctrl.getStoreProductDetail);
router.get('/sellers', optionalAuth, ctrl.listNearbySellers);

// Authenticated Farmer Enquiries
router.post('/enquiries', authenticate, ctrl.createFarmerStoreEnquiry);
router.get('/enquiries/my', authenticate, ctrl.listFarmerStoreEnquiries);

module.exports = router;
