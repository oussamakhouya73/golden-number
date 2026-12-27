export const NEEDED = 5;
const SITE = 'https://goldennumber.devs.surf';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const CSS = [
  '@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap");',
  ':root{--ink:#16201c;--muted:#5b6761;--line:#dde3e0;--soft:#f4f6f5;--brand:#0e5a43;--gold:#a87b1e}',
  '*{box-sizing:border-box}',
  'body{margin:0;background:#fff;color:var(--ink);font-family:"IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif;line-height:1.75}',
  '.site-head,main,.site-footer{max-width:480px;margin:0 auto;padding-inline:20px}',
  '.site-head{display:flex;justify-content:space-between;align-items:center;padding-block:16px;border-bottom:1px solid var(--line)}',
  '.brand{color:var(--ink);text-decoration:none;font-weight:700;font-size:1.1rem}',
  '.head-link,.back-link{color:var(--brand);text-decoration:none;font-size:.92rem}',
  'main{padding-block:28px 40px;min-height:65vh}',
  'h1{font-size:1.6rem;line-height:1.4;margin:0 0 6px}',
  'h2{font-size:1.05rem;margin:0 0 6px}',
  'h1+.card{margin-top:20px}',
  'p{margin:0 0 8px}',
  '.card,.detail-card{padding:0 0 22px;margin:0 0 22px;border-bottom:1px solid var(--line)}',
  '.card:last-child,.detail-card:last-child{border-bottom:0}',
  'label{display:block;font-weight:600;margin:14px 0 6px}',
  'input,textarea,select,button{font:inherit;width:100%;min-height:50px;border-radius:8px;padding:10px 14px;border:1px solid #b9c3be;background:#fff;color:var(--ink)}',
  'textarea{min-height:120px;resize:vertical}',
  'input+input,select+input{margin-top:8px}',
  'input:disabled{background:var(--soft)}',
  'button{background:var(--brand);border-color:var(--brand);color:#fff;font-weight:600;cursor:pointer;margin-top:12px}',
  'button:disabled{background:var(--soft);border-color:var(--line);color:#8a948f;cursor:default}',
  'button.ghost{background:#fff;color:var(--brand);border-color:var(--line)}',
  ':focus-visible{outline:2px solid var(--brand);outline-offset:2px}',
  '.code{direction:ltr;text-align:center;font-size:1.8rem;font-weight:700;letter-spacing:6px;background:var(--soft);border-radius:8px;padding:12px;margin:8px 0 0}',
  '.code-input{text-transform:uppercase;letter-spacing:4px;font-weight:600;font-size:1.2rem}',
  '.ltr{direction:ltr;text-align:center}',
  '.actions{display:flex;gap:8px}',
  '.muted{color:var(--muted);font-size:.9rem}',
  '.error{color:#b3261e;margin:8px 0 0}.error:empty{display:none}',
  '.pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 8px}',
  '.slots{list-style:none;display:flex;gap:8px;padding:0;margin:12px 0}',
  '.slots li{flex:1;aspect-ratio:1;display:grid;place-items:center;border:1.5px dashed #b9c3be;border-radius:50%;color:var(--muted);font-weight:600}',
  '.slots li.on{border:0;background:var(--gold);color:#fff}',
  '.steps{padding-inline-start:22px;margin:8px 0 0}.steps li{margin-bottom:6px}.steps li::marker{font-weight:700;color:var(--gold)}',
  '.facts{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;margin:0}.facts dt{color:var(--muted)}.facts dd{margin:0}',
  '.how{margin-top:32px;padding-top:22px;border-top:1px solid var(--line)}',
  '.page-intro{margin:0 0 26px}.page-intro p{color:var(--muted)}',
  '.return-link{display:inline-block;color:var(--brand);font-weight:600}',
  '.site-footer{display:flex;flex-wrap:wrap;gap:8px 18px;padding-block:20px;border-top:1px solid var(--line);font-size:.86rem;color:var(--muted)}',
  '.site-footer a{color:var(--muted);text-decoration:none}',
  'nav{position:fixed;inset-inline:0;bottom:0;display:flex;justify-content:center;background:#fff;border-top:1px solid var(--line)}',
  'nav[hidden]{display:none}',
  'nav button{margin:0;max-width:240px;min-height:60px;border:0;border-top:3px solid transparent;border-radius:0;background:#fff;color:var(--muted)}',
  'nav button[aria-current="page"]{color:var(--brand);border-top-color:var(--brand)}',
  'body:has(.member-nav) .site-footer{padding-bottom:90px}',
  '.ads{margin:24px 0;text-align:center}.ads span{display:block;font-size:.75rem;color:var(--muted)}',
  '.ads iframe{display:block;border:0;margin:6px auto;max-width:100%}.ad-banner{width:320px;height:50px}.ad-native{width:100%;height:300px}'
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

  function gate(locked) {
    nav.hidden = false;
    var input = el('input', { id: 'code', class: 'ltr code-input', maxlength: '12', autocomplete: 'off', autocapitalize: 'characters', required: '' });
    show([
      el('h1', { text: locked ? 'هذه الصفحة للأعضاء' : 'أدخل كود الدعوة' }),
      el('p', { class: 'muted', text: locked ? 'أدخل كود الدعوة لترى المنشورات وتفتح حسابك.' : 'الانضمام إلى المسابقة يكون بدعوة من أحد الأعضاء.' }),
      form(
        [el('label', { for: 'code', text: 'كود الدعوة' }), input],
        'دخول',
        async function () { await api('/api/join', { code: input.value }); await open('posts'); }
      ),
      el('section', { class: 'how' }, [
        el('h2', { text: 'كيف تشارك' }),
        el('ol', { class: 'steps' }, [
          el('li', { text: 'ادخل بالكود الذي وصلك.' }),
          el('li', { text: 'أنشئ كودك الخاص وشاركه.' }),
          el('li', { text: 'بعد انضمام خمسة أشخاص بكودك، سجّل رقم هاتفك.' })
        ])
      ])
    ]);
  }

  async function posts() {
    var data = await api('/api/posts');
    if (!data.posts.length) return show([el('h1', { text: 'المنشورات' }), el('p', { class: 'muted', text: 'لا توجد منشورات بعد. ستظهر هنا عند نشرها.' })]);
    show([el('h1', { text: 'المنشورات' })].concat(data.posts.map(function (p) {
      return el('article', { class: 'card' }, [
        el('p', { class: 'pre', text: p.body }),
        el('p', { class: 'muted', text: new Date(p.created_at).toLocaleDateString('ar-MA', { dateStyle: 'long' }) })
      ]);
    })));
  }

  async function account() {
    var me = await api('/api/me');
    if (!me.in) return gate(true);
    var nodes = [el('h1', { text: 'حسابي' })];
    if (!me.code) {
      nodes.push(el('section', { class: 'card' }, [
        el('h2', { text: 'كودك الخاص' }),
        el('p', { class: 'muted', text: 'أنشئ كودك ثم أرسله إلى من تريد دعوته.' }),
        form([], 'أنشئ كودي', async function () { await api('/api/code', {}); await account(); })
      ]));
    } else {
      var copy = el('button', { type: 'button', class: 'ghost', text: 'نسخ الكود' });
      copy.addEventListener('click', async function () {
        try { await navigator.clipboard.writeText(me.code); copy.textContent = 'تم النسخ'; }
        catch (e) { copy.textContent = 'انسخ الكود يدويا'; }
      });
      var share = el('button', { type: 'button', text: 'إرسال عبر واتساب', onclick: function () {
        var message = 'انضم إلى الرقم الذهبي بكود الدعوة ' + me.code + '\n' + location.origin;
        window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener');
      } });
      nodes.push(el('section', { class: 'card' }, [
        el('h2', { text: 'كودك الخاص' }),
        el('p', { class: 'code', text: me.code }),
        el('div', { class: 'actions' }, [share, copy])
      ]));
    }
    var slots = [];
    for (var i = 1; i <= me.needed; i++) slots.push(el('li', { class: i <= me.count ? 'on' : '', text: String(i) }));
    nodes.push(el('section', { class: 'card' }, [
      el('h2', { text: 'دعواتك' }),
      el('ol', { class: 'slots', 'aria-hidden': 'true' }, slots),
      el('p', { class: 'muted', text: 'انضم بكودك ' + me.count + ' من ' + me.needed })
    ]));
    var box = [el('h2', { text: 'المشاركة في المسابقة' })];
    if (me.phone) {
      box.push(el('p', { text: 'سُجّلت مشاركتك بالرقم المنتهي بـ ' + me.phone + '.' }));
    } else {
      var ready = me.count >= me.needed;
      var input = el('input', { id: 'phone', type: 'tel', class: 'ltr', inputmode: 'tel', autocomplete: 'tel', maxlength: '20', required: '' });
      var phoneForm = form(
        [el('label', { for: 'phone', text: 'رقم هاتفك' }), input],
        'سجّل رقمي',
        async function () { await api('/api/phone', { phone: input.value }); await account(); }
      );
      if (!ready) {
        input.disabled = true;
        phoneForm.querySelector('button').disabled = true;
        box.push(el('p', { class: 'muted', text: 'تُفعّل هذه الخانة بعد انضمام خمسة أشخاص بكودك.' }));
      }
      box.push(phoneForm);
      box.push(el('p', { class: 'muted', text: 'نستعمل رقمك للتواصل معك بخصوص المسابقة فقط.' }));
    }
    nodes.push(el('section', { class: 'card' }, box));
    nodes.push(el('dl', { class: 'facts' }, [
      el('dt', { text: 'رقم العضوية' }), el('dd', { text: String(me.id) }),
      el('dt', { text: 'تاريخ الانضمام' }), el('dd', { text: new Date(me.joinedAt).toLocaleDateString('ar-MA') })
    ]));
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
      if (e.status === 401) return gate(true);
      show([el('p', { class: 'error', text: e.message })]);
    }
  }

  Array.from(nav.children).forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.tab); }); });
  api('/api/me').then(function (me) { if (me.in) open('posts'); else gate(false); })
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
    var financeKind = el('select', {});
    financeKind.appendChild(el('option', { value: 'income', text: 'إيراد' }));
    financeKind.appendChild(el('option', { value: 'expense', text: 'مصروف' }));
    var financeAmount = el('input', { type: 'number', min: '0.01', step: '0.01', placeholder: 'المبلغ', required: '' });
    var financeNote = el('input', { maxlength: '160', placeholder: 'وصف العملية', required: '' });
    var financeForm = form([financeKind, financeAmount, financeNote], 'حفظ العملية المالية', async function () {
      await api('/api/admin/finance', { kind: financeKind.value, amount: financeAmount.value, note: financeNote.value });
      await panel();
    });
    var nodes = [
      el('div', { class: 'card' }, [
        el('h2', { text: 'ملخص الحسابات' }),
        el('p', { text: 'إجمالي المشاركين: ' + data.total }),
        el('p', { text: 'إيرادات مسجلة: ' + data.finance.income }),
        el('p', { text: 'مصاريف مسجلة: ' + data.finance.expenses }),
        el('p', { text: 'الصافي المسجل: ' + (Math.round((data.finance.income - data.finance.expenses) * 100) / 100) }),
        el('p', { class: 'muted', text: 'هذه أرقام تدخل يدوياً وليست أرباحاً إعلانية تلقائية.' })
      ]),
      el('div', { class: 'card' }, [el('h2', { text: 'إضافة إيراد أو مصروف' }), financeForm]),
      el('div', { class: 'card' }, [
        el('h2', { text: 'سجل العمليات المالية' }),
        ...(data.financeEntries.length ? data.financeEntries.map(function (entry) {
          return el('div', { class: 'detail-card' }, [
            el('p', { text: (entry.kind === 'income' ? 'إيراد' : 'مصروف') + ' — ' + Number(entry.amount).toLocaleString('ar-MA') }),
            el('p', { text: entry.note }),
            el('p', { class: 'muted', text: new Date(entry.created_at).toLocaleString('ar-MA') }),
            el('button', { type: 'button', class: 'ghost', text: 'حذف العملية', onclick: async function () {
              if (!confirm('هل تريد حذف هذه العملية المالية؟')) return;
              try { await api('/api/admin/finance', { id: entry.id }, 'DELETE'); await panel(); }
              catch (e) { alert(e.message); }
            } })
          ]);
        }) : [el('p', { class: 'muted', text: 'لا توجد عمليات مالية مسجلة بعد.' })])
      ]),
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
          try { await api('/api/admin/post', { id: p.id }, 'DELETE'); await panel(); }
          catch (e) { alert(e.message); }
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

// Third-party ads are served from a separate origin, so their scripts cannot read
// this site's pages or session. That host serves the ad frames and nothing else.
const AD_HOST = 'golden-number.pages.dev';
const AD_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';
const ADS = {
  '/ad/banner': '<script>atOptions={key:"d4ec688ebeac2895d503ecf5947991c2",format:"iframe",height:50,width:320,params:{}};</script>' +
    '<script data-cfasync="false" src="https://bauval.org/22/d4ec688ebeac2895d503ecf5947991c2"></script>',
  '/ad/native': '<script async data-cfasync="false" src="https://bauval.org/21/c9988372052412f1ad50e7b3b19955c1"></script>' +
    '<div id="container-c9988372052412f1ad50e7b3b19955c1"></div>'
};
const AD_SLOTS = '<aside class="ads" aria-label="إعلانات"><span>إعلان</span>' +
  '<iframe class="ad-banner" src="https://' + AD_HOST + '/ad/banner" title="إعلان" scrolling="no" referrerpolicy="origin" sandbox="' + AD_SANDBOX + '"></iframe>' +
  '<iframe class="ad-native" src="https://' + AD_HOST + '/ad/native" title="إعلان" referrerpolicy="origin" sandbox="' + AD_SANDBOX + '"></iframe></aside>';

function adFrame(path) {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><body style="margin:0">' + ADS[path], {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': 'frame-ancestors ' + SITE
    }
  });
}

