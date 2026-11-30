const express = require('express');
const protect = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const controller = require('../controllers/aiController');

const router = express.Router();
router.use(protect);

router.post('/analyze-spending', controller.analyzeSpending);
router.post('/monthly-insights', controller.monthlyInsights);
router.post('/recommendations', controller.recommendations);
router.post('/chat', controller.chatRules, validate, controller.chat);

module.exports = router;
