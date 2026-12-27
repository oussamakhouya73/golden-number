import { useCallback, useEffect, useState } from 'react';
import NameDialog from './NameDialog.jsx';
import { currentName, imageUrl, message, supabase } from './supabase.js';

const STATUS = { draft: 'لم تُفتح بعد', open: 'مفتوحة الآن', closed: 'أُغلقت' };
const date = new Intl.DateTimeFormat('ar-MA', { dateStyle: 'medium', timeStyle: 'short' });

export default function App() {
  const [name, setName] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [contests, setContests] = useState([]);
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setName(await currentName());
      const [c, p] = await Promise.all([
        supabase.from('contests').select('slug, title, prize, status').order('slug'),
        supabase.from('posts')
          .select('id, body, image_path, likes_count, dislikes_count, comments_count, created_at')
          .order('created_at', { ascending: false }).limit(20)
      ]);
      if (c.error || p.error) throw c.error || p.error;
      setContests(c.data);
      setPosts(p.data);
    } catch (e) {
      setError(message(e.code));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <header>
        <strong>الرقم الذهبي</strong>
        {name && <button className="quiet" onClick={() => setEditing(true)}>{name}، غيّر الاسم</button>}
      </header>
      <main>
        {error && (
          <div className="notice" role="alert">
            <p>{error}</p>
            <button onClick={load}>أعد المحاولة</button>
          </div>
        )}
        <section className="contests" aria-label="المسابقات">
          {contests.map((c) => (
            <article key={c.slug} className={'contest ' + c.slug}>
              <h2>{c.title}</h2>
              <p>{STATUS[c.status]}</p>
            </article>
          ))}
        </section>
        <section aria-label="المنشورات">
          <h1>المنشورات</h1>
          {posts?.length === 0 && <p className="empty">لا توجد منشورات بعد.</p>}
          {posts?.map((post) => (
            <article key={post.id} className="post">
              <time dateTime={post.created_at}>{date.format(new Date(post.created_at))}</time>
              <p dir="auto">{post.body}</p>
              {post.image_path && <img src={imageUrl(post.image_path)} alt="" loading="lazy" />}
              <footer>
                <span>الإعجاب: {post.likes_count}</span>
                <span>عدم الإعجاب: {post.dislikes_count}</span>
                <span>التعليقات: {post.comments_count}</span>
              </footer>
            </article>
          ))}
        </section>
      </main>
      {(name === null || editing) && (
        <NameDialog
          current={editing ? name : null}
          onSaved={(saved) => { setName(saved); setEditing(false); }}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
