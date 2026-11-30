/**
 * Simple Personal Expense Tracker (Pure REST API Backend)
 * Run with: node simple-expense-tracker.js
 */

const http = require('http');

const PORT = Number(process.env.PORT) || 5000;
const CATEGORIES = ['Food', 'Transportation', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Other'];
const INCOME_SOURCES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Other'];

class ExpenseTracker {
  constructor() {
    this.expenses = [];
    this.incomes = [];
    this.monthlyBudget = 15000;
    this.nextId = 1;
  }

  addIncome(title, amount, source = 'Salary') {
    const parsedAmount = Number(amount);
    if (!title || !String(title).trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error('Income requires a valid title and positive amount.');
    }
    const item = {
      id: this.nextId++,
      title: String(title).trim(),
      amount: parsedAmount,
      source: INCOME_SOURCES.includes(source) ? source : 'Other',
      date: new Date().toISOString().slice(0, 10)
    };
    this.incomes.unshift(item);
    return item;
  }

  addExpense(title, amount, category = 'Other', paymentMethod = 'UPI') {
    const parsedAmount = Number(amount);
    if (!title || !String(title).trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error('Expense requires a valid title and positive amount.');
    }
    const item = {
      id: this.nextId++,
      title: String(title).trim(),
      amount: parsedAmount,
      category: CATEGORIES.includes(category) ? category : 'Other',
      paymentMethod: String(paymentMethod || 'Cash').trim(),
      date: new Date().toISOString().slice(0, 10)
    };
    this.expenses.unshift(item);
    return item;
  }

  deleteExpense(id) {
    const index = this.expenses.findIndex(item => item.id === Number(id));
    if (index === -1) return false;
    this.expenses.splice(index, 1);
    return true;
  }

  setBudget(monthlyLimit) {
    const parsedLimit = Number(monthlyLimit);
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      throw new Error('Monthly budget must be a positive number.');
    }
    this.monthlyBudget = parsedLimit;
    return this.monthlyBudget;
  }

  getExpenses(category) {
    if (!category || category === 'All') return [...this.expenses];
    return this.expenses.filter(item => item.category.toLowerCase() === String(category).toLowerCase());
  }

  getSummary() {
    const totalIncome = this.incomes.reduce((sum, item) => sum + item.amount, 0);
    const totalExpenses = this.expenses.reduce((sum, item) => sum + item.amount, 0);
    const balance = totalIncome - totalExpenses;

    const byCategory = {};
    for (const expense of this.expenses) {
      byCategory[expense.category] = (byCategory[expense.category] || 0) + expense.amount;
    }

    const budgetUsedPercent = this.monthlyBudget > 0
      ? Number(((totalExpenses / this.monthlyBudget) * 100).toFixed(2))
      : 0;

    let budgetAlert = 'Within budget';
    if (budgetUsedPercent >= 100) budgetAlert = 'Budget exceeded (100%+)';
    else if (budgetUsedPercent >= 80) budgetAlert = 'Approaching budget limit (80%+)';

    return {
      totalIncome,
      totalExpenses,
      balance,
      monthlyBudget: this.monthlyBudget,
      budgetUsedPercent,
      budgetAlert,
      byCategory,
      expenses: this.expenses,
      incomes: this.incomes
    };
  }

  getInsights() {
    const summary = this.getSummary();
    const entries = Object.entries(summary.byCategory).sort((a, b) => b[1] - a[1]);
    const topCategory = entries[0] ? { category: entries[0][0], amount: entries[0][1] } : null;
    const savingsRate = summary.totalIncome > 0
      ? Number((((summary.totalIncome - summary.totalExpenses) / summary.totalIncome) * 100).toFixed(1))
      : 0;

    const tips = [];
    if (summary.budgetUsedPercent >= 100) {
      tips.push(`You exceeded your monthly budget of ${summary.monthlyBudget} by ${summary.totalExpenses - summary.monthlyBudget}.`);
    } else if (summary.budgetUsedPercent >= 80) {
      tips.push(`You have used ${summary.budgetUsedPercent}% of your monthly budget. Slow down discretionary spending.`);
    } else {
      tips.push(`You are on track at ${summary.budgetUsedPercent}% of your monthly budget.`);
    }

    if (topCategory) {
      tips.push(`Highest spending category is ${topCategory.category} (${topCategory.amount}).`);
    }
    tips.push(`Current savings rate is ${savingsRate}% of total income.`);

    return { topCategory, savingsRate, budgetAlert: summary.budgetAlert, tips };
  }
}

