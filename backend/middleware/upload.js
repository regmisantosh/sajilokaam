const multer = require('multer');
const path = require('path');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Store uploads in Cloudinary. Default delivery type is `upload`, which yields
// a permanent, publicly-accessible URL (anyone with the link can open it, and
// it never expires) — no signing required.
const storage = new CloudinaryStorage({
  cloudinary,
  params: () => ({
    folder: 'sajilokaam',
    // `auto` routes images and PDFs through the image pipeline, so a PDF is
    // delivered from an /image/upload/ URL. NOTE: PDF delivery must be enabled
    // once in the Cloudinary console (Settings → Security → "PDF and ZIP files
    // delivery"), otherwise Cloudinary returns "Customer is marked as untrusted".
    resource_type: 'auto',
    public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
  }),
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
