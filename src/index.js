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
  'input,textarea,select,button{font:inherit;width:100%;border-radius:10px;padding:12px 14px;border:1px solid #3a404e}',
  'input,textarea,select{background:#101217;color:inherit}',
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
  'nav button[aria-current="page"]{background:#e5b84b;border-color:#e5b84b;color:#17130a}',
  'body{background:radial-gradient(ellipse at 50% -20%,#29251a 0,#101217 48%)}',
  '.site-head{max-width:900px;margin:auto;padding:22px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #292d37}',
  '.brand{color:#e5b84b;text-decoration:none;font-weight:900;font-size:1.2rem}.head-note,.muted{color:#a4a9b6}',
  '.hero{padding:34px 24px 28px;text-align:center;background:linear-gradient(145deg,#24231f,#191c24);border:1px solid #38342a;border-radius:22px;margin:18px 0 24px}',
  '.hero h1,.page-intro h1{font-size:clamp(1.8rem,6vw,2.8rem);line-height:1.25;margin:10px 0;color:#f3d78f}',
  '.hero p,.page-intro p{max-width:620px;margin:0 auto 20px;color:#c1c3ca}',
  '.eyebrow{color:#e5b84b;font-size:.85rem;font-weight:800;letter-spacing:.04em}',
  '.hero-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}',
  '.primary-link,.secondary-link{display:inline-block;text-decoration:none;border-radius:10px;padding:10px 18px;font-weight:800}',
  '.primary-link{background:#e5b84b;color:#17130a}.secondary-link{border:1px solid #625633;color:#f1d58e}',
  '.info-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:24px 0}',
  '.info-tile{padding:16px;border:1px solid #303541;border-radius:14px;background:#191c23;text-decoration:none;color:#f1efe9}',
  '.info-tile b,.info-tile span{display:block}.info-tile span{font-size:.85rem;color:#a4a9b6;margin-top:4px}',
  '.member-nav{position:static;margin:12px auto 20px;border:0;background:transparent;flex-wrap:wrap;padding:0}',
  '.member-nav button{border:1px solid #414653;border-radius:10px;padding:10px 16px}',
  '.site-footer{max-width:900px;margin:36px auto 0;padding:22px 20px;border-top:1px solid #292d37;display:flex;gap:18px;justify-content:center;flex-wrap:wrap;color:#a4a9b6;font-size:.9rem}',
  '.site-footer a,.back-link{color:#d8c58f;text-decoration:none}.content-main{max-width:760px;padding-top:34px}',
  '.page-intro{text-align:center;margin:0 0 26px}.detail-list{display:grid;gap:12px}',
  '.detail-card{background:#1a1d25;border:1px solid #303541;border-radius:14px;padding:18px 20px}',
  '.detail-card h2{color:#e5c66f;margin:0 0 8px}.detail-card p{color:#c4c6ce;margin:0}',
  '.return-link{margin-top:22px}.back-link{font-size:.9rem}',
  '@media(max-width:600px){.site-head{padding:16px}.head-note{font-size:.75rem}.hero{padding:28px 16px}.info-grid{grid-template-columns:1fr}.info-tile{padding:13px}.site-footer{gap:12px;font-size:.82rem}}'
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
    nav.hidden = false;
    var input = el('input', { id: 'code', class: 'ltr', maxlength: '12', autocomplete: 'off', autocapitalize: 'characters', required: '' });
    show([el('div', { class: 'card' }, [
      el('h2', { text: 'هذه المساحة للأعضاء فقط' }),
      el('p', { text: 'يجب أن تنضم إلى Golden Number أولاً حتى تتمكن من مشاهدة المنشورات وفتح حسابك.' }),
      el('p', { class: 'muted', text: 'للانضمام، احصل على كود دعوة من أحد الأعضاء وأدخله هنا.' }),
      form(
        [el('label', { for: 'code', text: 'كود الدعوة' }), input],
        'انضم الآن',
        async function () { await api('/api/join', { code: input.value }); await open('posts'); }
      )
    ])]);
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
    var nodes = [el('div', { class: 'card' }, [
      el('h2', { text: 'ملفي الشخصي' }),
      el('p', { text: 'رقم العضوية: #' + me.id }),
      el('p', { text: 'تاريخ الانضمام: ' + new Date(me.joinedAt).toLocaleDateString('ar-MA') }),
      el('p', { text: 'حالة الهاتف: ' + (me.phone ? 'تم تسجيله' : 'لم يتم تسجيله') }),
      el('p', { text: 'حالة كود الدعوة: ' + (me.code ? 'تم إنشاؤه' : 'لم يتم إنشاؤه') }),
      el('p', { class: 'muted', text: 'لا يوجد تحقق عبر SMS حالياً.' })
    ])];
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

