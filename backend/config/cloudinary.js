const { v2: cloudinary } = require('cloudinary');

// Reads CLOUDINARY_URL (cloudinary://<key>:<secret>@<cloud_name>) from the
// environment automatically. We set the explicit fields too so config is
// robust even if only the individual vars are provided.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

module.exports = cloudinary;
