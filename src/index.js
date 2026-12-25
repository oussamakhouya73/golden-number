export const NEEDED = 5;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const CSS = [
  '*{box-sizing:border-box}',
  'body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#101217;color:#f1efe9;line-height:1.7}',
  'main{max-width:480px;margin:0 auto;padding:24px 16px 110px}',
  'h1{color:#e5b84b;text-align:center;margin:12px 0 24px;font-size:1.8rem}',
  'h2{font-size:1.15rem;margin:0 0 8px}',
  '.card{background:#1a1d25;border:1px solid #2b303c;border-radius:14px;padding:18px;margin:0 0 14px}',
  'label{display:block;margin-bottom:8px}',
  'input,textarea,button{font:inherit;width:100%;border-radius:10px;padding:12px 14px;border:1px solid #3a404e}',
  'input,textarea{background:#101217;color:inherit}',
  'textarea{min-height:110px;resize:vertical}',
  'button{background:#e5b84b;border-color:#e5b84b;color:#17130a;font-weight:700;cursor:pointer;margin-top:10px}',
  'button:disabled{opacity:.45;cursor:default}',
  'button.ghost{background:transparent;color:#e5b84b}',
  ':focus-visible{outline:2px solid #fff;outline-offset:2px}',
  '.code{direction:ltr;text-align:center;font-size:1.9rem;font-weight:800;letter-spacing:4px;color:#e5b84b;margin:6px 0}',
  '.ltr{direction:ltr;text-align:center}',
  '.muted{color:#a4a9b6;font-size:.9rem}',
  '.error{color:#ff8d80;min-height:1.6em;margin:8px 0 0}',
  '.pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}',
  'progress{width:100%;height:12px;accent-color:#e5b84b}',
  'nav{position:fixed;inset-inline:0;bottom:0;display:flex;gap:10px;padding:10px 16px 16px;background:#101217;border-top:1px solid #2b303c;justify-content:center}',
  'nav button{margin:0;max-width:230px;background:transparent;color:#f1efe9;border-color:#3a404e}',
  'nav button[aria-current="page"]{background:#e5b84b;border-color:#e5b84b;color:#17130a}'
].join('');

