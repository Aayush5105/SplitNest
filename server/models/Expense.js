// models/Expense.js - one bill that someone paid for the group.
const mongoose = require('mongoose');

const CATEGORIES = ['rent', 'electricity', 'mess', 'groceries', 'wifi', 'other'];

const expenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 }, // in rupees
    category: { type: String, enum: CATEGORIES, default: 'other' },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // People who share this bill equally (can be everyone, or only some members)
    splitAmong: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.CATEGORIES = CATEGORIES;
