import { request } from './httpClient';

const API_BASE = '/api';

const fetchOptions = { credentials: 'include' };

export async function fetchFolderFiles(folderId) {
  return request(`/files/folder/${folderId}`);
}

export async function uploadFile(folderId, file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/files/upload/${folderId}`, {
    method: 'POST',
    body: formData,
    ...fetchOptions,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Upload failed');
  return data;
}

export function getDownloadUrl(fileId) {
  return `${API_BASE}/files/${fileId}/download`;
}

export function getPreviewUrl(fileId) {
  return `${API_BASE}/files/${fileId}/preview`;
}

export async function fetchFileBlob(fileId) {
  const res = await fetch(getPreviewUrl(fileId), fetchOptions);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || 'Не удалось загрузить файл');
  }
  return res.blob();
}

export async function downloadFile(fileId, filename) {
  const res = await fetch(getDownloadUrl(fileId), fetchOptions);
  if (!res.ok) throw new Error('Download failed');

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function deleteFile(fileId) {
  return request(`/files/${fileId}`, { method: 'DELETE' });
}
