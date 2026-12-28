import { useEffect, useState } from 'react';

// The browser offers installation once, possibly before React has drawn anything, so the event is kept here.
let offer = null;
let installed = false;
const listeners = new Set();
const changed = () => listeners.forEach((f) => f());
addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); offer = event; changed(); });
addEventListener('appinstalled', () => { offer = null; installed = true; changed(); });

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const LATER = 'gn-install-later';
const WEEK = 7 * 24 * 3600 * 1000;

function postponed() {
  try { return Date.now() - Number(localStorage.getItem(LATER)) < WEEK; } catch { return false; }
}

// banner: the dismissible offer under the tabs. Without it: the permanent entry on the account tab.
export default function Install({ banner }) {
  const [, redraw] = useState(0);
  const [hidden, setHidden] = useState(postponed);
  useEffect(() => {
    const f = () => redraw((n) => n + 1);
    listeners.add(f);
    f();
    return () => listeners.delete(f);
  }, []);

  if (installed || standalone() || (banner && (hidden || !(offer || ios)))) return null;

  async function install() {
    const event = offer;
    offer = null;
    await event.prompt();
    changed();
  }
  function later() {
    try { localStorage.setItem(LATER, String(Date.now())); } catch { /* hidden for this visit only */ }
    setHidden(true);
  }

  return (
    <div className={banner ? 'notice install' : 'install'}>
      <img src="/icon-192.png" alt="" width="44" height="44" />
      <div>
        <b>ثبّت الرقم الذهبي كتطبيق</b>
        {!offer && <p>{ios ? 'اضغط زر المشاركة في المتصفح، ثم «إضافة إلى الشاشة الرئيسية».' : 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'}</p>}
        <div className="actions">
          {offer && <button onClick={install}>تثبيت</button>}
          {banner && <button className="quiet" onClick={later}>لاحقاً</button>}
        </div>
      </div>
    </div>
  );
}
