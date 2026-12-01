# Musafir-Go Web

Next.js frontend for **Musafir-Go**, a Muslim-friendly travel planner. Connects to the [Musafir-Go API](../travel-planner-api) for auth, trips, planning, expenses, prayer times, and nearby places.

**Stack:** Next.js 16 · React 19 · Tailwind CSS 4 · Radix UI · MapLibre · Neon Object Storage

Deployment, environments and health-check checklist: [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

Analytics choice and free-tier comparison: [`../ANALYTICS.md`](../ANALYTICS.md).

## Prerequisites

- Node.js **≥ 20**
- Running [Musafir-Go API](../travel-planner-api) (default `http://localhost:4000`)

## Setup

1. Copy environment file:
   ```bash
   cp .env.example .env.local
   ```
2. Set `NEXT_PUBLIC_API_URL` to your API base URL.
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```
   App runs at `http://localhost:3000`.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` | Production build |
| `npm start` | Run production server |
| `npm run lint` | ESLint (flat config, `eslint .`) |
| `npm test` | Unit tests with `node:test` |
| `npm run test:e2e` | Playwright browser E2E; starts API + web dev servers |
| `npm run test:e2e:ui` | Playwright interactive UI mode |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Backend API URL; use `https://your-web/backend` with the same-origin proxy |
| `API_PROXY_TARGET` | For cross-site deploys | Server-only rewrite target, e.g. `https://api.onrender.com` |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | Browser Sentry DSN |
| `SENTRY_DSN` | Optional | Server/edge Sentry DSN |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Optional | Sentry environment label |
| `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | Optional | Browser trace sample rate |
| `NEXT_PUBLIC_POSTHOG_KEY` | Optional | PostHog project key; analytics disabled when empty |
| `NEXT_PUBLIC_POSTHOG_HOST` | Optional | `https://us.i.posthog.com` or `https://eu.i.posthog.com` |

## Analytics

- **Vercel Analytics** is mounted in the root layout and tracks pageviews.
- **PostHog** is optional and enabled only when `NEXT_PUBLIC_POSTHOG_KEY` is set.
- PostHog is configured with autocapture and session recording disabled, and respects Do Not Track.
- Custom events are PII-free: activation, cover mode, expense category/currency, share link, suggestion, import and feedback counts. Trip titles, notes, emails and URLs are never sent.

Maps use MapLibre/OpenFreeMap and trip covers use the API's Geoapify key, so
the web app needs no map key of its own.

## Authentication

Supports **email/password** and **Google/GitHub OAuth** (when configured on the API).

1. User signs in on `/login`.
2. **OAuth:** redirects to API `/auth/google` or `/auth/github` → the API sets HttpOnly auth cookies → redirects to `/auth/callback`.
3. **Email:** `POST /auth/login` or `/auth/signup` via API. The API sets **HttpOnly** `jwt` and `refresh` cookies.
4. JavaScript never reads or stores the tokens. Browser API calls use `credentials: "include"`; native clients can still use `Authorization: Bearer`.
5. `proxy.ts` (Next.js middleware) refreshes an expired access token on navigation; `lib/api.ts` retries once on 401.
6. **Logout:** calls the API and the Next logout route, clears cookies, redirects home.
7. **Email verification:** signup sends a link; unverified accounts see a dismissible banner with resend.
8. **Password reset:** `/forgot-password` sends a one-hour link; resetting signs out every device and invalidates existing access tokens.
9. **Account deletion:** Profile → Danger zone permanently removes the account and cascades trips, expenses, suggestions and share links.

In production, set the API `COOKIE_DOMAIN` to a shared parent domain (for example
`.example.com`) when the web app and API run on different subdomains. Both should
be same-site (`app.example.com` + `api.example.com`). Local development uses
`localhost` and needs no extra configuration.

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page (features, sign-up CTA) |
| `/login` | Sign in (email + OAuth) |
| `/forgot-password` | Request a password reset link |
| `/reset-password` | Choose a new password from an email link |
| `/verify-email` | Confirm an email address |
| `/auth/callback` | OAuth return handler |
| `/dashboard` | User dashboard and trip overview |
| `/trips` | List all trips |
| `/trips/new` | Create a new trip |
| `/trips/[tripId]` | Trip detail (tabs below) |
| `/trips/[tripId]/itinerary/new` | Add a destination to a trip |
| `/shared/[token]` | Public read-only itinerary with guest suggestions |
| `/u/[username]` | Public traveler profile with follow and invite link |
| `/u/[username]/followers` | Public follower list |
| `/u/[username]/following` | Public following list |
| `/u/[username]/trips/[tripId]` | Read-only itinerary shared with followers |
| `/people` | Find travelers, follow people and see mutual friends |
| `/feed` | Read-only plans shared by travelers you follow |
| `/notifications` | Follow notifications with one-tap follow back |
| `/settings/blocked` | Blocked travelers with one-tap unblock |
| `/offline.html` | Saved offline plan viewer (service-worker fallback and quick access) |
| `/globe` | 3D globe of visited locations |
| `/profile` | Profile, home city, timezone, prayer settings, password |
| `/api/health` | Web liveness endpoint for uptime checks |
| `/privacy` | Privacy policy |
| `/terms` | Terms of use |
| `/admin` | Admin dashboard (ADMIN role only) |

### Trip detail tabs (`/trips/[tripId]`)

| Tab | Description |
|-----|-------------|
| **Overview** | Trip dates, stats, per-day activity summary |
| **Locations** | Drag-and-drop saved destinations |
| **Planner** | Day-by-day timed itinerary (see below) |
| **Expenses** | Trip budget, group travelers, payer/split tracking and settle-up |
| **Prayer Times** | Localized salah with method, madhab, Hijri date and Qibla |
| **Nearby** | Mosques and Halal restaurants with community trust signals |
| **Map** | MapLibre map of all trip stops (OpenFreeMap/OpenStreetMap) |

### Planner tab

The planner is organized around **day tabs** at the top, then three sub-views:

| Sub-tab | Description |
|---------|-------------|
| **Timeline** | Timed activities for the selected day, drag-to-reorder, travel gap estimates, optional prayer times on timeline |
| **Discover** | One-click activity recommendations near saved locations (filter by category) |
| **Places** | Saved trip destinations — drag onto timeline or quick-add to the selected day |

Empty trips show a **getting started** guide (add destinations → pick a day → add activity).

## Offline support (PWA)

The production build registers `public/sw.js`:

- Static assets are cached so the app shell loads on a weak connection.
- Navigations are network-first; if the network fails, the service worker serves `/offline.html`.
- API responses are **not** cached by the service worker.

Opening a trip online writes an offline pack to `localStorage` (`musafir-offline-packs-v1`):

- trip days, activities and saved places
- today’s prayer times (prefetched when the trip is active today)
- expenses and budget totals
- the last saved nearby mosques/Halal places

`/offline.html` reads that pack directly and works with no network. It is linked from the
offline banner and from **Profile → Quick links → Saved plans**. The service worker only
registers in production, so use `npm run build && npm start` to test offline behaviour.

The web app also ships a manifest at `/manifest.webmanifest` and app icons at
`/icon-192.png` and `/icon-512.png`. Android/desktop Chrome can install it from the
browser; iOS uses **Share → Add to Home Screen**.

## Key features

- **Day-by-day planner** with timed activities and overlap detection
- **Smart recommendations** from Google Places near saved locations
- **Travel time estimates** between stops (driving / transit / walking)
- **Prayer times** on timeline and dedicated tab (Aladhan API)
- **Prayer depth** — calculation method, Asr madhab, high-latitude rule, Hijri date and Qibla bearing
- **Nearby mosques & Halal** food around trip locations
- **Community trust signals** — confirm or report a mosque/Halal place; shows counts and last confirmed date (not official certification)
- **Trip budget** with per-category limits and expense logging
- **Group expenses** with travelers, “paid by”, equal splits and a “who owes whom” settle-up
- **Multi-currency expenses** converted with historical rates from each expense date
- **View-only trip sharing** via unguessable link, no guest account required
- **Traveler usernames and follows** — public profiles at `/u/[username]`, one-way follows, mutual friends, user search, suggestions and follower removal without blocking
- **Follower notifications** — in-app bell, unread badge, All/Unread inbox filters, per-item read, trip invites, one-tap follow back and per-type preferences
- **Profile discovery controls** — hide from traveler search while keeping a shared profile link working
- **Follower-shared plans** — owners can share selected trips read-only with followers from the share dialog; existing followers get a notification with a direct link, and expenses and budgets stay private
- **Following feed** — a newest-first feed of plans shared by travelers you follow, with friends-only and upcoming/past filters
- **Copy a shared plan** — followers can copy a read-only plan into their own private trip
- **Plan comments** — followers and trip members can ask questions, reply, edit or delete their own notes, and owners can moderate; owner and parent-author notifications included
- **Trip activity** — an audit trail of member, role, follower-sharing, expense and activity changes
- **Block and report** — block hides both profiles from search, follows and notifications; reports go to a private admin moderation inbox
- **Trip invites by email or @username** using the existing viewer/editor roles, with access-change notifications; follows never grant trip access
- **Guest suggestions** on shared trips with activity context and an owner resolve/delete inbox
- **Email verification**, password reset and account deletion
- **Privacy policy, terms and full JSON data export**
- **HttpOnly auth cookies** (tokens are never stored in JavaScript-readable storage)
- **Installable PWA** with a saved offline “today pack” (plan, prayer times, nearby places, budget)
- **Activity-linked expenses** — tie spending to a planned activity
- **Interactive map** and **3D globe** of visited places
- **Trip images and avatars** stored in Neon Object Storage
- **Three-way trip cover chooser** — automatic map, destination photo lookup, or upload/direct image URL
- **Responsive layout** for mobile, tablet, and desktop

## Project structure

```
app/                  # Next.js App Router pages
components/           # UI components (planner, map, expenses, etc.)
lib/                  # API client, auth, planner helpers
types/                # Shared TypeScript types (ApiTrip, ApiActivity, …)
```

### Notable components

| Component | Role |
|-----------|------|
| `trip-detail.tsx` | Trip page with tab navigation |
| `itinerary-activities.tsx` | Planner (Timeline / Discover / Places) |
| `planner-stretch-timeline.tsx` | Visual day timeline with prayer times |
| `trip-expenses-panel.tsx` | Expenses list and form |
| `trip-budget-card.tsx` | Budget setup and progress |
| `prayer-times-panel.tsx` | Prayer times tab |
| `nearby-places-panel.tsx` | Mosques & Halal tab |
| `globe-explorer.tsx` | 3D globe page |
| `sortable-itinerary.tsx` | Drag-and-drop locations |

## API client

All backend calls go through `lib/api.ts` (`api.getTrips()`, `api.createActivity()`, etc.). The client reads the JWT from cookies and attaches it to every request.

## Related repos

- **Backend:** [../travel-planner-api](../travel-planner-api) — Musafir-Go Express + Prisma API
- **Plan:** [../PROJECT_PLAN.md](../PROJECT_PLAN.md) — development timeline

## Local development (both repos)

```bash
# Terminal 1 — API
cd travel-planner-api
cp .env.example .env   # fill in values
npm install && npm run db:push && npm run dev

# Terminal 2 — Web
cd travel-planner-web
cp .env.example .env.local
npm install && npm run dev
```

Open `http://localhost:3000`, sign in, create a trip, add a location, then explore the Planner tab.
