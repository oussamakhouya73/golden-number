// Google Analytics, on the public site only: never on the admin page or on test addresses.
export function startAnalytics() {
  if (location.hostname !== 'goldennumber.devs.surf' || location.pathname.startsWith('/admin')) return;
  const id = 'G-KDWZ18CW26';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  // The address is sent without its query, so invite codes (?ref=) do not reach Google.
  gtag('config', id, {
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin + '/' : '',
    allow_google_signals: false
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);
}
