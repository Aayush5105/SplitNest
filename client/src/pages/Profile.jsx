// Profile.jsx - change your name and UPI ID.
import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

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
      setMessage('Saved!');
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <form className="card auth-card" onSubmit={handleSubmit}>
      <h1>My profile</h1>
      <p className="muted">{user.email}</p>
      <label className="field">Name
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="field">UPI ID (so roommates can pay you)
        <input placeholder="e.g. yourname@okaxis" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
      </label>
      {message && <p className="muted">{message}</p>}
      <button className="btn">Save</button>
    </form>
  );
}
