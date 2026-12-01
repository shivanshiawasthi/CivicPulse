const API_BASE = import.meta.env.VITE_API_URL ?? '';
const TOKEN_KEY = 'civicpulse_access_token';

export function saveAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event('civicpulse-auth-changed'));
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event('civicpulse-auth-changed'));
}

export function hasAccessToken() {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = payload.detail;
    const message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.map((issue) => issue.msg).filter(Boolean).join(' ')
        : 'The request could not be completed.';
    throw new Error(message);
  }

  return payload;
}

export function getClusters(search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiRequest(`/api/clusters${query}`);
}

export function getCluster(issueId) {
  return apiRequest(`/api/clusters/${encodeURIComponent(issueId)}`);
}

export function getDashboardStats() {
  return apiRequest('/api/dashboard/stats');
}