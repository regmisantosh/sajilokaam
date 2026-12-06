const Task = require('../models/Task');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { escapeRegex, isValidObjectId, handleControllerError } = require('../utils/helpers');

const ALLOWED_CATEGORIES = [
  'survey',
  'data-entry',
  'review',
  'testing',
  'social-media',
  'writing',
  'design',
  'other',
];

// Interpret date-only strings (YYYY-MM-DD) as end-of-day UTC so selecting
// today's date does not immediately expire at 00:00 UTC.
const parseDeadline = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return new Date(`${raw.trim()}T23:59:59.999Z`);
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// Settle a single task that has passed its deadline.
// Refunds the still-locked escrow (slots never paid out to a worker) back to the
// poster and logs a transaction. Idempotent + concurrency-safe: the status is
// atomically claimed, so it can only run once per task even if the background
// sweep and a request hit it at the same time.
const settleExpiredTask = async (taskId) => {
  if (!isValidObjectId(taskId)) return null;
  const task = await Task.findOneAndUpdate(
    { _id: taskId, status: { $in: ['open', 'closed'] }, deadline: { $lt: new Date() } },
    { status: 'expired' },
    { new: true }
  );
  if (!task) return null;
  await refundUnusedEscrow(task, 'expired');
  return task;
};

// Refund the still-locked escrow (slots nobody submitted work for) back to the poster
// and log it. Shared by expiry and manual close — `task` must already be atomically
// moved out of open/closed so this runs at most once per task.
const refundUnusedEscrow = async (task, reason) => {
  const [approvedCount, rejectedCount, pendingCount] = await Promise.all([
    Submission.countDocuments({ task: task._id, status: 'approved' }),
    Submission.countDocuments({ task: task._id, status: 'rejected' }),
    Submission.countDocuments({ task: task._id, status: 'pending' }),
  ]);

  const remainingSlots = task.maxWorkers - approvedCount - rejectedCount - pendingCount;
  const refundAmount = remainingSlots > 0 ? remainingSlots * task.reward : 0;

  if (refundAmount > 0) {
    await User.findByIdAndUpdate(task.postedBy, { $inc: { walletBalance: refundAmount } });
    await Transaction.create({
      user: task.postedBy,
      type: 'deposit',
      amount: refundAmount,
      status: 'approved',
      remarks: `Refund for ${reason} task: ${task.title}`,
    });
  }

  // Auto-cancel dead enrollments: anyone who enrolled but never submitted loses their
  // (now-refunded) spot. Users who submitted stay so the task keeps its history.
  const submitters = await Submission.find({ task: task._id }).distinct('user');
  const submitterSet = new Set(submitters.map((u) => u.toString()));
  const kept = task.enrolledUsers.filter((u) => submitterSet.has(u.toString()));
  if (kept.length !== task.enrolledUsers.length) {
    task.enrolledUsers = kept;
    await task.save();
  }
};

// Sweep all past-deadline tasks and settle them.
const sweepExpiredTasks = async () => {
  const expired = await Task.find({
    status: { $in: ['open', 'closed'] },
    deadline: { $lt: new Date() },
  }).select('_id');

  for (const t of expired) {
    try {
      await settleExpiredTask(t._id);
    } catch (error) {
      console.error(`Failed to settle expired task ${t._id}:`, error.message);
    }
  }
  return expired.length;
};

// POST /api/tasks - Create task (verified users only)
const createTask = async (req, res) => {
  try {
    const { title, description, category, reward, maxWorkers, deadline, instructions } = req.body;

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }
    if (typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ message: 'Task description is required' });
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Invalid task category' });
    }

    const parsedReward = Number(reward);
    if (!Number.isFinite(parsedReward) || parsedReward < 1) {
      return res.status(400).json({ message: 'Reward must be a valid number of at least Rs. 1' });
    }

    const parsedMaxWorkers = Number(maxWorkers);
    if (!Number.isInteger(parsedMaxWorkers) || parsedMaxWorkers < 1) {
      return res.status(400).json({ message: 'Max workers must be a whole number of at least 1' });
    }

    const parsedDeadline = parseDeadline(deadline);
    if (!parsedDeadline || parsedDeadline <= new Date()) {
      return res.status(400).json({ message: 'Deadline must be a valid future date' });
    }

    const totalCost = parsedReward * parsedMaxWorkers;
    if (!Number.isFinite(totalCost) || totalCost < 1) {
      return res.status(400).json({ message: 'Invalid total task cost' });
    }

    // Atomically check balance and deduct escrow to prevent double-spending
    const debitedUser = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: totalCost } },
      { $inc: { walletBalance: -totalCost } },
      { new: true }
    );

    if (!debitedUser) {
      const currentUser = await User.findById(req.user._id);
      if (!currentUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      return res.status(400).json({
        message: `Insufficient wallet balance. You need Rs. ${totalCost} but have Rs. ${currentUser.walletBalance}`,
      });
    }

    let task;
    try {
      task = await Task.create({
        title: title.trim(),
        description: description.trim(),
        category,
        reward: parsedReward,
        maxWorkers: parsedMaxWorkers,
        deadline: parsedDeadline,
        instructions: typeof instructions === 'string' ? instructions : '',
        postedBy: req.user._id,
      });
    } catch (creationError) {
      // Roll back the deducted escrow if task creation fails
      await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: totalCost } });
      throw creationError;
    }

    // Log the escrow transaction
    await Transaction.create({
      user: req.user._id,
      type: 'task_payment',
      amount: totalCost,
      status: 'approved',
      remarks: `Escrow for task: ${task.title}`,
    });

    res.status(201).json(task);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/tasks - List open tasks
