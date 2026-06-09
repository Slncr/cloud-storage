const API_BASE = '/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const defaultFetchOptions = {
  credentials: 'include',
};

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    ...defaultFetchOptions,
  })
    .then((res) => res.ok)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

async function fetchWithAuth(path, options = {}) {
  const headers = { ...options.headers };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...defaultFetchOptions,
    ...options,
    headers,
  });

  const skipRefresh = ['/auth/login', '/auth/refresh'].includes(path);
  if (res.status === 401 && !skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetch(`${API_BASE}${path}`, {
        ...defaultFetchOptions,
        ...options,
        headers,
      });
    }
  }

  return res;
}

export async function request(path, options = {}) {
  const res = await fetchWithAuth(path, options);

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detail = data.detail;
    const message = Array.isArray(detail)
      ? detail.map((d) => d.msg).join(', ')
      : detail || 'Request failed';
    throw new ApiError(message, res.status);
  }

  return data;
}

export async function requestBlob(path, options = {}) {
  const res = await fetchWithAuth(path, options);

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.detail || 'Request failed', res.status);
  }

  return res.blob();
}

export { ApiError, API_BASE, refreshAccessToken };
