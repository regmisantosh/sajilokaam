const User = require('../models/User');
const Transaction = require('../models/Transaction');

// GET /api/wallet
const getWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const transactions = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 });

    res.json({
      balance: user.walletBalance,
      transactions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/wallet/deposit
const requestDeposit = async (req, res) => {
  try {
    const { amount, paymentMode } = req.body;

    if (!amount || amount < 100) {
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
      amount,
      status: 'pending',
      remarks: `Deposit via ${paymentMode}`,
      proofImage: req.file.path, // Cloudinary public URL
    });

    res.status(201).json({
      message: 'Deposit request submitted. Waiting for admin approval.',
      transaction,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/wallet/withdraw
const requestWithdrawal = async (req, res) => {
  try {
    const { amount, remarks } = req.body;

    if (!amount || amount < 20) {
      return res.status(400).json({ message: 'Minimum withdrawal is Rs. 20' });
    }

    const user = await User.findById(req.user._id);
    if (user.walletBalance < amount) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    // Hold the amount (deduct immediately to prevent double-spending)
    user.walletBalance -= amount;
    await user.save();

    const transaction = await Transaction.create({
      user: req.user._id,
      type: 'withdrawal',
      amount,
      status: 'pending',
      remarks: remarks || 'Withdrawal request',
    });

    res.status(201).json({
      message: 'Withdrawal request submitted. Waiting for admin approval.',
      transaction,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getWallet, requestDeposit, requestWithdrawal };
