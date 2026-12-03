/**
 * Network bar loader v2. COPY VERBATIM: the same file in every site of the network.
 * Spec: margusaume/classifieds docs/modules/network-bar.md ("Where the list comes from", "Notice").
 *
 * The list of sites AND the test notice are edited in the tvguide admin (Sites → Network bar)
 * and published to NETWORK_BAR_URL. Server-side only (no browser fetch, so both are in the
 * first HTML byte):
 *
 *   const items  = await loadNetworkBar(FALLBACK);            // [{ id, url, labels: { et, … } }]
 *   const notice = noticeText(await loadNetworkNotice(), 'kuuluta', lang);   // string | null
 *
 * - Kept in memory for a day; after that the old copy is served at once while a new one is
 *   fetched in the background (no request ever waits for it, except the very first one).
 * - The first request waits at most 3 s. Any failure (network, HTTP error, malformed file)
 *   serves the last good copy, or FALLBACK for the list, and retries in 10 min.
 * - The notice FAILS HIDDEN: no file, a bad notice, switched off, or this site on its
 *   hide_on list → null, and the site shows nothing.
 * - No dependencies, no framework: plain fetch, works in Next.js and plain Node 18+.
 */

export const NETWORK_BAR_URL = 'https://cdn.tv.ee/data/network/bar.json';

const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 3000;

let cache = null;     // { items, notice, until }; items null = never loaded a good list
let inflight = null;  // Promise while a fetch runs

const cleanLabels = (obj) => {
    const out = {};
    if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    }
    return out;
};

/** The file's items, or null when it is not a usable list (then the caller keeps what it has). */
export function parseNetworkBar(json) {
    const list = json && Array.isArray(json.items) ? json.items : null;
    if (!list || list.length === 0) return null;
    const out = [];
    for (const it of list) {
        if (!it || typeof it.id !== 'string' || !it.id) return null;
        if (typeof it.url !== 'string' || !/^https:\/\/\S+$/.test(it.url)) return null;
        if (!it.labels || typeof it.labels.et !== 'string' || !it.labels.et) return null;
        const labels = {};
        for (const [k, v] of Object.entries(it.labels)) if (typeof v === 'string' && v) labels[k] = v;
        out.push({ id: it.id, url: it.url, labels });
    }
    return out;
}

/**
 * The file's notice, or null (= no notice). Shape:
 *   { labels: { et, ru, en, lv, lt }, sites: { <id>: { et, … } }, hide_on: [<id>, …] }
 * labels.et is required; sites gives a site its own text; hide_on lists sites that never show it.
 */
export function parseNetworkNotice(json) {
    const n = json && json.notice;
    if (!n || typeof n !== 'object') return null;
    const labels = cleanLabels(n.labels);
    if (!labels.et) return null;
    const sites = {};
    if (n.sites && typeof n.sites === 'object') {
        for (const [id, l] of Object.entries(n.sites)) {
            const c = cleanLabels(l);
            if (Object.keys(c).length) sites[id] = c;
        }
    }
    const hide_on = Array.isArray(n.hide_on) ? n.hide_on.filter(s => typeof s === 'string') : [];
    return { labels, sites, hide_on };
}

/**
 * The notice text for this site and language, or null when the site shows none.
 * Order: the site's own text in lang → the general text in lang → the site's own et → general et.
 */
export function noticeText(notice, siteId, lang) {
    if (!notice || notice.hide_on.includes(siteId)) return null;
    const own = notice.sites[siteId] || {};
    return own[lang] || notice.labels[lang] || own.et || notice.labels.et || null;
}

async function refresh(fallback, fetchImpl) {
    let items = null;
    let notice = null;
    try {
        const res = await fetchImpl(NETWORK_BAR_URL, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (res.ok) {
            const json = await res.json();
            items = parseNetworkBar(json);
            if (items) notice = parseNetworkNotice(json);
        }
    } catch { /* keep the last good copy */ }
    cache = items
        ? { items, notice, until: Date.now() + DAY_MS }
        : { items: cache ? cache.items : null, notice: cache ? cache.notice : null, until: Date.now() + RETRY_MS };
    inflight = null;
    return cache;
}

async function load(fallback, fetchImpl) {
    if (!(cache && Date.now() < cache.until) && !inflight) inflight = refresh(fallback, fetchImpl);
    const c = cache || await inflight;
    return c;
}

/**
 * The network bar's items for this request.
 * @param {Array} fallback  built-in copy, same shape: [{ id, url, labels: { et, … } }]
 * @param {Function} [fetchImpl]  for tests
 */
export async function loadNetworkBar(fallback, fetchImpl = fetch) {
    const c = await load(fallback, fetchImpl);
    return c.items || fallback;
}

/** The published notice (see parseNetworkNotice), or null. Pass it to noticeText(). */
export async function loadNetworkNotice(fetchImpl = fetch) {
    const c = await load(null, fetchImpl);
    return c.notice;
}

/** Tests only: forget the cached copy. */
export function resetNetworkBarCache() {
    cache = null;
    inflight = null;
}
