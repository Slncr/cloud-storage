import './AdminTabs.css';

const TABS = [
  { id: 'users', label: 'Пользователи' },
  { id: 'folders', label: 'Разделы' },
  { id: 'permissions', label: 'Доступ' },
];

export default function AdminTabs({ active, onChange }) {
  return (
    <div className="admin-tabs">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`admin-tabs__tab ${active === tab.id ? 'admin-tabs__tab--active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