function page(script, nav) {
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff">' +
    '<meta name="description" content="الرقم الذهبي: مسابقة يُنضم إليها بكود دعوة.">' +
    '<title>الرقم الذهبي</title>' +
    (nav ? '<link rel="canonical" href="' + SITE + '/"><meta property="og:type" content="website"><meta property="og:locale" content="ar_MA">' +
      '<meta property="og:title" content="الرقم الذهبي"><meta property="og:description" content="مسابقة يُنضم إليها بكود دعوة."><meta property="og:url" content="' + SITE + '/">'
      : '<meta name="robots" content="noindex">') +
    '<link rel="stylesheet" href="/style.css"><script src="' + script + '" defer></script></head>' +
    '<body><header class="site-head"><a class="brand" href="/">الرقم الذهبي</a>' +
    (nav ? '<a class="head-link" href="/how">كيف تعمل المسابقة</a>' : '') + '</header>' +
    '<main>' + (nav ? '' : '<h1>لوحة الإدارة</h1>') + '<div id="app" aria-live="polite"></div>' + (nav ? AD_SLOTS : '') + '</main>' +
    '<footer class="site-footer"><a href="/about">عن المسابقة</a><a href="/rules">الشروط</a><a href="/privacy">الخصوصية</a>' +
    '<a href="/faq">الأسئلة الشائعة</a><a href="/contact">التواصل</a></footer>' +
    (nav ? '<nav id="nav" class="member-nav" hidden><button type="button" data-tab="posts">المنشورات</button><button type="button" data-tab="account">حسابي</button></nav>' : '') +
    '</body></html>';
}

