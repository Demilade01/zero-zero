# PRD — `00:00` (ZeroZero) // Global 2027 Countdown

## Product Summary
`00:00` is a real-time 3D global New Year's countdown and live WebSocket guestbook. Users watch midnight (`2027-01-01T00:00:00Z`) sweep across Earth from `UTC+14` to `UTC-12` while broadcasting one-line transmissions that trigger live 3D light pulses from their cities.

## Audience
Anyone watching the turn of 2027 worldwide on desktop or mobile browsers.

## Must-Haves
- Full-bleed 3D monochrome globe showing 2026 vs. active `00:00` wave vs. 2027 landmasses with stepped luminance and altitude.
- Synchronized UTC countdown using server clock offset (`serverTime - Date.now()`).
- Real-time WebSocket guestbook: 140-char city-tagged transmissions with 10s per-IP rate limiting, expanding ripple rings, vertical activity spikes, and latest-3 floating callouts.
- Simulation / time-scrubber mode covering the full 26-hour sweep (`Dec 31 10:00 UTC` → `Jan 1 12:00 UTC`) with Play/Pause, `1x / 300x / 1800x` speed, and demo pulse trigger.
- Collapsible live feed (last 5) with click-to-fly camera navigation and auto-disengage of `LOCK TO WAVE`.
- Auto-detected city picker (~100 global cities) with zero external API keys.

## Nice-to-Haves
- Optional server-side background simulator gated by `ENABLE_SIMULATOR=true`.
- Production static serving of `client/dist` from the Express server.

## Design Direction
- **Tone**: Precision digital chronometer / quiet orbital instrument.
- **Corner style**: Sharp (`2px` radius scale across every panel, input, button, and dropdown).
- **Three adjectives**: Monochromatic, calibrated, austere.
- **Palette**:
  - Void `#000000`, Ocean `#070709`, Surface `#0E0E11` (90%), Elevated `#141418`
  - Hairline `#232328`, Focus `#52525B`
  - Ink `#FAFAFA` / `#A1A1AA` / `#52525B`
  - Pure Light `#FFFFFF` (wave meridian, ripple rings, active binary inversion)
  - Single-bit Signal `#FF2E00` (strictly 6px LIVE dot, active SIM badge, inline rate-limit/validation errors)