function page(script, nav) {
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101217">' +
    '<meta name="description" content="الرقم الذهبي — شارك بكود الدعوة، ادعُ خمسة أشخاص، وأكمل خطوات المشاركة.">' +
    '<title>الرقم الذهبي | مسابقة الدعوات</title>' +
    '<link rel="stylesheet" href="/style.css"><script src="' + script + '" defer></script></head>' +
    '<body><header class="site-head"><a class="brand" href="/">✦ الرقم الذهبي</a><span class="head-note">مسابقة المشاركة والدعوات</span></header>' +
    '<main>' + (nav ? '<section class="hero"><span class="eyebrow">أهلاً بك في الرقم الذهبي</span><h1>خطوة بخطوة، قرّب فرصتك</h1>' +
    '<p>ابدأ بكود دعوة، أنشئ كودك الخاص، وشاركه مع خمسة أشخاص لإكمال شرط التأهل لإرسال رقم هاتفك.</p>' +
    '<div class="hero-actions"><a class="primary-link" href="#app">ابدأ المشاركة</a><a class="secondary-link" href="/how">كيف تعمل المسابقة؟</a></div></section>' : '<h1>لوحة الإدارة</h1>') +
    '<div id="app" aria-live="polite"></div>' +
    (nav ? '<nav id="nav" class="member-nav" hidden><button type="button" data-tab="posts">الأخبار والمنشورات</button><button type="button" data-tab="account">حسابي</button></nav>' : '') +
    (nav ? '<section class="info-grid"><a class="info-tile" href="/rules"><b>شروط المشاركة</b><span>اقرأ الخطوات والقواعد</span></a>' +
    '<a class="info-tile" href="/faq"><b>الأسئلة الشائعة</b><span>أجوبة عن الدعوات والحساب</span></a>' +
    '<a class="info-tile" href="/privacy"><b>الخصوصية</b><span>كيف نتعامل مع البيانات</span></a></section>' : '') + '</main>' +
    '<footer class="site-footer"><a href="/about">عن المسابقة</a><a href="/contact">التواصل</a><a href="/rules">الشروط</a><a href="/privacy">الخصوصية</a>' +
    '<span>© الرقم الذهبي</span></footer></body></html>';
}