/* Shared browser helpers. Sent to the browser as source, so they must not use outside variables. */
function helpers() {
  window.el = function (tag, props, kids) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), props[k]);
      else node.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { node.appendChild(c); });
    return node;
  };
  window.api = async function (path, body, method) {
    var res;
    try {
      res = await fetch(path, body === undefined ? {} : {
        method: method || 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (e) {
      throw new Error('تعذر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.');
    }
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var err = new Error(data.error || 'حدث خطأ. حاول مرة أخرى.');
      err.status = res.status;
      throw err;
    }
    return data;
  };
  window.form = function (fields, label, action) {
    var error = el('p', { class: 'error', role: 'alert' });
    var button = el('button', { type: 'submit', text: label });
    return el('form', {
      onsubmit: async function (event) {
        event.preventDefault();
        error.textContent = '';
        button.disabled = true;
        try { await action(); } catch (e) { error.textContent = e.message; }
        button.disabled = false;
      }
    }, fields.concat([button, error]));
  };
}

function siteClient() {
  var app = document.getElementById('app');
  var nav = document.getElementById('nav');
  var tab = 'posts';

  function show(nodes) { app.replaceChildren.apply(app, nodes); }

  function gate() {
    nav.hidden = true;
    var input = el('input', { id: 'code', class: 'ltr', maxlength: '12', autocomplete: 'off', autocapitalize: 'characters', required: '' });
    show([el('div', { class: 'card' }, [form(
      [el('label', { for: 'code', text: 'اكتب كود الشخص الذي دعاك' }), input],
      'دخول',
      async function () { await api('/api/join', { code: input.value }); await open('posts'); }
    )])]);
  }

  async function posts() {
    var data = await api('/api/posts');
    if (!data.posts.length) return show([el('div', { class: 'card' }, [el('p', { class: 'muted', text: 'لا توجد منشورات بعد.' })])]);
    show(data.posts.map(function (p) {
      return el('article', { class: 'card' }, [
        el('p', { class: 'pre', text: p.body }),
        el('p', { class: 'muted', text: new Date(p.created_at).toLocaleDateString('ar-MA', { dateStyle: 'long' }) })
      ]);
    }));
  }

  async function account() {
    var me = await api('/api/me');
    if (!me.in) return gate();
    var nodes = [];
    if (!me.code) {
      nodes.push(el('div', { class: 'card' }, [
        el('h2', { text: 'كودك الخاص' }),
        el('p', { class: 'muted', text: 'أنشئ كودك وشاركه مع أصدقائك ليدخلوا إلى الموقع.' }),
        form([], 'احصل على كود خاص بك', async function () { await api('/api/code', {}); await account(); })
      ]));
    } else {
      var copy = el('button', { type: 'button', class: 'ghost', text: 'نسخ الكود' });
      copy.addEventListener('click', async function () {
        try { await navigator.clipboard.writeText(me.code); copy.textContent = 'تم النسخ'; }
        catch (e) { copy.textContent = 'انسخ الكود يدويا'; }
      });
      nodes.push(el('div', { class: 'card' }, [
        el('h2', { text: 'كودك الخاص' }),
        el('p', { class: 'code', text: me.code }),
        copy
      ]));
    }
    var box = [el('h2', { text: 'المشاركة في المسابقة' })];
    if (me.phone) {
      box.push(el('p', { text: 'تم تسجيل مشاركتك بالرقم المنتهي بـ ' + me.phone + '. بالتوفيق!' }));
    } else {
      var ready = me.count >= me.needed;
      var input = el('input', { id: 'phone', type: 'tel', class: 'ltr', inputmode: 'tel', autocomplete: 'tel', maxlength: '20', required: '' });
      var phoneForm = form(
        [el('label', { for: 'phone', text: 'رقم هاتفك' }), input],
        'إرسال الرقم',
        async function () { await api('/api/phone', { phone: input.value }); await account(); }
      );
      if (!ready) { input.disabled = true; phoneForm.querySelector('button').disabled = true; }
      box.push(el('p', { text: 'دخل بكودك ' + me.count + ' من ' + me.needed + ' أشخاص' }));
      box.push(el('progress', { max: String(me.needed), value: String(Math.min(me.count, me.needed)) }));
      if (!ready) box.push(el('p', { class: 'muted', text: 'تفتح خانة الهاتف عندما يدخل خمسة أشخاص بكودك.' }));
      box.push(phoneForm);
      box.push(el('p', { class: 'muted', text: 'نستعمل رقمك فقط للتواصل معك بخصوص المسابقة.' }));
    }
    nodes.push(el('div', { class: 'card' }, box));
    show(nodes);
  }

  async function open(name) {
    tab = name;
    nav.hidden = false;
    Array.from(nav.children).forEach(function (b) {
      if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    try {
      if (tab === 'posts') await posts(); else await account();
    } catch (e) {
      if (e.status === 401) return gate();
      show([el('p', { class: 'error', text: e.message })]);
    }
  }

  Array.from(nav.children).forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.tab); }); });
  api('/api/me').then(function (me) { if (me.in) open('posts'); else gate(); })
    .catch(function (e) { show([el('p', { class: 'error', text: e.message })]); });
}

function adminClient() {
  var app = document.getElementById('app');

  function login() {
    var input = el('input', { id: 'password', type: 'password', class: 'ltr', autocomplete: 'current-password', required: '' });
    app.replaceChildren(el('div', { class: 'card' }, [form(
      [el('label', { for: 'password', text: 'كلمة سر الإدارة' }), input],
      'دخول',
      async function () { await api('/api/admin/login', { password: input.value }); await panel(); }
    )]));
  }

  async function panel() {
    var data;
    try { data = await api('/api/admin/data'); }
    catch (e) { if (e.status === 401) return login(); throw e; }
    var text = el('textarea', { id: 'body', maxlength: '3000', required: '' });
    var nodes = [
      el('div', { class: 'card' }, [
        el('h2', { text: 'كود الدعوة الأول' }),
        el('p', { class: 'code', text: data.rootCode }),
        el('p', { class: 'muted', text: 'عدد الأعضاء: ' + data.total })
      ]),
      el('div', { class: 'card' }, [form(
        [el('label', { for: 'body', text: 'منشور جديد' }), text],
        'نشر',
        async function () { await api('/api/admin/post', { body: text.value }); await panel(); }
      )])
    ];
    data.posts.forEach(function (p) {
      nodes.push(el('article', { class: 'card' }, [
        el('p', { class: 'pre', text: p.body }),
        el('button', { type: 'button', class: 'ghost', text: 'حذف', onclick: async function () {
          if (!confirm('هل تريد حذف هذا المنشور؟')) return;
          await api('/api/admin/post', { id: p.id }, 'DELETE');
          await panel();
        } })
      ]));
    });
    var list = [el('h2', { text: 'المشاركون في المسابقة: ' + data.entries.length })];
    data.entries.forEach(function (m) {
      list.push(el('p', { class: 'ltr', text: m.phone }));
      list.push(el('p', { class: 'muted', text: 'الدعوات: ' + m.invites + '، من شبكات مختلفة: ' + m.networks }));
    });
    nodes.push(el('div', { class: 'card' }, list));
    nodes.push(el('button', { type: 'button', class: 'ghost', text: 'تسجيل الخروج', onclick: async function () {
      await api('/api/admin/logout', {});
      login();
    } }));
    app.replaceChildren.apply(app, nodes);
  }

  panel().catch(function (e) { app.textContent = e.message; });
}

