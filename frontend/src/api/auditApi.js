import { request } from './httpClient';

export function fetchActivityLogs(params = {}) {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', params.limit);
  if (params.offset) query.set('offset', params.offset);
  if (params.action) query.set('action', params.action);
  const qs = query.toString();
  return request(`/audit/logs${qs ? `?${qs}` : ''}`);
}

export function fetchOnlineUsers() {
  return request('/audit/online');
}
