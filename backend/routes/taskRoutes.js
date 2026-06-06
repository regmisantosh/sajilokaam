const express = require('express');
const router = express.Router();
const {
  createTask,
  getTasks,
  getMyPostedTasks,
  getMyEnrolledTasks,
  getTaskById,
  enrollInTask,
  submitTask,
} = require('../controllers/taskController');
const { protect, verified } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getTasks);
router.get('/my-posted', protect, getMyPostedTasks);
router.get('/my-enrolled', protect, getMyEnrolledTasks);
router.get('/:id', getTaskById);
router.post('/', protect, verified, createTask);
router.post('/:id/enroll', protect, enrollInTask);
router.post('/:id/submit', protect, upload.single('proof'), submitTask);

module.exports = router;
