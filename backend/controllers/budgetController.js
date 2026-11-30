const { body, param } = require('express-validator');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const { categories } = require('../models/Expense');

const isMonth = value => /^\d{4}-\d{2}$/.test(value);

exports.createRules = [
  body('month').custom(isMonth).withMessage('Month must use YYYY-MM'),
  body('monthlyLimit').isFloat({ min: 0.01 }).toFloat(),
  body('categoryBudgets').optional().isArray(),
  body('categoryBudgets.*.category').optional().isIn(categories),
  body('categoryBudgets.*.amount').optional().isFloat({ min: 0.01 }).toFloat()
];
exports.updateRules = [
  body('month').optional().custom(isMonth),
  body('monthlyLimit').optional().isFloat({ min: 0.01 }).toFloat(),
  body('categoryBudgets').optional().isArray()
];
exports.idRule = [param('id').isMongoId()];

async function withConsumption(budget, userId) {
  const start = new Date(`${budget.month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const [monthly, categories] = await Promise.all([
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, spent: { $sum: '$amount' } } }
    ]),
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } }
    ])
  ]);
  const spent = monthly[0]?.spent || 0;
  const categorySpent = Object.fromEntries(categories.map(item => [item._id, item.spent]));
  const categoryDetails = budget.categoryBudgets.map(item => {
    const used = categorySpent[item.category] || 0;
    const percentage = item.amount ? (used / item.amount) * 100 : 0;
    return {
      category: item.category,
      limit: item.amount,
      spent: used,
      remaining: item.amount - used,
      percentage: Number(percentage.toFixed(2)),
      alert: percentage >= 100 ? '100%' : percentage >= 90 ? '90%' : percentage >= 80 ? '80%' : null
    };
  });
  const percentage = budget.monthlyLimit ? (spent / budget.monthlyLimit) * 100 : 0;
  return {
    ...budget.toObject(),
    consumption: {
      spent,
      remaining: budget.monthlyLimit - spent,
      percentage: Number(percentage.toFixed(2)),
      alert: percentage >= 100 ? '100%' : percentage >= 90 ? '90%' : percentage >= 80 ? '80%' : null
    },
    categoryDetails
  };
}

exports.create = async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { userId: req.user._id, month: req.body.month },
    { ...req.body, userId: req.user._id },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, data: await withConsumption(budget, req.user._id) });
};

exports.getAll = async (req, res) => {
  const budgets = await Budget.find({ userId: req.user._id }).sort({ month: -1 });
  const data = await Promise.all(budgets.map(budget => withConsumption(budget, req.user._id)));
  res.json({ success: true, data });
};

exports.update = async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
  res.json({ success: true, data: await withConsumption(budget, req.user._id) });
};

exports.remove = async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
  res.json({ success: true, message: 'Budget deleted successfully' });
};
