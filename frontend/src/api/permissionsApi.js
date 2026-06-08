import { request } from './httpClient';

export function fetchFolderPermissions(folderId) {
  const query = folderId ? `?folder_id=${folderId}` : '';
  return request(`/permissions/folders${query}`);
}

export function createFolderPermission(data) {
  return request('/permissions/folders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateFolderPermission(permId, data) {
  return request(`/permissions/folders/${permId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteFolderPermission(permId) {
  return request(`/permissions/folders/${permId}`, { method: 'DELETE' });
}

export function fetchFilePermissions(fileId) {
  const query = fileId ? `?file_id=${fileId}` : '';
  return request(`/permissions/files${query}`);
}

export function createFilePermission(data) {
  return request('/permissions/files', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateFilePermission(permId, data) {
  return request(`/permissions/files/${permId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteFilePermission(permId) {
  return request(`/permissions/files/${permId}`, { method: 'DELETE' });
}

export function syncFolderAllowlist(folderId, data) {
  return request(`/permissions/folders/${folderId}/allowlist`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function syncFileAllowlist(fileId, data) {
  return request(`/permissions/files/${fileId}/allowlist`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}
