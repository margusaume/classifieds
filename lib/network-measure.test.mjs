// Network measuring v1 (lib/network-measure.mjs) — copied verbatim to every site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEASURE_URL, countServerPage, isBotUa, measureScript, _test } from './network-measure.mjs';

test('browser script: names the site and the collector, valid JS, nothing for a bad id', () => {
    const js = measureScript('foorumid');
    assert.ok(js.includes('"foorumid"'));
    assert.ok(js.includes(JSON.stringify(MEASURE_URL)));
    assert.ok(js.includes('.k-net-sites a'));
    assert.doesNotThrow(() => new Function(js));
    assert.equal(measureScript('bad id"</script>'), '');
});

test('bots by user agent', () => {
    assert.equal(isBotUa('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
    assert.equal(isBotUa('HeadlessChrome'), true);
    assert.equal(isBotUa(''), true);
    assert.equal(isBotUa('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120'), false);
});

test('server pages: counted only with the secret, sent as one batch per site', async () => {
    delete process.env.NET_MEASURE_SECRET;
    countServerPage('apps', 'Mozilla/5.0 Chrome');
    assert.equal(_test.pending.size, 0);

    process.env.NET_MEASURE_SECRET = 's3cret';
    countServerPage('apps', 'Mozilla/5.0 Chrome');
    countServerPage('apps', 'Googlebot');
    countServerPage('sport', 'curl/8');
    const sent = [];
    await _test.flush(async (url, init) => { sent.push({ url, init }); return { ok: true }; });
    assert.equal(sent.length, 2);
    assert.equal(sent[0].url, MEASURE_URL);
    assert.equal(sent[0].init.headers['x-measure-secret'], 's3cret');
    assert.deepEqual(JSON.parse(sent[0].init.body), { t: 's', s: 'apps', pages: 2, bots: 1 });
    assert.deepEqual(JSON.parse(sent[1].init.body), { t: 's', s: 'sport', pages: 1, bots: 1 });
    assert.equal(_test.pending.size, 0);
    delete process.env.NET_MEASURE_SECRET;
});
