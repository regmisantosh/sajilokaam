const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/taskController');
const { protect, optionalAuth, verified } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', optionalAuth, getTasks);
router.get('/my-posted', protect, getMyPostedTasks);
router.get('/my-enrolled', protect, getMyEnrolledTasks);
router.get('/:id', optionalAuth, getTaskById);
router.post('/', protect, verified, createTask);
router.post('/:id/enroll', protect, enrollInTask);
router.post('/:id/cancel-enrollment', protect, cancelEnrollment);
router.post('/:id/close', protect, closeTask);
router.post('/:id/submit', protect, upload.single('proof'), submitTask);
router.put('/:taskId/submissions/:submissionId/review', protect, reviewSubmission);

module.exports = router;
