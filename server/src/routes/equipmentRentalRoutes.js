const express = require('express');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { equipmentUpload } = require('../middleware/upload');
const ctrl = require('../controllers/equipmentRentalController');

const router = express.Router();

const uploadFields = equipmentUpload.fields([
  { name: 'photos', maxCount: 6 },
  { name: 'videos', maxCount: 2 },
  { name: 'ownershipProof', maxCount: 3 },
  { name: 'registrationDocs', maxCount: 3 },
  { name: 'insuranceDocs', maxCount: 3 },
]);

// Public / Optional-auth marketplace discovery
router.get('/categories', optionalAuth, ctrl.getCategories);
router.get('/listings', optionalAuth, ctrl.listMarketplaceEquipment);
router.get('/listings/home-sections', optionalAuth, ctrl.getHomeSections);
router.get('/listings/:id', optionalAuth, ctrl.getEquipmentDetail);
router.post('/calculate-cost', ctrl.calculateRentalCostEndpoint);

// Equipment Owner registration & dashboard (reuses existing Farmer / Buyer / Agri Seller / Admin accounts)
router.get('/owner/dashboard', authenticate, ctrl.getOwnerDashboard);
router.post('/owner/equipment', authenticate, uploadFields, ctrl.createOwnerEquipment);
router.put('/owner/equipment/:id', authenticate, uploadFields, ctrl.updateOwnerEquipment);
router.patch('/owner/equipment/:id/status', authenticate, ctrl.toggleOwnerEquipmentStatus);
router.patch('/owner/equipment/:id/availability', authenticate, ctrl.updateOwnerAvailability);
router.patch('/owner/bookings/:id/status', authenticate, ctrl.ownerUpdateBookingStatus);

// Farmer / Renter bookings & reviews
router.post('/bookings', authenticate, ctrl.createBooking);
router.get('/my-bookings', authenticate, ctrl.getMyBookings);
router.patch('/bookings/:id/action', authenticate, ctrl.renterUpdateBooking);
router.post('/bookings/:id/review', authenticate, ctrl.submitBookingReview);

// Admin & Field Coordinator Equipment Rental Management
router.get('/admin/overview', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminGetOverview);
router.post('/admin/categories', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminCreateCategory);
router.put('/admin/categories/:id', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminUpdateCategory);
router.patch('/admin/equipment/:id/moderation', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminModerateEquipment);
router.patch('/admin/bookings/:id/moderate', authenticate, requireRole('ADMIN', 'FIELD_COORDINATOR'), ctrl.adminModerateBooking);

module.exports = router;
