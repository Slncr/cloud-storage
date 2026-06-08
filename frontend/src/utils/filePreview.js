const NATIVE_GROUPS = {
  pdf: ['pdf'],
  image: ['png', 'jpg', 'jpeg'],
  text: ['txt'],
};

const CONVERTIBLE_EXTENSIONS = ['doc', 'docx', 'xls', 'xlsx', 'rtf', 'odt', 'ods'];

export function getFileExtension(filename) {
  const parts = filename.split('.');
  if (parts.length < 2) return '';
  return parts.pop().toLowerCase();
}

export function isConvertedPreview(file) {
  const ext = getFileExtension(file.name || file.original_filename);
  return CONVERTIBLE_EXTENSIONS.includes(ext);
}

export function getPreviewType(file) {
  const ext = getFileExtension(file.name || file.original_filename);

  for (const [type, extensions] of Object.entries(NATIVE_GROUPS)) {
    if (extensions.includes(ext)) return type;
  }

  if (CONVERTIBLE_EXTENSIONS.includes(ext)) return 'pdf';

  if (file.mime_type?.startsWith('image/')) return 'image';
  if (file.mime_type === 'application/pdf') return 'pdf';
  if (file.mime_type?.startsWith('text/')) return 'text';

  return null;
}

export function canPreview(file) {
  return getPreviewType(file) !== null;
}
