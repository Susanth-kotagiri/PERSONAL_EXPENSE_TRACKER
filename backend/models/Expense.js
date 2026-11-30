const mongoose = require('mongoose');

const categories = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Education', 'Healthcare', 'Bills', 'Rent', 'Travel', 'Investments', 'Other'];

const expenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  category: { type: String, required: true, enum: categories, index: true },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  paymentMethod: { type: String, required: true, trim: true, maxlength: 50 },
  date: { type: Date, required: true, default: Date.now, index: true },
  type: { type: String, enum: ['expense', 'income'], default: 'expense' },
  tags: { type: [String], default: [], set: tags => [...new Set(tags.map(tag => String(tag).trim()).filter(Boolean))] }
}, { timestamps: true });

expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ userId: 1, category: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.categories = categories;
