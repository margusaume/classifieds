# Classifieds — plan (draft 2026-12-03)

## Goal

One classifieds marketplace for the Baltics that:

1. runs as its own site (EE: **kuuluta.ee**, LV/LT domain TBD), and
2. plugs into the owner's media sites (tvguide, forum, events, sport, food…) as a
   "buy / sell" add-on that shows the right slice of listings for that site's topic.

Competitors: **ss.lv** (LV no. 1: very simple, fast, old UI) and **okidoki.ee**
(EE: clean modern design). We aim for ss.lv's simplicity and speed with a modern UI
that works well on phones, and we do not copy okidoki.

## Core idea: one pool of listings, many storefronts

- All listings live in one database. A **site** (kuuluta.ee, tvguide's "Turg", the forum's
  "Ost-müük"…) is a configured **view**: a domain or embed key, plus a language, a country,
  a category filter and a skin.
- More listings across all sites means more buyers for each listing. That is the advantage
  a newcomer has to build against ss.lv and okidoki.
- A listing posted from the tvguide add-on also appears on kuuluta.ee, unless the site
  marks it as site-only.

## How host sites use it (add-on modes)

| Mode | What it is | When to use it |
|---|---|---|
| **A. Subdomain / path** | `turg.kava.ee` → the same app, site chosen from the host, with the host's skin | best for SEO; the default |
| **B. Embed widget** | `<script src=".../embed.js" data-site="tvguide-ee" data-category="electronics">` shows a listing strip or grid | "latest TVs for sale" boxes inside articles |
| **C. JSON API v1** | `/api/v1/listings?site=…&category=…` | host sites that want to render listings themselves |

Posting, accounts and messages always happen in the main app, so there is only one
login and one inbox.

## Product: version 1 (to launch kuuluta.ee)

- **Categories**: a tree in the database (like ss.lv: deep but clear), with names in
  et/lv/lt/ru/en, and fields per category (car: make, model, year, km; flat: rooms, m², floor…).
- **Listing**: title, description, price (or "free" / "swap" / "by agreement"), up to
  10–20 photos, location (county → town), condition, category fields, expiry (30 days,
  renewable).
- **Browse**: category pages, filters, sorting, "new today", saved searches with
  e-mail alerts.
- **Search**: Postgres full-text search plus trigram matching. No Elasticsearch until the
  data needs it.
- **Accounts**: e-mail magic link + Google login; a verified e-mail is enough to post (2026-12-03). Phone
  verification is optional for now (an SMS provider later; maybe required again for risky categories).
  Smart-ID / Mobile-ID later, for a "verified seller" badge.
- **Messages**: buyer ↔ seller chat inside the site, with e-mail notification. Phone numbers
  are hidden behind a "show number" click (stops scrapers).
- **Moderation**: report button, a moderation queue in /admin, banned words and duplicate-photo
  checks, rate limits, honeypot.
- **Languages**: et, ru, en for EE; lv, ru for LV; lt for LT. The language comes from the domain
  plus a switch.
- **SEO**: server-rendered pages, clean URLs (`/elektroonika/telerid/samsung-55-...-123456`),
  sitemaps, structured data (Product/Offer). Expired listings return 410 or point to similar ones.

Later: paid boosts (top / highlight / refresh, with Montonio or EveryPay, as in printok),
business seller accounts and bulk feeds, price history, a map view, and a mobile PWA.

## Proposed stack

- **Next.js (App Router) + TypeScript**. SSR matters for SEO, and tvguide and mobilo already use Next.js.
- **Railway Postgres** with `pg` and plain SQL migrations (the same pattern as the `sport` repo).
- **Images**: a Railway bucket (S3 API), resized to WebP when uploaded.
- **E-mail**: the transactional provider we already use elsewhere.
- **Skins**: design tokens only (`styles/skins/<site>.css`), the same rule as tvstart-applications,
  so each host site's look needs no code change.

## Infrastructure (done 2026-12-03)

- GitHub: `margusaume/classifieds` (empty, cloned to `c:\Users\Admin\projects\classifieds`)
- Railway project **classifieds** (`d5282787-aa45-40d9-a9be-7c35d326a315`), production env
  - `Postgres`: running, **private network only** (no public URL; use `railway ssh` or a tunnel)
  - `web`: the Next.js app, deploys on every push to `main`
    (test URL https://web-production-31311994.up.railway.app)
    and **kuuluta.ee** (attached 2026-12-03; demo login is refused there, see README)
  - `photos`: Railway bucket (ams), linked to `web` as `S3_*` reference variables

## Phases (one small, checkable step at a time)

Status 2026-12-03: phases 1–5 are done. Phase 6 is shown as a demo: `/demo` (widget),
`/api/v1/listings` and the "View: kava turg" switch on the test URL.
Phase 4 runs in **demo mode** on the test URL (`AUTH_DEMO=1`): the login link and the SMS code are
shown on screen. Before launch it needs: Resend + a verified kuuluta.ee sending domain and the Firebase
authorized domains. An SMS provider (e.g. Messente) is optional: phone check is not required to post.

1. **Skeleton**: Next.js app, `/api/health`, DB connection, migrations runner, deploy to Railway
   URL. *Check:* the Railway URL shows "ok, db connected".
2. **Data model**: sites, categories (+ fields), listings, photos, users, messages, reports.
   Seed the EE category tree. *Check:* the category tree renders.
3. **Browse + listing pages** (read-only, with test data). *Check:* category → listing on a phone.
4. **Accounts + post a listing + photos** ✅. *Check:* post a real listing end to end.
5. **Messages + moderation + admin** ✅. *Check:* buyer ↔ seller chat, report → queue, admin approve/remove/block.
6. **Add-on mode A + widget B** on one host site (pick one: forum or tvguide).
7. **kuuluta.ee launch**, then LV/LT.

## Focus categories (owner, 2026-12-04)

The owner runs two big Estonian Facebook groups (iPhones 36.6K, car tyres 59.8K), so tyres, rims
and phones come first. Built: structured fields + filters (tyres, rims / wheel sets, phones; spec in
docs/research/tyres-rims-phones.md), card summaries, distance search ("within N km" from a town
list, lib/places.ts), saved searches with e-mail alerts (/minu/otsingud), IMEI checks (private, Luhn,
no duplicates), buyer checklist on phone listings. Next: escrow (docs/research/escrow.md:
Trustap recommended; needs the owner's sign-up), mobilo accessories on phone listings.

## Open questions for the owner

1. Brand: kuuluta.ee for EE. LV/LT names: baltinfo.* or something new?
2. Stack: is Next.js OK (recommended), or plain Node like `sport`?
3. Which host site gets the add-on first?
4. Will posting be free at launch (recommended, to build volume), with paid boosts later?
