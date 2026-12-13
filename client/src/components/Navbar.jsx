import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <Link to="/" className="logo">🏠 RoomSplit</Link>
      {user && (
        <nav>
          <Link to="/profile">{user.name}</Link>
          <button className="link-btn" onClick={logout}>Logout</button>
        </nav>
      )}
    </header>
  );
}
