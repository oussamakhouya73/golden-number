import { useCallback, useState } from 'react';
import LiveDraw from './LiveDraw.jsx';
import { formatDate, imageUrl, message, rpc, supabase } from './supabase.js';

export default function Post({ post, mine, me, needName, refresh }) {
  const [comments, setComments] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadComments = useCallback(async () => {
    const res = await supabase.from('comments').select('id, parent_id, author_name, body, created_at')
      .eq('post_id', post.id).eq('hidden', false).order('created_at').limit(500);
    if (res.error) setError(message(res.error.code));
    else setComments(res.data);
  }, [post.id]);

  async function act(fn, args) {
    if (!me) { needName(); return false; }
    setBusy(true);
    setError('');
    const res = await rpc(fn, args).catch(() => ({ ok: false }));
    if (res.ok) await refresh();
    else setError(message(res.error));
    setBusy(false);
    return res.ok;
  }

  async function send(event) {
    event.preventDefault();
    if (await act('add_comment', { p_post: post.id, p_body: text, p_parent: replyTo?.id ?? null })) {
      setText('');
      setReplyTo(null);
      await loadComments();
    }
  }

  const react = (value) => act('react', { p_post: post.id, p_value: mine === value ? 0 : value });

  const show = (comment) => (
    <li key={comment.id}>
      <b dir="auto">{comment.author_name}</b>
      <p dir="auto">{comment.body}</p>
      <button className="quiet small" onClick={() => setReplyTo(comment)}>رد</button>
    </li>
  );

  return (
    <article className="post">
      <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
      <p dir="auto">{post.body}</p>
      {post.draw && <LiveDraw draw={post.draw} />}
      {post.image_path && <img src={imageUrl(post.image_path)} alt="" loading="lazy" />}
      <footer>
        <button className="react" aria-pressed={mine === 1} disabled={busy} onClick={() => react(1)}>إعجاب {post.likes_count}</button>
        <button className="react" aria-pressed={mine === -1} disabled={busy} onClick={() => react(-1)}>عدم إعجاب {post.dislikes_count}</button>
        <button className="react" aria-expanded={comments !== null} onClick={() => (comments ? setComments(null) : loadComments())}>
          التعليقات {post.comments_count}
        </button>
      </footer>
      {error && <p className="error" role="alert">{error}</p>}
      {comments && (
        <div className="comments">
          <ul>
            {comments.filter((c) => !c.parent_id).map((c) => (
              <div key={c.id}>
                {show(c)}
                <ul className="replies">{comments.filter((r) => r.parent_id === c.id).map(show)}</ul>
              </div>
            ))}
          </ul>
          <form className="stack" onSubmit={send}>
            {replyTo && (
              <p>رد على {replyTo.author_name} <button type="button" className="quiet small" onClick={() => setReplyTo(null)}>إلغاء</button></p>
            )}
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="اكتب تعليقاً" placeholder="اكتب تعليقاً" maxLength={500} dir="auto" required />
            <button disabled={busy}>إرسال</button>
          </form>
        </div>
      )}
    </article>
  );
}
