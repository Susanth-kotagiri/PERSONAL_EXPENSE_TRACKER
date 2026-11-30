const mongoose = require('mongoose');

const sources = ['Salary', 'Freelancing', 'Business', 'Scholarship', 'Investments', 'Other'];

const incomeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  source: { type: String, required: true, enum: sources, index: true },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  date: { type: Date, required: true, default: Date.now, index: true }
}, { timestamps: true });

incomeSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Income', incomeSchema);
module.exports.sources = sources;
