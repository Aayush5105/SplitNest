// Dashboard.jsx - summary of what I owe / get back, my rooms, and forms to create or join a room.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupees } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [myNet, setMyNet] = useState({}); // groupId -> my balance in that room
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  async function loadGroups() {
    try {
      const data = await api('/groups');
      setGroups(data.groups);
      // Ask each room for balances, and keep only my own number
      const results = await Promise.all(data.groups.map((g) => api(`/groups/${g._id}/balances`)));
      const nets = {};
      data.groups.forEach((g, i) => {
        const mine = results[i].balances.find((b) => String(b.user.id) === user.id);
        nets[g._id] = mine ? mine.net : 0;
      });
      setMyNet(nets);
    } catch (err) {
      setError(err.message);
    }
  }

  // [] means: run once, when the page first opens
  useEffect(() => { loadGroups(); }, []);

  async function createGroup(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/groups', { method: 'POST', body: { name: newName } });
      setNewName('');
      loadGroups();
    } catch (err) {
      setError(err.message);
    }
  }

  async function joinGroup(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/groups/join', { method: 'POST', body: { joinCode } });
      setJoinCode('');
      loadGroups();
    } catch (err) {
      setError(err.message);
    }
  }

  // Add up across rooms: positive numbers = I get back, negative = I owe
  const values = Object.values(myNet);
  const iGet = values.filter((v) => v > 0).reduce((a, b) => a + b, 0);
  const iOwe = -values.filter((v) => v < 0).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <p className="muted">Hi {user.name.split(' ')[0]} 👋</p>
          <h1>Your rooms</h1>
        </div>
      </div>

      <div className="stats">
        <div className="stat green-bg"><span>You get back</span><b>{rupees(iGet)}</b></div>
        <div className="stat red-bg"><span>You owe</span><b>{rupees(iOwe)}</b></div>
        <div className="stat"><span>Rooms</span><b>{groups.length}</b></div>
      </div>

      {error && <p className="error">{error}</p>}

      {groups.length === 0 ? (
        <div className="card empty">
          <div className="empty-icon">🏠</div>
          <h3>No rooms yet</h3>
          <p className="muted">Create a room for your flat or PG, or join your roommate's room with their code.</p>
        </div>
      ) : (
        <div className="grid">
          {groups.map((g) => {
            const net = myNet[g._id] || 0;
            return (
              <Link key={g._id} to={`/groups/${g._id}`} className="card group-card">
                <div className="group-top">
                  <h3>{g.name}</h3>
                  <span className="code-pill">{g.joinCode}</span>
                </div>
                <p className="muted small-text">{g.members.length} member{g.members.length > 1 ? 's' : ''}</p>
                <p className={net > 0 ? 'green' : net < 0 ? 'red' : 'muted'}>
                  {net > 0 ? `You get back ${rupees(net)}` : net < 0 ? `You owe ${rupees(-net)}` : 'All settled ✓'}
                </p>
              </Link>
            );
          })}
        </div>
      )}

      <div className="grid two">
        <form className="card" onSubmit={createGroup}>
          <h3>➕ Create a room</h3>
          <div className="row">
            <input placeholder="e.g. Room 204, Sai PG" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            <button className="btn">Create</button>
          </div>
        </form>
        <form className="card" onSubmit={joinGroup}>
          <h3>🔑 Join a room</h3>
          <div className="row">
            <input placeholder="6-letter code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} required maxLength={6} className="code-input" />
            <button className="btn secondary">Join</button>
          </div>
        </form>
      </div>
    </>
  );
}
