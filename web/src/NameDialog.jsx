import { useEffect, useRef, useState } from 'react';
import { ensureSession, message, rpc, saveName } from './supabase.js';

export default function NameDialog({ current, onSaved, onClose }) {
  const ref = useRef(null);
  const [recovering, setRecovering] = useState(false);
  const [value, setValue] = useState(current || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    let res;
    try {
      if (recovering) {
        const failed = await ensureSession();
        res = failed ? { ok: false, error: failed } : await rpc('recover_account', { p_code: value });
      } else res = await saveName(value);
    } catch {
      res = { ok: false };
    }
    setBusy(false);
    if (res.ok) onSaved();
    else setError(message(res.error));
  }

  function toggle() {
    setRecovering(!recovering);
    setValue('');
    setError('');
  }

  return (
    <dialog ref={ref} aria-labelledby="name-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <form onSubmit={submit}>
        <h2 id="name-title">{recovering ? 'استرجع حسابك' : current ? 'غيّر اسمك' : 'ما اسمك؟'}</h2>
        <p>{recovering ? 'اكتب كود الاسترجاع الذي حفظته.' : 'يظهر هذا الاسم بجانب تعليقاتك. لا تحتاج إلى كلمة مرور.'}</p>
        <input value={value} onChange={(e) => setValue(e.target.value)} aria-label={recovering ? 'كود الاسترجاع' : 'الاسم'}
          maxLength={recovering ? 24 : 30} dir="auto" required />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button disabled={busy}>{recovering ? 'استرجاع' : current ? 'حفظ الاسم' : 'دخول'}</button>
          <button type="button" className="quiet" onClick={onClose}>{current ? 'إلغاء' : 'تصفح فقط'}</button>
        </div>
        {!current && (
          <button type="button" className="quiet" onClick={toggle}>{recovering ? 'أنا جديد' : 'عندي كود استرجاع'}</button>
        )}
      </form>
    </dialog>
  );
}