function page(script, nav) {
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>الرقم الذهبي</title>' +
    '<link rel="stylesheet" href="/style.css"><script src="' + script + '" defer></script></head>' +
    '<body><main><h1>الرقم الذهبي</h1><div id="app" aria-live="polite"></div></main>' +
    (nav ? '<nav id="nav" hidden><button type="button" data-tab="posts">المنشورات</button><button type="button" data-tab="account">حسابي</button></nav>' : '') +
    '</body></html>';
}

function send(body, type, status, extra) {
  const headers = new Headers({
    'content-type': type + '; charset=utf-8',
    'cache-control': 'no-store',
    'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer'
  });
  if (extra) headers.append('set-cookie', extra);
  return new Response(body, { status: status || 200, headers: headers });
}
const json = (data, status, cookie) => send(JSON.stringify(data), 'application/json', status, cookie);
const fail = (status, message) => json({ error: message }, status);
const cookie = (name, value, age) => name + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + age;

function readCookie(request, name) {
  const match = (request.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + name + '=([a-f0-9]{64})'));
  return match ? match[1] : null;
}
async function sha(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}
function randomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
}
export function normalizeInviteCode(value) {
  return String(value || '').replace(/\s/g, '').toUpperCase();
}
export function normalizePhone(value) {
  return String(value || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[\s().-]/g, '')
    .replace(/^00/, '+')
    .replace(/^0([5-7]\d{8})$/, '+212$1');
}
export function isValidPhone(value) {
  return /^\+\d{9,15}$/.test(value);
}

function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

async function limited(db, key, max, seconds) {
  const now = Math.floor(Date.now() / 1000);
  const row = await db.prepare('SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND ts > ?').bind(key, now - seconds).first();
  return row.n >= max;
}
async function hit(db, key) {
  const now = Math.floor(Date.now() / 1000);
  await db.batch([
    db.prepare('INSERT INTO attempts (key, ts) VALUES (?, ?)').bind(key, now),
    db.prepare('DELETE FROM attempts WHERE ts < ?').bind(now - 86400)
  ]);
}

async function member(request, db) {
  const token = readCookie(request, 'gn');
  if (!token) return null;
  return db.prepare('SELECT id, code, phone FROM members WHERE token_hash = ?').bind(await sha(token)).first();
}
async function invites(db, id) {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM members WHERE invited_by = ?').bind(id).first();
  return row.n;
}
async function isAdmin(request, db) {
  const token = readCookie(request, 'gna');
  if (!token) return false;
  const row = await db.prepare('SELECT 1 AS ok FROM admin_sessions WHERE token_hash = ? AND expires > ?').bind(await sha(token), Date.now()).first();
  return !!row;
}

