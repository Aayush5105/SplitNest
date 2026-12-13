// models/Settlement.js - a payment from one roommate to another to clear a debt.
const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who paid
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },   // who received
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settlement', settlementSchema);
