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

## Add-on modes

| Mode | How |
|---|---|
| A. Subdomain | Add the host to `sites.domains`. The site is picked from the Host header. |
| B. Widget | `<script src="https://<app>/embed.js" data-site="kava-ee" data-category="elektroonika/telerid" async></script>` |
| C. API | `GET /api/v1/listings?site=kava-ee&category=elektroonika&q=&limit=&offset=&lang=` (CORS open) |

On a host that is not configured (the Railway URL, localhost), the yellow bar lets you switch the
view between sites. `/demo` shows the widget inside a sample article.
