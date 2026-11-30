const mongoose = require('mongoose');

const categoryBudgetSchema = new mongoose.Schema({
  category: { type: String, required: true },
  amount: { type: Number, required: true, min: 0.01 }
}, { _id: false });

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
  monthlyLimit: { type: Number, required: true, min: 0.01 },
  categoryBudgets: { type: [categoryBudgetSchema], default: [] }
}, { timestamps: true });

budgetSchema.index({ userId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
