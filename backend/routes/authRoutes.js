const express = require('express');
const router = express.Router();
const { register, login, getProfile, updateProfile, submitVerification } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/verify', protect, upload.single('document'), submitVerification);

module.exports = router;
