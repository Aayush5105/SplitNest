import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { APP_NAME } from '../config.js';
import Avatar from './Avatar.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null; // the login page has its own design
  return (
    <header className="navbar">
      <Link to="/" className="logo"><span className="logo-mark">₹</span>{APP_NAME}</Link>
      <nav>
        <Link to="/profile" className="nav-user"><Avatar name={user.name} size={30} />{user.name}</Link>
        <button className="btn ghost small" onClick={logout}>Logout</button>
      </nav>
    </header>
  );
}
