import { SERVER_URL } from '../types/constants';

const baseUrl = SERVER_URL ? SERVER_URL.replace(/\/$/, '') : '';

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getConfig: () => request('/api/config'),
  getRooms: () => request('/api/rooms'),
  createRoom: (payload) =>
    request('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  validateRoom: (payload) =>
    request('/api/rooms/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSummaries: ({ scope = 'mine', search = '', from = '', to = '' } = {}) => {
    const params = new URLSearchParams({ scope, search, from, to });
    return request(`/api/summaries?${params.toString()}`);
  },
  trashSummary: (id) =>
    request(`/api/summaries/${id}/trash`, { method: 'POST' }),
  restoreSummary: (id) =>
    request(`/api/summaries/${id}/restore`, { method: 'POST' }),
  deleteSummary: (id) =>
    request(`/api/summaries/${id}`, { method: 'DELETE' }),
};
