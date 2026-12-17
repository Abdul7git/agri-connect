const bcrypt = require('bcryptjs');
const AdminModel = require('../models/AdminModel');
const { logAdminAction } = require('../services/auditService');
const { createAndSendNotification } = require('../services/notificationService');

async function getAnalytics(_req, res, next) {
  try {
    const data = await AdminModel.getAnalytics();
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const users = await AdminModel.listUsers(req.query);
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(accountStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid accountStatus' });
    }
    await AdminModel.updateUserStatus(req.params.id, accountStatus);
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `USER_STATUS_${accountStatus}`,
      targetTable: 'usr_user_mst',
      targetId: Number(req.params.id),
      details: { accountStatus },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function listVerifications(req, res, next) {
  try {
    const verifications = await AdminModel.listVerifications(req.query);
    res.json({ success: true, verifications });
  } catch (err) {
    next(err);
  }
}

async function reviewVerification(req, res, next) {
  try {
    const { verificationStatus, reviewerNotes, assignedCoordinatorId } = req.body;
    const existing = await AdminModel.findVerificationById(req.params.id);
    if (!existing) return res.status(404).json({ error: true, message: 'Verification record not found' });

    const nextStatus = await AdminModel.updateVerification(req.params.id, existing, {
      verificationStatus,
      reviewerNotes,
      assignedCoordinatorId,
      reviewerUserId: req.user.user_id,
    });

    if (verificationStatus && ['VERIFIED', 'REJECTED', 'UNDER_REVIEW', 'PENDING'].includes(verificationStatus)) {
      await createAndSendNotification({
        userId: existing.user_id,
        type: 'VERIFICATION_STATUS',
        titleEn: `Account Verification: ${verificationStatus}`,
        titleTe: `ఖాతా ధృవీకరణ స్థితి: ${verificationStatus}`,
        bodyEn: reviewerNotes || `Your AgriConnect verification status is now ${verificationStatus}.`,
        bodyTe: reviewerNotes || `మీ అగ్రీకనెక్ట్ ఖాతా ధృవీకరణ స్థితి ${verificationStatus} గా నవీకరించబడింది.`,
        referenceType: 'VERIFICATION',
        referenceId: Number(req.params.id),
      });
    }

    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'VERIFICATION_REVIEW',
      targetTable: 'user_verification_t',
      targetId: Number(req.params.id),
      details: { verificationStatus: nextStatus, reviewerNotes },
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function listListings(req, res, next) {
  try {
    const listings = await AdminModel.listListings(req.query);
    res.json({ success: true, listings });
  } catch (err) {
    next(err);
  }
}

async function updateListingApproval(req, res, next) {
  try {
    const { listingStatus, approvalRemarks } = req.body;
    if (!['ACTIVE', 'REJECTED', 'INACTIVE'].includes(listingStatus)) {
      return res.status(400).json({ error: true, message: 'Invalid listingStatus' });
    }
    await AdminModel.updateListingApproval(req.params.id, {
      listingStatus,
      approvalRemarks,
      approvedBy: req.user.user_id,
    });
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `LISTING_${listingStatus}`,
      targetTable: 'farmer_product_listing_t',
      targetId: Number(req.params.id),
      details: { listingStatus, approvalRemarks },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function listRequirements(_req, res, next) {
  try {
    const requirements = await AdminModel.listRequirements();
    res.json({ success: true, requirements });
  } catch (err) {
    next(err);
  }
}

async function listEnquiries(_req, res, next) {
  try {
    const enquiries = await AdminModel.listEnquiries();
    res.json({ success: true, enquiries });
  } catch (err) {
    next(err);
  }
}

async function listComplaints(_req, res, next) {
  try {
    const complaints = await AdminModel.listComplaints();
    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
}

async function resolveComplaint(req, res, next) {
  try {
    const { complaintStatus, resolutionNotes } = req.body;
    await AdminModel.resolveComplaint(req.params.id, {
      complaintStatus,
      resolutionNotes,
      resolvedBy: req.user.user_id,
    });
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: `COMPLAINT_${complaintStatus}`,
      targetTable: 'complaint_t',
      targetId: Number(req.params.id),
      details: { complaintStatus, resolutionNotes },
      ipAddress: req.ip,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function listCoordinators(_req, res, next) {
  try {
    const coordinators = await AdminModel.listCoordinators();
    res.json({ success: true, coordinators });
  } catch (err) {
    next(err);
  }
}

async function createCoordinator(req, res, next) {
  try {
    const { fullName, mobileNumber, districtId, password } = req.body;
    if (!fullName || !mobileNumber || !districtId) {
      return res.status(400).json({ error: true, message: 'fullName, mobileNumber, districtId required' });
    }
    const passHash = password ? await bcrypt.hash(password, 10) : null;
    const userId = await AdminModel.createCoordinator({ mobileNumber, fullName, passHash, districtId });
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_COORDINATOR',
      targetTable: 'usr_user_mst',
      targetId: userId,
      details: { fullName, mobileNumber, districtId },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, userId });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { categoryCode, nameEn, nameTe, imageUrl = '/crops/cat-vegetables.svg', displayOrder = 10 } = req.body;
    const categoryId = await AdminModel.createCategory({ categoryCode, nameEn, nameTe, imageUrl, displayOrder });
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'CREATE_CATEGORY',
      targetTable: 'mst_product_category',
      targetId: categoryId,
      details: req.body,
    });
    res.status(201).json({ success: true, categoryId });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { categoryId, productCode, nameEn, nameTe, voiceKeywordsTe = '', imageUrl = '/crops/prod-paddy.svg' } = req.body;
    const productId = await AdminModel.createProduct({
      categoryId,
      productCode,
      nameEn,
      nameTe,
      voiceKeywordsTe,
      imageUrl,
    });
    res.status(201).json({ success: true, productId });
  } catch (err) {
    next(err);
  }
}

async function createVariety(req, res, next) {
  try {
    const { productId, varietyCode, nameEn, nameTe } = req.body;
    const varietyId = await AdminModel.createVariety({ productId, varietyCode, nameEn, nameTe });
    res.status(201).json({ success: true, varietyId });
  } catch (err) {
    next(err);
  }
}

async function createLocation(req, res, next) {
  try {
    const { type, parentId, code, nameEn, nameTe, lat = 16.3, lng = 80.4, pincode = '' } = req.body;
    if (type === 'MANDAL') {
      const id = await AdminModel.createMandal({ parentId, code, nameEn, nameTe, lat, lng });
      return res.status(201).json({ success: true, id });
    }
    if (type === 'VILLAGE') {
      const id = await AdminModel.createVillage({ parentId, code, nameEn, nameTe, lat, lng, pincode });
      return res.status(201).json({ success: true, id });
    }
    res.status(400).json({ error: true, message: 'type must be MANDAL or VILLAGE' });
  } catch (err) {
    next(err);
  }
}

async function listRoles(_req, res, next) {
  try {
    const permissions = await AdminModel.listRolePermissions();
    res.json({ success: true, permissions });
  } catch (err) {
    next(err);
  }
}

async function updateRolePermission(req, res, next) {
  try {
    const { permissionId, canView, canCreate, canEdit, canDelete, canApprove } = req.body;
    await AdminModel.updateRolePermission({ permissionId, canView, canCreate, canEdit, canDelete, canApprove });
    await logAdminAction({
      actorUserId: req.user.user_id,
      actorRole: req.user.role,
      actionType: 'UPDATE_ROLE_PERMISSION',
      targetTable: 'mst_role_permission',
      targetId: permissionId,
      details: req.body,
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

async function listAuditLogs(_req, res, next) {
  try {
    const logs = await AdminModel.listAuditLogs(100);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
}

async function exportReport(_req, res, next) {
  try {
    const rows = await AdminModel.exportListingsReport();
    res.json({ success: true, generatedAt: new Date().toISOString(), rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnalytics,
  listUsers,
  updateUserStatus,
  listVerifications,
  reviewVerification,
  listListings,
  updateListingApproval,
  listRequirements,
  listEnquiries,
  listComplaints,
  resolveComplaint,
  listCoordinators,
  createCoordinator,
  createCategory,
  createProduct,
  createVariety,
  createLocation,
  listRoles,
  updateRolePermission,
  listAuditLogs,
  exportReport,
};
