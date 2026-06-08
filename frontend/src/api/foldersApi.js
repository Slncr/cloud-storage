import { request } from './httpClient';

export function fetchFolderTree() {
  return request('/folders/tree');
}

export function createFolder(folderData) {
  return request('/folders', {
    method: 'POST',
    body: JSON.stringify(folderData),
  });
}

export function updateFolder(folderId, folderData) {
  return request(`/folders/${folderId}`, {
    method: 'PATCH',
    body: JSON.stringify(folderData),
  });
}

export function deleteFolder(folderId) {
  return request(`/folders/${folderId}`, { method: 'DELETE' });
}

export function fetchFavorites() {
  return request('/folders/favorites');
}

export function addFavorite(folderId) {
  return request(`/folders/${folderId}/favorite`, { method: 'POST' });
}

export function removeFavorite(folderId) {
  return request(`/folders/${folderId}/favorite`, { method: 'DELETE' });
}
