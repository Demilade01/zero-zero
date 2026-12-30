# App Map — `00:00` (ZeroZero)

## Mode
App mode (single-surface realtime globe instrument + HUD overlay). No auth or multi-page routing.

## Entities
- **Pulse**: `id`, `city`, `country`, `lat`, `lng`, `message` (1–140 chars), `timestamp`, `isSimulated?`
- **City**: `name`, `country`, `lat`, `lng`, `utcOffset`, `timeZones?`
- **ConnectionStatus**: `'LIVE' | 'RECONNECTING' | 'OFFLINE'`

## Backend Contract
- `GET /health` → `{ status, onlineCount, pulseCount, serverTime }` (read)
- `POST /api/simulate-pulse` → `{ pulse }` (mutation, broadcasts `NEW_PULSE` with `isSimulated: true`)
- `WS /ws`:
  - Server → Client: `INIT_STATE`, `NEW_PULSE`, `PRESENCE`, `ERROR`
  - Client → Server: `SUBMIT_PULSE`

## Realtime States Designed
- **LIVE**: 6px `#FF2E00` pulsing dot, active node count, broadcasting enabled.
- **RECONNECTING**: muted `#A1A1AA` dot, exponential backoff (`1s → 2s → 4s → 15s`), submit disabled with inline status.
- **OFFLINE**: `#52525B` dot, submit disabled with inline retry message.
- **Empty feed**: Calm one-line prompt inviting the first transmission.
- **Error (validation / rate limit)**: Inline `#FF2E00` message beneath `BroadcastBar`, never `alert()`.

## Primary User Flows
1. **Observe sweep**: Open page → camera aligns to active `00:00` meridian → `LOCK TO WAVE` tracks automatically → dragging disengages lock.
2. **Preview full 24h transition**: Toggle `SIMULATE` → scrub slider or press Play (`300x` / `1800x`) → trigger demo pulse.
3. **Broadcast transmission**: Verify or switch auto-detected city → type message (`<=140`) → press Enter or `SEND ↵` → ripple ring, spike, callout, and feed row appear live.
4. **Inspect transmission**: Expand `FEED` → click a row → globe smoothly flies to city coordinates and disables `LOCK TO WAVE`.
