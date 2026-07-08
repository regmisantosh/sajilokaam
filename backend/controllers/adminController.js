const User = require('../models/User');
const Task = require('../models/Task');
const Transaction = require('../models/Transaction');
const Submission = require('../models/Submission');

// GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/users/:id  — user profile + their transactions
// Query: type (earning|deposit|withdrawal|task_payment|all), search (remarks), page, limit
const getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { type, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);

    const filter = { user: user._id };
    if (type && type !== 'all') filter.type = type;
    if (search) filter.remarks = { $regex: search, $options: 'i' };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    res.json({ user, transactions, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/users/:id/verify
const verifyUser = async (req, res) => {
  try {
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
    res.status(500).json({ message: error.message });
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
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/admin/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/transactions
const getTransactions = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const transactions = await Transaction.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/transactions/:id
const handleTransaction = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({ message: 'Transaction already processed' });
    }

    const user = await User.findById(transaction.user);

    if (action === 'approve') {
      transaction.status = 'approved';

      if (transaction.type === 'deposit') {
        user.walletBalance += transaction.amount;
        await user.save();
      }
      // For withdrawal, money was already deducted at request time
    } else if (action === 'reject') {
      transaction.status = 'rejected';

      if (transaction.type === 'withdrawal') {
        // Refund the held amount
        user.walletBalance += transaction.amount;
        await user.save();
      }
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    await transaction.save();
    res.json({ message: `Transaction ${action}d successfully`, transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/submissions/:id
const handleSubmission = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const submission = await Submission.findById(req.params.id).populate('task');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.status !== 'pending') {
      return res.status(400).json({ message: 'Submission already reviewed' });
    }

    if (action === 'approve') {
      submission.status = 'approved';
      submission.reviewNote = req.body.reviewNote || '';

      // Credit worker's wallet
      const worker = await User.findById(submission.user);
      worker.walletBalance += submission.task.reward;
      await worker.save();

      // Log earning transaction
      await Transaction.create({
        user: submission.user,
        type: 'earning',
        amount: submission.task.reward,
        status: 'approved',
        remarks: `Earning from task: ${submission.task.title}`,
      });
    } else if (action === 'reject') {
      submission.status = 'rejected';
      submission.reviewNote = req.body.reviewNote || '';

      // Refund task poster
      const poster = await User.findById(submission.task.postedBy);
      poster.walletBalance += submission.task.reward;
      await poster.save();

      // Log refund transaction
      await Transaction.create({
        user: submission.task.postedBy,
        type: 'deposit',
        amount: submission.task.reward,
        status: 'approved',
        remarks: `Refund for rejected submission on task: ${submission.task.title}`,
      });
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    await submission.save();
    res.json({ message: `Submission ${action}d successfully`, submission });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const totalTasks = await Task.countDocuments();
    const openTasks = await Task.countDocuments({ status: 'open' });
    const pendingTransactions = await Transaction.countDocuments({ status: 'pending' });
    const pendingVerifications = await User.countDocuments({ verificationStatus: 'pending' });

    res.json({
      totalUsers,
      verifiedUsers,
      totalTasks,
      openTasks,
      pendingTransactions,
      pendingVerifications,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUsers,
  getUserDetail,
  verifyUser,
  changeUserRole,
  getAllTasks,
  deleteTask,
  getTransactions,
  handleTransaction,
  handleSubmission,
  getStats,
};
