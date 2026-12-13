// Dashboard.jsx - list of my groups, plus forms to create or join a group.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Dashboard() {
  const [groups, setGroups] = useState([]);
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  function loadGroups() {
    api('/groups').then((data) => setGroups(data.groups)).catch((err) => setError(err.message));
  }

  // [] means: run once, when the page first opens
  useEffect(loadGroups, []);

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

  return (
    <>
      <h1>My rooms</h1>
      {error && <p className="error">{error}</p>}

      {groups.length === 0 ? (
        <p className="muted">No rooms yet. Create one, or join your roommate's room with their code.</p>
      ) : (
        <div className="grid">
          {groups.map((g) => (
            <Link key={g._id} to={`/groups/${g._id}`} className="card group-card">
              <h3>{g.name}</h3>
              <p className="muted">{g.members.length} member{g.members.length > 1 ? 's' : ''} · code {g.joinCode}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid two">
        <form className="card" onSubmit={createGroup}>
          <h3>Create a room</h3>
          <input placeholder="e.g. Room 204, Sai PG" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          <button className="btn">Create</button>
        </form>
        <form className="card" onSubmit={joinGroup}>
          <h3>Join a room</h3>
          <input placeholder="6-letter code" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} required maxLength={6} />
          <button className="btn secondary">Join</button>
        </form>
      </div>
    </>
  );
}
