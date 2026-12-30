# 00:00 // GLOBAL

Real-time 3D global New Year's countdown (`2027-01-01T00:00:00Z`) and live WebSocket guestbook. Watch midnight sweep across Earth from `UTC+14` to `UTC-12` while visitors broadcast one-line transmissions that trigger live 3D light pulses from their cities.

## Architecture

```text
/
├── shared/          # Shared TypeScript protocol, Pulse/City types, UTC epoch constants
├── server/          # Express + ws WebSocket server, Zod validation, IP rate limiter, ring buffer
├── client/          # Vite + React + react-globe.gl + Three.js monochrome HUD
└── design/          # PRD, app map, microcopy, and design system tokens
```

## Features

- **Precision-chronometer 3D globe**: Matte `#070709` ocean sphere, `#3F3F46` rim atmosphere, stepped landmass luminance and elevation separating `2026`, the active `00:00` wave, and `2027`.
- **Synchronized UTC wave math**: Calculates `clockOffset = serverTime - Date.now()` on `INIT_STATE` so all connected clients render the exact same meridian sweep.
- **Simulation / time-scrubber mode**: Scrub across the full 26-hour window (`Dec 31 10:00 UTC` → `Jan 1 12:00 UTC`) with Play/Pause (`1x` / `300x` / `1800x`) and a `DEMO PULSE` trigger.
- **Live WebSocket guestbook**: 140-character city-tagged messages with HTML/control-char stripping, 10s per-IP rate limiting, expanding ripple rings (6s TTL), vertical activity spikes, and latest-3 floating globe callouts (10s TTL).
- **Auto-detected city picker**: Matches `Intl.DateTimeFormat().resolvedOptions().timeZone` against ~100 curated global cities with zero external API keys.
- **Auto-reconnecting client**: Exponential backoff (`1s → 2s → 4s → 8s → 15s`) and 30s server ping/pong heartbeat for accurate presence counts.

## Local Development

```powershell
# Install dependencies
npm install
npm --prefix server install
npm --prefix client install

# Run server (:3001) and Vite client (:5173) together
npm run dev
```

> On Windows PowerShell with restricted script execution, use `npm.cmd` instead of `npm`.

### Optional Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | HTTP & WebSocket server port |
| `ENABLE_SIMULATOR` | `false` | Set to `true` to periodically broadcast simulated pulses from the server |

## Verification Commands

```powershell
npm run typecheck   # TypeScript checks for server and client
npm run build       # Compiles server (dist/) and Vite client (client/dist/)
```

## API & WebSocket Protocol

- `GET /health` — `{ status, onlineCount, pulseCount, serverTime }`
- `POST /api/simulate-pulse` — broadcasts a single simulated pulse (`isSimulated: true`)
- `WS /ws`
  - **Server → Client**: `INIT_STATE`, `NEW_PULSE`, `PRESENCE`, `ERROR`
  - **Client → Server**: `SUBMIT_PULSE` (`{ city, country, lat, lng, message }`)
