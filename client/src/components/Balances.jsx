// Balances.jsx - shows each person's balance and the "who pays whom" list,
// with UPI pay links, WhatsApp reminders and a "Mark as paid" button.
import { api, rupees } from '../api.js';

// upi://pay opens GPay / PhonePe / Paytm on a phone with the amount already filled in
function upiLink(upiId, name, amount) {
  const params = new URLSearchParams({ pa: upiId, pn: name, am: amount.toFixed(2), cu: 'INR', tn: 'RoomSplit settle up' });
  return `upi://pay?${params.toString()}`;
}

// wa.me opens WhatsApp with a ready-made message
function whatsappLink(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export default function Balances({ group, balances, payments, currentUserId, onSettled }) {
  const nameOf = (id) => balances.find((b) => String(b.user.id) === id)?.user.name || 'Someone';
  const upiOf = (id) => balances.find((b) => String(b.user.id) === id)?.user.upiId || '';

  async function markPaid(p) {
    if (!window.confirm(`Mark ${rupees(p.amount)} paid to ${nameOf(p.to)}?`)) return;
    await api(`/groups/${group._id}/settlements`, { method: 'POST', body: { to: p.to, amount: p.amount } });
    onSettled();
  }

  return (
    <div className="card">
      <h3>Balances</h3>
      <ul className="list">
        {balances.map((b) => (
          <li key={b.user.id}>
            <span>{b.user.name}</span>
            <span className={b.net > 0 ? 'green' : b.net < 0 ? 'red' : 'muted'}>
              {b.net > 0 ? `gets back ${rupees(b.net)}` : b.net < 0 ? `owes ${rupees(-b.net)}` : 'settled'}
            </span>
          </li>
        ))}
      </ul>

      <h3>Settle up</h3>
      {payments.length === 0 ? (
        <p className="muted">Everyone is settled. 🎉</p>
      ) : (
        <ul className="list">
          {payments.map((p, i) => {
            const iPay = p.from === currentUserId;
            const reminder = `Hi ${nameOf(p.from)}, you owe ${nameOf(p.to)} ${rupees(p.amount)} for ${group.name} (from RoomSplit).`;
            return (
              <li key={i} className="payment">
                <span><b>{nameOf(p.from)}</b> pays <b>{nameOf(p.to)}</b> {rupees(p.amount)}</span>
                <span className="actions">
                  {iPay && upiOf(p.to) && (
                    <a className="btn small" href={upiLink(upiOf(p.to), nameOf(p.to), p.amount)}>Pay via UPI</a>
                  )}
                  {iPay && <button className="btn small secondary" onClick={() => markPaid(p)}>Mark as paid</button>}
                  {!iPay && (
                    <a className="btn small secondary" href={whatsappLink(reminder)} target="_blank" rel="noreferrer">Remind on WhatsApp</a>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="muted small-text">Tip: add your UPI ID in your profile so roommates can pay you in one tap.</p>
    </div>
  );
}
