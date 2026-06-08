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

export function logout() {
  clearTokens();
}
