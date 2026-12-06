const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { handleControllerError } = require('../utils/helpers');

// GET /api/wallet
const getWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const transactions = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 });

    res.json({
      balance: user.walletBalance,
      transactions,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/wallet/deposit
const requestDeposit = async (req, res) => {
  try {
    const { amount, paymentMode } = req.body;
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      return res.status(400).json({ message: 'Minimum deposit is Rs. 100' });
    }

    if (!paymentMode || !['eSewa', 'Khalti', 'BankTransfer'].includes(paymentMode)) {
      return res.status(400).json({ message: 'Please select a valid payment mode' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload your payment proof' });
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      type: 'deposit',
      amount: parsedAmount,
      status: 'pending',
      remarks: `Deposit via ${paymentMode}`,
      proofImage: req.file.path, // Cloudinary public URL
    });

    res.status(201).json({
      message: 'Deposit request submitted. Waiting for admin approval.',
      transaction,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/wallet/withdraw
const requestWithdrawal = async (req, res) => {
  try {
    const { amount, remarks } = req.body;
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 20) {
      return res.status(400).json({ message: 'Minimum withdrawal is Rs. 20' });
    }

    // Atomically hold the amount to prevent concurrent double-spending
    const user = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: parsedAmount } },
      { $inc: { walletBalance: -parsedAmount } },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    let transaction;
    try {
      transaction = await Transaction.create({
        user: req.user._id,
        type: 'withdrawal',
        amount: parsedAmount,
        status: 'pending',
        remarks: typeof remarks === 'string' && remarks.trim() ? remarks.trim() : 'Withdrawal request',
      });
    } catch (creationError) {
      // Roll back the held funds if logging the transaction fails
      await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: parsedAmount } });
      throw creationError;
    }

    res.status(201).json({
      message: 'Withdrawal request submitted. Waiting for admin approval.',
      transaction,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

module.exports = { getWallet, requestDeposit, requestWithdrawal };
