const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export async function api(path, options = {}) {
  const token = localStorage.getItem('darshanease-token');
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    },
    ...options
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'Request could not be completed.');
  return payload;
}

export function saveSession({ token, user }) {
  localStorage.setItem('darshanease-token', token);
  localStorage.setItem('darshanease-user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('darshanease-token');
  localStorage.removeItem('darshanease-user');
}

export function getSessionUser() {
  try { return JSON.parse(localStorage.getItem('darshanease-user')); } catch { return null; }
}
