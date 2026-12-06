const mongoose = require('mongoose');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const handleControllerError = (res, error) => {
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource ID' });
  }
  if (error.name === 'ValidationError') {
    const firstMessage = Object.values(error.errors || {})[0]?.message;
    return res.status(400).json({ message: firstMessage || error.message });
  }
  if (error.code === 11000) {
    return res.status(400).json({ message: 'Duplicate entry' });
  }
  const message =
    process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message;
  return res.status(500).json({ message });
};

module.exports = { escapeRegex, isValidObjectId, handleControllerError };
