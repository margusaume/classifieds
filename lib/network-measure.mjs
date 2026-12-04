/**
 * Network measuring v1. COPY VERBATIM: the same file in every site of the network.
 * Spec: margusaume/classifieds docs/modules/network-bar.md ("Measuring").
 *
 * Cookie-free. Everything goes to one collector (app.tvstart.com /api/net/collect); the
 * tvguide admin (Sites → Traffic) reads the totals. Two parts:
 *
 * 1. Browser (render once per page, right after the network bar):
 *      <script dangerouslySetInnerHTML={{ __html: measureScript('foorumid') }} />
 *    - a page view on load and on each in-app navigation (history.pushState / back-forward);
 *      the collector counts views, visits (arrivals from another host), unique visitors
 *      (daily-salted hash, no raw IP kept) and script-running bots;
 *    - one "group navigation" click for every click on a network bar link (.k-net-sites a).
 *    No cookies, no storage, no ids. Never blocks the page; errors are swallowed.
 *
 * 2. Server (once per served HTML page, where the page is rendered):
 *      countServerPage('foorumid', request.headers.get('user-agent'));
 *    Counts pages served and how many came from known bots; sent in one batch a minute with
 *    the NET_MEASURE_SECRET env var (same value on every site and on the collector). Without
 *    the secret nothing is sent. Bot % = 1 − human browser views ÷ pages served.
 */

export const MEASURE_URL = 'https://app.tvstart.com/api/net/collect';

/** Known crawlers and tools (same list as tvstart-applications lib/measure.mjs isBot). */
export const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|uptime|curl|wget|python|node-fetch|axios|playwright|puppeteer/i;

export function isBotUa(userAgent) {
    const ua = String(userAgent || '');
    return !ua || BOT_RE.test(ua);
}

const SITE_RE = /^[a-z0-9-]{1,30}$/;

/** The inline browser script for this site (a string; render it with no other wrapper). */
export function measureScript(siteId) {
    if (!SITE_RE.test(siteId)) return '';
    return `(function(){try{var S=${JSON.stringify(siteId)},U=${JSON.stringify(MEASURE_URL)},last='';
function send(o){try{var b=JSON.stringify(o);if(navigator.sendBeacon&&navigator.sendBeacon(U,b))return;fetch(U,{method:'POST',body:b,keepalive:true,mode:'no-cors'})}catch(e){}}
function ref(){try{return document.referrer?new URL(document.referrer).hostname:''}catch(e){return''}}
function view(spa){var p=location.pathname;if(spa&&p===last)return;last=p;send({t:'v',s:S,h:location.hostname,p:p.slice(0,200),r:spa?location.hostname:ref(),w:navigator.webdriver?1:0,n:spa?1:0})}
view(0);
var push=history.pushState;history.pushState=function(){var x=push.apply(this,arguments);setTimeout(function(){view(1)},0);return x};
addEventListener('popstate',function(){view(1)});
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('.k-net-sites a');if(!a)return;var to='';try{to=new URL(a.href).hostname}catch(x){}send({t:'c',s:S,to:to})},true);
}catch(e){}})();`;
}

// ── server-side page counter ──────────────────────────────────────────────
const FLUSH_MS = 60 * 1000;
const pending = new Map();  // siteId → { pages, bots }
let timer = null;

async function flush(fetchImpl = fetch) {
    timer = null;
    const secret = process.env.NET_MEASURE_SECRET;
    const rows = [...pending.entries()];
    pending.clear();
    if (!secret || rows.length === 0) return;
    for (const [s, c] of rows) {
        try {
            await fetchImpl(MEASURE_URL, {
                method: 'POST',
                headers: { 'content-type': 'text/plain', 'x-measure-secret': secret },
                body: JSON.stringify({ t: 's', s, pages: c.pages, bots: c.bots }),
                signal: AbortSignal.timeout(5000),
            });
        } catch { /* a lost minute of counts is fine */ }
    }
}

/** Count one served HTML page (call it where the page is rendered on the server). */
export function countServerPage(siteId, userAgent) {
    try {
        if (!SITE_RE.test(siteId) || !process.env.NET_MEASURE_SECRET) return;
        const c = pending.get(siteId) || { pages: 0, bots: 0 };
        c.pages += 1;
        if (isBotUa(userAgent)) c.bots += 1;
        pending.set(siteId, c);
        if (!timer) {
            timer = setTimeout(() => { flush(); }, FLUSH_MS);
            if (timer && typeof timer.unref === 'function') timer.unref();
        }
    } catch { /* never fail a page over a counter */ }
}

/** Tests only. */
export const _test = { flush, pending };
