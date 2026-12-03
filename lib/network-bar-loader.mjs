/**
 * Network bar loader v1. COPY VERBATIM: the same file in every site of the network.
 * Spec: margusaume/classifieds docs/modules/network-bar.md ("Where the list comes from").
 *
 * The list of sites is edited in the tvguide admin (Sites → Network bar) and published to
 * NETWORK_BAR_URL. Server-side only (no browser fetch, so the bar is in the first HTML byte):
 *
 *   const items = await loadNetworkBar(FALLBACK);   // [{ id, url, labels: { et, ru, en, lv, lt } }]
 *
 * - Kept in memory for a day; after that the old list is served at once while a new one is
 *   fetched in the background (no request ever waits for it, except the very first one).
 * - The first request waits at most 3 s. Any failure (network, HTTP error, malformed file)
 *   serves the last good list, or FALLBACK (the site's built-in copy), and retries in 10 min.
 * - No dependencies, no framework: plain fetch, works in Next.js and plain Node 18+.
 */

export const NETWORK_BAR_URL = 'https://cdn.tv.ee/data/network/bar.json';

const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 3000;

let cache = null;     // { items, until }
let inflight = null;  // Promise<items> while a fetch runs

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

async function refresh(fallback, fetchImpl) {
    let items = null;
    try {
        const res = await fetchImpl(NETWORK_BAR_URL, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (res.ok) items = parseNetworkBar(await res.json());
    } catch { /* keep the last good list */ }
    cache = items
        ? { items, until: Date.now() + DAY_MS }
        : { items: cache ? cache.items : fallback, until: Date.now() + RETRY_MS };
    inflight = null;
    return cache.items;
}

/**
 * The network bar's items for this request.
 * @param {Array} fallback  built-in copy, same shape: [{ id, url, labels: { et, … } }]
 * @param {Function} [fetchImpl]  for tests
 */
export async function loadNetworkBar(fallback, fetchImpl = fetch) {
    if (cache && Date.now() < cache.until) return cache.items;
    if (!inflight) inflight = refresh(fallback, fetchImpl);
    return cache ? cache.items : inflight;
}

/** Tests only: forget the cached list. */
export function resetNetworkBarCache() {
    cache = null;
    inflight = null;
}
