// models/User.js - one document per person who signs up.
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // we never store the real password
    upiId: { type: String, trim: true, default: '' }, // e.g. aayush@okaxis, used for UPI pay links
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model('User', userSchema);
