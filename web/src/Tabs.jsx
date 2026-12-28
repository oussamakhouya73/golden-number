const ICONS = {
  home: 'M3 11.5 12 4l9 7.5M6 10v10h12V10',
  free: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  grand: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v5M8 20h8',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 6 0 0 1 16 0'
};

export const TABS = { home: 'الرئيسية', free: 'سحب 500', grand: 'الجائزة', account: 'حسابي' };

export default function Tabs({ active, onChange, badges }) {
  return (
    <nav className="bar" aria-label="أقسام الموقع">
      {Object.entries(TABS).map(([id, label]) => (
        <button key={id} aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[id]} /></svg>
          <span>{label}</span>
          {badges[id] > 0 && <b className="badge">{badges[id] > 15 ? '15+' : badges[id]}</b>}
        </button>
      ))}
    </nav>
  );
}
