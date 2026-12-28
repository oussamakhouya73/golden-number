// Runs on the Cloudflare Pages project "golden-number", which owns goldennumber.devs.surf.
// It serves the site built from the v2 branch (project "golden-number-v2"), so a push to v2 updates the domain.
// On golden-number.pages.dev it only answers the isolated ad frames.
const SITE = 'https://goldennumber.devs.surf';
const AD_HOST = 'golden-number.pages.dev';
const UPSTREAM = 'golden-number-v2.pages.dev';
const ADS = {
  '/ad/banner': '<script>atOptions={key:"d4ec688ebeac2895d503ecf5947991c2",format:"iframe",height:50,width:320,params:{}};</script>' +
    '<script data-cfasync="false" src="https://bauval.org/22/d4ec688ebeac2895d503ecf5947991c2"></script>',
  '/ad/native': '<script async data-cfasync="false" src="https://bauval.org/21/c9988372052412f1ad50e7b3b19955c1"></script>' +
    '<div id="container-c9988372052412f1ad50e7b3b19955c1"></div>'
};
// Tells the page how tall the loaded ad is (0 while there is nothing), so it can size or hide the card.
const REPORT = '<script>(function(){var box=document.getElementById("box"),last=-1;function send(){var h=box.offsetHeight;' +
  'if(h<20)h=0;if(h!==last){last=h;parent.postMessage({gnAdHeight:h},"*")}}setInterval(send,500)})();</script>';

function adFrame(path) {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><body style="margin:0;overflow:hidden"><div id="box" style="display:flow-root;text-align:center">' +
    ADS[path] + '</div>' + REPORT, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': 'frame-ancestors ' + SITE + ' https://' + UPSTREAM
    }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === AD_HOST) {
      return Object.hasOwn(ADS, url.pathname) ? adFrame(url.pathname) : Response.redirect(SITE + '/', 302);
    }
    url.hostname = UPSTREAM;
    return fetch(new Request(url, request));
  }
};
