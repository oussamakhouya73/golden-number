import { useCallback, useEffect, useState } from 'react';
import { adminClient as db, formatDate, imageUrl, message, rpc } from './supabase.js';
import ThemeButton from './ThemeButton.jsx';

// The single administrator account. The address is not a mailbox and not a secret; only the password is.
const ADMIN_EMAIL = 'admin@goldennumber.devs.surf';

const TABS = { posts: 'المنشورات', free: 'سحب 500 درهم', grand: 'الجائزة الكبرى', draws: 'السحوبات والسجل' };

// Reads a whole table in pages, because the API returns at most 1000 rows at a time.
async function all(table, columns, order) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(columns).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

function downloadCsv(name, header, rows) {
  // A leading apostrophe keeps Excel from running a cell as a formula.
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
  // The first column is a phone number (digits and + only, checked by the database): ="..." keeps it as text.
  const line = (r) => [`="${r[0]}"`, ...r.slice(1).map(cell)].join(',');
  const text = '\ufeff' + [header.map(cell).join(','), ...rows.map(line)].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function Login({ onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const res = await db.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
    if (res.error) setError(message(res.error.code));
    else onDone();
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <h1>دخول الإدارة</h1>
      <label>كلمة السر<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" autoComplete="current-password" autoFocus required /></label>
      <button>دخول</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

function PostEditor({ post, run, onDone }) {
  const [body, setBody] = useState(post?.body || '');
  const [file, setFile] = useState(null);
  const [key, setKey] = useState(0);
  async function submit(event) {
    event.preventDefault();
    const ok = await run(async () => {
      let image_path = post?.image_path ?? null;
      if (file) {
        const path = `${crypto.randomUUID()}.${file.type.split('/')[1]}`;
        const up = await db.storage.from('post-images').upload(path, file);
        if (up.error) return { error: up.error };
        image_path = path;
      }
      const res = post
        ? await db.from('posts').update({ body, image_path }).eq('id', post.id)
        : await db.from('posts').insert({ body, image_path });
      if (!res.error && file && post?.image_path) await db.storage.from('post-images').remove([post.image_path]);
      return res;
    });
    if (ok) {
      if (!post) { setBody(''); setFile(null); setKey(key + 1); }
      onDone?.();
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} aria-label="نص المنشور" rows={4} maxLength={5000} dir="auto" required />
      <label>صورة (اختياري، أقل من 3 ميغا)<input key={key} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
      <button>{post ? 'حفظ التعديل' : 'نشر'}</button>
    </form>
  );
}

function Posts({ data, run }) {
  const [editing, setEditing] = useState(null);
  const remove = (post) => confirm('حذف المنشور وتعليقاته؟') && run(async () => {
    const res = await db.from('posts').delete().eq('id', post.id);
    if (!res.error && post.image_path) await db.storage.from('post-images').remove([post.image_path]);
    return res;
  });
  return (
    <>
      <div className="panel"><h2>منشور جديد</h2><PostEditor run={run} /></div>
      {data.posts.toReversed().map((post) => (
        <article key={post.id} className="post">
          <time>{formatDate(post.created_at)}</time>
          {editing === post.id ? <PostEditor post={post} run={run} onDone={() => setEditing(null)} /> : <p dir="auto">{post.body}</p>}
          {post.image_path && <img src={imageUrl(post.image_path)} alt="" />}
          <footer>
            <button className="quiet" onClick={() => setEditing(editing === post.id ? null : post.id)}>{editing === post.id ? 'إلغاء' : 'تعديل'}</button>
            <button className="quiet danger" onClick={() => remove(post)}>حذف</button>
          </footer>
          {data.comments.filter((c) => c.post_id === post.id).map((c) => (
            <div key={c.id} className="row">
              <p dir="auto"><b>{c.author_name}</b>: {c.body}</p>
              <button className="quiet danger" onClick={() => confirm('حذف التعليق؟') && run(() => db.from('comments').delete().eq('id', c.id))}>حذف</button>
            </div>
          ))}
        </article>
      ))}
    </>
  );
}

function Contest({ slug, data, run }) {
  const [search, setSearch] = useState('');
  const [root, setRoot] = useState('');
  const contest = data.contests.find((c) => c.slug === slug);
  const people = new Map(data.participants.map((p) => [p.id, p]));
  const entries = data.entries.filter((e) => e.contest_id === contest.id);
  const digits = search.replace(/\D/g, '').replace(/^0/, '');
  const shown = entries.filter((e) => e.phone.includes(digits));
  const counted = (id) => data.referrals.filter((r) => r.referrer_id === id && r.status === 'counted').length;

  const live = () => confirm('نشر سحب مباشر يراه الجميع؟ يبدأ بعد 20 ثانية، والنتيجة تُحفظ ولا تُمحى.') && run(async () => {
    const res = await rpc('admin_live_draw', { p_slug: slug }, db);
    if (res.ok) alert(`تم نشر السحب المباشر.\nالرقم الفائز (لك فقط): ${res.phone}`);
    return res;
  });

  const exportRows = () => downloadCsv(`${slug}.csv`, ['الرقم', 'الاسم', 'كود الدعوة', 'عدد الإحالات', 'التاريخ'],
    entries.map((e) => [e.phone, people.get(e.participant_id)?.name, people.get(e.participant_id)?.referral_code, counted(e.participant_id), formatDate(e.created_at)]));

  const draw = () => confirm('اختيار فائز الآن؟ النتيجة تُحفظ ولا تُمحى.') && run(async () => {
    const res = await rpc('admin_draw_winner', { p_slug: slug }, db);
    if (res.ok) alert(`الرقم الفائز: ${res.phone}\nعدد المشاركات في السحب: ${res.pool}`);
    return res;
  });

  return (
    <>
      <div className="panel stack">
        <h2>{contest.title}</h2>
        <label>حالة المسابقة
          <select value={contest.status} onChange={(e) => {
            const status = e.target.value;
            if (confirm('تغيير حالة المسابقة؟')) run(() => rpc('admin_set_contest_status', { p_slug: slug, p_status: status }, db));
          }}>
            <option value="draft">لم تُفتح بعد</option>
            <option value="open">مفتوحة</option>
            <option value="closed">مغلقة</option>
          </select>
        </label>
        <p>{entries.length} مشاركة، {new Set(entries.map((e) => e.participant_id)).size} مشارك</p>
        <div className="actions">
          <button onClick={live}>سحب مباشر أمام الجميع</button>
          <button onClick={draw}>اختيار الفائز بدون نشر</button>
          <button onClick={exportRows} disabled={!entries.length}>تصدير إلى Excel</button>
        </div>
      </div>

      <div className="panel stack">
        <label>البحث عن رقم<input value={search} onChange={(e) => setSearch(e.target.value)} inputMode="tel" dir="ltr" /></label>
        {shown.length === 0 && <p>لا توجد أرقام.</p>}
        {shown.toReversed().map((e) => (
          <div key={e.id} className="row">
            <span dir="ltr">{e.phone}</span>
            <span>{people.get(e.participant_id)?.name} · {formatDate(e.created_at)}</span>
          </div>
        ))}
      </div>

      {slug === 'grand' && (
        <>
          <form className="panel stack" onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => rpc('admin_create_root_code', { p_name: root }, db))) setRoot('');
          }}>
            <h2>كود دعوة من الإدارة</h2>
            <p>أول المشاركين يحتاجون إلى كود. أنشئه هنا ووزعه.</p>
            <input value={root} onChange={(e) => setRoot(e.target.value)} aria-label="اسم الكود" placeholder="اسم للتمييز" minLength={2} maxLength={30} required />
            <button>إنشاء كود</button>
          </form>
          <div className="panel">
            <h2>المشاركون والإحالات</h2>
            {data.participants.filter((p) => p.referral_code).map((p) => {
              const list = data.referrals.filter((r) => r.referrer_id === p.id);
              return (
                <details key={p.id}>
                  <summary>{p.name}{p.is_root && ' (الإدارة)'} · <span dir="ltr">{p.referral_code}</span> · {counted(p.id)} إحالة{p.banned && ' · موقوف'}</summary>
                  {!p.is_root && (
                    <button className="quiet danger" onClick={() => confirm(p.banned ? 'رفع التوقيف؟' : 'توقيف الحساب؟') && run(() => rpc('admin_set_banned', { p_participant: p.id, p_banned: !p.banned }, db))}>
                      {p.banned ? 'رفع التوقيف' : 'توقيف الحساب'}
                    </button>
                  )}
                  {list.map((r) => (
                    <div key={r.referred_id} className="row">
                      <span>{people.get(r.referred_id)?.name} · {formatDate(r.created_at)}</span>
                      <select value={r.status} aria-label="حالة الإحالة" onChange={(e) => {
                        const status = e.target.value;
                        run(() => rpc('admin_review_referral', { p_referred: r.referred_id, p_status: status }, db));
                      }}>
                        <option value="counted">محتسبة</option>
                        <option value="flagged">قيد المراجعة</option>
                        <option value="rejected">مرفوضة</option>
                      </select>
                    </div>
                  ))}
                </details>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function Draws({ data, run }) {
  const title = (id) => data.contests.find((c) => c.id === id)?.title;
  const cancel = (w) => {
    const reason = prompt('سبب إلغاء النتيجة:');
    if (reason !== null) run(() => rpc('admin_void_winner', { p_winner: w.id, p_reason: reason }, db));
  };
  return (
    <>
      <div className="panel">
        <h2>الفائزون</h2>
        {data.winners.length === 0 && <p>لم يتم أي سحب بعد.</p>}
        {data.winners.toReversed().map((w) => (
          <div key={w.id} className="row">
            <span>{title(w.contest_id)} · <b dir="ltr">{w.phone}</b> · {formatDate(w.drawn_at)}{w.voided_at && ` · ملغاة: ${w.void_reason}`}</span>
            {!w.voided_at && <button className="quiet danger" onClick={() => cancel(w)}>إلغاء</button>}
          </div>
        ))}
      </div>
      <div className="panel">
        <h2>سجل الإدارة</h2>
        {data.log.toReversed().map((l) => (
          <div key={l.id} className="row"><span>{formatDate(l.created_at)}</span><code dir="ltr">{l.action} {JSON.stringify(l.details)}</code></div>
        ))}
      </div>
    </>
  );
}

export default function Admin() {
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('posts');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data: auth } = await db.auth.getSession();
      if (!auth.session) return setState('login');
      const me = await db.from('admins').select('user_id').eq('user_id', auth.session.user.id);
      if (me.error) throw me.error;
      if (!me.data.length) return setState('denied');
      const [contests, posts, comments, participants, referrals, entries, winners, log] = await Promise.all([
        all('contests', 'id, slug, title, status', 'slug'),
        all('posts', 'id, body, image_path, created_at', 'created_at'),
        all('comments', 'id, post_id, author_name, body, created_at', 'created_at'),
        all('participants', 'id, name, referral_code, is_root, banned, created_at', 'created_at'),
        all('referrals', 'referred_id, referrer_id, status, created_at', 'created_at'),
        all('entries', 'id, contest_id, participant_id, phone, created_at', 'created_at'),
        all('winners', 'id, contest_id, phone, drawn_at, voided_at, void_reason', 'drawn_at'),
        all('admin_log', 'id, action, details, created_at', 'id')
      ]);
      setData({ contests, posts, comments, participants, referrals, entries, winners, log });
      setState('ready');
    } catch (e) {
      setError(message(e.code));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Runs a change, shows why it failed, and reads the data again.
  async function run(action) {
    setError('');
    const res = await Promise.resolve(action()).catch(() => ({ ok: false }));
    const failed = res.error || res.ok === false;
    if (failed) setError(message(res.error?.code || res.error));
    await load();
    return !failed;
  }

  const signOut = async () => { await db.auth.signOut(); setData(null); setState('login'); };

  return (
    <>
      <div className="top">
      <header>
        <strong>الرقم الذهبي: الإدارة</strong>
        <div className="head-actions">
          <ThemeButton />
          {state !== 'login' && <button className="quiet" onClick={signOut}>خروج</button>}
        </div>
      </header>
      {state === 'ready' && (
        <nav className="tabs">
          {Object.entries(TABS).map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); scrollTo(0, 0); }}>{label}</button>)}
          <button onClick={load}>تحديث</button>
        </nav>
      )}
      </div>
      <main>
        {error && <p className="notice error" role="alert">{error}</p>}
        {state === 'login' && <Login onDone={load} />}
        {state === 'denied' && <p className="notice">هذا الحساب ليس حساب مدير.</p>}
        {state === 'ready' && (
          <>
            {tab === 'posts' && <Posts data={data} run={run} />}
            {(tab === 'free' || tab === 'grand') && <Contest key={tab} slug={tab} data={data} run={run} />}
            {tab === 'draws' && <Draws data={data} run={run} />}
          </>
        )}
      </main>
    </>
  );
}