function seedDemoData(tracker) {
  tracker.setBudget(15000);
  tracker.addIncome('Monthly Salary', 50000, 'Salary');
  tracker.addIncome('Freelance Project', 12000, 'Freelancing');
  tracker.addExpense('Groceries', 3200, 'Food', 'UPI');
  tracker.addExpense('Metro Pass', 1200, 'Transportation', 'Card');
  tracker.addExpense('Internet Bill', 999, 'Bills', 'UPI');
  tracker.addExpense('Lunch', 450, 'Food', 'Cash');
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function createServer(tracker) {
  return http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = parsedUrl.pathname;

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      return res.end();
    }

    try {
      if (req.method === 'GET' && (pathname === '/' || pathname === '/api')) {
        return sendJson(res, 200, {
          success: true,
          message: 'Personal Expense Tracker API is running',
          endpoints: {
            'GET /api/health': 'Health status',
            'GET /api/summary': 'Total income, expenses, balance & category breakdown',
            'GET /api/insights': 'Spending insights and budget tips',
            'GET /api/expenses?category=': 'List expenses (optional category filter)',
            'POST /api/expenses': 'Add new expense { title, amount, category, paymentMethod }',
            'DELETE /api/expenses/:id': 'Delete an expense by ID',
            'POST /api/income': 'Add income { title, amount, source }',
            'POST /api/budget': 'Update monthly budget { monthlyLimit }'
          }
        });
      }
      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { success: true, status: 'ok', mode: 'in-memory-api' });
      }
      if (req.method === 'GET' && pathname === '/api/summary') {
        return sendJson(res, 200, { success: true, data: tracker.getSummary() });
      }
      if (req.method === 'GET' && pathname === '/api/insights') {
        return sendJson(res, 200, { success: true, data: tracker.getInsights() });
      }
      if (req.method === 'GET' && pathname === '/api/expenses') {
        const category = parsedUrl.searchParams.get('category');
        return sendJson(res, 200, { success: true, data: tracker.getExpenses(category) });
      }
      if (req.method === 'POST' && pathname === '/api/expenses') {
        const body = await readJsonBody(req);
        const created = tracker.addExpense(body.title, body.amount, body.category, body.paymentMethod);
        return sendJson(res, 201, { success: true, data: created });
      }
      if (req.method === 'DELETE' && pathname.startsWith('/api/expenses/')) {
        const id = pathname.split('/').pop();
        if (!tracker.deleteExpense(id)) {
          return sendJson(res, 404, { success: false, message: 'Expense not found' });
        }
        return sendJson(res, 200, { success: true, message: 'Expense deleted' });
      }
      if (req.method === 'POST' && pathname === '/api/income') {
        const body = await readJsonBody(req);
        const created = tracker.addIncome(body.title, body.amount, body.source);
        return sendJson(res, 201, { success: true, data: created });
      }
      if (req.method === 'POST' && pathname === '/api/budget') {
        const body = await readJsonBody(req);
        const limit = tracker.setBudget(body.monthlyLimit);
        return sendJson(res, 200, { success: true, data: { monthlyBudget: limit } });
      }

      return sendJson(res, 404, { success: false, message: `Route not found: ${pathname}` });
    } catch (error) {
      return sendJson(res, 400, { success: false, message: error.message });
    }
  });
}

if (require.main === module) {
  const tracker = new ExpenseTracker();
  seedDemoData(tracker);
  const server = createServer(tracker);
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Expense Tracker API running at http://localhost:${PORT}`);
  });
}

module.exports = { ExpenseTracker, seedDemoData, createServer };
