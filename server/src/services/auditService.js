const db = require('../config/db');

async function logAdminAction({ actorUserId, actorRole, actionType, targetTable, targetId = null, details = null, ipAddress = null }) {
  try {
    await db.execute(
      `INSERT INTO admin_action_log_t (actor_user_id, actor_role, action_type, target_table, target_id, details_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        actorRole,
        actionType,
        targetTable,
        targetId,
        details ? JSON.stringify(details) : null,
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('[AuditLog] Failed to record action:', err.message);
  }
}

async function logListingHistory({ listingId, changedByUserId, changeType, previousValues = null, newValues = null, remarks = null }) {
  try {
    await db.execute(
      `INSERT INTO listing_history_t (listing_id, changed_by_user_id, change_type, previous_values, new_values, remarks)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        listingId,
        changedByUserId,
        changeType,
        previousValues ? JSON.stringify(previousValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        remarks,
      ]
    );
  } catch (err) {
    console.error('[ListingHistory] Failed to record history:', err.message);
  }
}

module.exports = { logAdminAction, logListingHistory };
