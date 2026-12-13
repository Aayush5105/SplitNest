// GroupPage.jsx - everything about one room: add bill, monthly bills list, balances.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, rupees } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { CATEGORY_INFO } from '../config.js';
import AddExpenseForm from '../components/AddExpenseForm.jsx';
import Balances from '../components/Balances.jsx';
import Avatar from '../components/Avatar.jsx';

const thisMonth = new Date().toISOString().slice(0, 7); // "2026-12"

export default function GroupPage() {
  const { id } = useParams(); // the :id part of /groups/:id
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [month, setMonth] = useState(thisMonth);
  const [expenses, setExpenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [balances, setBalances] = useState({ balances: [], payments: [] });
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  // Load group, this month's expenses, and balances. Runs again when id or month changes.
  function loadAll() {
    Promise.all([
      api(`/groups/${id}`),
      api(`/groups/${id}/expenses?month=${month}`),
      api(`/groups/${id}/balances`),
    ])
      .then(([g, e, b]) => {
        setGroup(g.group);
        setExpenses(e.expenses);
        setTotal(e.total);
        setBalances(b);
      })
      .catch((err) => setError(err.message));
  }
  useEffect(loadAll, [id, month]);

  async function deleteExpense(expenseId) {
    if (!window.confirm('Delete this bill?')) return;
    await api(`/groups/${id}/expenses/${expenseId}`, { method: 'DELETE' });
    loadAll();
  }

  function copyCode() {
    navigator.clipboard.writeText(group.joinCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (error) return <p className="error">{error}</p>;
  if (!group) return <p className="center muted">Loading...</p>;

  // Add up this month's bills by category, e.g. { rent: 9000, mess: 3000 }
  const byCategory = {};
  expenses.forEach((e) => (byCategory[e.category] = (byCategory[e.category] || 0) + e.amount));
  const perPerson = group.members.length ? total / group.members.length : 0;

  return (
    <>
      <Link to="/" className="back">← All rooms</Link>
      <div className="room-head card">
        <div>
          <h1>{group.name}</h1>
          <div className="avatars">
            {group.members.map((m) => <Avatar key={m._id} name={m.name} size={30} />)}
            <span className="muted small-text">{group.members.map((m) => m.name.split(' ')[0]).join(', ')}</span>
          </div>
        </div>
        <button className="invite" onClick={copyCode} title="Copy invite code">
          <span className="muted small-text">Invite code</span>
          <b>{group.joinCode}</b>
          <span className="small-text">{copied ? 'Copied ✓' : 'Tap to copy'}</span>
        </button>
      </div>

      <div className="grid two">
        <div>
          <AddExpenseForm group={group} currentUserId={user.id} onAdded={loadAll} />
          <Balances
            group={group}
            balances={balances.balances}
            payments={balances.payments}
            currentUserId={user.id}
            onSettled={loadAll}
          />
        </div>

        <div className="card">
          <div className="row between">
            <h3>Bills</h3>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>

          <div className="stats compact">
            <div className="stat"><span>Total this month</span><b>{rupees(total)}</b></div>
            <div className="stat"><span>Per person (avg)</span><b>{rupees(perPerson)}</b></div>
          </div>

          {/* A simple bar that shows how the month's money is divided by category */}
          {total > 0 && (
            <>
              <div className="cat-bar">
                {Object.entries(byCategory).map(([cat, amt]) => (
                  <span key={cat} style={{ width: `${(amt / total) * 100}%`, background: CATEGORY_INFO[cat]?.color }} title={cat} />
                ))}
              </div>
              <div className="chips">
                {Object.entries(byCategory).map(([cat, amt]) => (
                  <span key={cat} className="legend">
                    <i style={{ background: CATEGORY_INFO[cat]?.color }} />{cat} {rupees(amt)}
                  </span>
                ))}
              </div>
            </>
          )}

          {expenses.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">🧾</div>
              <p className="muted">No bills in this month yet.</p>
            </div>
          ) : (
            <ul className="list">
              {expenses.map((e) => (
                <li key={e._id}>
                  <div className="bill">
                    <span className="bill-icon" style={{ background: `${CATEGORY_INFO[e.category]?.color}22` }}>
                      {CATEGORY_INFO[e.category]?.icon}
                    </span>
                    <div>
                      <b>{e.description}</b>
                      <div className="muted small-text">
                        {e.paidBy._id === user.id ? 'You' : e.paidBy.name} paid · {e.splitAmong.length} people · {new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                  </div>
                  <div className="right">
                    <b>{rupees(e.amount)}</b>
                    <button className="link-btn danger" onClick={() => deleteExpense(e._id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