function infoPage(path) {
  const pages = {
    '/how': ['كيف تعمل المسابقة؟', 'ثلاث خطوات واضحة للمشاركة', [
      ['الدخول', 'أدخل كود الدعوة الذي حصلت عليه من الشخص الذي دعاك. لا يمكنك إنشاء حساب من دون كود صالح.'],
      ['كودك الشخصي', 'بعد الدخول، افتح «حسابي» وأنشئ كود الدعوة الخاص بك، ثم شاركه مع أشخاص تعرفهم.'],
      ['إكمال الدعوات', 'عندما يدخل خمسة أشخاص باستخدام كودك، يصبح بإمكانك إرسال رقم هاتفك لإكمال تسجيل المشاركة.']
    ]],
    '/rules': ['شروط المشاركة', 'يرجى قراءة الشروط قبل إرسال أي بيانات', [
      ['الدخول', 'المشاركة تبدأ باستخدام كود دعوة صالح. كل مشارك يستخدم رابط/كود الدعوة الذي وصله.'],
      ['الدعوات', 'يُحتسب التأهل بعد انضمام خمسة أشخاص بنجاح باستخدام كودك الشخصي. مجرد مشاركة الكود لا تعني احتساب الدعوة.'],
      ['رقم الهاتف', 'يمكن إرسال رقم واحد لكل حساب بعد إكمال شرط الدعوات. الأرقام المكررة تُرفض. تأكد من صحة الرقم قبل الإرسال.'],
      ['النزاهة', 'يُمنع استخدام بيانات الآخرين دون إذنهم أو إنشاء مشاركات وهمية أو محاولة التحايل على نظام الدعوات.'],
      ['الجائزة والنتائج', 'لم تُعلن بعد تفاصيل الجائزة وطريقة اختيار الفائز وتاريخ انتهاء المسابقة.'],
      ['التحقق من الرقم', 'لا نرسل حالياً رسالة تحقق. أدخل رقماً تملكه أو يحق لك استعماله.']
    ]],
    '/faq': ['الأسئلة الشائعة', 'إجابات مختصرة عن طريقة الاستخدام', [
      ['كيف أحصل على كود دعوة؟', 'اطلبه من الشخص الذي دعاك إلى المسابقة.'],
      ['متى يظهر كودي الشخصي؟', 'بعد الدخول، افتح صفحة «حسابي» واضغط على زر إنشاء كودك.'],
      ['كم شخصاً يجب أن أدعو؟', 'خمسة أشخاص يجب أن ينضموا بنجاح باستعمال كودك.'],
      ['هل أستطيع إرسال رقم الهاتف مباشرة؟', 'لا. خانة الهاتف تُفتح بعد إكمال خمس دعوات ناجحة.'],
      ['لماذا رُفض رقم هاتفي؟', 'قد يكون غير صحيح أو مسجلاً من قبل. راجع صيغة الرقم وتأكد أنه لم يُستخدم سابقاً.'],
      ['هل أستطيع تغيير الرقم بعد إرساله؟', 'لا يمكن تعديل الرقم بعد إرساله.'],
      ['ما قيمة الجائزة ومتى تُعلن النتائج؟', 'ستُنشر التفاصيل هنا عند اعتمادها.']
    ]],
    '/privacy': ['سياسة الخصوصية', 'معلومات واضحة حول البيانات التي يعالجها الموقع', [
      ['ما البيانات التي نجمعها؟', 'يعالج الموقع كود الدعوة، بيانات العضوية التقنية، وعدد الدعوات. وعند استيفاء الشرط، يمكن للمشارك إرسال رقم هاتفه.'],
      ['لماذا نطلب رقم الهاتف؟', 'الغرض المعلن في واجهة المشاركة هو التواصل مع المشارك بخصوص المسابقة. لا ترسل الرقم إلا بعد قراءة الشروط والتأكد من الجهة المنظمة.'],
      ['من يمكنه الاطلاع على البيانات؟', 'يطّلع على أرقام المشاركين مديرو المسابقة فقط.'],
      ['هل رقم الهاتف موثّق؟', 'لا يتضمن النظام حالياً تحققاً عبر SMS؛ إدخال الرقم لا يثبت وحده ملكية صاحبه.'],
      ['الإعلانات', 'تعرض الصفحة الرئيسية إعلانات من شبكة Adsterra داخل إطارات معزولة لا تقرأ محتوى الصفحة. وقد تعالج هذه الشبكة بيانات تقنية مثل عنوان IP ونوع الجهاز.'],
      ['مدة الاحتفاظ والحذف', 'لم تُعلن بعد مدة الاحتفاظ بالبيانات ولا طريقة طلب حذفها.'],
      ['تحديث هذه الصفحة', 'ستُحدّث هذه الصفحة عند إعلان هوية المنظم ووسيلة التواصل.']
    ]],
    '/about': ['عن الرقم الذهبي', 'مساحة منظمة للمشاركة عبر الدعوات', [
      ['الفكرة', 'الرقم الذهبي موقع لإدارة مسابقة تعتمد على أكواد الدعوة. ينضم الزائر بكود، ثم ينشئ كوده الخاص ويدعو الآخرين.'],
      ['ما الذي يقدمه الموقع؟', 'صفحة للمنشورات، حساب للمشارك، كود دعوة شخصي، ومؤشر يوضح التقدم نحو شرط خمس دعوات.'],
      ['ما لم يُعلن بعد', 'تفاصيل الجائزة والمنظم وموعد المسابقة وطريقة اختيار الفائز.']
    ]],
    '/contact': ['التواصل', 'للاستفسارات المتعلقة بالمشاركة', [
      ['مشكلة في كود الدعوة', 'تأكد من كتابة الكود كما وصلك، دون مسافات إضافية. إذا استمرت المشكلة، ارجع إلى الشخص الذي زودك بالكود.'],
      ['مشكلة في الحساب أو الرقم', 'لا ترسل رقم هاتفك في تعليقات أو رسائل عامة.'],
      ['بيانات المنظم', 'لم تُعلن بعد وسيلة اتصال رسمية.']
    ]]
  };
  const data = pages[path];
  if (!data) return send('غير موجود', 'text/plain', 404);
  const sections = data[2].map(function (item) {
    return '<article class="detail-card"><h2>' + item[0] + '</h2><p>' + item[1] + '</p></article>';
  }).join('');
  return send('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="theme-color" content="#ffffff">' +
    '<meta name="description" content="' + data[1] + '"><link rel="canonical" href="' + SITE + path + '"><title>' + data[0] + ' | الرقم الذهبي</title><link rel="stylesheet" href="/style.css"></head>' +
    '<body><header class="site-head"><a class="brand" href="/">الرقم الذهبي</a><a class="back-link" href="/">الرئيسية</a></header>' +
    '<main class="content-main"><section class="page-intro"><h1>' + data[0] + '</h1><p>' + data[1] + '</p></section>' +
    '<section class="detail-list">' + sections + '</section><a class="return-link" href="/">العودة إلى المشاركة</a></main>' +
    '<footer class="site-footer"><a href="/about">عن المسابقة</a><a href="/contact">التواصل</a><a href="/rules">الشروط</a><a href="/privacy">الخصوصية</a></footer></body></html>', 'text/html');
}

