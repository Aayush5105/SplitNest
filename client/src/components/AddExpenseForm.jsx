// AddExpenseForm.jsx - form to add a bill. By default it is split among everyone.
import { useState } from 'react';
import { api } from '../api.js';

const CATEGORIES = ['rent', 'electricity', 'mess', 'groceries', 'wifi', 'other'];

export default function AddExpenseForm({ group, currentUserId, onAdded }) {
  const allIds = group.members.map((m) => m._id);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: 'rent',
    paidBy: currentUserId,
    date: new Date().toISOString().slice(0, 10), // today, as "2026-12-13"
  });
  const [splitAmong, setSplitAmong] = useState(allIds);
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // Tick or untick a member in the split list
  function toggleMember(id) {
    setSplitAmong((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (splitAmong.length === 0) return setError('Pick at least one person to split with');
    try {
      await api(`/groups/${group._id}/expenses`, {
        method: 'POST',
        body: { ...form, amount: Number(form.amount), splitAmong },
      });
      setForm({ ...form, description: '', amount: '' });
      setSplitAmong(allIds);
      onAdded(); // tell the parent page to reload the list and balances
    } catch (err) {
      setError(err.message);
    }
  }

  const perHead = form.amount && splitAmong.length ? Number(form.amount) / splitAmong.length : 0;

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h3>Add a bill</h3>
      <input name="description" placeholder="e.g. December rent" value={form.description} onChange={handleChange} required />
      <div className="row">
        <input name="amount" type="number" min="1" step="0.01" placeholder="Amount (₹)" value={form.amount} onChange={handleChange} required />
        <select name="category" value={form.category} onChange={handleChange}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="row">
        <label className="field">Paid by
          <select name="paidBy" value={form.paidBy} onChange={handleChange}>
            {group.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
        </label>
        <label className="field">Date
          <input name="date" type="date" value={form.date} onChange={handleChange} />
        </label>
      </div>

      <p className="muted">Split equally among:</p>
      <div className="chips">
        {group.members.map((m) => (
          <label key={m._id} className={`chip ${splitAmong.includes(m._id) ? 'on' : ''}`}>
            <input type="checkbox" checked={splitAmong.includes(m._id)} onChange={() => toggleMember(m._id)} />
            {m.name}
          </label>
        ))}
      </div>
      {perHead > 0 && <p className="muted">That is ₹{perHead.toFixed(2)} each.</p>}

      {error && <p className="error">{error}</p>}
      <button className="btn">Add bill</button>
    </form>
  );
}
