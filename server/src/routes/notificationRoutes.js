const express = require('express');
const { authenticate } = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

const router = express.Router();

router.get('/', authenticate, notificationController.listNotifications);
router.patch('/:id/read', authenticate, notificationController.markNotificationRead);
router.patch('/read-all', authenticate, notificationController.markAllNotificationsRead);

module.exports = router;
