const multer = require('multer');
const path = require('path');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Store uploads in Cloudinary. Default delivery type is `upload`, which yields
// a permanent, publicly-accessible URL (anyone with the link can open it, and
// it never expires) — no signing required.
const storage = new CloudinaryStorage({
  cloudinary,
  params: (req, file) => {
    const isPdf = file.mimetype === 'application/pdf';
    return {
      folder: 'sajilokaam',
      // PDFs must be uploaded as `raw`; images as `image`.
      resource_type: isPdf ? 'raw' : 'image',
      // Keep a unique, collision-free public id.
      public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      // Preserve the original extension for raw (PDF) files.
      format: isPdf ? 'pdf' : undefined,
    };
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only images (jpeg, jpg, png) and PDF files are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

module.exports = upload;
