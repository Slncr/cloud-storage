import { FOLDER_ICONS } from '../../constants/folderIcons';
import FolderIcon from './FolderIcon';
import './IconPicker.css';

export default function IconPicker({ value, onChange }) {
  return (
    <div className="icon-picker">
      {FOLDER_ICONS.map((icon) => (
        <button
          key={icon.id}
          type="button"
          className={`icon-picker__item ${value === icon.id ? 'icon-picker__item--selected' : ''}`}
          onClick={() => onChange(icon.id)}
          title={icon.label}
        >
          <FolderIcon icon={icon.id} size="lg" />
          <span>{icon.label}</span>
        </button>
      ))}
    </div>
  );
}
