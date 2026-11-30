async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function query(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const string = search.toString();
  return string ? `?${string}` : '';
}

export const api = {
  me: () => request('/api/auth/me'),
  signUp: (data) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(data) }),
  signIn: (data) => request('/api/auth/signin', { method: 'POST', body: JSON.stringify(data) }),
  signOut: () => request('/api/auth/signout', { method: 'POST' }),
  listTasks: (params = {}) => request(`/api/tasks${query(params)}`),
  getStats: () => request('/api/stats'),
  getCategories: () => request('/api/categories'),
  createTask: (data) => request('/api/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id, data) => request(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  patchTask: (id, data) => request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTask: (id) => request(`/api/tasks/${id}`, { method: 'DELETE' }),
};
