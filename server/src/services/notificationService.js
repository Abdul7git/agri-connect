const fs = require('fs');
const admin = require('firebase-admin');
const db = require('../config/db');
const env = require('../config/env');

let firebaseInitialized = false;

function initFirebaseIfConfigured() {
  if (firebaseInitialized) return true;
  if (!env.firebaseServiceAccountPath || !fs.existsSync(env.firebaseServiceAccountPath)) {
    return false;
  }
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(env.firebaseServiceAccountPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    return true;
  } catch (err) {
    console.warn('[FCM] Could not initialize Firebase Admin:', err.message);
    return false;
  }
}

async function createAndSendNotification({
  userId,
  type,
  titleEn,
  titleTe,
  bodyEn,
  bodyTe,
  referenceType = null,
  referenceId = null,
}) {
  const [res] = await db.execute(
    `INSERT INTO notification_t (user_id, notification_type, title_en, title_te, body_en, body_te, reference_type, reference_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, type, titleEn, titleTe, bodyEn, bodyTe, referenceType, referenceId]
  );

  let pushSent = false;
  try {
    const [tokens] = await db.query(
      `SELECT device_token FROM fcm_device_token_t WHERE user_id = ? AND is_active = 1`,
      [userId]
    );
    const [uRows] = await db.query(
      `SELECT preferred_language FROM usr_user_mst WHERE user_id = ?`,
      [userId]
    );
    const lang = uRows[0]?.preferred_language || 'te';
    const title = lang === 'en' ? titleEn : titleTe;
    const body = lang === 'en' ? bodyEn : bodyTe;

    if (tokens.length > 0 && initFirebaseIfConfigured()) {
      const fcmTokens = tokens.map((t) => t.device_token);
      await admin.messaging().sendEachForMulticast({
        tokens: fcmTokens,
        notification: { title, body },
        data: {
          notificationId: String(res.insertId),
          type: String(type),
          referenceType: referenceType ? String(referenceType) : '',
          referenceId: referenceId ? String(referenceId) : '',
        },
      });
      pushSent = true;
    } else if (tokens.length > 0) {
      // Development fallback log when Firebase credentials are not configured
      console.log(`[FCM-DEV] Push queued for user=${userId}: ${title} - ${body}`);
    }

    if (pushSent) {
      await db.execute(`UPDATE notification_t SET push_sent = 1 WHERE notification_id = ?`, [res.insertId]);
    }
  } catch (err) {
    console.warn('[Notification] Push dispatch skipped:', err.message);
  }

  return res.insertId;
}

module.exports = { createAndSendNotification };
