import { getTokens } from './httpClient';

const API_BASE = '/api';

export async function fetchFolderFiles(folderId) {
  const { access } = getTokens();
  const res = await fetch(`${API_BASE}/files/folder/${folderId}`, {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!res.ok) throw new Error('Failed to fetch files');
  return res.json();
}

export async function uploadFile(folderId, file) {
  const { access } = getTokens();
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/files/upload/${folderId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${access}` },
    body: formData,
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
  const { access } = getTokens();
  const res = await fetch(getPreviewUrl(fileId), {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || 'Не удалось загрузить файл');
  }
  return res.blob();
}

export async function downloadFile(fileId, filename) {
  const { access } = getTokens();
  const res = await fetch(getDownloadUrl(fileId), {
    headers: { Authorization: `Bearer ${access}` },
  });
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
  const { access } = getTokens();
  const res = await fetch(`${API_BASE}/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!res.ok) throw new Error('Delete failed');
}
