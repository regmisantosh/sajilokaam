const express = require('express');
const router = express.Router();
const { getWallet, requestDeposit, requestWithdrawal } = require('../controllers/walletController');
const { protect, verified } = require('../middleware/auth');

router.get('/', protect, getWallet);
router.post('/deposit', protect, verified, requestDeposit);
router.post('/withdraw', protect, requestWithdrawal);

module.exports = router;
