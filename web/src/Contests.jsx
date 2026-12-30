import { useState } from 'react';
import { message, rpc } from './supabase.js';

const STATUS = { draft: 'لم تُفتح بعد', open: 'مفتوحة الآن', closed: 'أُغلقت' };
const invited = new URLSearchParams(location.search).get('ref') || '';

function Form({ label, button, initial = '', disabled, onSend, ...input }) {
  const [value, setValue] = useState(initial);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNote(null);
    const res = await onSend(value).catch(() => ({ ok: false }));
    setBusy(false);
    setNote(res.ok ? null : message(res.error));
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label>{label}
        <input value={value} onChange={(e) => setValue(e.target.value)} disabled={disabled} dir="ltr" required {...input} />
      </label>
      <button disabled={busy || disabled}>{button}</button>
      {input.type === 'tel' && !disabled && <small>في السحب المباشر قد يظهر رقمك للجميع بدون آخر رقمين.</small>}
      {note && <p className="error" role="alert">{note}</p>}
    </form>
  );
}

const phoneInput = { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20 };

export function FreeContest({ contest, me, refresh, needName }) {
  const [open, setOpen] = useState(false);
  const send = async (phone) => {
    const res = await rpc('submit_entry', { p_slug: 'free', p_phone: phone });
    if (res.ok) await refresh();
    return res;
  };
  return (
    <article className="panel free">
      <h2>{contest.title}</h2>
      <p>مشاركة مجانية، بلا دعوات. <b>{STATUS[contest.status]}</b></p>
      {me?.free_entered ? <p className="done" role="status">تم تسجيل مشاركتك.</p>
        : contest.status !== 'open' ? null
        : !me ? <button onClick={needName}>دخول سحب 500 درهم</button>
        : !open ? <button onClick={() => setOpen(true)}>دخول سحب 500 درهم</button>
        : <Form label="رقم هاتفك" button="إرسال" onSend={send} {...phoneInput} />}
    </article>
  );
}

function Invite({ me }) {
  const [copied, setCopied] = useState('');
  const link = `${location.origin}/?ref=${me.code}`;
  const copy = (what, text) => navigator.clipboard.writeText(text).then(() => setCopied(what), () => setCopied('failed'));
  return (
    <div className="stack">
      <p>كود الدعوة الخاص بك</p>
      <output className="code" dir="ltr">{me.code}</output>
      <div className="actions">
        <button onClick={() => copy('code', me.code)}>{copied === 'code' ? 'تم النسخ' : 'نسخ الكود'}</button>
        <button onClick={() => copy('link', link)}>{copied === 'link' ? 'تم النسخ' : 'نسخ الرابط'}</button>
      </div>
      <a className="button" href={'https://wa.me/?text=' + encodeURIComponent(link)} target="_blank" rel="noreferrer">إرسال عبر واتساب</a>
      {copied === 'failed' && <p className="error" role="alert">تعذر النسخ. انسخ الكود يدوياً.</p>}
    </div>
  );
}

export function Recovery() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  async function create() {
    const res = await rpc('new_recovery_code').catch(() => ({ ok: false }));
    if (res.ok) setCode(res.code);
    setError(res.ok ? '' : message(res.error));
  }
  return (
    <div className="stack recovery">
      <p>لتسترجع حسابك من هاتف آخر أو بعد مسح المتصفح، احفظ كود استرجاع. لا تشاركه مع أحد.</p>
      {code ? <output className="code" dir="ltr">{code}</output>
        : <button className="quiet" onClick={create}>أنشئ كود استرجاع</button>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export function GrandContest({ contest, me, refresh, needName }) {
  const [open, setOpen] = useState(Boolean(invited));
  const join = async (code) => {
    const res = await rpc('join_grand', { p_code: code });
    if (res.ok) await refresh();
    return res;
  };
  const enter = (chance) => async (phone) => {
    const res = await rpc('submit_entry', { p_slug: 'grand', p_phone: phone, p_chance: chance });
    if (res.ok) await refresh();
    return res;
  };
  const per = me?.per_chance || contest.referrals_per_chance;
  const used = me?.chances.filter((c) => c.used).length || 0;

  return (
    <article className="panel grand">
      <h2>{contest.title}</h2>
      {contest.prize && <p>{contest.prize}</p>}
      <p>كل {per} دعوات تمنحك فرصة. <b>{STATUS[contest.status]}</b></p>

      {!me?.code && contest.status === 'open' && (
        !me ? <button onClick={needName}>دخول الجائزة الكبرى</button>
          : !open ? <button onClick={() => setOpen(true)}>دخول الجائزة الكبرى</button>
          : <Form label="كود الشخص الذي دعاك" button="تأكيد الكود" initial={invited} onSend={join} maxLength={12} />
      )}

      {me?.code && (
        <>
          <Invite me={me} />
          <ol className="circles" aria-label={`اكتمل ${Math.min(me.referrals, per)} من ${per}`}>
            {Array.from({ length: per }, (_, i) => <li key={i} className={i < me.referrals ? 'on' : ''}>{i + 1}</li>)}
          </ol>
          {me.referrals >= per && <p className="done" role="status">أكملت {per} إحالات.</p>}
          <dl className="stats">
            <div><dt>إجمالي الإحالات</dt><dd>{me.referrals}</dd></div>
            <div><dt>للفرصة القادمة</dt><dd>{me.until_next}</dd></div>
            <div><dt>الفرص المكتسبة</dt><dd>{me.chances.length}</dd></div>
            <div><dt>المستعملة</dt><dd>{used}</dd></div>
            <div><dt>المتاحة</dt><dd>{me.chances.length - used}</dd></div>
            <div><dt>قيد المراجعة</dt><dd>{me.under_review}</dd></div>
          </dl>
          {me.chances.length === 0 && (
            <Form label="رقمك للجائزة الكبرى (يتفعل بعد اكتمال الدعوات)" button="إرسال رقمي للجائزة الكبرى" disabled onSend={enter(null)} {...phoneInput} />
          )}
          {me.chances.map((c) => c.used
            ? <p key={c.id} className="done">الفرصة {c.number}: مستعملة</p>
            : <div key={c.id} className="chance">
                <Form label={`الفرصة ${c.number}: متاحة`} button="إرسال رقمي للجائزة الكبرى" onSend={enter(c.id)} disabled={contest.status !== 'open'} {...phoneInput} />
              </div>)}
        </>
      )}
    </article>
  );
}