function send(body, type, status, extra) {
  const headers = new Headers({
    'content-type': type + '; charset=utf-8',
    'cache-control': 'no-store',
    'content-security-policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-src https://golden-number.pages.dev; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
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
    .replace(/^0([5-7]\d{8})$/, '+212$1')
    .replace(/^\+2120([5-7]\d{8})$/, '+212$1');
}
export function isValidPhone(value) {
  if (value.startsWith('+212')) return /^\+212[5-7]\d{8}$/.test(value);
  return /^\+\d{9,15}$/.test(value);
}

function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

// Check and record in one statement, so parallel requests cannot pass the limit together.
// Returns the id of the recorded attempt, or null when the limit is reached.
async function take(db, key, max, seconds) {
  const now = Math.floor(Date.now() / 1000);
  await db.prepare('DELETE FROM attempts WHERE ts < ?').bind(now - 86400).run();
  const res = await db.prepare('INSERT INTO attempts (key, ts) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM attempts WHERE key = ?1 AND ts > ?3) < ?4')
    .bind(key, now, now - seconds, max).run();
  return res.meta.changes ? res.meta.last_row_id : null;
}
async function release(db, id) {
  await db.prepare('DELETE FROM attempts WHERE rowid = ?').bind(id).run();
}

async function member(request, db) {
  const token = readCookie(request, 'gn');
  if (!token) return null;
  return db.prepare('SELECT id, code, phone, created_at FROM members WHERE token_hash = ?').bind(await sha(token)).first();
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
  if (typeof env.SECRET !== 'string' || env.SECRET.length === 0) return fail(503, 'الخدمة غير متاحة بسبب إعداد أمني ناقص.');
  const ip = await sha(env.SECRET + (request.headers.get('cf-connecting-ip') || 'local'));
  const route = method + ' ' + path;

  if (route === 'POST /api/admin/login') {
    if (typeof env.ADMIN_PASSWORD !== 'string' || env.ADMIN_PASSWORD.length === 0) {
      return fail(503, 'تسجيل دخول الإدارة غير متاح بسبب إعداد أمني ناقص.');
    }
    const attempt = await take(db, 'login:' + ip, 8, 900);
    if (!attempt) return fail(429, 'محاولات كثيرة. انتظر ربع ساعة.');
    if ((await sha(String(body.password || ''))) !== (await sha(env.ADMIN_PASSWORD))) {
      return fail(401, 'كلمة السر غير صحيحة.');
    }
    await release(db, attempt);
    const token = randomToken();
    await db.prepare('INSERT INTO admin_sessions (token_hash, expires) VALUES (?, ?)').bind(await sha(token), Date.now() + 43200000).run();
    return json({ ok: true }, 200, cookie('gna', token, 43200));
  }

  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(request, db))) return fail(401, 'سجل الدخول أولا.');
    if (route === 'GET /api/admin/data') {
      const [root, total, posts, entries, finance, financeRows] = await db.batch([
        db.prepare("SELECT code FROM members WHERE token_hash = 'root'"),
        db.prepare("SELECT COUNT(*) AS n FROM members WHERE token_hash <> 'root'"),
        db.prepare('SELECT id, body, created_at FROM posts ORDER BY id DESC LIMIT 100'),
        db.prepare('SELECT m.phone, COUNT(i.id) AS invites, COUNT(DISTINCT i.ip_hash) AS networks FROM members m LEFT JOIN members i ON i.invited_by = m.id WHERE m.phone IS NOT NULL GROUP BY m.id ORDER BY m.phone_at DESC'),
        db.prepare("SELECT ROUND(COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE 0 END),0),2) AS income, ROUND(COALESCE(SUM(CASE WHEN kind='expense' THEN amount ELSE 0 END),0),2) AS expenses, COUNT(*) AS count FROM finance_entries"),
        db.prepare('SELECT id, kind, amount, note, created_at FROM finance_entries ORDER BY created_at DESC LIMIT 200')
      ]);
      return json({ rootCode: root.results[0]?.code || '', total: total.results[0].n, posts: posts.results, entries: entries.results, finance: finance.results[0], financeEntries: financeRows.results });
    }
    if (route === 'GET /api/admin/finance') {
      const rows = await db.prepare('SELECT id, kind, amount, note, created_at FROM finance_entries ORDER BY created_at DESC LIMIT 200').all();
      return json({ entries: rows.results });
    }
    if (route === 'POST /api/admin/finance') {
      const kind = String(body.kind || '');
      const amount = Math.round(Number(body.amount) * 100) / 100;
      const note = String(body.note || '').trim();
      if (!['income','expense'].includes(kind) || !Number.isFinite(amount) || amount <= 0 || amount > 1000000000 || !note || note.length > 160) return fail(400, 'تحقق من نوع العملية والمبلغ والوصف.');
      await db.prepare('INSERT INTO finance_entries (kind, amount, note, created_at) VALUES (?, ?, ?, ?)').bind(kind, amount, note, Date.now()).run();
      return json({ ok: true });
    }
    if (route === 'DELETE /api/admin/finance') {
      await db.prepare('DELETE FROM finance_entries WHERE id = ?').bind(Number(body.id) || 0).run();
      return json({ ok: true });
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
    return json({ in: true, id: me.id, joinedAt: me.created_at, code: me.code, count: await invites(db, me.id), needed: NEEDED, phone: me.phone ? me.phone.slice(-3) : null });
  }

  if (route === 'POST /api/join') {
    if (me) return json({ ok: true });
    const guess = await take(db, 'bad:' + ip, 20, 600);
    if (!guess) return fail(429, 'محاولات كثيرة. حاول لاحقا.');
    const code = normalizeInviteCode(body.code);
    const inviter = await db.prepare('SELECT id FROM members WHERE code = ?').bind(code).first();
    if (!inviter) {
      return fail(404, 'لا يوجد هذا الكود.');
    }
    await release(db, guess);
    if (!(await take(db, 'new:' + ip, 40, 3600))) return fail(429, 'محاولات كثيرة. حاول لاحقا.');
    const token = randomToken();
    await db.prepare('INSERT INTO members (token_hash, invited_by, ip_hash, created_at) VALUES (?, ?, ?, ?)').bind(await sha(token), inviter.id, ip, Date.now()).run();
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
      const res = await db.prepare('UPDATE members SET phone = ?, phone_at = ? WHERE id = ? AND phone IS NULL').bind(phone, Date.now(), me.id).run();
      if (!res.meta.changes) return fail(409, 'سبق أن سجلت رقمك.');
    } catch (e) {
      if (!String(e.message).includes('UNIQUE')) throw e;
      return fail(409, 'هذا الرقم مسجل من قبل.');
    }
    return json({ ok: true });
  }

  return fail(404, 'غير موجود.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (url.hostname === AD_HOST) {
        return Object.hasOwn(ADS, path) ? adFrame(path) : Response.redirect(SITE + '/', 302);
      }
      if (path.startsWith('/api/')) return await api(request, env, path);
      if (request.method !== 'GET' && request.method !== 'HEAD') return fail(405, 'طلب غير مسموح.');
      if (path === '/') return send(page('/app.js', true), 'text/html');
      if (['/how','/rules','/faq','/privacy','/about','/contact'].includes(path)) return infoPage(path);
      if (path === '/robots.txt') return send('User-agent: *\nDisallow: /api/\nSitemap: ' + SITE + '/sitemap.xml\n', 'text/plain');
      if (path === '/sitemap.xml') return send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        ['/', '/how', '/rules', '/faq', '/privacy', '/about', '/contact'].map((p) => '<url><loc>' + SITE + p + '</loc></url>').join('') + '</urlset>', 'application/xml');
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
