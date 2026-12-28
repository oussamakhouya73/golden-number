import { useEffect, useRef, useState } from 'react';

// Third-party ads are served from a separate origin, so their scripts cannot read this site or its session.
// The frames are answered by deploy/domain-worker.js, which reports how tall the loaded ad is.
const HOST = 'https://golden-number.pages.dev';
const SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';

// kind: "banner" (320x50) or "native". The card takes no room until there is something to show.
export default function Ad({ kind }) {
  const frame = useRef(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    function receive(event) {
      if (event.origin !== HOST || event.source !== frame.current?.contentWindow) return;
      const h = Number(event.data?.gnAdHeight);
      if (h >= 0) setHeight(Math.min(Math.ceil(h), 900));
    }
    addEventListener('message', receive);
    return () => removeEventListener('message', receive);
  }, []);

  return (
    <aside className={`ad ad-${kind}${height ? ' loaded' : ''}`} aria-label="إعلان">
      <span>إعلان</span>
      <iframe ref={frame} src={`${HOST}/ad/${kind}`} title="إعلان" scrolling="no" referrerPolicy="origin" sandbox={SANDBOX}
        style={{ height: height || (kind === 'banner' ? 50 : 1) }} />
    </aside>
  );
}
