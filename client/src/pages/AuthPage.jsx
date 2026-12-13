// AuthPage.jsx - one page for both Login and Register (mode decides which).
// Left side: what the app does. Right side: the form.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { APP_NAME, TAGLINE } from '../config.js';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // One change handler for all inputs: uses the input's "name" to update the right field
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      // After this, App.jsx sees a user and sends us to the dashboard
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="logo big"><span className="logo-mark">₹</span>{APP_NAME}</div>
        <h1>{TAGLINE}</h1>
        <p>Split rent, electricity and mess bills with your hostel or PG roommates. See who owes whom, and settle up on UPI in one tap.</p>
        <ul className="hero-points">
          <li>🏠 One room, one join code</li>
          <li>🧮 Fewest payments to settle everyone</li>
          <li>📲 UPI pay links and WhatsApp reminders</li>
        </ul>
      </section>

      <section className="auth-form-wrap">
        <form className="card auth-card" onSubmit={handleSubmit}>
          <h2>{isLogin ? 'Welcome back 👋' : 'Create your account'}</h2>
          <p className="muted">{isLogin ? 'Log in to see your rooms.' : 'It takes less than a minute.'}</p>
          {!isLogin && (
            <label className="field">Name
              <input name="name" placeholder="Your name" value={form.name} onChange={handleChange} required />
            </label>
          )}
          <label className="field">Email
            <input name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
          </label>
          <label className="field">Password
            <input name="password" type="password" placeholder="At least 6 characters" value={form.password} onChange={handleChange} required minLength={6} />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn full" disabled={busy}>{busy ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}</button>
          <p className="muted center">
            {isLogin ? <>New here? <Link to="/register">Create an account</Link></> : <>Already have an account? <Link to="/login">Log in</Link></>}
          </p>
        </form>
      </section>
    </div>
  );
}
