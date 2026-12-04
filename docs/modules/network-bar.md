# Module: network bar + account control + measuring (v5, 2026-12-04)

Two shared pieces that must look **identical on every site in the network**:

1. **Network bar** — the thin dark strip at the very top of every page. Site links only. Under it,
   while the admin switches it on, a full-width **notice** strip ("Testversioon …", see "Notice").
2. **Account control** — the login button / user menu. It is **not** in the bar: it sits in each
   site's own header row, on the same line as the site's logo, because each site has its own
   login and session.
3. **Measuring** — cookie-free page views, visitors, bots and clicks on the bar ("group navigation"),
   sent to one collector on app.tvstart.com (see "Measuring").

This file is the single source of truth for look, markup and behaviour (the list itself lives in the
tvguide admin, see "Where the list comes from"; so does the notice, see "Notice"). Change it here first, then on every site. Other repos keep
only a pointer to this file (`docs/modules/network-bar.md` → "see margusaume/classifieds").

Reference implementation: kuuluta.ee (`margusaume/classifieds`): `lib/network.ts`,
`lib/network-bar-loader.mjs`, `lib/network-measure.mjs`, `app/components/NetworkBar.tsx`, `app/components/AccountControl.tsx`,
CSS `.k-net*` and `.k-acct*` in `app/globals.css`.

## Sites using it

