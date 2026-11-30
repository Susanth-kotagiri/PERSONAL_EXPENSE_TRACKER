const { body } = require('express-validator');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Budget = require('../models/Budget');
const aiService = require('../services/aiService');

exports.chatRules = [body('question').trim().notEmpty().isLength({ max: 500 })];

async function financialSnapshot(userId) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const historyStart = new Date(now);
  historyStart.setMonth(historyStart.getMonth() - 6);
  const [expenses, income, budgets] = await Promise.all([
    Expense.find({ userId, date: { $gte: historyStart } }).sort({ date: -1 }).lean(),
    Income.find({ userId, date: { $gte: historyStart } }).sort({ date: -1 }).lean(),
    Budget.find({ userId }).sort({ month: -1 }).limit(12).lean()
  ]);
  const currentExpenses = expenses.filter(item => item.date >= monthStart);
  const currentIncome = income.filter(item => item.date >= monthStart);
  return {
    currentMonth: {
      income: currentIncome,
      expenses: currentExpenses,
      totalIncome: currentIncome.reduce((sum, item) => sum + item.amount, 0),
      totalExpenses: currentExpenses.reduce((sum, item) => sum + item.amount, 0)
    },
    recentHistory: { income, expenses },
    budgets
  };
}

exports.analyzeSpending = async (req, res) => {
  const data = await financialSnapshot(req.user._id);
  res.json({ success: true, data: await aiService.analyzeSpending(data) });
};

exports.monthlyInsights = async (req, res) => {
  const data = await financialSnapshot(req.user._id);
  res.json({ success: true, data: await aiService.monthlySummary(data) });
};

exports.recommendations = async (req, res) => {
  const data = await financialSnapshot(req.user._id);
  res.json({ success: true, data: await aiService.recommendations(data) });
};

exports.chat = async (req, res) => {
  const data = await financialSnapshot(req.user._id);
  res.json({ success: true, data: await aiService.chat(req.body.question, data) });
};
