const User = require('../models/User');
const Task = require('../models/Task');
const Transaction = require('../models/Transaction');
const Submission = require('../models/Submission');
const { settleExpiredTask } = require('./taskController');
const { escapeRegex, isValidObjectId, handleControllerError } = require('../utils/helpers');

// GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/admin/users/:id  — user profile + their transactions
// Query: type (earning|deposit|withdrawal|task_payment|all), search (remarks), page, limit
const getUserDetail = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { type, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const filter = { user: user._id };
    if (typeof type === 'string' && type !== 'all') filter.type = type;
    if (typeof search === 'string' && search.trim()) {
      filter.remarks = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    res.json({ user, transactions, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// PUT /api/admin/users/:id/verify
const verifyUser = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const { action } = req.body; // 'approve' or 'reject'
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (action === 'approve') {
      user.isVerified = true;
      user.verificationStatus = 'approved';
    } else if (action === 'reject') {
      user.isVerified = false;
      user.verificationStatus = 'rejected';
      user.verificationDoc = null;
    } else {
      return res.status(400).json({ message: 'Invalid action. Use approve or reject.' });
    }

    await user.save();
    res.json({ message: `User verification ${action}d successfully`, user });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// PUT /api/admin/users/:id/role
const changeUserRole = (req, res) => {
  // Role changes are disabled: admins cannot promote or demote anyone.
  // Admins are managed directly in the database.
  return res.status(403).json({ message: 'Changing user roles is not allowed' });
};

// GET /api/admin/tasks
const getAllTasks = async (req, res) => {
  try {
    const tasks = await Task.find()
      .populate('postedBy', 'name email')
      .populate('enrolledUsers', 'name email')
      .sort({ createdAt: -1 });

    // Attach each task's submissions (with the submitting user) so the admin
    // can see who is in what stage, their note, and any uploaded proof.
    const submissions = await Submission.find({ task: { $in: tasks.map((t) => t._id) } })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    const byTask = {};
    submissions.forEach((s) => {
      (byTask[s.task] = byTask[s.task] || []).push(s);
    });

    const result = tasks.map((t) => ({
      ...t.toObject(),
      submissions: byTask[t._id] || [],
    }));

    res.json(result);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/admin/transactions
const getTransactions = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (typeof status === 'string' && ['pending', 'approved', 'rejected'].includes(status)) {
      filter.status = status;
    }

    const transactions = await Transaction.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// PUT /api/admin/transactions/:id
const handleTransaction = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid transaction ID' });
    }

    const { action } = req.body; // 'approve' or 'reject'
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    // Atomically claim the pending transaction so concurrent approvals cannot double-credit
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      { status: newStatus },
      { new: true }
    );

    if (!transaction) {
      const existing = await Transaction.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: 'Transaction not found' });
      }
      return res.status(400).json({ message: 'Transaction already processed' });
    }

    if (action === 'approve' && transaction.type === 'deposit') {
      await User.findByIdAndUpdate(transaction.user, { $inc: { walletBalance: transaction.amount } });
    } else if (action === 'reject' && transaction.type === 'withdrawal') {
      // Refund the held withdrawal amount
      await User.findByIdAndUpdate(transaction.user, { $inc: { walletBalance: transaction.amount } });
    }

    res.json({ message: `Transaction ${action}d successfully`, transaction });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// PUT /api/admin/submissions/:id
const handleSubmission = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }

    const { action } = req.body; // 'approve' or 'reject'
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action' });
    }

    const existing = await Submission.findById(req.params.id).populate('task');
    if (!existing) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    if (!existing.task) {
      return res.status(404).json({ message: 'Associated task not found' });
    }

    await settleExpiredTask(existing.task._id);

    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    const note = typeof req.body.reviewNote === 'string' ? req.body.reviewNote.trim() : '';

    // Atomically claim the pending submission so concurrent actions cannot double-credit
    const submission = await Submission.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      { status: newStatus, reviewNote: note },
      { new: true }
    );

    if (!submission) {
      return res.status(400).json({ message: 'Submission already reviewed' });
    }

    const task = existing.task;
    if (action === 'approve') {
      const worker = await User.findByIdAndUpdate(
        submission.user,
        { $inc: { walletBalance: task.reward } },
        { new: true }
      );
      if (worker) {
        await Transaction.create({
          user: submission.user,
          type: 'earning',
          amount: task.reward,
          status: 'approved',
          remarks: `Earning from task: ${task.title}`,
        });
      }

      const approvedCount = await Submission.countDocuments({ task: task._id, status: 'approved' });
      if (approvedCount >= task.maxWorkers) {
        await Task.findOneAndUpdate(
          { _id: task._id, status: { $in: ['open', 'closed'] } },
          { status: 'completed' }
        );
      }
    } else {
      const poster = await User.findByIdAndUpdate(
        task.postedBy,
        { $inc: { walletBalance: task.reward } },
        { new: true }
      );
      if (poster) {
        await Transaction.create({
          user: task.postedBy,
          type: 'deposit',
          amount: task.reward,
          status: 'approved',
          remarks: `Refund for rejected submission on task: ${task.title}`,
        });
      }
    }

    res.json({ message: `Submission ${action}d successfully`, submission });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const [
      totalUsers,
      verifiedUsers,
      totalTasks,
      openTasks,
      pendingTransactions,
      pendingVerifications,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isVerified: true }),
      Task.countDocuments(),
      Task.countDocuments({ status: 'open', deadline: { $gt: new Date() } }),
      Transaction.countDocuments({ status: 'pending' }),
      User.countDocuments({ verificationStatus: 'pending' }),
    ]);

    res.json({
      totalUsers,
      verifiedUsers,
      totalTasks,
      openTasks,
      pendingTransactions,
      pendingVerifications,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
};

module.exports = {
  getUsers,
  getUserDetail,
  verifyUser,
  changeUserRole,
  getAllTasks,
  getTransactions,
  handleTransaction,
  handleSubmission,
  getStats,
};
