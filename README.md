# Path of Exile 2 Companion

A web first companion toolkit for Path of Exile 2. Domain logic lives in packages/core, where it stays independent of React, Next.js, browser APIs, and Node APIs. The Next.js app consumes those engines and provides browser implementations of the core adapter interfaces.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Setup

    npm install
    npm run dev

Open the local URL printed by Next.js. To verify the workspace:

    npm run typecheck
    npm test
    npm run build

## Workspace

- packages/core: framework agnostic parsers, crafting and diagnostic engines, typed data, adapter interfaces, and Vitest coverage.
- apps/web: Next.js App Router interface with Tailwind and lucide icons. The economy page searches the official GGG PoE2 currency exchange (including splinters, omens, and tablets), estimates unique values from the poe.ninja PoE2 economy API, and lists dated community farm-return estimates.
- Community Q&A and currency alerts: local development uses an app-local JSON store, salted scrypt password hashes, signed HttpOnly sessions, and optional Google and Reddit OAuth. Members can follow Divine-to-currency thresholds; new GGG hourly snapshots create persistent in-app notifications, with optional desktop notifications while the Economy page is open. Copy `apps/web/.env.local.example` to `apps/web/.env.local`, set `COMMUNITY_AUTH_SECRET`, and add provider credentials to enable social sign-in. Register `http://127.0.0.1:3000/api/community/oauth/google/callback` and `http://127.0.0.1:3000/api/community/oauth/reddit/callback` as the respective provider callback URLs. The local JSON store is for a single-instance MVP; move it to a shared database and add a background push/email delivery service before multi-instance or closed-tab alert delivery.

The site does not sell equipment, currency, or services. Currency rates use GGG's public PoE2 Currency Exchange endpoint; item estimates use the public poe.ninja economy endpoint and are attributed as estimates. GGG provides completed hourly aggregates, so each snapshot is timestamped and a currency with no trade in that hour is shown without a price. Farm returns are third-party estimates and can vary substantially with setup and league prices. OCR uses a mock provider so the paste cleanup and evaluate flow can be previewed without a hosted recognition service.

See ARCHITECTURE.md for the mobile extension boundary.

### Google Analytics 4

Create a GA4 property and a web data stream for `https://www.poe2index.com`.
In Vercel, set the production environment variable
`NEXT_PUBLIC_GA_MEASUREMENT_ID` to the stream's public `G-...` Measurement ID,
then redeploy. Alternatively set the public configuredMeasurementId in
apps/web/src/components/analytics.tsx. With neither value set, the integration
remains disabled.

Keep **Enhanced measurement → Page views → Page changes based on browser
history events** enabled. The Google tag tracks initial and client-side page
views automatically, without duplicate manual pageview events. In the data
stream's data redaction settings, enable email redaction and add the query
parameters `q`, `search`, `auth`, and `authError` (avoid collecting user-entered
search text or account-related status). Review the other Enhanced Measurement
options; they are not required for page and source reports.

The tag loads only after the visitor accepts optional analytics. The footer
has a Cookie settings control to change that choice. Advertising consent,
Google signals and advertising personalization are disabled by the integration.
Vercel preview deployments do not load the tag.

To verify after deployment, open the website in a clean browser, accept
analytics, navigate between two pages and check GA4's Realtime report.
