const express = require('express');
const protect = require('../middleware/authMiddleware');
const controller = require('../controllers/dashboardController');

const router = express.Router();
router.use(protect);

router.get('/summary', controller.summary);
router.get('/monthly', controller.monthly);
router.get('/categories', controller.categories);
router.get('/recent-transactions', controller.recentTransactions);

module.exports = router;
