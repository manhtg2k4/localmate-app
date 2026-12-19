const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

// Files kept on this server when Cloudinary is not configured; served at /uploads by app.js.
const UPLOAD_DIR = path.join(__dirname, '../../uploads');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// `publicBaseUrl` (e.g. http://192.168.1.5:8080) is used to build the URL of the local copy
// when the Cloudinary upload fails.
const uploadImage = async (filePath, folder = 'localmate', publicBaseUrl = '') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      transformation: [{ width: 800, height: 800, crop: 'limit', quality: 'auto' }]
    });
    return result.secure_url;
  } catch (err) {
    console.warn('Cloudinary upload failed, keeping the file on this server:', err.message);
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(filePath).toLowerCase()}`;
    fs.copyFileSync(filePath, path.join(UPLOAD_DIR, name));
    return `${publicBaseUrl}/uploads/${name}`;
  }
};

const deleteImage = async (publicId) => {
  await cloudinary.uploader.destroy(publicId);
};

module.exports = { cloudinary, uploadImage, deleteImage, UPLOAD_DIR };
