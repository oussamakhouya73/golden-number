import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

export const SPIN = 10000;

// Everyone watches the same moment, so the wheel follows the server's clock, not the phone's.
let offset = 0;
let asked = false;
function syncClock() {
  if (asked) return;
  asked = true;
  const sent = Date.now();
  supabase.rpc('server_now').then(({ data }) => {
    if (data) offset = Date.parse(data) - (sent + Date.now()) / 2;
    else asked = false;
  });
}
export const serverNow = () => Date.now() + offset;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const point = (angle, r) => [100 + r * Math.sin(angle * Math.PI / 180), 100 - r * Math.cos(angle * Math.PI / 180)];

export default function LiveDraw({ draw }) {
  const start = Date.parse(draw.starts_at);
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    syncClock();
    let frame;
    let timer;
    const tick = () => {
      const t = serverNow();
      setNow(t);
      if (t >= start + SPIN) return;
      if (t < start || still()) timer = setTimeout(tick, 250);
      else frame = requestAnimationFrame(tick);
    };
    tick();
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [start]);

  const count = draw.labels.length;
  const slice = 360 / count;
  const done = now >= start + SPIN;
  const progress = Math.min(Math.max((now - start) / SPIN, 0), 1);
  // Six turns, slowing down, ending with the winner under the pointer at the top.
  const target = 6 * 360 + 360 - (draw.index + 0.5) * slice;
  const angle = done ? target : still() ? 0 : target * (1 - (1 - progress) ** 4);
  const winner = draw.labels[draw.index];

  return (
    <div className="live">
      {!done && <p className="live-state" role="status"><span className="dot" /> {now < start ? `السحب يبدأ بعد ${Math.ceil((start - now) / 1000)} ثانية` : 'العجلة تدور…'}</p>}
      <svg viewBox="0 0 200 200" className="wheel" role="img" aria-label="عجلة السحب">
        <g transform={`rotate(${angle} 100 100)`}>
          {draw.labels.map((label, i) => {
            const [x1, y1] = point(i * slice, 96);
            const [x2, y2] = point((i + 1) * slice, 96);
            const middle = (i + 0.5) * slice;
            return (
              <g key={i} className={`slice s${i % 2}${done && i === draw.index ? ' win' : ''}`}>
                {count === 1 ? <circle cx="100" cy="100" r="96" />
                  : <path d={`M100 100L${x1} ${y1}A96 96 0 ${slice > 180 ? 1 : 0} 1 ${x2} ${y2}Z`} />}
                <text x="152" y="100" transform={`rotate(${middle - 90} 100 100)`} direction="ltr" textAnchor="middle" dominantBaseline="middle">{label}</text>
              </g>
            );
          })}
        </g>
        <circle cx="100" cy="100" r="12" className="hub" />
        <path d="M100 18L92 1h16z" className="pointer" />
      </svg>
      {done && (
        <p className="live-winner" role="status">
          {draw.voided ? 'ألغيت نتيجة هذا السحب.' : <>الرقم الفائز: <b dir="ltr">{winner}</b></>}
        </p>
      )}
      <p className="live-note">عدد المشاركات في السحب: {draw.pool}. اختار الخادم الفائز عشوائياً.</p>
    </div>
  );
}
