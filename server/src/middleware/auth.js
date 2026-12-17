const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const { getMsg } = require('../utils/i18n');

async function extractUserFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  const decoded = jwt.verify(token, env.jwt.secret);
  const [rows] = await db.query(
    `SELECT u.user_id, u.mobile_number, u.full_name, u.role, u.preferred_language,
            u.verification_status, u.account_status, u.assigned_district_id,
            fp.farmer_id, bp.buyer_id, asm.seller_id, asm.approval_status AS seller_approval_status
     FROM usr_user_mst u
     LEFT JOIN farmer_profile_t fp ON fp.user_id = u.user_id
     LEFT JOIN buyer_profile_t bp ON bp.user_id = u.user_id
     LEFT JOIN agri_seller_master asm ON asm.user_id = u.user_id
     WHERE u.user_id = ?`,
    [decoded.userId]
  );

  if (rows.length === 0) return null;
  const user = rows[0];
  if (user.account_status !== 'ACTIVE') return null;
  return user;
}

async function authenticate(req, res, next) {
  try {
    const user = await extractUserFromRequest(req);
    if (!user) {
      const hdrLang = String(req.headers['accept-language'] || '').toLowerCase().slice(0, 2);
      const lang = ['hi', 'en', 'te'].includes(hdrLang) ? hdrLang : 'te';
      return res.status(401).json({ error: true, ...getMsg('UNAUTHORIZED', lang) });
    }
    req.user = user;
    next();
  } catch (err) {
    const hdrLang = String(req.headers['accept-language'] || '').toLowerCase().slice(0, 2);
    const lang = ['hi', 'en', 'te'].includes(hdrLang) ? hdrLang : 'te';
    return res.status(401).json({ error: true, ...getMsg('UNAUTHORIZED', lang) });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    req.user = await extractUserFromRequest(req);
  } catch {
    req.user = null;
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: true, ...getMsg('UNAUTHORIZED') });
    }
    if (!allowedRoles.includes(req.user.role)) {
      const hdrLang = String(req.headers['accept-language'] || '').toLowerCase().slice(0, 2);
      const lang = ['hi', 'en', 'te'].includes(hdrLang) ? hdrLang : req.user.preferred_language || 'te';
      return res.status(403).json({
        error: true,
        ...getMsg('FORBIDDEN', lang),
      });
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, requireRole };
