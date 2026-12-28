import { useState } from 'react';

const SUN = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
const MOON = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z';

// The first value is set in index.html before the page is drawn, so it never flashes the wrong colours.
export default function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name=theme-color]').content = next === 'dark' ? '#1a201d' : '#ffffff';
    try { localStorage.setItem('gn-theme', next); } catch { /* private mode: the choice lasts for this visit */ }
    setTheme(next);
  }
  return (
    <button className="quiet theme" onClick={toggle} aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={theme === 'dark' ? SUN : MOON} /></svg>
    </button>
  );
}
