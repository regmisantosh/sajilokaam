const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUserDetail,
  verifyUser,
  changeUserRole,
  getAllTasks,
  getTransactions,
  handleTransaction,
  handleSubmission,
  getStats,
} = require('../controllers/adminController');
const { closeTask } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');

router.use(protect, admin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/users/:id', getUserDetail);
router.put('/users/:id/verify', verifyUser);
router.put('/users/:id/role', changeUserRole);
router.get('/tasks', getAllTasks);
router.post('/tasks/:id/close', closeTask);
router.get('/transactions', getTransactions);
router.put('/transactions/:id', handleTransaction);
router.put('/submissions/:id', handleSubmission);

module.exports = router;