const getTasks = async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = { status: 'open', deadline: { $gt: new Date() } };

    if (typeof category === 'string' && ALLOWED_CATEGORIES.includes(category)) {
      filter.category = category;
    }
    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const tasks = await Task.find(filter)
      .populate('postedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Personalize each task with the viewer's relationship to it (when logged in).
    if (req.user) {
      const uid = req.user._id.toString();
      const subs = await Submission.find({
        task: { $in: tasks.map((t) => t._id) },
        user: req.user._id,
      }).lean();
      const subStatus = {};
      subs.forEach((s) => {
        subStatus[s.task.toString()] = s.status;
      });

      tasks.forEach((task) => {
        if (task.postedBy?._id?.toString() === uid) {
          task.viewerStatus = 'mine';
        } else if (subStatus[task._id.toString()] === 'approved') {
          task.viewerStatus = 'completed';
        } else if (subStatus[task._id.toString()] === 'rejected') {
          task.viewerStatus = 'rejected';
        } else if (subStatus[task._id.toString()] === 'pending') {
          task.viewerStatus = 'submitted';
        } else if (task.enrolledUsers?.some((u) => u.toString() === uid)) {
          task.viewerStatus = 'enrolled';
        } else {
          task.viewerStatus = 'not_enrolled';
        }
      });
    }

    res.json(tasks);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/tasks/my-posted
const getMyPostedTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/tasks/my-enrolled
const getMyEnrolledTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ enrolledUsers: req.user._id })
      .populate('postedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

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
    handleControllerError(res, error);
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    // Settle first so an expired task reflects its final status + refund on load
    await settleExpiredTask(req.params.id);

    const task = await Task.findById(req.params.id)
      .populate('postedBy', 'name')
      .populate('enrolledUsers', 'name');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Scope submissions to prevent leaking other workers' proofs or emails:
    // - Owner / Admin: all submissions for this task (with submitter name only)
    // - Authenticated worker: only their own submission
    // - Guest: no submissions
    let submissions = [];
    if (req.user) {
      const isOwner = task.postedBy?._id?.toString() === req.user._id.toString();
      const isAdmin = req.user.role === 'admin';
      const subFilter =
        isOwner || isAdmin ? { task: task._id } : { task: task._id, user: req.user._id };
      submissions = await Submission.find(subFilter).populate('user', 'name');
    }

    res.json({ task, submissions });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/tasks/:id/enroll
const enrollInTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    // If the deadline has passed, settle it now and reject the enrollment
    if (await settleExpiredTask(req.params.id)) {
      return res.status(400).json({ message: 'Task has expired. Enrollment is closed.' });
    }

    // Atomically enroll only if open, not expired, not owner, not already enrolled, and slots remain
    const updated = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'open',
        deadline: { $gt: new Date() },
        postedBy: { $ne: req.user._id },
        enrolledUsers: { $ne: req.user._id },
        $expr: { $lt: [{ $size: '$enrolledUsers' }, '$maxWorkers'] },
      },
      { $addToSet: { enrolledUsers: req.user._id } },
      { new: true }
    );

    if (!updated) {
      const task = await Task.findById(req.params.id);
      if (!task) {
        return res.status(404).json({ message: 'Task not found' });
      }
      if (task.status === 'expired' || new Date(task.deadline) < new Date()) {
        return res.status(400).json({ message: 'Task has expired. Enrollment is closed.' });
      }
      if (task.postedBy.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'You cannot enroll in your own task' });
      }
      if (task.enrolledUsers.some((u) => u.toString() === req.user._id.toString())) {
        return res.status(400).json({ message: 'Already enrolled in this task' });
      }
      if (task.enrolledUsers.length >= task.maxWorkers) {
        return res.status(400).json({ message: 'Task is full' });
      }
      return res.status(400).json({ message: 'Task is no longer open' });
    }

    if (updated.enrolledUsers.length >= updated.maxWorkers) {
      await Task.findOneAndUpdate(
        {
          _id: updated._id,
          status: 'open',
          $expr: { $gte: [{ $size: '$enrolledUsers' }, '$maxWorkers'] },
        },
        { status: 'closed' }
      );
    }

    res.json({ message: 'Successfully enrolled in task' });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/tasks/:id/close — poster or admin ends a task early.
const closeTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isOwner = task.postedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the poster or an admin can close this task' });
    }

    // Atomic claim: an active task can be closed only once, even under concurrency.
    const closed = await Task.findOneAndUpdate(
      { _id: task._id, status: { $in: ['open', 'closed'] } },
      { status: 'cancelled' },
      { new: true }
    );
    if (!closed) {
      return res.status(400).json({ message: 'Task is already completed, expired, or closed' });
    }

    await refundUnusedEscrow(closed, 'closed');
    const refundTarget = isOwner ? 'your wallet' : "the poster's wallet";
    res.json({ message: `Task closed. Unused escrow refunded to ${refundTarget}.` });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/tasks/:id/cancel-enrollment
const cancelEnrollment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    // Settle first so you can't withdraw from a task that just expired
    await settleExpiredTask(req.params.id);

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!task.enrolledUsers.some((u) => u.toString() === req.user._id.toString())) {
      return res.status(400).json({ message: 'You are not enrolled in this task' });
    }

    if (task.status !== 'open' && task.status !== 'closed') {
      return res.status(400).json({ message: 'Task is no longer active' });
    }

    const submission = await Submission.findOne({ task: task._id, user: req.user._id });
    if (submission) {
      return res.status(400).json({ message: 'You have already submitted; enrollment can no longer be cancelled' });
    }

    const updated = await Task.findOneAndUpdate(
      { _id: task._id, status: { $in: ['open', 'closed'] }, enrolledUsers: req.user._id },
      { $pull: { enrolledUsers: req.user._id } },
      { new: true }
    );

    if (updated && updated.status === 'closed' && updated.enrolledUsers.length < updated.maxWorkers) {
      await Task.findOneAndUpdate({ _id: task._id, status: 'closed' }, { status: 'open' });
    }

    res.json({ message: 'Enrollment cancelled' });
  } catch (error) {
    handleControllerError(res, error);
  }
};

// POST /api/tasks/:id/submit
const submitTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    // Settle if the deadline passed; work can't be submitted to an expired task
    await settleExpiredTask(req.params.id);

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.status === 'cancelled') {
      return res.status(400).json({ message: 'Task has been closed. Submissions are no longer accepted.' });
    }

    if (task.status === 'expired' || new Date(task.deadline) < new Date()) {
      return res.status(400).json({ message: 'Task has expired. Submissions are closed.' });
    }

    if (!task.enrolledUsers.some((u) => u.toString() === req.user._id.toString())) {
      return res.status(400).json({ message: 'You are not enrolled in this task' });
    }

    if (typeof req.body.proofText !== 'string' || !req.body.proofText.trim()) {
      return res.status(400).json({ message: 'Please describe your work before submitting' });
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
      proofText: req.body.proofText.trim(),
      proofImage: req.file ? req.file.path : null, // Cloudinary public URL
    });

    res.status(201).json(submission);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already submitted for this task' });
    }
    handleControllerError(res, error);
  }
};

// PUT /api/tasks/:taskId/submissions/:submissionId/review
const reviewSubmission = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.taskId) || !isValidObjectId(req.params.submissionId)) {
      return res.status(400).json({ message: 'Invalid task or submission ID' });
    }

    const { action, reviewNote } = req.body; // 'approve' or 'reject'

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Use approve or reject.' });
    }

    if (action === 'reject' && (typeof reviewNote !== 'string' || !reviewNote.trim())) {
      return res.status(400).json({ message: 'Rejection reason is required.' });
    }

    // Settle if the deadline passed before we act on any escrow movement
    await settleExpiredTask(req.params.taskId);

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Only the task poster can review submissions
    if (task.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the task poster can review submissions' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    const note =
      action === 'approve'
        ? typeof reviewNote === 'string'
          ? reviewNote.trim()
          : ''
        : reviewNote.trim();

    // Atomically claim the pending submission so concurrent reviews cannot double-credit
    const submission = await Submission.findOneAndUpdate(
      { _id: req.params.submissionId, task: task._id, status: 'pending' },
      { status: newStatus, reviewNote: note },
      { new: true }
    );

    if (!submission) {
      const existing = await Submission.findById(req.params.submissionId);
      if (!existing) {
        return res.status(404).json({ message: 'Submission not found' });
      }
      if (existing.task.toString() !== task._id.toString()) {
        return res.status(400).json({ message: 'Submission does not belong to this task' });
      }
      return res.status(400).json({ message: 'Submission already reviewed' });
    }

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

      // Mark task as completed once all worker slots have approved submissions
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

module.exports = {
  createTask,
  getTasks,
  getMyPostedTasks,
  getMyEnrolledTasks,
  getTaskById,
  enrollInTask,
  cancelEnrollment,
  submitTask,
  reviewSubmission,
  closeTask,
  sweepExpiredTasks,
  settleExpiredTask,
};