function infoPage(path) {
  const pages = {
    '/how': ['كيف تعمل المسابقة؟', 'ثلاث خطوات واضحة للمشاركة', [
      ['01 — الدخول', 'أدخل كود الدعوة الذي حصلت عليه من الشخص الذي دعاك. لا يمكنك إنشاء حساب من دون كود صالح.'],
      ['02 — كودك الشخصي', 'بعد الدخول، افتح «حسابي» وأنشئ كود الدعوة الخاص بك، ثم شاركه مع أشخاص تعرفهم.'],
      ['03 — إكمال الدعوات', 'عندما يدخل خمسة أشخاص باستخدام كودك، يصبح بإمكانك إرسال رقم هاتفك لإكمال تسجيل المشاركة.']
    ]],
    '/rules': ['شروط المشاركة', 'يرجى قراءة الشروط قبل إرسال أي بيانات', [
      ['الدخول', 'المشاركة تبدأ باستخدام كود دعوة صالح. كل مشارك يستخدم رابط/كود الدعوة الذي وصله.'],
      ['الدعوات', 'يُحتسب التأهل بعد انضمام خمسة أشخاص بنجاح باستخدام كودك الشخصي. مجرد مشاركة الكود لا تعني احتساب الدعوة.'],
      ['رقم الهاتف', 'يمكن إرسال رقم واحد لكل حساب بعد إكمال شرط الدعوات. الأرقام المكررة تُرفض. تأكد من صحة الرقم قبل الإرسال.'],
      ['النزاهة', 'يُمنع استخدام بيانات الآخرين دون إذنهم أو إنشاء مشاركات وهمية أو محاولة التحايل على نظام الدعوات.'],
      ['الجائزة والنتائج', 'تفاصيل الجائزة، طريقة اختيار الفائز، تاريخ انتهاء المسابقة، وآلية إعلان النتائج لم تُحدد بعد. لن نعرض أي ادعاء بشأنها قبل إعلانها رسمياً.'],
      ['ملاحظة مهمة', 'لا يوجد حالياً تحقق آلي عبر رسالة SMS لإثبات ملكية رقم الهاتف. لا ترسل رقماً إلا إذا كنت صاحبه أو مخولاً باستخدامه.']
    ]],
    '/faq': ['الأسئلة الشائعة', 'إجابات مختصرة عن طريقة الاستخدام', [
      ['كيف أحصل على كود دعوة؟', 'اطلبه من الشخص الذي دعاك إلى المسابقة.'],
      ['متى يظهر كودي الشخصي؟', 'بعد الدخول، افتح صفحة «حسابي» واضغط على زر إنشاء كودك.'],
      ['كم شخصاً يجب أن أدعو؟', 'خمسة أشخاص يجب أن ينضموا بنجاح باستعمال كودك.'],
      ['هل أستطيع إرسال رقم الهاتف مباشرة؟', 'لا. خانة الهاتف تُفتح بعد إكمال خمس دعوات ناجحة.'],
      ['لماذا رُفض رقم هاتفي؟', 'قد يكون غير صحيح أو مسجلاً من قبل. راجع صيغة الرقم وتأكد أنه لم يُستخدم سابقاً.'],
      ['هل أستطيع تغيير الرقم بعد إرساله؟', 'التطبيق لا يوفر حالياً ميزة تعديل الرقم بعد التسجيل. تواصل مع الجهة المنظمة عبر قنواتها الرسمية.'],
      ['ما قيمة الجائزة ومتى تُعلن النتائج؟', 'سيتم نشر التفاصيل عندما تعتمدها الجهة المنظمة. لا توجد تفاصيل مؤكدة معروضة حالياً.']
    ]],
    '/privacy': ['سياسة الخصوصية', 'معلومات واضحة حول البيانات التي يعالجها الموقع', [
      ['ما البيانات التي نجمعها؟', 'يعالج الموقع كود الدعوة، بيانات العضوية التقنية، وعدد الدعوات. وعند استيفاء الشرط، يمكن للمشارك إرسال رقم هاتفه.'],
      ['لماذا نطلب رقم الهاتف؟', 'الغرض المعلن في واجهة المشاركة هو التواصل مع المشارك بخصوص المسابقة. لا ترسل الرقم إلا بعد قراءة الشروط والتأكد من الجهة المنظمة.'],
      ['من يمكنه الاطلاع على البيانات؟', 'تظهر أرقام المشاركين كاملة في لوحة الإدارة للمخولين بالدخول إليها. لذلك يجب حماية بيانات الدخول وعدم مشاركتها.'],
      ['هل رقم الهاتف موثّق؟', 'لا يتضمن النظام حالياً تحققاً عبر SMS؛ إدخال الرقم لا يثبت وحده ملكية صاحبه.'],
      ['مدة الاحتفاظ والحذف', 'لم تُنشر بعد مدة احتفاظ محددة أو آلية طلب حذف البيانات. يجب على الجهة المنظمة تحديدهما وإعلانهما قبل الإطلاق العام.'],
      ['تنبيه', 'هذه صفحة معلومات أولية وليست بديلاً عن سياسة قانونية نهائية. ينبغي للمنظم إضافة هويته ووسيلة التواصل ومدة الاحتفاظ وحقوق المشاركين قبل جمع بيانات حقيقية.']
    ]],
    '/about': ['عن الرقم الذهبي', 'مساحة منظمة للمشاركة عبر الدعوات', [
      ['الفكرة', 'الرقم الذهبي موقع لإدارة مسابقة تعتمد على أكواد الدعوة. ينضم الزائر بكود، ثم ينشئ كوده الخاص ويدعو الآخرين.'],
      ['ما الذي يقدمه الموقع؟', 'صفحة للمنشورات، حساب للمشارك، كود دعوة شخصي، ومؤشر يوضح التقدم نحو شرط خمس دعوات.'],
      ['الشفافية', 'تفاصيل الجائزة والمنظم وموعد المسابقة وآلية اختيار الفائز تحتاج إلى إعلان واضح من الجهة المنظمة قبل فتح المشاركة العامة.']
    ]],
    '/contact': ['التواصل', 'للاستفسارات المتعلقة بالمشاركة', [
      ['مشكلة في كود الدعوة', 'تأكد من كتابة الكود كما وصلك، دون مسافات إضافية. إذا استمرت المشكلة، ارجع إلى الشخص الذي زودك بالكود.'],
      ['مشكلة في الحساب أو الرقم', 'لا ترسل رقم هاتفك أو كلمة مرور الإدارة في التعليقات أو الرسائل العامة. استخدم فقط قناة التواصل الرسمية التي تعلنها الجهة المنظمة.'],
      ['بيانات المنظم', 'لم تُضف بعد بيانات اتصال رسمية أو عنوان بريد موثق. ينبغي للمنظم إضافتها هنا قبل إطلاق المسابقة على نطاق واسع.']
    ]]
  };
  const data = pages[path];
  if (!data) return send('غير موجود', 'text/plain', 404);
  const sections = data[2].map(function (item) {
    return '<article class="detail-card"><h2>' + item[0] + '</h2><p>' + item[1] + '</p></article>';
  }).join('');
  return send('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="theme-color" content="#101217"><title>' + data[0] + ' | الرقم الذهبي</title><link rel="stylesheet" href="/style.css"></head>' +
    '<body><header class="site-head"><a class="brand" href="/">✦ الرقم الذهبي</a><a class="back-link" href="/">العودة للرئيسية ←</a></header>' +
    '<main class="content-main"><section class="page-intro"><span class="eyebrow">الرقم الذهبي</span><h1>' + data[0] + '</h1><p>' + data[1] + '</p></section>' +
    '<section class="detail-list">' + sections + '</section><a class="primary-link return-link" href="/">العودة إلى المشاركة</a></main>' +
    '<footer class="site-footer"><a href="/about">عن المسابقة</a><a href="/contact">التواصل</a><a href="/rules">الشروط</a><a href="/privacy">الخصوصية</a></footer></body></html>', 'text/html');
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
    const path = new URL(request.url).pathname;
    try {
      if (path.startsWith('/api/')) return await api(request, env, path);
      if (request.method !== 'GET' && request.method !== 'HEAD') return fail(405, 'طلب غير مسموح.');
      if (path === '/') return send(page('/app.js', true), 'text/html');
      if (['/how','/rules','/faq','/privacy','/about','/contact'].includes(path)) return infoPage(path);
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
