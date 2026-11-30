const { body, param } = require('express-validator');
const Income = require('../models/Income');

const incomeRules = [
  body('title').trim().notEmpty().isLength({ max: 120 }),
  body('amount').isFloat({ min: 0.01 }).toFloat(),
  body('source').isIn(Income.sources),
  body('description').optional().isLength({ max: 500 }).trim(),
  body('date').optional().isISO8601().toDate()
];

exports.createRules = incomeRules;
exports.updateRules = incomeRules.map(rule => rule.optional());
exports.idRule = [param('id').isMongoId()];

exports.create = async (req, res) => {
  const income = await Income.create({ ...req.body, userId: req.user._id });
  res.status(201).json({ success: true, data: income });
};

exports.getAll = async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.source) filter.source = req.query.source;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) filter.date.$lte = new Date(req.query.to);
  }
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const [data, total] = await Promise.all([
    Income.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Income.countDocuments(filter)
  ]);
  res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};

exports.update = async (req, res) => {
  const income = await Income.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!income) return res.status(404).json({ success: false, message: 'Income not found' });
  res.json({ success: true, data: income });
};

exports.remove = async (req, res) => {
  const income = await Income.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!income) return res.status(404).json({ success: false, message: 'Income not found' });
  res.json({ success: true, message: 'Income deleted successfully' });
};
