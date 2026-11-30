const express = require('express');
const protect = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const controller = require('../controllers/expenseController');

const router = express.Router();
router.use(protect);

router.post('/', controller.createRules, validate, controller.create);
router.get('/', controller.getAll);
router.get('/:id', controller.idRule, validate, controller.getOne);
router.put('/:id', controller.idRule, controller.updateRules, validate, controller.update);
router.delete('/:id', controller.idRule, validate, controller.remove);

module.exports = router;
