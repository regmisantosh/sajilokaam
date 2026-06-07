const Task = require('../models/Task');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// POST /api/tasks - Create task (verified users only)
const createTask = async (req, res) => {
  try {
    const { title, description, category, reward, maxWorkers, deadline, instructions } = req.body;

    const totalCost = reward * maxWorkers;

    // Check wallet balance
    const user = await User.findById(req.user._id);
    if (user.walletBalance < totalCost) {
      return res.status(400).json({
        message: `Insufficient wallet balance. You need Rs. ${totalCost} but have Rs. ${user.walletBalance}`,
      });
    }

    // Deduct from wallet (escrow)
    user.walletBalance -= totalCost;
    await user.save();

    // Log the transaction
    await Transaction.create({
      user: user._id,
      type: 'task_payment',
      amount: totalCost,
      status: 'approved',
      remarks: `Escrow for task: ${title}`,
    });

    const task = await Task.create({
      title,
      description,
      category,
      reward,
      maxWorkers,
      deadline,
      instructions,
      postedBy: req.user._id,
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/tasks - List open tasks
const getTasks = async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = { status: 'open' };

    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const tasks = await Task.find(filter)
      .populate('postedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/tasks/my-posted
const getMyPostedTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/tasks/my-enrolled
const getMyEnrolledTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ enrolledUsers: req.user._id })
      .populate('postedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Fetch user's submissions for all enrolled tasks
    const taskIds = tasks.map((t) => t._id);
    const submissions = await Submission.find({
      task: { $in: taskIds },
      user: req.user._id,
    }).lean();

    const submissionMap = {};
    submissions.forEach((sub) => {
      submissionMap[sub.task.toString()] = {
        status: sub.status,
        reviewNote: sub.reviewNote,
      };
    });

    const tasksWithStatus = tasks.map((task) => ({
      ...task,
      submissionStatus: submissionMap[task._id.toString()] || null,
    }));

    res.json(tasksWithStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('postedBy', 'name email')
      .populate('enrolledUsers', 'name');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Get submissions for this task
    const submissions = await Submission.find({ task: task._id })
      .populate('user', 'name email');

    res.json({ task, submissions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/tasks/:id/enroll
const enrollInTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.status !== 'open') {
      return res.status(400).json({ message: 'Task is no longer open' });
    }

    if (task.postedBy.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot enroll in your own task' });
    }

    if (task.enrolledUsers.includes(req.user._id)) {
      return res.status(400).json({ message: 'Already enrolled in this task' });
    }

    if (task.enrolledUsers.length >= task.maxWorkers) {
      return res.status(400).json({ message: 'Task is full' });
    }

    task.enrolledUsers.push(req.user._id);
    if (task.enrolledUsers.length >= task.maxWorkers) {
      task.status = 'closed';
    }
    await task.save();

    res.json({ message: 'Successfully enrolled in task' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/tasks/:id/submit
const submitTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!task.enrolledUsers.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are not enrolled in this task' });
    }

    const existingSubmission = await Submission.findOne({
      task: task._id,
      user: req.user._id,
    });
    if (existingSubmission) {
      return res.status(400).json({ message: 'You have already submitted for this task' });
    }

    const submission = await Submission.create({
      task: task._id,
      user: req.user._id,
      proofText: req.body.proofText || '',
      proofImage: req.file ? req.file.filename : null,
    });

    res.status(201).json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/tasks/:taskId/submissions/:submissionId/review
const reviewSubmission = async (req, res) => {
  try {
    const { action, reviewNote } = req.body; // 'approve' or 'reject'

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Use approve or reject.' });
    }

    if (action === 'reject' && (!reviewNote || !reviewNote.trim())) {
      return res.status(400).json({ message: 'Rejection reason is required.' });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Only the task poster can review submissions
    if (task.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the task poster can review submissions' });
    }

    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.task.toString() !== task._id.toString()) {
      return res.status(400).json({ message: 'Submission does not belong to this task' });
    }

    if (submission.status !== 'pending') {
      return res.status(400).json({ message: 'Submission already reviewed' });
    }

    if (action === 'approve') {
      submission.status = 'approved';
      submission.reviewNote = reviewNote || '';

      // Credit worker's wallet
      const worker = await User.findById(submission.user);
      worker.walletBalance += task.reward;
      await worker.save();

      // Log earning transaction
      await Transaction.create({
        user: submission.user,
        type: 'earning',
        amount: task.reward,
        status: 'approved',
        remarks: `Earning from task: ${task.title}`,
      });
    } else {
      submission.status = 'rejected';
      submission.reviewNote = reviewNote.trim();

      // Refund task poster
      const poster = await User.findById(task.postedBy);
      poster.walletBalance += task.reward;
      await poster.save();

      // Log refund transaction
      await Transaction.create({
        user: task.postedBy,
        type: 'deposit',
        amount: task.reward,
        status: 'approved',
        remarks: `Refund for rejected submission on task: ${task.title}`,
      });
    }

    await submission.save();
    res.json({ message: `Submission ${action}d successfully`, submission });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createTask,
  getTasks,
  getMyPostedTasks,
  getMyEnrolledTasks,
  getTaskById,
  enrollInTask,
  submitTask,
  reviewSubmission,
};
