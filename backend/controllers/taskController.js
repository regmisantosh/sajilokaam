const Task = require('../models/Task');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Settle a single task that has passed its deadline.
// Refunds the still-locked escrow (slots never paid out to a worker) back to the
// poster and logs a transaction. Idempotent + concurrency-safe: the status is
// atomically claimed, so it can only run once per task even if the background
// sweep and a request hit it at the same time. Returns the task if it settled it,
// otherwise null (not expired yet, or already settled).
const settleExpiredTask = async (taskId) => {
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
// Escrow already consumed: approved -> paid to worker, rejected -> refunded on review.
// Pending submissions are HELD: their escrow stays locked so the poster can still
// approve (pay worker) or reject (refund poster) them afterwards — so exclude them.
const refundUnusedEscrow = async (task, reason) => {
  const [approvedCount, rejectedCount, pendingCount] = await Promise.all([
    Submission.countDocuments({ task: task._id, status: 'approved' }),
    Submission.countDocuments({ task: task._id, status: 'rejected' }),
    Submission.countDocuments({ task: task._id, status: 'pending' }),
  ]);

  // Refund only the slots nobody submitted work for (not enrolled / enrolled-but-not-submitted).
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

  // ponytail: pending submissions are left untouched (held) — poster resolves them
  // via reviewSubmission. Money stays locked until they do; there is no auto-timeout.
};

// Sweep all past-deadline tasks and settle them. Called on an interval from the
// server so escrow is returned even if nobody opens the task.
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
      subs.forEach((s) => { subStatus[s.task.toString()] = s.status; });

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
    // Settle first so an expired task reflects its final status + refund on load
    await settleExpiredTask(req.params.id);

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
    // If the deadline has passed, settle it now and reject the enrollment
    if (await settleExpiredTask(req.params.id)) {
      return res.status(400).json({ message: 'Task has expired. Enrollment is closed.' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (new Date(task.deadline) < new Date()) {
      return res.status(400).json({ message: 'Task has expired. Enrollment is closed.' });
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

// POST /api/tasks/:id/close — poster or admin ends a task early.
// Same escrow settlement as expiry: refund the unused (never-submitted) slots,
// block further enrollment/submission, hold pending submissions for review.
const closeTask = async (req, res) => {
  try {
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
    res.json({ message: 'Task closed. Unused escrow refunded to your wallet.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/tasks/:id/cancel-enrollment — an enrolled worker withdraws before
// submitting. Only allowed while they have no submission: once work is submitted it
// can't be withdrawn. No escrow moves — enrolling never took money, and the freed
// slot's escrow returns to the poster at expiry (or is consumed if someone else takes it).
const cancelEnrollment = async (req, res) => {
  try {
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

    task.enrolledUsers = task.enrolledUsers.filter((u) => u.toString() !== req.user._id.toString());
    // A spot opened up — reopen a previously-full task for new enrollments.
    if (task.status === 'closed') {
      task.status = 'open';
    }
    await task.save();

    res.json({ message: 'Enrollment cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/tasks/:id/submit
const submitTask = async (req, res) => {
  try {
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

    if (!task.enrolledUsers.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are not enrolled in this task' });
    }

    if (!req.body.proofText || !req.body.proofText.trim()) {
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
      proofText: req.body.proofText || '',
      proofImage: req.file ? req.file.path : null, // Cloudinary public URL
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

    // Settle if the deadline passed before we act on any escrow movement
    await settleExpiredTask(req.params.taskId);

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Expired tasks refund only the unsubmitted slots; submissions that were made
    // before expiry are held and can still be reviewed here (approve pays the worker,
    // reject refunds the poster). Only pending ones remain (enforced below).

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
  cancelEnrollment,
  submitTask,
  reviewSubmission,
  closeTask,
  sweepExpiredTasks,
};
