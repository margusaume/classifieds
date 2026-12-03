# classifieds (kuuluta)

A classifieds marketplace for the Baltics. It runs as its own site (EE: kuuluta.ee) and as a
"buy / sell" add-on for other sites (tvguide, forum, events…). All sites share one pool of
listings, and each site is a filtered, skinned view of it. The plan is in [docs/PLAN.md](docs/PLAN.md).

## Stack

- Next.js 16 (App Router, server-rendered) + TypeScript
- Railway Postgres with `pg` and plain SQL migrations (`migrations/*.sql`, applied by `scripts/migrate.mjs`)
- Design tokens in `styles/skins/<skin>.css`. Components use only the `--k-*` variables, the same
  system as app.tvstart.com's v2 skins.

## Run locally

```bash
npm install
npm run dev-db          # terminal 1: embedded Postgres in .devdb/ (port 54330)
cp .env.example .env.local
npm run migrate && npm run seed
npm run dev             # http://localhost:3000
```

## Deploy (Railway project "classifieds")

`npm start` runs the migrations, then the seed, then `next start`. Sites and categories are upserted,
and demo listings are inserted only when the table is empty. Postgres is on the private network only.

## Accounts and posting

- **Login**: an e-mailed one-time link (`/sisene`, 15 min). The link opens a confirm page and the button
  logs in (POST), so mail scanners cannot use up the token. "Continue with Google" goes through the
  network's shared Firebase project (`FIREBASE_*`), the same account as kava.ee, foorumid.ee and
  app.tvstart.com. The network bar at the top is specified in
  [docs/modules/network-bar.md](docs/modules/network-bar.md). Sessions are random tokens in an httpOnly cookie, stored as sha256.
- **Posting needs only a verified e-mail** (magic link or Google). The seller sets the name buyers see in the post form.
- **Phone is optional** (owner's decision 2026-12-03): SMS code (6 digits, 10 min, 5 tries); only a checked number
  gets the "show number" button. There is no SMS provider yet, so the phone step is shown only where a code can
  arrive: with `AUTH_DEMO=1` on a test host (code on screen). On kuuluta.ee it is hidden until a provider is added.
- **Posting** (`/lisa`, edit with `/lisa?id=`): category → title → photos → description and category fields →
  price. Photos go to `/api/uploads`, are re-encoded to WebP (1600 px plus a 480×360 thumbnail, which also
  drops EXIF/GPS) and stored in the bucket; `/p/<id>-l.webp` serves them.
- **My listings** (`/minu`): renew for 30 days, take down, publish again, name and phone.
- **Limits**: 5 login mails per address per hour (20 per IP), 5 SMS per hour, 120 uploads per hour,
  20 new listings per day. There is also a honeypot field.
- `AUTH_DEMO=1` only works on hosts that are not a site's own domain (the Railway URL, localhost). On
  kuuluta.ee it is ignored, so login there needs Resend (phone checks stay hidden until an SMS provider is added).

## Messages and moderation

- **Messages** (`/minu/sonumid`): "Kirjuta müüjale" on a listing starts one conversation per buyer and
  listing. Unread counts appear in the network bar and the tab bar, and the thread refreshes every 15 s.
  Either side can block the other. An e-mail notice (at most 1 per conversation per 30 min) is sent
  once Resend is configured.
- **Reports**: the flag under the seller box. Reports from 3 different people (or IPs) put a live
  listing on hold.
- **Automatic checks** when a listing is saved (`lib/moderation.ts`): moderation words (editable),
  the same photo (64-bit dHash) used by another account, and 6+ listings in 10 minutes. A hit puts the
  listing on hold (`status = 'held'`) instead of publishing it.
- **Admin** (`/adm1n`, English, a 404 for everyone else): a queue of held and reported listings
  (approve, remove with a reason, dismiss, block the seller), users (search, block, make admin),
  moderation words, and an action log. The first admin is whoever opens
  `/adm1n/claim?t=$ADMIN_CLAIM_TOKEN` while logged in; after that the link is gone. Before launch,
  move it to `adm1n.kuuluta.ee` behind Cloudflare Access.

## Add-on modes

| Mode | How |
|---|---|
| A. Subdomain | Add the host to `sites.domains`. The site is picked from the Host header. |
| B. Widget | `<script src="https://<app>/embed.js" data-site="kava-ee" data-category="elektroonika/telerid" async></script>` |
| C. API | `GET /api/v1/listings?site=kava-ee&category=elektroonika&q=&limit=&offset=&lang=` (CORS open) |

On a host that is not configured (the Railway URL, localhost), the yellow bar lets you switch the
view between sites. `/demo` shows the widget inside a sample article.
