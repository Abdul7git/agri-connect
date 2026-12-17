const NotificationModel = require('../models/NotificationModel');

async function listNotifications(req, res, next) {
  try {
    const notifications = await NotificationModel.listByUser(req.user.user_id, 50);
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    await NotificationModel.markRead(req.params.id, req.user.user_id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await NotificationModel.markAllRead(req.user.user_id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
