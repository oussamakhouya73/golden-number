import { useCallback, useEffect, useState } from 'react';
import { FreeContest, GrandContest } from './Contests.jsx';
import NameDialog from './NameDialog.jsx';
import Post from './Post.jsx';
import { dashboard, message, supabase } from './supabase.js';

export default function App() {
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
        supabase.from('posts').select('id, body, image_path, likes_count, dislikes_count, comments_count, created_at')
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

  const needName = () => setAsking(true);

  return (
    <>
      <header>
        <strong><span className="logo" aria-hidden="true">★</span> الرقم الذهبي</strong>
        <button className="quiet" onClick={needName}>{me ? `${me.name}، غيّر الاسم` : 'دخول'}</button>
      </header>
      <main>
        {error && (
          <div className="notice" role="alert">
            <p>{error}</p>
            <button onClick={load}>أعد المحاولة</button>
          </div>
        )}
        <section className="contests" aria-label="المسابقات">
          {contests.map((c) => {
            const Contest = c.slug === 'free' ? FreeContest : GrandContest;
            return <Contest key={c.slug} contest={c} me={me} refresh={load} needName={needName} />;
          })}
        </section>
        <section aria-label="المنشورات">
          <h1>المنشورات</h1>
          {posts?.length === 0 && <p className="empty">لا توجد منشورات بعد.</p>}
          {posts?.map((post) => <Post key={post.id} post={post} mine={mine[post.id]} me={me} needName={needName} refresh={load} />)}
          {posts?.length === limit && <button className="quiet" onClick={() => setLimit(limit + 20)}>منشورات أقدم</button>}
        </section>
        <details className="notice">
          <summary>الخصوصية والشروط</summary>
          <p>نحفظ الاسم الذي تكتبه، وتعليقاتك وتفاعلاتك، وكود الدعوة ومن دعاك، ورقم هاتفك إذا شاركت في سحب، وبصمة مشفرة لعنوان الاتصال لمنع التلاعب. لا يظهر رقم هاتفك للزوار.</p>
          <p>المنظم والشروط الكاملة ومواعيد السحب: لم تُعلن بعد.</p>
        </details>
      </main>
      {asking && (
        <NameDialog current={me?.name || null} onClose={() => setAsking(false)}
          onSaved={() => { setAsking(false); load(); }} />
      )}
    </>
  );
}
