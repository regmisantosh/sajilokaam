const { v2: cloudinary } = require('cloudinary');

// Reads CLOUDINARY_URL (cloudinary://<key>:<secret>@<cloud_name>) from the
// environment automatically. Only pass explicit credentials when they are
// actually defined so we never overwrite CLOUDINARY_URL with undefined values.
const configOptions = { secure: true };
if (process.env.CLOUDINARY_CLOUD_NAME) {
  configOptions.cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
}
if (process.env.CLOUDINARY_API_KEY) {
  configOptions.api_key = process.env.CLOUDINARY_API_KEY;
}
if (process.env.CLOUDINARY_API_SECRET) {
  configOptions.api_secret = process.env.CLOUDINARY_API_SECRET;
}

cloudinary.config(configOptions);

module.exports = cloudinary;
