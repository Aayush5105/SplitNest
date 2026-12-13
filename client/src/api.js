// api.js - one small helper used by every page to talk to the backend.
// It adds the login token, turns the reply into JSON, and throws a readable error.

const BASE = import.meta.env.VITE_API_URL || ''; // empty while developing (Vite proxy handles it)

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');

  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// Formats a number as Indian rupees, e.g. 12500 -> ₹12,500
export function rupees(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
