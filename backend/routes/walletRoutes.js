const express = require('express');
const router = express.Router();
const { getWallet, requestDeposit, requestWithdrawal } = require('../controllers/walletController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getWallet);
router.post('/deposit', protect, requestDeposit);
router.post('/withdraw', protect, requestWithdrawal);

module.exports = router;
