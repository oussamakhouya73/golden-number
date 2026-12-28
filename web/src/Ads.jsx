// Third-party ads are served from a separate origin, so their scripts cannot read this site or its session.
// The frames are answered by deploy/domain-worker.js.
const HOST = 'https://golden-number.pages.dev';
const SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';

export default function Ads() {
  return (
    <aside className="ads" aria-label="إعلانات">
      <span>إعلان</span>
      <iframe className="ad-banner" src={HOST + '/ad/banner'} title="إعلان" scrolling="no" referrerPolicy="origin" sandbox={SANDBOX} />
      <iframe className="ad-native" src={HOST + '/ad/native'} title="إعلان" referrerPolicy="origin" sandbox={SANDBOX} />
    </aside>
  );
}
