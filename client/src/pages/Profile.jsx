// Profile.jsx - change your name and UPI ID.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const data = await api('/auth/me', { method: 'PUT', body: { name, upiId } });
      setUser(data.user);
      setMessage('Saved ✓');
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <>
      <Link to="/" className="back">← All rooms</Link>
      <form className="card narrow" onSubmit={handleSubmit}>
        <div className="profile-top">
          <Avatar name={user.name} size={56} />
          <div>
            <h2>{user.name}</h2>
            <p className="muted">{user.email}</p>
          </div>
        </div>
        <label className="field">Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="field">UPI ID
          <input placeholder="e.g. yourname@okaxis" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
        </label>
        <p className="muted small-text">Roommates who owe you will see a "Pay via UPI" button with this ID.</p>
        {message && <p className="green">{message}</p>}
        <button className="btn full">Save</button>
      </form>
    </>
  );
}
