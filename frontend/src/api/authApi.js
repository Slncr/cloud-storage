import { request } from './httpClient';

export async function login(username, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return data.user;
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
    // Session is cleared locally even if the server is unreachable.
  }
}
