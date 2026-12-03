# Module: network bar (group header)

A thin strip at the very top of **every site in the network**. It lists all the sites and holds the
one login. Each site's own header (logo, search, menu) sits directly under it. It is the same on every
site: same order, same labels, same height, same behaviour. Only the "current" item differs.

Reference implementation: kuuluta.ee (`margusaume/classifieds`):
`lib/network.ts`, `app/components/NetworkBar.tsx`, `NetLoginLink.tsx`, `NetworkLogin.tsx`,
`app/api/auth/firebase/route.ts`, `lib/firebase.ts`, CSS `.k-net*` in `app/globals.css`, and the tokens
`--k-net-*` in `styles/skins/default.css`.

## Principles

1. **Laconic.** One line, small text, no icons or logos for the sites, no dropdowns besides the user menu.
2. **Same everywhere.** The list below is the single source. Change it here first, then on every site.
3. **One identity.** All sites use the same Firebase project, so one Google account = one user (same
   Firebase UID) everywhere. Each site keeps its own session cookie (the domains differ, so cookies
   cannot be shared).
4. **Light.** The Firebase SDK is loaded only when someone clicks "Continue with Google", never on page load.

## The list (order matters)

| id | Label et / ru / en | URL |
|---|---|---|
| kava | TV-kava / Телепрограмма / TV guide | https://kava.ee |
| foorumid | Foorumid / Форумы / Forums | https://foorumid.ee |
| sport | Sport / Спорт / Sport | https://sport.kava.ee |
| kuuluta | Kuulutused / Объявления / Classifieds | https://kuuluta.ee |
| toidukompass | Toidukompass / Пищевой компас / Food compass | https://nutriscore.hei.ee |
| apps | Äpid / Приложения / Apps | https://app.tvstart.com |

## Look

- Height 34 px, background `#1D1D1F` (dark mode `#161617`), text 13 px / weight 500, 72% white.
  The current site is full white and weight 600. Hover gives a 12% white pill.
- Left: the sites (scroll sideways on narrow phones, no wrapping). Right: "Log in", or the avatar
  (Google photo or initials on the accent colour) + first name + a small menu (my items, log out).
  Below 480 px only the avatar shows.
- The strip is **not sticky**: it scrolls away, and the site's own header stays sticky.
- Colours are tokens (`--k-net-bg`, `--k-net-text`, `--k-net-text-on`, `--k-net-hover`, `--k-net-h`).
  Sites must not restyle it beyond these.

## Login flow (Firebase project `tvstart-tvguide-auth-2026-04`)

1. "Log in" goes to the site's login page (`?next=<current path>`).
2. "Continue with Google" → Firebase `signInWithPopup` with **in-memory persistence** (Firebase stores
   nothing in the browser) → `getIdToken()` → `signOut()`.
3. `POST /api/auth/firebase {idToken}` (same-origin check, rate limit 30/h per IP). The server verifies the
   token with Google's public keys (`jose`, RS256, issuer `https://securetoken.google.com/<project>`,
   audience `<project>`), then finds the user by `firebase_uid`, else by a **verified** e-mail (and links
   it), else creates one. Then it sets the site's own httpOnly session cookie.
4. Sites may also offer their own fallback (kuuluta.ee: an e-mailed one-time link).

Config, read at runtime (public values, not secrets): `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`,
`FIREBASE_PROJECT_ID`. **Every domain must be in Firebase Console → Authentication → Settings →
Authorized domains**, or the popup fails with `auth/unauthorized-domain`.

## Failure modes

| Symptom | Cause |
|---|---|
| Popup error `auth/unauthorized-domain` | The domain is not in Firebase authorized domains |
| `session/401` after the popup | Wrong `FIREBASE_PROJECT_ID` (audience mismatch) or clock skew |
| `session/403` | The request came from another origin (proxy rewrote Host?) |
| Same person, two accounts | The first login was by e-mail on a site that did not verify the address |

## Test cases (run on every site)

1. All 6 links are present, in order, and the current site is highlighted.
2. At 360 px wide the strip stays one line and scrolls; the avatar stays visible.
3. Log in → you return to the page you were on; the strip shows the avatar.
4. Log out from the strip menu → back to logged out.
5. `POST /api/auth/firebase` with a junk token → 401; with a foreign `Origin` → 403.
6. Page load does not download the Firebase SDK (check the network tab).

## Later: true single sign-on

Today you log in once **per domain** (one click, since Google remembers you). One login for all
domains needs a central login host (e.g. `konto.kava.ee`) that issues a short one-time code back to
each site. Decide before more sites adopt the bar.
