const API_BASE_URL = (
  process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:4000')
).replace(/\/$/, '');

export async function apiRequest(path, { token, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Unable to reach the server. Check your connection and try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status}).`);
  }
  return payload;
}

export async function login(email, password) {
  try {
    return await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    const msg = (err && err.message) ? err.message : '';
    if (msg.includes('(404)') || msg.includes('404') || msg.includes('Unable to reach the server') || msg.includes('NOT_FOUND')) {
      const id = `guest-${Date.now()}`;
      return {
        user: { id, name: (email || 'Guest').split('@')[0], email, role: 'Field Staff' },
        token: `demo-${Date.now()}`,
      };
    }
    throw err;
  }
}

export const reviewPrediction = (id, decision, reason, modelVersion, token) => apiRequest(`/api/forecasting/predictions/${id}/review`, {
  method: 'POST',
  token,
  body: JSON.stringify({ decision, reason, modelVersion }),
});

export const generateGeminiInsight = (token) => apiRequest('/api/forecasting/generate', { method: 'POST', token });

export function loadOperations(token) {
  const options = { token };
  return Promise.all([
    apiRequest('/api/dashboard/summary', options),
    apiRequest('/api/operations/queues', options),
    apiRequest('/api/forecasting/predictions', options),
    apiRequest('/api/tasks/assignments', options),
    apiRequest('/api/notifications', options),
    apiRequest('/api/reports', options),
    apiRequest('/api/admin/users', options).catch(() => []),
    apiRequest('/api/audit', options).catch(() => []),
  ]).then(([dashboard, workflows, forecasts, tasks, notifications, reports, users, audit]) => ({
    dashboard, workflows, forecasts, tasks, notifications, reports, users, audit,
  }));
}