async function api(request, env, path) {
  const db = env.DB;
  const method = request.method;
  let body = {};
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return fail(403, 'طلب غير مسموح.');
    if (!(request.headers.get('content-type') || '').startsWith('application/json')) return fail(415, 'طلب غير صالح.');
    const raw = await request.text();
    if (raw.length > 20000) return fail(413, 'النص طويل جدا.');
    try { body = JSON.parse(raw) || {}; } catch (e) { return fail(400, 'طلب غير صالح.'); }
  }
  const ip = await sha(env.SECRET + (request.headers.get('cf-connecting-ip') || 'local'));
  const route = method + ' ' + path;

  if (route === 'POST /api/admin/login') {
    if (await limited(db, 'login:' + ip, 8, 900)) return fail(429, 'محاولات كثيرة. انتظر ربع ساعة.');
    if ((await sha(String(body.password || ''))) !== (await sha(env.ADMIN_PASSWORD))) {
      await hit(db, 'login:' + ip);
      return fail(401, 'كلمة السر غير صحيحة.');
    }
    const token = randomToken();
    await db.prepare('INSERT INTO admin_sessions (token_hash, expires) VALUES (?, ?)').bind(await sha(token), Date.now() + 43200000).run();
    return json({ ok: true }, 200, cookie('gna', token, 43200));
  }

  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(request, db))) return fail(401, 'سجل الدخول أولا.');
    if (route === 'GET /api/admin/data') {
      const [root, total, posts, entries] = await db.batch([
        db.prepare("SELECT code FROM members WHERE token_hash = 'root'"),
        db.prepare("SELECT COUNT(*) AS n FROM members WHERE token_hash <> 'root'"),
        db.prepare('SELECT id, body, created_at FROM posts ORDER BY id DESC LIMIT 100'),
        db.prepare('SELECT m.phone, COUNT(i.id) AS invites, COUNT(DISTINCT i.ip_hash) AS networks FROM members m LEFT JOIN members i ON i.invited_by = m.id WHERE m.phone IS NOT NULL GROUP BY m.id ORDER BY m.phone_at DESC')
      ]);
      return json({ rootCode: root.results[0].code, total: total.results[0].n, posts: posts.results, entries: entries.results });
    }
    if (route === 'POST /api/admin/post') {
      const text = String(body.body || '').trim();
      if (!text || text.length > 3000) return fail(400, 'اكتب منشورا لا يتجاوز 3000 حرف.');
      await db.prepare('INSERT INTO posts (body, created_at) VALUES (?, ?)').bind(text, Date.now()).run();
      return json({ ok: true });
    }
    if (route === 'DELETE /api/admin/post') {
      await db.prepare('DELETE FROM posts WHERE id = ?').bind(Number(body.id) || 0).run();
      return json({ ok: true });
    }
    if (route === 'POST /api/admin/logout') {
      await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ? OR expires < ?').bind(await sha(readCookie(request, 'gna')), Date.now()).run();
      return json({ ok: true }, 200, cookie('gna', '', 0));
    }
    return fail(404, 'غير موجود.');
  }

  const me = await member(request, db);

  if (route === 'GET /api/me') {
    if (!me) return json({ in: false });
    return json({ in: true, code: me.code, count: await invites(db, me.id), needed: NEEDED, phone: me.phone ? me.phone.slice(-3) : null });
  }

  if (route === 'POST /api/join') {
    if (me) return json({ ok: true });
    if ((await limited(db, 'bad:' + ip, 20, 600)) || (await limited(db, 'new:' + ip, 40, 3600))) return fail(429, 'محاولات كثيرة. حاول لاحقا.');
    const code = normalizeInviteCode(body.code);
    const inviter = await db.prepare('SELECT id FROM members WHERE code = ?').bind(code).first();
    if (!inviter) {
      await hit(db, 'bad:' + ip);
      return fail(404, 'لا يوجد هذا الكود.');
    }
    const token = randomToken();
    await db.prepare('INSERT INTO members (token_hash, invited_by, ip_hash, created_at) VALUES (?, ?, ?, ?)').bind(await sha(token), inviter.id, ip, Date.now()).run();
    await hit(db, 'new:' + ip);
    return json({ ok: true }, 200, cookie('gn', token, 31536000));
  }

  if (!me) return fail(401, 'تحتاج إلى كود دعوة.');

  if (route === 'GET /api/posts') {
    const rows = await db.prepare('SELECT body, created_at FROM posts ORDER BY id DESC LIMIT 100').all();
    return json({ posts: rows.results });
  }

  if (route === 'POST /api/code') {
    for (let i = 0; i < 5 && !me.code; i++) {
      try {
        await db.prepare('UPDATE members SET code = ? WHERE id = ? AND code IS NULL').bind(randomCode(), me.id).run();
        break;
      } catch (e) {
        if (i === 4) throw e;
      }
    }
    return json({ ok: true });
  }

  if (route === 'POST /api/phone') {
    if (me.phone) return fail(409, 'سبق أن سجلت رقمك.');
    if ((await invites(db, me.id)) < NEEDED) return fail(403, 'يجب أن يدخل خمسة أشخاص بكودك أولا.');
    const phone = normalizePhone(body.phone);
    if (!isValidPhone(phone)) return fail(400, 'رقم الهاتف غير صحيح. مثال: 0612345678');
    try {
      await db.prepare('UPDATE members SET phone = ?, phone_at = ? WHERE id = ?').bind(phone, Date.now(), me.id).run();
    } catch (e) {
      return fail(409, 'هذا الرقم مسجل من قبل.');
    }
    return json({ ok: true });
  }

  return fail(404, 'غير موجود.');
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    try {
      if (path.startsWith('/api/')) return await api(request, env, path);
      if (request.method !== 'GET' && request.method !== 'HEAD') return fail(405, 'طلب غير مسموح.');
      if (path === '/') return send(page('/app.js', true), 'text/html');
      if (path === '/admin') return send(page('/admin.js', false), 'text/html');
      if (path === '/style.css') return send(CSS, 'text/css');
      if (path === '/app.js') return send('(' + helpers + ')();(' + siteClient + ')();', 'text/javascript');
      if (path === '/admin.js') return send('(' + helpers + ')();(' + adminClient + ')();', 'text/javascript');
      return send('غير موجود', 'text/plain', 404);
    } catch (e) {
      console.error(e);
      return fail(500, 'حدث خطأ. حاول مرة أخرى.');
    }
  }
};
