# City Network Health

A responsive, single-screen broadband operations prototype for a fictional Brooklyn network. React 19, TypeScript, Vite, Tailwind CSS 4, Lucide icons, and MapLibre GL JS.

## Run locally

Requires Node.js 20.19+ (22 LTS recommended) and npm or pnpm.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Alternatively use `pnpm install` and `pnpm dev` (a pnpm lockfile is provided).

```sh
npm run build
npm run preview
```

The production site is generated in `dist/`. Serve it over HTTP, rather than opening index.html directly.

## Interactions

- Pan and zoom a real MapLibre map; reset its extent with the location button.
- Select any of 18 accessible node markers or an incident row to inspect its status, subscriber impact, latency, packet loss, and history. Selection is shared across map, list, and drawer.
- Close details with the close button, Escape, or backdrop. The native modal traps focus and returns it to the triggering control.
- Filter incidents by critical/degraded severity, reset filters, and expand the initial three incidents to all four.
- Change the performance-history range (1 hour, 24 hours, 7 days). It changes the chart; current health metrics intentionally remain the fixed snapshot.
- Change the area selector to focus the map on North Brooklyn. Citywide totals remain citywide.
- Expand incident details for a suggested operational next step.

Navigation destinations outside Overview are intentionally noninteractive and identified as outside prototype scope on hover. The avatar represents a demo identity, not authentication.

## Data model

`src/data.ts` holds 18 fictional nodes: 14 healthy, 2 degraded, 2 critical. Affected subscribers total **3,240** (1,680 + 980 + 420 + 160). Total subscribers are **248,850**. Availability is defined as subscribers without current service impact / total subscribers, yielding **98.7%** after rounding. This is a point-in-time, subscriber-weighted demo measure, not historical uptime. All timestamps use a fixed December 11, 2026, 14:32 EST snapshot. The historical chart is illustrative generated data.

## Responsive and accessibility decisions

Desktop: compact rail, three KPI cards, broad map, incident table, right-side modal sheet. Tablet: smaller rail and padding with the same clear hierarchy. Mobile: compact top navigation, urgent KPIs first, full-width availability summary, stacked incident cards, and full-screen details. Status uses symbols and text in addition to color. Includes semantic sections, labels, visible focus, skip navigation, native modal focus management, map loading/error messaging, and a no-results component.

## Map and limitations

MapLibre renders OpenFreeMap Positron vector tiles for quiet cartography. Attribution remains visible: [OpenStreetMap](https://www.openstreetmap.org/copyright) and [OpenFreeMap](https://openfreemap.org/) / OpenMapTiles. The basemap uses the public, credential-free OpenFreeMap style. Tile access requires internet and WebGL; incident data and details do not. Verify provider terms and service capacity before any commercial production rollout. No API credentials, authentication, backend, or real telemetry are used.

## Vercel

Import this directory into Vercel, choose the Vite preset, use `pnpm build` (or `npm run build`), and set the output directory to `dist`. No environment variables are needed. `vercel.json` includes static deployment configuration. The prototype has no client-side routes requiring rewrites.

## Structure

- `src/main.tsx`: navigation, KPI cards, MapLibre markers, status badges, incident rows, filtering, accessible details drawer, and SVG chart.
- `src/data.ts`: typed demo dataset and history generator.
- `src/styles.css`: design tokens, component styling, and responsive breakpoints (768 / 1200 px).

## GitHub Pages

A deployment workflow in `.github/workflows/deploy.yml` builds and publishes on each push to `main`. Set Settings → Pages → Source to **GitHub Actions**. Relative asset paths support both a repository URL and a custom domain. Intended public URL: https://yatsenkodmytro.github.io/city-network-health/.
