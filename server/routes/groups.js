// routes/groups.js - groups, expenses, balances and settlements.
// Every route here needs a login token, and checks that you are a member of the group.
const express = require('express');
const mongoose = require('mongoose');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const auth = require('../middleware/auth');
const { computeNetBalances, simplifyDebts } = require('../utils/balances');

const router = express.Router();
router.use(auth); // all routes below need login

// Makes a 6-character code like "K7Q2MZ" (no 0/O or 1/I, to avoid confusion)
function makeJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// Loads a group and makes sure the logged-in user is in it.
// Returns the group, or sends an error and returns null.
async function loadMyGroup(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Group not found' });
    return null;
  }
  const group = await Group.findById(req.params.id).populate('members', 'name email upiId');
  if (!group) {
    res.status(404).json({ message: 'Group not found' });
    return null;
  }
  const isMember = group.members.some((m) => String(m._id) === req.userId);
  if (!isMember) {
    res.status(403).json({ message: 'You are not a member of this group' });
    return null;
  }
  return group;
}

// GET /api/groups  - all groups I am in
router.get('/', async (req, res, next) => {
  try {
    const groups = await Group.find({ members: req.userId }).sort({ createdAt: -1 });
    res.json({ groups });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups   body: { name }  - create a new group, I become its first member
router.post('/', async (req, res, next) => {
  try {
    if (!req.body.name) return res.status(400).json({ message: 'Group name is required' });

    // Try a few times in the rare case the random code already exists
    let joinCode = makeJoinCode();
    while (await Group.exists({ joinCode })) joinCode = makeJoinCode();

    const group = await Group.create({
      name: req.body.name,
      joinCode,
      members: [req.userId],
      createdBy: req.userId,
    });
    res.status(201).json({ group });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/join   body: { joinCode }  - join a roommate's group
router.post('/join', async (req, res, next) => {
  try {
    const code = (req.body.joinCode || '').trim().toUpperCase();
    const group = await Group.findOne({ joinCode: code });
    if (!group) return res.status(404).json({ message: 'No group with this code' });

    // $addToSet only adds me if I am not already in the list
    await Group.updateOne({ _id: group._id }, { $addToSet: { members: req.userId } });
    res.json({ group });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:id  - one group with its members
router.get('/:id', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;
    res.json({ group });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:id/expenses?month=2026-12  - list expenses (optionally for one month)
router.get('/:id/expenses', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;

    const filter = { group: group._id };
    if (req.query.month) {
      // "2026-12" -> from 1 Dec 2026 up to (not including) 1 Jan 2027
      const [year, month] = req.query.month.split('-').map(Number);
      filter.date = { $gte: new Date(year, month - 1, 1), $lt: new Date(year, month, 1) };
    }

    const expenses = await Expense.find(filter)
      .sort({ date: -1 })
      .populate('paidBy', 'name')
      .populate('splitAmong', 'name');

    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    res.json({ expenses, total: Math.round(total * 100) / 100 });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:id/expenses
// body: { description, amount, category, paidBy?, splitAmong?, date? }
// paidBy defaults to me, splitAmong defaults to everyone in the group
router.post('/:id/expenses', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;

    const { description, amount, category, date } = req.body;
    const memberIds = group.members.map((m) => String(m._id));
    const paidBy = req.body.paidBy || req.userId;
    const splitAmong =
      Array.isArray(req.body.splitAmong) && req.body.splitAmong.length
        ? req.body.splitAmong
        : memberIds;

    if (!description || !(Number(amount) > 0)) {
      return res.status(400).json({ message: 'Description and a positive amount are required' });
    }
    // Everyone involved must be in this group
    if (!memberIds.includes(String(paidBy)) || !splitAmong.every((id) => memberIds.includes(String(id)))) {
      return res.status(400).json({ message: 'Payer and split people must be group members' });
    }

    const expense = await Expense.create({
      group: group._id,
      description,
      amount: Number(amount),
      category,
      paidBy,
      splitAmong,
      date: date || Date.now(),
    });
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/groups/:id/expenses/:expenseId
router.delete('/:id/expenses/:expenseId', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;
    if (!mongoose.isValidObjectId(req.params.expenseId)) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const deleted = await Expense.findOneAndDelete({ _id: req.params.expenseId, group: group._id });
    if (!deleted) return res.status(404).json({ message: 'Expense not found' });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:id/balances  - each person's balance + the simplest way to settle
router.get('/:id/balances', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;

    const memberIds = group.members.map((m) => String(m._id));
    const expenses = await Expense.find({ group: group._id });
    const settlements = await Settlement.find({ group: group._id });

    const net = computeNetBalances(memberIds, expenses, settlements);
    const payments = simplifyDebts(net);

    const balances = group.members.map((m) => ({
      user: { id: m._id, name: m.name, upiId: m.upiId },
      net: (net[String(m._id)] || 0) / 100, // + means gets back, - means owes
    }));

    res.json({ balances, payments });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:id/settlements  - payment history
router.get('/:id/settlements', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;
    const settlements = await Settlement.find({ group: group._id })
      .sort({ date: -1 })
      .populate('from', 'name')
      .populate('to', 'name');
    res.json({ settlements });
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:id/settlements   body: { to, amount }  - "I paid this person"
router.post('/:id/settlements', async (req, res, next) => {
  try {
    const group = await loadMyGroup(req, res);
    if (!group) return;

    const { to, amount } = req.body;
    const memberIds = group.members.map((m) => String(m._id));
    if (!memberIds.includes(String(to)) || String(to) === req.userId || !(Number(amount) > 0)) {
      return res.status(400).json({ message: 'Choose another member and a positive amount' });
    }

    const settlement = await Settlement.create({
      group: group._id,
      from: req.userId,
      to,
      amount: Number(amount),
    });
    res.status(201).json({ settlement });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
