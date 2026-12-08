const express = require('express');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const [notifications] = await db.query(
      `SELECT * FROM notification_t WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      [req.user.user_id]
    );
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    await db.execute(`UPDATE notification_t SET is_read = 1 WHERE notification_id = ? AND user_id = ?`, [
      req.params.id,
      req.user.user_id,
    ]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', authenticate, async (req, res, next) => {
  try {
    await db.execute(`UPDATE notification_t SET is_read = 1 WHERE user_id = ?`, [req.user.user_id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
