const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { handleControllerError } = require('../utils/helpers');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (typeof phone !== 'string' || !/^9\d{9}$/.test(phone.trim())) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits and start with 9' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone.trim(),
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      verificationStatus: user.verificationStatus,
      walletBalance: user.walletBalance,
      token: generateToken(user._id),
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      verificationStatus: user.verificationStatus,
      walletBalance: user.walletBalance,
      token: generateToken(user._id),
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/auth/profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.name !== undefined) {
      if (typeof req.body.name !== 'string' || !req.body.name.trim()) {
        return res.status(400).json({ message: 'Name cannot be empty' });
      }
      user.name = req.body.name.trim();
    }

    if (req.body.phone !== undefined && req.body.phone !== '') {
      if (typeof req.body.phone !== 'string' || !/^9\d{9}$/.test(req.body.phone.trim())) {
        return res.status(400).json({ message: 'Phone number must be exactly 10 digits and start with 9' });
      }
      user.phone = req.body.phone.trim();
    }

    if (req.body.password !== undefined && req.body.password !== '') {
      if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
      }
      // Changing the password requires the current one.
      if (typeof req.body.currentPassword !== 'string' || !req.body.currentPassword) {
        return res.status(400).json({ message: 'Current password is required' });
      }
      const match = await user.matchPassword(req.body.currentPassword);
      if (!match) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      isVerified: updatedUser.isVerified,
      verificationStatus: updatedUser.verificationStatus,
      walletBalance: updatedUser.walletBalance,
      phone: updatedUser.phone,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/auth/verify
const submitVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Account is already verified' });
    }

    if (user.verificationStatus === 'pending') {
      return res.status(400).json({ message: 'Verification already submitted and pending review' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a verification document' });
    }

    user.verificationDoc = req.file.path; // Cloudinary public URL
    user.verificationStatus = 'pending';
    await user.save();

    res.json({ message: 'Verification document submitted successfully' });
  } catch (error) {
    handleControllerError(res, error);
  }
};

module.exports = { register, login, getProfile, updateProfile, submitVerification };
