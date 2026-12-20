// Thin fetch wrapper for the backend API. Handles the auth token and error messages in one place.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'pulse_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(method, path, body) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // A 401 on a protected call means the session ended - let the app log out.
    if (res.status === 401 && token) window.dispatchEvent(new Event('pulse:unauthorized'));
    const err = new Error(data.message || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  signup: (b) => request('POST', '/auth/signup', b),
  login: (b) => request('POST', '/auth/login', b),
  me: () => request('GET', '/auth/me'),
  stats: () => request('GET', '/insights/stats'),
  trending: () => request('GET', '/insights/trending'),
  notifications: () => request('GET', '/insights/notifications'),
  profile: (name) => request('GET', `/users/${encodeURIComponent(name)}`),
  updateBio: (bio) => request('PATCH', '/users/me', { bio }),
  feed: ({ tab = 'latest', tag, q, author } = {}, cursor) => {
    const p = new URLSearchParams({ tab, limit: '10' });
    if (tag) p.set('tag', tag);
    if (q) p.set('q', q);
    if (author) p.set('author', author);
    if (cursor) p.set('cursor', cursor);
    return request('GET', `/posts?${p}`);
  },
  createPost: (b) => request('POST', '/posts', b),
  toggleLike: (id) => request('POST', `/posts/${id}/like`),
  toggleSave: (id) => request('POST', `/posts/${id}/save`),
  addComment: (id, text) => request('POST', `/posts/${id}/comments`, { text }),
  deletePost: (id) => request('DELETE', `/posts/${id}`),
};
