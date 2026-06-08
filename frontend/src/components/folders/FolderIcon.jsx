import './FolderIcon.css';

export default function FolderIcon({ icon = 'folder', size = 'md' }) {
  return <span className={`folder-icon folder-icon--${icon} folder-icon--${size}`} aria-hidden="true" />;
}
