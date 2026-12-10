const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');

if (!fs.existsSync(env.uploads.dir)) {
  fs.mkdirSync(env.uploads.dir, { recursive: true });
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const ALLOWED_DOC_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

function createStorage(subDir) {
  const targetDir = path.join(env.uploads.dir, subDir);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext) ? ext : '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
    },
  });
}

const cropImageUpload = multer({
  storage: createStorage('crops'),
  limits: { fileSize: env.uploads.maxImageSizeMb * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WEBP crop images are allowed.'));
    }
  },
});

const verificationDocUpload = multer({
  storage: createStorage('docs'),
  limits: { fileSize: env.uploads.maxImageSizeMb * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_DOC_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, WEBP, or PDF files are allowed for verification.'));
    }
  },
});

const aiImageUpload = multer({
  storage: createStorage('ai-farming'),
  limits: { fileSize: env.uploads.maxImageSizeMb * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WEBP crop images are allowed.'));
    }
  },
});

const agriStoreUpload = multer({
  storage: createStorage('agri-store'),
  limits: { fileSize: env.uploads.maxImageSizeMb * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_DOC_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, WEBP, or PDF files are allowed for Agricultural Store uploads.'));
    }
  },
});

const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

const livestockVideoUpload = multer({
  storage: createStorage('crops'),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_VIDEO_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only MP4, WEBM, or MOV videos up to 50MB are allowed.'));
    }
  },
});

const ALLOWED_EQUIPMENT_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

function createEquipmentStorage() {
  const targetDir = path.join(env.uploads.dir, 'equipment');
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.mp4', '.webm', '.mov'].includes(ext) ? ext : '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
    },
  });
}

const equipmentUpload = multer({
  storage: createEquipmentStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 16 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_EQUIPMENT_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, WEBP, PDF, or MP4/WEBM/MOV files are allowed for Equipment uploads.'));
    }
  },
});

module.exports = { cropImageUpload, livestockVideoUpload, verificationDocUpload, aiImageUpload, agriStoreUpload, equipmentUpload };
