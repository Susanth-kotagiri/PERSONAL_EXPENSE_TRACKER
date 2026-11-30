const express = require('express');
const protect = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const controller = require('../controllers/budgetController');

const router = express.Router();
router.use(protect);

router.post('/', controller.createRules, validate, controller.create);
router.get('/', controller.getAll);
router.put('/:id', controller.idRule, controller.updateRules, validate, controller.update);
router.delete('/:id', controller.idRule, validate, controller.remove);

module.exports = router;
