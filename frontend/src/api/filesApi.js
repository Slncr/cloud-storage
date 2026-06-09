import { API_BASE, refreshAccessToken, request, requestBlob } from './httpClient';

export async function fetchFolderFiles(folderId) {
  return request(`/files/folder/${folderId}`);
}

export async function uploadFile(folderId, file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/files/upload/${folderId}`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });

  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const retry = await fetch(`${API_BASE}/files/upload/${folderId}`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      const retryData = await retry.json().catch(() => ({}));
      if (!retry.ok) throw new Error(retryData.detail || 'Upload failed');
      return retryData;
    }
  }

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
  return requestBlob(`/files/${fileId}/preview`);
}

export async function downloadFile(fileId, filename) {
  const blob = await requestBlob(`/files/${fileId}/download`);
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
