import { useCallback, useEffect, useState } from 'react';
import Ad from './Ads.jsx';
import { FreeContest, GrandContest, Recovery } from './Contests.jsx';
import Install from './install.jsx';
import { SPIN, serverNow } from './LiveDraw.jsx';
import NameDialog from './NameDialog.jsx';
import Post from './Post.jsx';
import Tabs, { TABS } from './Tabs.jsx';
import ThemeButton from './ThemeButton.jsx';
import { dashboard, message, supabase } from './supabase.js';

// The open tab is kept in the address, so the back button and reloading work. An invitation opens the big contest.
const tabFromAddress = () => {
  const id = location.hash.slice(1);
  if (TABS[id]) return id;
  return new URLSearchParams(location.search).has('ref') ? 'grand' : 'home';
};

export default function App() {
  const [tab, setTab] = useState(tabFromAddress);
  const [me, setMe] = useState(undefined);
  const [asking, setAsking] = useState(false);
  const [contests, setContests] = useState([]);
  const [posts, setPosts] = useState(null);
  const [mine, setMine] = useState({});
  const [limit, setLimit] = useState(20);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const who = await dashboard();
      const [c, p, r] = await Promise.all([
        supabase.from('contests').select('slug, title, prize, status, referrals_per_chance').order('slug'),
        supabase.from('posts').select('id, body, image_path, draw, likes_count, dislikes_count, comments_count, created_at')
          .order('created_at', { ascending: false }).limit(limit),
        who ? supabase.from('reactions').select('post_id, value') : { data: [] }
      ]);
      if (c.error || p.error || r.error) throw c.error || p.error || r.error;
      setMe(who);
      setContests(c.data);
      setPosts(p.data);
      setMine(Object.fromEntries(r.data.map((x) => [x.post_id, x.value])));
      setError('');
    } catch (e) {
      setError(message(e.code));
    }
  }, [limit]);

  useEffect(() => { load(); }, [load]);
  // Invitations arrive while the page is open: read the counters again every few seconds.
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) load(); }, 10000);
    return () => clearInterval(timer);
  }, [load]);
  // A first visitor is asked for a name once, and may also just look around.
  useEffect(() => { if (me === null) setAsking(true); }, [me === null]);

  useEffect(() => {
    const follow = () => { setTab(tabFromAddress()); scrollTo(0, 0); };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);

  const needName = () => setAsking(true);
  // Ads load only once the home tab has really been opened.
  const [seenHome, setSeenHome] = useState(tab === 'home');
  if (tab === 'home' && !seenHome) setSeenHome(true);

  // One banner after the first post and one native block after the third (or the last one).
  const feed = (posts || []).map((post) => <Post key={post.id} post={post} mine={mine[post.id]} me={me} needName={needName} refresh={load} />);
  if (posts && seenHome) {
    feed.splice(Math.min(1, feed.length), 0, <Ad key="ad-banner" kind="banner" />);
    feed.splice(Math.min(4, feed.length), 0, <Ad key="ad-native" kind="native" />);
  }
  const contest = (slug) => contests.find((c) => c.slug === slug);

  return (
    <>
      <div className="top">
        <header>
          <strong><span className="logo" aria-hidden="true">★</span> الرقم الذهبي</strong>
          <div className="head-actions">
            <ThemeButton />
            <button className="quiet" onClick={needName}>{me ? me.name : 'دخول'}</button>
          </div>
        </header>
        <Tabs active={tab} onChange={(id) => { location.hash = id; scrollTo(0, 0); }}
          badges={{ home: posts?.filter((p) => p.draw && serverNow() < Date.parse(p.draw.starts_at) + SPIN).length || 0, grand: me?.chances.filter((c) => !c.used).length || 0 }} />
      </div>
      <main>
        <Install banner />
        {error && (
          <div className="notice" role="alert">
            <p>{error}</p>
            <button onClick={load}>أعد المحاولة</button>
          </div>
        )}
        {/* Sections stay mounted so that a half typed number or comment survives switching tabs. */}
        <section hidden={tab !== 'home'} aria-label="المنشورات">
          {posts?.length === 0 && <p className="empty">لا توجد منشورات بعد.</p>}
          {feed}
          {posts?.length === limit && <button className="quiet" onClick={() => setLimit(limit + 20)}>منشورات أقدم</button>}
        </section>
        <section hidden={tab !== 'free'} aria-label="سحب 500 درهم">
          {contest('free') && <FreeContest contest={contest('free')} me={me} refresh={load} needName={needName} />}
        </section>
        <section hidden={tab !== 'grand'} aria-label="الجائزة الكبرى">
          {contest('grand') && <GrandContest contest={contest('grand')} me={me} refresh={load} needName={needName} />}
        </section>
        <section hidden={tab !== 'account'} aria-label="حسابي">
          <div className="panel">
            <h2>{me ? me.name : 'حسابي'}</h2>
            <button onClick={needName}>{me ? 'غيّر الاسم' : 'دخول'}</button>
            {me && <Recovery />}
          </div>
          <div className="panel"><Install /></div>
          <div className="notice">
            <h2>الخصوصية والشروط</h2>
            <p>نحفظ الاسم الذي تكتبه، وتعليقاتك وتفاعلاتك، وكود الدعوة ومن دعاك، ورقم هاتفك إذا شاركت في سحب، وبصمة مشفرة لعنوان الاتصال لمنع التلاعب. في السحب المباشر يظهر للزوار رقمك ورقم الفائز بدون آخر رقمين (مثل 06123456**)، ولا يرى الرقم كاملاً إلا الإدارة.</p>
            <p>نستعمل Google Analytics لمعرفة عدد الزيارات. تعالج Google بيانات تقنية مثل نوع الجهاز والصفحة المزارة وتستعمل ملفات ارتباط (cookies). لا نرسل إليها اسمك ولا رقم هاتفك ولا كود الدعوة.</p>
            <p>تعرض الصفحة الرئيسية إعلانات من شبكة Adsterra داخل إطارات معزولة لا تقرأ محتوى الصفحة. وقد تعالج هذه الشبكة بيانات تقنية مثل عنوان IP ونوع الجهاز.</p>
            <p>المنظم والشروط الكاملة ومواعيد السحب: لم تُعلن بعد.</p>
          </div>
        </section>
      </main>
      {asking && (
        <NameDialog current={me?.name || null} onClose={() => setAsking(false)}
          onSaved={() => { setAsking(false); load(); }} />
      )}
    </>
  );
}
