// Network bar loader (lib/network-bar-loader.mjs): cached a day, never blocks after the first
// load, falls back to the built-in list on any failure.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadNetworkBar, parseNetworkBar, resetNetworkBarCache, NETWORK_BAR_URL } from './network-bar-loader.mjs';

const FALLBACK = [{ id: 'kava', url: 'https://kava.ee', labels: { et: 'TV-kava' } }];
const FILE = { version: 1, items: [
    { id: 'kava', url: 'https://kava.ee', labels: { et: 'TV-kava', en: 'TV guide' } },
    { id: 'apps', url: 'https://app.tvstart.com', labels: { et: 'Äpid' } },
] };
const ok = (json) => async () => ({ ok: true, json: async () => json });
const counting = (impl) => { const f = async (...a) => { f.calls++; return impl(...a); }; f.calls = 0; return f; };

beforeEach(() => resetNetworkBarCache());

test('reads the published file', async () => {
    let asked = '';
    const items = await loadNetworkBar(FALLBACK, async (url) => { asked = url; return ok(FILE)(); });
    assert.equal(asked, NETWORK_BAR_URL);
    assert.deepEqual(items.map(i => i.id), ['kava', 'apps']);
    assert.equal(items[0].labels.en, 'TV guide');
});

test('fetches once, then serves the cached list', async () => {
    const f = counting(ok(FILE));
    await loadNetworkBar(FALLBACK, f);
    await loadNetworkBar(FALLBACK, f);
    await loadNetworkBar(FALLBACK, f);
    assert.equal(f.calls, 1);
});

test('concurrent first requests share one fetch', async () => {
    const f = counting(ok(FILE));
    const all = await Promise.all([1, 2, 3].map(() => loadNetworkBar(FALLBACK, f)));
    assert.equal(f.calls, 1);
    for (const items of all) assert.equal(items.length, 2);
});

test('network error, HTTP error or a bad file → the built-in list', async () => {
    assert.deepEqual(await loadNetworkBar(FALLBACK, async () => { throw new Error('offline'); }), FALLBACK);
    resetNetworkBarCache();
    assert.deepEqual(await loadNetworkBar(FALLBACK, async () => ({ ok: false, status: 404 })), FALLBACK);
    resetNetworkBarCache();
    assert.deepEqual(await loadNetworkBar(FALLBACK, ok({ items: [] })), FALLBACK);
});

test('a failure keeps the last good list instead of the built-in one', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 0 });
    await loadNetworkBar(FALLBACK, ok(FILE));
    t.mock.timers.tick(25 * 60 * 60 * 1000);            // a day later: expired
    const failing = async () => { throw new Error('down'); };
    const stale = await loadNetworkBar(FALLBACK, failing); // served at once, refresh in background
    assert.equal(stale.length, 2);
    await new Promise(r => setImmediate(r));
    assert.equal((await loadNetworkBar(FALLBACK, failing)).length, 2);
});

test('parse rejects unusable files', () => {
    assert.equal(parseNetworkBar(null), null);
    assert.equal(parseNetworkBar({}), null);
    assert.equal(parseNetworkBar({ items: [{ id: 'x', url: 'http://x.ee', labels: { et: 'X' } }] }), null);
    assert.equal(parseNetworkBar({ items: [{ id: 'x', url: 'https://x.ee', labels: { en: 'X' } }] }), null);
    assert.equal(parseNetworkBar({ items: [{ url: 'https://x.ee', labels: { et: 'X' } }] }), null);
    assert.deepEqual(parseNetworkBar({ items: [{ id: 'x', url: 'https://x.ee', labels: { et: 'X', ru: '', lv: 5 } }] }),
        [{ id: 'x', url: 'https://x.ee', labels: { et: 'X' } }]);
});
