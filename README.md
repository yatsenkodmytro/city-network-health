# City Network Health

[Open the dashboard](https://yatsenkodmytro.github.io/city-network-health/)

A responsive broadband operations prototype built with React 19, TypeScript, Vite, Tailwind CSS 4, Lucide, and MapLibre GL JS. The single screen represents a fictional Brooklyn network; one footer disclosure identifies simulated data.

## Local development

Requires Node.js 22 and pnpm 11.25.0 (declared in package.json).

```sh
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm preview
```

Alternatively, use `npm install`, `npm run dev`, `npm test`, and `npm run build`. The production site is generated in `dist/`; serve it over HTTP rather than opening index.html directly.

## Interactions

- Sidebar buttons have hover, focus, pressed, and selected states. They switch between the working Dashboard and labeled page previews.
- The real map supports pan, zoom, resetting the extent, selecting any of 18 nodes, and fitting all monitored nodes. Selecting an incident reveals the same node and diagnostic drawer. Map selection reveals the matching incident if it was hidden by filters or pagination; closing the drawer retains selection.
- All dropdowns use a shared styled menu with arrow-key navigation, Home/End, Enter/Space selection, Escape dismissal, outside-click dismissal, and radio/checkbox semantics.
- Search matches IDs and neighborhoods as you type, ignores case, spaces and punctuation, combines multiple query terms, and highlights matches. Search is scoped to incidents, not healthy nodes.
- Multiple severity and location filters combine with search. Values within a filter use OR; filter groups use AND. Applied chips can be removed individually, or reset together. No-results messaging provides recovery.
- Every visible table column is sortable. The default is severity (critical first), then affected subscriber count descending. Only the sorted header shows an arrow; screen readers receive aria-sort. The table scrolls horizontally on every breakpoint with the Node column pinned.
- The Columns menu saves preferences locally. Node and Severity remain visible. Optional columns include packet loss, utilization, total subscribers, and incident start. Reset restores seven prioritized columns: Node (including location), Severity, Affected, Duration, Packet loss, Latency, and Utilization.
- Latency sparklines follow the selected history range (1 hour / 24 hours / 7 days). Ranges are subsets of one deterministic minute-resolution timeline with daily traffic peaks, earlier disruptions, and the current incident. Latency and packet loss end at current readings. Synchronized controls in the table header and node drawer update latency/loss charts and period average latency, peak latency, and average packet loss; current KPIs update with simulated minute refreshes.
- Node details include affected share, target comparisons, latency/loss charts, uplink utilization and capacity, failover status, 30-day node uptime, incident priority, a suggested next action, and event timeline. Healthy nodes receive a health assessment.
- Light theme is the first-visit default; an explicit light/dark choice is saved. Map styles, charts, menus, statuses, and the modal use the selected palette.

## Responsive and accessibility decisions

Desktop uses a compact rail, three KPIs, broad map, sortable table, and right modal sheet. Tablet reduces padding and contains any optional-column overflow inside the table. Mobile uses compact navigation, urgent KPIs first, a horizontally scrollable table honoring column choices, and a full-screen details sheet. Semantic table headers, visible focus, text and symbols for status, a skip link, native modal focus management, and loading/error/empty states support accessible use. Menus remain within the viewport; chart SVGs include meaningful accessible labels.

## Data and limitations

`src/data.ts` holds 18 fictional nodes: 6 healthy, 10 degraded, 2 critical. Affected subscribers total **3,240** (2,660 across critical nodes and 580 across degraded nodes); total subscribers are **248,850**. Availability is the share without current subscriber impact, **98.7%**, not historical uptime. These are initial baseline values; each session starts at the current time and simulated readings refresh every minute. Capacity, failover, uptime, history, and events are deterministic demo values, not real telemetry. No backend, authentication, or dispatching is included; refreshes are simulated.

MapLibre uses public OpenFreeMap Positron/Dark styles. The map retains attribution to [OpenFreeMap](https://openfreemap.org/), OpenMapTiles, and [OpenStreetMap](https://www.openstreetmap.org/copyright). Map tiles require internet and WebGL; incident data and details do not. MapLibre is isolated in its own bundle; Vite reports a non-blocking bundle-size warning.

## Deployment

GitHub Pages is configured to use GitHub Actions. `.github/workflows/deploy.yml` installs locked dependencies, runs the model tests and production build, then publishes on each push to `main`. Relative asset paths support repository URLs and custom domains. Vercel is also supported through `vercel.json`, with `dist` as the output directory. No environment variables are required.

## Components and validation

- `src/main.tsx`: screen layout, navigation, KPI summary, theme state.
- `src/NetworkMap.tsx`: interactive map, markers, selection, theme switching.
- `src/Incidents.tsx`: search, filters, chips, sorting, column settings, table and pagination.
- `src/DetailsDrawer.tsx`: detailed diagnostics and incident timeline.
- `src/charts.tsx`: sparklines and performance charts.
- `src/ui.tsx`: accessible menus, status indicators, saved preferences.
- `src/incident-model.ts`: search normalization, sorting, diagnostic calculations.
- `tests/model.test.mjs`: KPI consistency, soft search, numeric/severity sorting, and history/diagnostic consistency.

Browser validation covers desktop, tablet and mobile layouts, keyboard menus, search, combined filters, empty-state recovery, saved columns/themes, and drawer behavior.

## Latest interaction improvements

- Pagination offers 10, 25, or 50 rows, accurate filtered counts, and previous/next controls. Twelve incidents demonstrate a second page; this remains a small client-side prototype, not a large-data backend.
- Severity and Location remain labeled; the Columns icon has an accessible name and tooltip.
- A dismissible three-step first-visit tour explains the map, filtering/sorting, and columns. Replay using the help icon.
- Node insights separate observed changes, subscriber impact, and checks to investigate. No AI service is connected.
- Mobile uses a navigation drawer and a sticky header that hides on downward scrolling and returns on upward scrolling. Keyboard focus, open navigation, and the tour keep it visible. Reduced-motion preferences are respected.

Node details slide in over 240 ms and close over 180 ms, with a fading backdrop; reduced-motion users receive immediate transitions. The map fits all monitored nodes initially and on reset.

## Workspace navigation and refresh

The full-width header contains a simple H mark and City Network identity; the sidebar starts below it. Dashboard is the implemented Network health home screen. Network, Incidents, Analytics, and Settings open explicitly labeled static page previews. Dashboard components remain mounted while navigating, preserving search, filters, pagination, column choices, and chart range.

A one-minute timer advances simulated current readings, affected counts, incident durations, timestamps, and chart endpoints together. KPI totals derive from the same current nodes as the map, table, and open drawer. Refresh does not reset investigation controls. Session initialization uses the current time, shown in the network’s America/New_York timezone (EST/EDT as applicable). The footer discloses simulated data.

Chart time selectors use a lightweight text-and-chevron appearance, with hover and keyboard focus states. The title and location share a row when space permits and wrap on narrow screens.
