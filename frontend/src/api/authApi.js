import { request, setTokens, clearTokens } from './httpClient';

export async function login(username, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function getMe() {
  return request('/auth/me');
}

export async function sendHeartbeat() {
  return request('/auth/heartbeat', { method: 'POST' });
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' });
  } catch {
    // Clear local session even if the server is unreachable.
  } finally {
    clearTokens();
  }
}
