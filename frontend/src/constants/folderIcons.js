export const FOLDER_ICONS = [
  { id: 'folder', label: 'Папка' },
  { id: 'legal', label: 'Юридическая' },
  { id: 'contract', label: 'Договор' },
  { id: 'document', label: 'Документ' },
  { id: 'archive', label: 'Архив' },
  { id: 'court', label: 'Суд' },
  { id: 'building', label: 'Организация' },
  { id: 'lock', label: 'Защищённая' },
];

export function getIconLabel(iconId) {
  return FOLDER_ICONS.find((i) => i.id === iconId)?.label || 'Папка';
}
