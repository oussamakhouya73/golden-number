import { useEffect, useRef, useState } from 'react';
import { message, saveName } from './supabase.js';

export default function NameDialog({ current, onSaved, onClose }) {
  const ref = useRef(null);
  const [name, setName] = useState(current || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const res = await saveName(name).catch(() => ({ ok: false }));
    setBusy(false);
    if (res.ok) onSaved(res.name);
    else setError(message(res.error));
  }

  // A first visitor has to give a name; someone changing it can close the dialog.
  return (
    <dialog ref={ref} aria-labelledby="name-title" onCancel={(e) => { e.preventDefault(); if (current) onClose(); }}>
      <form onSubmit={submit}>
        <h2 id="name-title">{current ? 'غيّر اسمك' : 'ما اسمك؟'}</h2>
        <p>يظهر هذا الاسم بجانب تعليقاتك. لا تحتاج إلى كلمة مرور.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="الاسم" autoComplete="nickname" maxLength={30} required />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button disabled={busy}>{current ? 'حفظ الاسم' : 'دخول'}</button>
          {current && <button type="button" className="quiet" onClick={onClose}>إلغاء</button>}
        </div>
      </form>
    </dialog>
  );
}
