// GroupPage.jsx - everything about one room: add bill, monthly bills list, balances.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, rupees } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import AddExpenseForm from '../components/AddExpenseForm.jsx';
import Balances from '../components/Balances.jsx';

const thisMonth = new Date().toISOString().slice(0, 7); // "2026-12"

export default function GroupPage() {
  const { id } = useParams(); // the :id part of /groups/:id
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [month, setMonth] = useState(thisMonth);
  const [expenses, setExpenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [balances, setBalances] = useState({ balances: [], payments: [] });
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

  if (error) return <p className="error">{error}</p>;
  if (!group) return <p className="center">Loading...</p>;

  // Add up this month's bills by category, e.g. { rent: 9000, mess: 3000 }
  const byCategory = {};
  expenses.forEach((e) => (byCategory[e.category] = (byCategory[e.category] || 0) + e.amount));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{group.name}</h1>
          <p className="muted">
            {group.members.map((m) => m.name).join(', ')} · Invite code: <b className="code">{group.joinCode}</b>
          </p>
        </div>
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
          <p className="total">Total this month: <b>{rupees(total)}</b></p>
          <div className="chips">
            {Object.entries(byCategory).map(([cat, amt]) => (
              <span key={cat} className="chip on">{cat}: {rupees(amt)}</span>
            ))}
          </div>

          {expenses.length === 0 ? (
            <p className="muted">No bills in this month.</p>
          ) : (
            <ul className="list">
              {expenses.map((e) => (
                <li key={e._id}>
                  <div>
                    <b>{e.description}</b> <span className="tag">{e.category}</span>
                    <div className="muted small-text">
                      {e.paidBy.name} paid · split among {e.splitAmong.length} · {new Date(e.date).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <div className="right">
                    <b>{rupees(e.amount)}</b>
                    <button className="link-btn red" onClick={() => deleteExpense(e._id)}>Delete</button>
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
