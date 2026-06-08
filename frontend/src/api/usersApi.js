import { request } from './httpClient';

export function fetchUsers() {
  return request('/users');
}

export function createUser(userData) {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

export function updateUser(userId, userData) {
  return request(`/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(userData),
  });
}

export function deleteUser(userId) {
  return request(`/users/${userId}`, { method: 'DELETE' });
}
