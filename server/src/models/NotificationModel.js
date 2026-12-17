const db = require('../config/db');

/**
 * In-app notification data model (notification_t).
 */
const NotificationModel = {
  async listByUser(userId, limit = 50) {
    const [notifications] = await db.query(
      `SELECT * FROM notification_t WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [userId, limit]
    );
    return notifications;
  },

  async markRead(notificationId, userId) {
    await db.execute(`UPDATE notification_t SET is_read = 1 WHERE notification_id = ? AND user_id = ?`, [
      notificationId,
      userId,
    ]);
  },

  async markAllRead(userId) {
    await db.execute(`UPDATE notification_t SET is_read = 1 WHERE user_id = ?`, [userId]);
  },
};

module.exports = NotificationModel;
