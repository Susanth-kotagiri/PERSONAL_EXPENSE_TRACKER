const Expense = require('../models/Expense');
const Income = require('../models/Income');

function monthBounds(month) {
  const date = month ? new Date(`${month}-01T00:00:00.000Z`) : new Date();
  if (!month) date.setUTCDate(1); // current month
  date.setUTCHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { start: date, end };
}

exports.summary = async (req, res) => {
  const userId = req.user._id;
  const { start, end } = monthBounds(req.query.month);
  const [income, expense, monthlyIncome, monthlyExpense, category, recent, dailySpending] = await Promise.all([
    Income.aggregate([{ $match: { userId } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: { userId } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Income.aggregate([{ $match: { userId, date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: { userId, date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([
      { $match: { userId } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
      { $limit: 1 }
    ]),
    Expense.find({ userId }).sort({ date: -1 }).limit(10),
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  const totalIncome = income[0]?.total || 0;
  const totalExpenses = expense[0]?.total || 0;
  const monthlyIncomeTotal = monthlyIncome[0]?.total || 0;
  const monthlyExpenseTotal = monthlyExpense[0]?.total || 0;
  res.json({
    success: true,
    data: {
      totalIncome,
      totalExpenses,
      currentBalance: totalIncome - totalExpenses,
      monthlySavings: monthlyIncomeTotal - monthlyExpenseTotal,
      monthlySpending: monthlyExpenseTotal,
      dailySpending,
      highestSpendingCategory: category[0]?._id || null,
      recentTransactions: recent
    }
  });
};

exports.monthly = async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const [expenses, income] = await Promise.all([
    Expense.aggregate([
      { $match: { userId, date: { $gte: start } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ]),
    Income.aggregate([
      { $match: { userId, date: { $gte: start } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  res.json({ success: true, data: { expenseComparison: expenses, incomeComparison: income } });
};

exports.categories = async (req, res) => {
  const userId = req.user._id;
  const match = { userId };
  if (req.query.month) {
    const { start, end } = monthBounds(req.query.month);
    match.date = { $gte: start, $lt: end };
  }
  const data = await Expense.aggregate([
    { $match: match },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } }
  ]);
  res.json({ success: true, data });
};

exports.recentTransactions = async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const [expenses, income] = await Promise.all([
    Expense.find({ userId: req.user._id }).sort({ date: -1 }).limit(limit).lean(),
    Income.find({ userId: req.user._id }).sort({ date: -1 }).limit(limit).lean()
  ]);
  const transactions = [
    ...expenses.map(item => ({ ...item, transactionType: 'expense' })),
    ...income.map(item => ({ ...item, transactionType: 'income' }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);
  res.json({ success: true, data: transactions });
};
