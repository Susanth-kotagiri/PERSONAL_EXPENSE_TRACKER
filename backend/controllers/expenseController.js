const { body, param, query } = require('express-validator');
const Expense = require('../models/Expense');

const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const objectIdRule = param('id').isMongoId();
const expenseRules = [
  body('title').trim().notEmpty().isLength({ max: 120 }),
  body('amount').isFloat({ min: 0.01 }).toFloat(),
  body('category').isIn(Expense.categories),
  body('description').optional().isLength({ max: 500 }).trim(),
  body('paymentMethod').trim().notEmpty().isLength({ max: 50 }),
  body('date').optional().isISO8601().toDate(),
  body('type').optional().isIn(['expense', 'income']),
  body('tags').optional().isArray()
];

exports.createRules = expenseRules;
exports.updateRules = expenseRules.map(rule => rule.optional());
exports.idRule = [objectIdRule];

exports.create = async (req, res) => {
  const expense = await Expense.create({ ...req.body, userId: req.user._id });
  res.status(201).json({ success: true, data: expense });
};

exports.getAll = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const filter = { userId: req.user._id };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.search) filter.$or = [
    { title: { $regex: escapeRegex(req.query.search), $options: 'i' } },
    { description: { $regex: escapeRegex(req.query.search), $options: 'i' } },
    { tags: { $regex: escapeRegex(req.query.search), $options: 'i' } }
  ];
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) filter.date.$lte = new Date(req.query.to);
  }
  let sort = { date: -1 };
  if (req.query.sortBy === 'amount') sort = { amount: req.query.order === 'asc' ? 1 : -1 };
  if (req.query.sortBy === 'date') sort = { date: req.query.order === 'asc' ? 1 : -1 };
  const [data, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Expense.countDocuments(filter)
  ]);
  res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};

exports.getOne = async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
  if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
  res.json({ success: true, data: expense });
};

exports.update = async (req, res) => {
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
  res.json({ success: true, data: expense });
};

exports.remove = async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
  res.json({ success: true, message: 'Expense deleted successfully' });
};
