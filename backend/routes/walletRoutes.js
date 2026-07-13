const express = require('express');
const router = express.Router();
const { getWallet, requestDeposit, requestWithdrawal } = require('../controllers/walletController');
const { protect, verified } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', protect, getWallet);
router.post('/deposit', protect, verified, upload.single('proof'), requestDeposit);
router.post('/withdraw', protect, requestWithdrawal);

module.exports = router;
