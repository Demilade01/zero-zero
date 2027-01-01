# 00:00 // GLOBAL

Real-time 3D global New Year's countdown (`2028-01-01T00:00:00Z`) and live WebSocket guestbook. Visitors watch midnight sweep westward across Earth from `UTC+14` (Kiritimati) to `UTC-12` (Baker Island) in real time while broadcasting one-line transmissions that trigger live 3D light pulses, spikes, and floating callouts from their verified locations.

---

## Key Features

- **Tailored Local + Global Chronometer**: Defaults to `00:00 // LOCAL` (counting down to the visitor's own local midnight, including half-hour offsets like `UTC+5:30`) with a `[ LOCAL | GLOBAL ]` toggle and a live secondary readout of the next global wave crossing.
- **3-Way Orbital Themes (`MONO | DAY | NIGHT`)**: Site-wide `data-theme` switching via CSS custom properties (persisted in `localStorage`):
  - `MONO` — Void-black chronometer HUD + matte `#070709` globe with stepped `2027` / `2028` country elevations.
  - `DAY` — Light daylight flight-deck HUD + NASA Blue Marble satellite imagery with topology bump map.
  - `NIGHT` — Midnight-slate HUD + NASA Black Marble city lights at night.
- **Live New Year Celebrations**: When any timezone crosses `00:00:00` (live or in `SIMULATE`), the meridian flares, a top-center `00:00 // HAPPY NEW YEAR 2028` banner appears, and flagship cities in that zone emit expanding celebration rings + 3D spherical fireworks + animated floating `HAPPY NEW YEAR 2028` tags (plus ambient beacons on the 3 most recently crossed 2028 cities).
- **Hybrid Verified Location (Server IP + Optional GPS)**:
  - Server resolves visitor location automatically from Cloudflare/Vercel edge headers or offline `geoip-lite` (`locationSource: 'ip'`) and enforces server coordinates so cities cannot be spoofed from DevTools.
  - Visitors can optionally click the crosshair button (`navigator.geolocation`) to use GPS (`locationSource: 'gps'`), rounded to `0.1°` (about 11 km) before it is sent, stored, or broadcast. Loopback/localhost dev connections gracefully fall back to browser timezone (`locationSource: 'tz'`).
- **Generative Orbital Audio**: Muted by default. Toggling `[ SOUND ]` synthesizes a zero-dependency Web Audio ambient fifth-interval drone that subtly swells during the final 10 seconds with mechanical escapement ticks and resolves into a dual-harmonic chime at `00:00:00`.
- **26-Hour Simulation Scrubber**: Toggle `[ SIMULATE ]` to scrub or play across the entire `Dec 31 10:00 UTC → Jan 1 12:00 UTC` sweep (`1x`, `300x`, `1800x`) and trigger hemisphere-aware `DEMO PULSE` broadcasts.
- **Production-Ready Backend**: Zod validation, HTML/control-char sanitization, 10s per-IP rate limiting, 100-pulse atomic file-backed ring buffer (`DATA_DIR/pulses.json`), 30s WebSocket ping/pong heartbeat, and sample seeding automatically disabled in `NODE_ENV=production`.

---

## Monorepo Structure

```text
/
├── shared/
│   ├── package.json              # ESM module marker for TypeScript NodeNext emit
│   └── types.ts                  # Shared Pulse, City, DetectedLocation, WS protocol & UTC constants
├── server/
│   ├── src/
│   │   ├── app.ts                # createAppServer() Express + ws factory (testable on ephemeral ports)
│   │   ├── index.ts              # Production/dev server entrypoint + graceful shutdown flush
│   │   ├── store.ts              # 100-pulse ring buffer with debounced atomic JSON persistence
│   │   ├── geoip.ts              # Edge-header + offline geoip-lite IP geolocation resolver
│   │   ├── validation.ts         # Zod payload schemas, text sanitizer, 10s IP RateLimiter
│   │   ├── simulator.ts          # Hemisphere-aware demo pulse generator + optional interval loop
│   │   └── __tests__/            # node:test unit & HTTP/WS integration test suite
│   ├── package.json
│   └── tsconfig.json
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GlobeCanvas.tsx   # Lazy-loaded react-globe.gl + Three.js scene & celebration layers
│   │   │   ├── HudOverlay.tsx    # Pointer-events-none HUD container
│   │   │   ├── CountdownPanel.tsx# Top-left LOCAL/GLOBAL countdown + LOCK TO WAVE toggle
│   │   │   ├── TelemetryBar.tsx  # Top-right progress, NODES, MONO|DAY|NIGHT, audio & SIM scrubber
│   │   │   ├── MidnightBanner.tsx# Top-center 00:00 // HAPPY NEW YEAR 2028 crossing banner
│   │   │   ├── PulseFeed.tsx     # Collapsible live feed (last 5, 2-line wrap, click to fly camera)
│   │   │   └── BroadcastBar.tsx  # Bottom-center locked location pill + GPS trigger + 140-char input
│   │   ├── hooks/
│   │   │   ├── useMidnightClock.ts # Server-synced UTC clock, local/global countdown & crossing detector
│   │   │   └── usePulseSocket.ts   # Reconnecting WS client (direct :3001 in dev, same-origin in prod)
│   │   ├── data/cities.ts        # ~100 curated global cities, timezone detection & Haversine lookup
│   │   ├── lib/geo.ts            # Memoized TopoJSON countries, antimeridian centroids & wave paths
│   │   ├── lib/audio.ts          # Web Audio ambient pad, escapement ticks & midnight chime
│   │   ├── App.tsx
│   │   └── index.css             # Core --zz-* tokens for MONO, DAY (sat-day), and NIGHT (sat-night)
│   ├── vite.config.ts            # Code-splitting (vendor-react, vendor-geo, vendor-3d) + dev proxy
│   └── package.json
├── design/                       # PRD, app map, microcopy, and design system documentation
├── Dockerfile                    # Multi-stage Node 22 Alpine container serving API, WS & client/dist
├── render.yaml                   # Render blueprint with persistent /data disk and /health check
└── package.json                  # Root concurrently dev, build, typecheck, and test scripts
```

---

## Design System Guidelines

All UI adheres to the **ZeroZero** precision-chronometer tokens in [client/src/index.css](client/src/index.css) and the planning docs in `design/`:

- **No raw hex values in components**: Always reference `--zz-*` CSS custom properties so `MONO`, `DAY`, and `NIGHT` themes stay consistent.
- **Typography**: `Geist` for UI copy and `Geist Mono` / `JetBrains Mono` with `tabular-nums` for clocks and telemetry. Weights `400` and `500` only.
- **Geometry & Motion**: Sharp `2px` radius (`--zz-radius`), crisp `1px` borders, zero drop shadows, `@radix-ui/react-icons` icons, and `prefers-reduced-motion` support.
- **Single-bit signal accent (`--zz-signal`)**: Strictly reserved for the 6px LIVE status dot, active `SIMULATE` indicator, and inline rate-limit/validation errors.

---

## Local Development

### Prerequisites
- Node.js `>= 20` (developed & tested on Node `22.17`)

### Install & Run
```bash
# Install root, server, and client dependencies
npm install
npm --prefix server install
npm --prefix client install

# Boot Express/WS server (:3001) and Vite client (:5173) together
npm run dev
```

> **Windows PowerShell note**: If script execution policy blocks `npm.ps1`, use `npm.cmd` (e.g., `npm.cmd run dev`, `npm.cmd test`, `npm.cmd run build`).

In dev mode, the Vite frontend connects WebSockets directly to `ws://localhost:3001/ws` (avoiding Windows Vite WS proxy disconnects) while still proxying `/api` and `/health`. Open `http://localhost:5173` in **two tabs** to watch `NODES` jump `1 → 2` and live messages broadcast across tabs.

---

## Scripts & Verification

```bash
npm test            # Runs server unit + HTTP/WS integration tests (node:test via tsx)
npm run typecheck   # Runs tsc --noEmit across server and client
npm run build       # Compiles server/dist and code-split Vite client/dist
npm start           # Runs compiled server serving API, /ws, and client/dist
```

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | HTTP & WebSocket server port |
| `NODE_ENV` | `development` | When `production`, disables sample seed pulses unless overridden |
| `PERSIST_PULSES` | `true` | Set to `false` to keep pulses strictly in memory |
| `DATA_DIR` | `./data` | Directory for atomic pulse persistence (`pulses.json`) |
| `DATA_FILE` | `${DATA_DIR}/pulses.json` | Explicit override path for persisted pulse JSON |
| `SEED_SAMPLE_PULSES` | `true` (dev) / `false` (prod) | Pre-populate 10 sample global pulses when storage is empty |
| `ENABLE_SIMULATOR` | `false` | Set to `true` to periodically broadcast simulated demo pulses |

---

## HTTP & WebSocket API

- **`GET /health`** → `{ status: 'ok', onlineCount, pulseCount, serverTime }`
- **`POST /api/simulate-pulse?lng=<deg>`** → Broadcasts a simulated pulse (`isSimulated: true`), preferring cities within `55°` of `lng` when supplied (rate-limited `1 req/s` per IP).
- **`WS /ws`**
  - **Server → Client**:
    - `INIT_STATE`: `{ serverTime, onlineCount, pulses, detectedLocation }`
    - `NEW_PULSE`: `{ pulse }`
    - `PRESENCE`: `{ onlineCount }`
    - `ERROR`: `{ code, message, retryAfterMs? }` (`RATE_LIMITED`, `INVALID_PAYLOAD`, `INVALID_JSON`)
  - **Client → Server**:
    - `SUBMIT_PULSE`: `{ payload: { city, country, lat, lng, message, gps?: { lat, lng } } }`

---

## Deployment

### Docker
```bash
docker build -t zero-zero .
docker run -p 3001:3001 -v zero-zero-data:/data zero-zero
```

### Render
Connect the repository on Render — [render.yaml](render.yaml) configures the Docker build, `/health` check, `SEED_SAMPLE_PULSES=false`, and a 1 GB persistent disk mounted at `/data`.

---

## Workflow

Every feature or fix lives on its own branch off `main` (e.g., `feat/<name>`, `fix/<name>`, `docs/<name>`). Before opening a PR:
1. `npm test` passes (all suites green)
2. `npm run typecheck` passes (0 errors)
3. `npm run build` passes (0 bundle/chunk warnings)