| Site | Repo | Bar "current" item | Loader v2 (list + notice) | Measuring v1 |
|---|---|---|---|---|
| kava.ee (+ other tvguide hosts) | margusaume/tvstart-tvguide | kava (bar switched OFF for now; never shows the notice, see "Notice") | to do | to do |
| foorumid.ee, arutelu.kanal.ee | margusaume/tvstart-discussions | foorumid | to do | to do |
| sport.kava.ee | margusaume/sport | sport | to do | to do |
| kuuluta.ee | margusaume/classifieds | kuuluta (kava turg → kava) | yes (notice in its own `.k-banner`) | yes (kava turg measures as `kava`) |
| nutriscore.hei.ee | margusaume/tvstart-applications-nutriscore | toidukompass | to do | to do |
| app.tvstart.com | margusaume/tvstart-applications | apps | yes (v1 PR #83, v2 PR #84) | yes + the collector (PR #85) |
| kuhuminna.kanal.ee | margusaume/event | kuhuminna | to do | to do |
| mangud.hei.ee | margusaume/games | mangud | to do | to do |

Every site also has the loader `lib/network-bar-loader.mjs` v2 (see "Where the list comes from" and
"Notice") and the measuring module `lib/network-measure.mjs` (see "Measuring"); the last two
columns say which ones have them already.

## 1. Network bar

### The list as of v3 (the admin is the source; this table is only for reference)

| id | et | ru | en | lv | lt | URL |
|---|---|---|---|---|---|---|
| kava | TV-kava | Телепрограмма | TV guide | TV programma | TV programa | https://kava.ee |
| foorumid | Foorumid | Форумы | Forums | Forumi | Forumai | https://foorumid.ee |
| sport | Sport | Спорт | Sport | Sports | Sportas | https://sport.kava.ee |
| kuhuminna | Kuhu minna | Куда пойти | What's on | Kur doties | Kur eiti | https://kuhuminna.kanal.ee |
| kuuluta | Kuulutused | Объявления | Classifieds | Sludinājumi | Skelbimai | https://kuuluta.ee |
| toidukompass | Toidukompass | Пищевой компас | Food compass | Pārtikas kompass | Maisto kompasas | https://nutriscore.hei.ee |
| mangud | Mängud | Игры | Games | Spēles | Žaidimai | https://mangud.hei.ee |
| apps | Äpid | Приложения | Apps | Lietotnes | Programėlės | https://app.tvstart.com |

Mängud sits before Äpid: Äpid is the catch-all "everything else" entry, so it stays last.

Rules:
- **Only these links.** No logo, no icons, no "tvguide"/"TV guide" extra item, no login, no account,
  no avatar, no badge, nothing on the right side.
- A site's own main menu (the header row under the bar) must **not** repeat a network item as its
  last entry (e.g. no "TV-kava" at the end of the foorumid / Toidukompass / Kuhu minna menus): the bar
  already links there.
- The current site's link has `aria-current="page"` (white, weight 600). A site not in the list marks none.
- Links are plain `<a href>` to the site's root (full URL, no tracking params, same tab).
- The bar is **not sticky**: it scrolls away; the site's own header may stay sticky.

### Where the list comes from

The list (items, order, URLs, labels) is edited in the **tvguide admin** (Sites → Network bar,
`/adm1n/site/network-bar`) and published to **https://cdn.tv.ee/data/network/bar.json**:

```json
{
  "version": 1,
  "generated_at": "2026-12-03T10:00:00Z",
  "items": [
    { "id": "kava", "url": "https://kava.ee",
      "labels": { "et": "TV-kava", "ru": "Телепрограмма", "en": "TV guide", "lv": "TV programma", "lt": "TV programa" } },
    …
  ]
}
```
Order = array order. `id`, an `https://` `url` and `labels.et` are required; other labels are optional.

Every site reads it **server-side** with `lib/network-bar-loader.mjs`, **copied verbatim** (reference:
margusaume/tvstart-applications `lib/network-bar-loader.mjs`; TypeScript sites may only add type
annotations):

```js
const items = await loadNetworkBar(FALLBACK)   // [{ id, url, labels: { et, ru, en, lv, lt } }]
```
- Kept 1 day in memory; after that the stale list is served at once while a fresh one is fetched in
  the background.
- The first load waits at most 3 s.
- Any failure (network, HTTP error such as 404, malformed file) → the last good list → the site's
  built-in fallback; retried after 10 min.
- Each site keeps a built-in fallback copy of the list in the same `{ id, url, labels }` shape (refresh
  it from the published file now and then; never edit the list there) and marks its own id as current.
- Label for the page language; a missing label falls back to `en`, then `et`.
- **Never fetch it in the browser**: the bar must be in the first HTML response.

### Notice (test version strip)

While the network is in testing, every site **except the tvguide hosts** shows a full-width strip
right under the bar, e.g. "Testversioon — leht on arendamisel.". Switching it on/off and its texts
(general text per language + optional per-site text) are edited in the **tvguide admin**
(Sites → Network bar) and published in the same file, https://cdn.tv.ee/data/network/bar.json:

```json
"notice": {
  "labels": { "et": "Testversioon — leht on arendamisel.", "ru": "…", "en": "…" },
  "sites":  { "kuuluta": { "et": "Testversioon — kõik kuulutused on näidisandmed." } },
  "hide_on": ["kava"]
}
```
No `notice` key (or the admin switched it off) = no notice anywhere. `hide_on` lists network ids
that never show it.

Loader v2 (same file `lib/network-bar-loader.mjs`, copied verbatim), server-side, loaded together
with the list:

```js
const notice = await loadNetworkNotice()              // the parsed notice, or null
const text   = noticeText(notice, 'kuuluta', lang)    // string | null (use your own network id)
```
- `noticeText` order: the site's own text in `lang` → the general text in `lang` → the site's own
  `et` → the general `et`.
- It **fails hidden**: no file, a malformed notice, switched off, or the site id in `hide_on` → `null`,
  and the site renders nothing (no empty strip).

Markup, right after the bar's `.k-net` div (only when `text` is not null):

```html
<div class="k-net-notice" role="note"><div class="k-net-notice-wrap">TEXT</div></div>
```

CSS (copy verbatim; `html.dark` = the site's own dark-mode selector):

```css
/* network notice — full-width strip under the bar; text + on/off from the admin (bar.json notice). Do not restyle. */
.k-net-notice { background: #FFF4D6; color: #5C4400; font: 500 13px/18px Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: 0; border-bottom: 1px solid rgba(0,0,0,.06); }
.k-net-notice-wrap { box-sizing: border-box; max-width: 1264px; margin: 0 auto; padding: 6px 32px; }
@media (max-width: 700px) { .k-net-notice-wrap { padding: 6px 16px; } }
html.dark .k-net-notice { background: #3A2E00; color: #FFE08A; border-bottom-color: rgba(255,255,255,.08); }
```

The tvguide hosts (kava.ee and the other tvguide hosts) never show it: they don't read the file,
their bar is switched **off** for now (tvstart-tvguide `lib/network.ts` `NETWORK_BAR_ON = false`,
2026-12-03, owner decision), and `kava` is in `hide_on` by default.

**kuuluta.ee exception:** it already has its own `.k-banner` row under the bar, so it renders the
notice text inside that row (no second `.k-net-notice` strip). The row is left out when there is no
text and no demo-host site switcher.

### Markup (use these class names on every site)

```html
<div class="k-net">
  <div class="k-net-wrap">
    <nav class="k-net-sites" aria-label="Võrgustik">
      <a href="https://kava.ee">TV-kava</a>
      <a href="https://foorumid.ee" aria-current="page">Foorumid</a>
      … (8 links, in order)
    </nav>
  </div>
</div>
```

### CSS (copy verbatim; fixed values, no site tokens)

```css
/* network bar v2 — docs/modules/network-bar.md in margusaume/classifieds. Do not restyle. */
.k-net { background: #1D1D1F; color: rgba(255,255,255,.72); font: 500 13px/18px Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: 0; position: relative; z-index: 30; -webkit-font-smoothing: antialiased; }
.k-net-wrap { box-sizing: border-box; max-width: 1264px; height: 34px; margin: 0 auto; padding: 0 32px; display: flex; align-items: center; }
.k-net-sites { display: flex; gap: 2px; flex: 1; min-width: 0; margin: 0 0 0 -8px; padding: 0; overflow-x: auto; scrollbar-width: none; }
.k-net-sites::-webkit-scrollbar { display: none; }
.k-net-sites a { flex: none; box-sizing: border-box; padding: 4px 8px; border-radius: 6px; color: inherit; font: inherit; text-decoration: none; white-space: nowrap; transition: background .15s, color .15s; }
.k-net-sites a:hover { background: rgba(255,255,255,.12); color: #FFFFFF; }
.k-net-sites a[aria-current="page"] { color: #FFFFFF; font-weight: 600; }
.k-net-sites a:focus-visible { outline: 2px solid #FFFFFF; outline-offset: -2px; }
@media (max-width: 700px) {
  .k-net-wrap { padding: 0 16px; }
  .k-net-sites { padding-right: 20px; -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
}
/* Dark mode: apply under the site's own dark-mode selector (e.g. [data-theme="dark"], .dark). */
DARK .k-net { background: #161617; }
DARK .k-net-sites a:hover { background: rgba(255,255,255,.10); }
```

### Geometry (what every site must measure the same, ±1 px)

| Property | Value |
|---|---|
| Bar height | 34 px, full viewport width |
| Inner container | max-width 1264 px, border-box, padding 0 32 px, centred (≤700 px: padding 0 16 px) |
| Content box | 1200 px wide at ≥1264 px viewport |
| First link box x | container x + 24 px (−8 px margin) → **112 px @1440, 352 px @1920** (no scrollbar) |
| First link text x | **120 px @1440, 360 px @1920** |
| Link font | Inter 13 px / 18 px, weight 500 (current 600), letter-spacing 0 |
| Link padding / gap | 4 px 8 px, radius 6 px / gap 2 px |
| Colours light | bg #1D1D1F, text rgba(255,255,255,.72), current/hover text #FFF, hover pill rgba(255,255,255,.12) |
| Colours dark | bg #161617, hover pill rgba(255,255,255,.10), text as light |
| Phones | one line, never wraps, scrolls sideways (scrollbar hidden), right edge fades out below 700 px |

(A page with an always-visible vertical scrollbar shifts everything left by half the scrollbar width;
that is the browser, not the bar.)

**Font:** the literal family name `Inter` must resolve to Inter 500 and 600 on the page. Next.js sites
using `next/font/google` `Inter` get that for free. Other stacks must load Inter (self-host the
woff2 or Google Fonts `family=Inter:wght@400;500;600;700&display=swap`).

**Placement:** the bar is the first element in `<body>`, above everything else including cookie
banners' page offsets, ad slots and test-version notices.

## 2. Account control (in each site's own header)

Each site keeps its own login and session (its own `/login` page, its own `/auth/me` or cookie).
Only the look is shared.

### Placement

In the site's own header row (the row with the logo), at the **far right**. Order on the right side:
site-specific actions (search, language, "Lisa kuulutus" …) · theme toggle · **account control**.
The control is vertically centred in the header row. On phones it stays visible (name hidden).

### Signed out: "Logi sisse" button

```html
<a class="k-acct-login" href="/login?next=/current/path">Logi sisse</a>
```
(ru "Войти", en "Log in"; the `href` is the site's own login page with a return path.)

### Signed in: avatar + name + caret menu

```html
<details class="k-acct">
  <summary aria-label="Minu konto">
    <span class="k-acct-avatar">MA<!-- or <img src=photo alt=""> --><span class="k-acct-badge">3</span></span>
    <span class="k-acct-name">Margus</span>
    <svg class="k-acct-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </summary>
  <div class="k-acct-pop">
    <a href="…">site's own items…</a>
    <hr>
    <button type="submit">Logi välja</button>  <!-- or <a>, whatever the site's logout needs -->
  </div>
</details>
```
- Initials: first letter of the first two words of the display name, upper case. Photo if the site has one.
- Name: first word of the display name.
- Badge (only on sites with notifications/messages): unread count on the avatar's top-right, hidden at 0,
  "99+" above 99.
- Menu: the site's own items first, then a separator, then "Logi välja" (ru "Выйти", en "Log out")
  last. Closes on outside click / Escape.

### CSS (copy verbatim)

```css
/* account control v2 — docs/modules/network-bar.md in margusaume/classifieds. */
.k-acct-login { display: inline-flex; align-items: center; box-sizing: border-box; height: 36px; padding: 0 16px; border-radius: 18px; border: 1px solid rgba(0,0,0,.14); background: transparent; color: #1D1D1F; font: 500 14px/1 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: 0; text-decoration: none; white-space: nowrap; transition: background .15s; }
.k-acct-login:hover { background: rgba(0,0,0,.05); }
.k-acct { position: relative; }
.k-acct > summary { list-style: none; display: inline-flex; align-items: center; gap: 8px; box-sizing: border-box; height: 36px; padding: 0 10px 0 4px; border-radius: 18px; cursor: pointer; color: #1D1D1F; font: 500 14px/1 Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: 0; transition: background .15s; }
.k-acct > summary::-webkit-details-marker { display: none; }
.k-acct > summary:hover, .k-acct[open] > summary { background: rgba(0,0,0,.05); }
.k-acct-avatar { position: relative; flex: none; width: 28px; height: 28px; border-radius: 50%; display: inline-grid; place-items: center; background: #0A84FF; color: #FFFFFF; font: 600 12px/1 Inter, "Inter Fallback", system-ui, sans-serif; }
.k-acct-avatar img { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; }
.k-acct-badge { position: absolute; top: -5px; right: -7px; min-width: 18px; height: 18px; box-sizing: border-box; padding: 0 5px; border-radius: 9px; border: 2px solid #FFFFFF; background: #FF3B30; color: #FFFFFF; font: 700 10px/14px Inter, "Inter Fallback", system-ui, sans-serif; text-align: center; }
.k-acct-name { max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.k-acct-caret { flex: none; opacity: .6; }
.k-acct-pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 50; min-width: 200px; box-sizing: border-box; padding: 6px; display: grid; background: #FFFFFF; color: #1D1D1F; border: 1px solid rgba(0,0,0,.08); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.14); font: 400 14px/20px Inter, "Inter Fallback", system-ui, sans-serif; }
.k-acct-pop a, .k-acct-pop button { display: block; width: 100%; box-sizing: border-box; padding: 8px 12px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; text-align: left; text-decoration: none; cursor: pointer; }
.k-acct-pop a:hover, .k-acct-pop button:hover { background: rgba(0,0,0,.05); }
.k-acct-pop hr { margin: 4px 6px; border: 0; border-top: 1px solid rgba(0,0,0,.08); }
@media (max-width: 640px) { .k-acct-name { display: none; } .k-acct > summary { padding: 0 6px 0 4px; } }
/* Dark mode: apply under the site's own dark-mode selector. */
DARK .k-acct-login { border-color: rgba(255,255,255,.22); color: #F5F5F7; }
DARK .k-acct-login:hover, DARK .k-acct > summary:hover, DARK .k-acct[open] > summary { background: rgba(255,255,255,.08); }
DARK .k-acct > summary { color: #F5F5F7; }
DARK .k-acct-badge { border-color: #1C1C1E; }
DARK .k-acct-pop { background: #2C2C2E; color: #F5F5F7; border-color: rgba(255,255,255,.10); box-shadow: 0 8px 28px rgba(0,0,0,.5); }
DARK .k-acct-pop a:hover, DARK .k-acct-pop button:hover { background: rgba(255,255,255,.08); }
DARK .k-acct-pop hr { border-top-color: rgba(255,255,255,.10); }
```
(If a site's header is dark in light mode, use the DARK values for the control there.)

## 3. Measuring (cookie-free, v1)

The owner wants every click on the network bar ("group navigation") logged, plus per-site visitors,
visits, page views and bot %. All sites send to **one collector** on app.tvstart.com
(`POST https://app.tvstart.com/api/net/collect`, margusaume/tvstart-applications
`app/api/net/collect/route.js`); nothing is stored on the sites themselves.

### The module (copy verbatim)

`lib/network-measure.mjs` + `lib/network-measure.test.mjs`, **copied verbatim** from
margusaume/tvstart-applications (check with `cmp`; never edit a copy, change the reference and
re-copy everywhere). Add the test to the site's `npm test`.

Two calls, both with the site's own network id (the bar's "current" id, e.g. `'kuuluta'`):

```tsx
// 1. Server: once per server-rendered HTML page (root layout), user agent from the request headers.
countServerPage('kuuluta', (await headers()).get('user-agent'))

// 2. Browser: right after the network bar, once per page, no other wrapper.
<NetworkBar … />
<script dangerouslySetInnerHTML={{ __html: measureScript('kuuluta') }} />
```
- The browser script sends a page view on load and on every in-app navigation (`history.pushState`,
  back/forward), and one click event for every click on a bar link (`.k-net-sites a`). It uses
  `navigator.sendBeacon` (fallback `fetch keepalive`), never blocks the page and swallows errors.
  No cookies, no storage, no ids.
- The server counter sums served pages and known-bot pages in memory and sends one batch per minute.

**Env var:** `NET_MEASURE_SECRET` — the **same value on every site and on app.tvstart.com**. The
server batch carries it in the `x-measure-secret` header; without it the site sends no server counts
(browser views and clicks still work).

**CSP:** a site that sends a Content-Security-Policy must allow the collector in `connect-src`:
`connect-src … https://app.tvstart.com`, or the browser blocks every beacon. (kuuluta.ee sends no CSP.)

**Referrer policy:** visits are attributed by `document.referrer`. Sites must **not** send
`Referrer-Policy: no-referrer` (or `<meta name="referrer" content="no-referrer">`) site-wide; keep the
browser default `strict-origin-when-cross-origin`. Single private pages (login links, admin) may
still use `no-referrer`.

The collector only accepts known network ids (tvstart-applications `lib/net-collect.mjs` `NET_SITES`):
a new site in the admin's list also needs its id there.

### What is counted (per site, per day, Europe/Tallinn)

| Count | How |
|---|---|
| Page views | browser page views (first load + in-app navigations) from non-bot browsers |
| Visits, by source | a page view whose referrer is another host (or none): `direct`, `search`, `social`, `other`, or `net:<site id>` for an arrival from another network site |
| Unique visitors per day | sha256(daily salt + IP + user agent + site); the salt and hashes are deleted after 2 days, the raw IP is never stored |
| Bot views | browser page views from a bot user agent or with `navigator.webdriver` |
| Server pages / server bots | HTML pages rendered on the server, and how many came from a known bot user agent (`countServerPage`) |
| Group navigation clicks | clicks on a bar link: from site id → to host |

Bot % = 1 − human browser views ÷ server pages. Only daily totals are kept; never per visitor.

### Where the totals are shown

The tvguide admin, **Sites → Traffic** (reads `GET https://app.tvstart.com/api/net/stats?days=30`
with the `x-stats-secret` header).

## Test cases (run on every site)

1. Bar: 8 links in the admin's order (as in the table above), the current site marked; nothing else in the bar (no login).
2. At 1440 and 1920 px: bar height 34, first link text x = 120 / 360, container 1264 wide, font Inter
   13/500 — identical to the other sites (±1 px).
3. At 360 px: bar stays one line and scrolls; the account control is visible in the header row.
4. Signed out: "Logi sisse" pill at the far right of the header row; it returns to the current page.
5. Signed in: avatar (+ badge if unread) + first name + caret; menu has the site items and "Logi välja" last.
6. No site's own main menu ends with a duplicate "TV-kava" item.
7. Notice: with the admin's notice on, the strip under the bar shows the text in the page language;
   switched off (or the file unreachable) → no strip at all; the tvguide hosts never show it.
8. Measuring: loading a page sends one page-view POST to `https://app.tvstart.com/api/net/collect`
   with the site's id; clicking a bar link sends one click POST; no CSP errors in the console.

## Login (per site) — kuuluta.ee notes

kuuluta.ee logs in via Firebase (project `tvstart-tvguide-auth-2026-04`, the same Google account =
same Firebase UID on every site that uses it) + its own httpOnly session cookie:
1. "Logi sisse" → `/sisene?next=<path>`; "Continue with Google" → `signInWithPopup` with in-memory
   persistence → `getIdToken()` → `signOut()`. The Firebase SDK loads only on that click.
2. `POST /api/auth/firebase {idToken}` (same-origin check, 30/h per IP) verifies the token (`jose`, RS256,
   issuer `https://securetoken.google.com/<project>`, audience `<project>`), finds/links/creates the user
   and sets the session cookie. Fallback: an e-mailed one-time link.
3. Every domain must be in Firebase Console → Authentication → Settings → Authorized domains, or the
   popup fails with `auth/unauthorized-domain`.

| Symptom | Cause |
|---|---|
| Popup error `auth/unauthorized-domain` | The domain is not in Firebase authorized domains |
| `session/401` after the popup | Wrong `FIREBASE_PROJECT_ID` (audience mismatch) or clock skew |
| `session/403` | The request came from another origin (proxy rewrote Host?) |
| Same person, two accounts | The first login was by e-mail on a site that did not verify the address |

Later, true single sign-on needs a central login host (e.g. `konto.kava.ee`) issuing one-time codes
back to each site.

## Changelog

- v5 (2026-12-04): measuring added: shared module `lib/network-measure.mjs` (copy verbatim) sends
  cookie-free page views, visits by source, unique visitors, bot views, server pages/bots and group
  navigation clicks to app.tvstart.com; `NET_MEASURE_SECRET` on every site; CSP `connect-src
  https://app.tvstart.com`; no site-wide `no-referrer`; totals in the tvguide admin, Sites → Traffic.
- v4 (2026-12-03): admin-controlled notice replaces the TEST tag: full-width "Testversioon …" strip
  under the bar, text + on/off from the tvguide admin (`notice` in bar.json); loader v2 adds
  `loadNetworkNotice()` + `noticeText()`; kuuluta shows it in its own `.k-banner`.
- v3.1 (2026-12-03): temporary "TEST" tag at the bar's right end on every site except the tvguide
  hosts, which have the bar switched off for now.
- v3 (2026-12-03): list moved to the tvguide admin (published to cdn.tv.ee/data/network/bar.json) +
  shared server-side loader `lib/network-bar-loader.mjs`; lv/lt labels added. Look and markup unchanged.
- v2 (2026-12-03): login moved out of the bar into each site's header (account control spec added);
  Kuhu minna added after Sport and Mängud before Äpid (8 items); fixed geometry (1264/32 container, Inter 13/500); no duplicate TV-kava in
  site menus.
- v1: kuuluta.ee bar with sites + one login on the right.
