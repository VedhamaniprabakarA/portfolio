// CSRF token lives strictly in memory — never stored in localStorage or sessionStorage.
let memoryCsrfToken = '';
let onUnauthorizedHandler = null;

export function setCsrfToken(token) {
  memoryCsrfToken = typeof token === 'string' ? token : '';
}

export function clearCsrfToken() {
  memoryCsrfToken = '';
}

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = typeof fn === 'function' ? fn : null;
}

class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(url, { method = 'GET', body, signal } = {}) {
  const isWrite = !['GET', 'HEAD'].includes(method.toUpperCase());
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (isWrite && memoryCsrfToken) {
    headers['X-CSRF-Token'] = memoryCsrfToken;
  }

  const resp = await fetch(url, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (resp.status === 401 && !url.startsWith('/api/auth/session')) {
    clearCsrfToken();
    if (onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    throw new ApiError('Your session has expired. Please sign in again.', 401, 'UNAUTHORIZED');
  }

  const contentType = resp.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await resp.json() : null;

  if (!resp.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${resp.status}`,
      resp.status,
      data?.code || 'REQUEST_FAILED',
      data?.details
    );
  }

  return data;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const plannerApi = {
  // Auth
  async getSession() {
    const resp = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data.authenticated) {
      setCsrfToken(data.csrfToken || '');
      return data;
    }
    clearCsrfToken();
    return { authenticated: false, configured: data.configured !== false };
  },

  async logout() {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      clearCsrfToken();
    }
  },

  // Tasks
  async listTasks(filters = {}) {
    return request(`/api/planner/tasks${buildQuery(filters)}`);
  },

  async createTask(payload) {
    return request('/api/planner/tasks', { method: 'POST', body: payload });
  },

  async updateTask(taskId, payload) {
    return request(`/api/planner/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async completeTask(taskId) {
    return request(`/api/planner/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: { action: 'complete' },
    });
  },

  async deleteTask(taskId) {
    return request(`/api/planner/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
    });
  },

  // Goals
  async listGoals() {
    return request('/api/planner/goals');
  },

  async createGoal(payload) {
    return request('/api/planner/goals', { method: 'POST', body: payload });
  },

  async updateGoal(goalId, payload) {
    return request(`/api/planner/goals?id=${encodeURIComponent(goalId)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteGoal(goalId) {
    return request(`/api/planner/goals?id=${encodeURIComponent(goalId)}`, {
      method: 'DELETE',
    });
  },

  // Daily Activity
  async listActivities(filters = {}) {
    return request(`/api/planner/activity${buildQuery(filters)}`);
  },

  async createActivity(payload) {
    return request('/api/planner/activity', { method: 'POST', body: payload });
  },

  async deleteActivity(activityId) {
    return request(`/api/planner/activity?id=${encodeURIComponent(activityId)}`, {
      method: 'DELETE',
    });
  },

  // Categories
  async listCategories() {
    return request('/api/planner/categories');
  },

  async addCategory(name) {
    return request('/api/planner/categories', {
      method: 'POST',
      body: { name },
    });
  },

  async deleteCategory(name) {
    return request(`/api/planner/categories?name=${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  },

  // Summary & Sync
  async getSummary() {
    return request('/api/planner/summary');
  },

  async forceSync() {
    return request('/api/planner/summary', { method: 'POST' });
  },

  // Export CSV URL
  getExportUrl(filters = {}) {
    return `/api/planner/export${buildQuery(filters)}`;
  },
};
