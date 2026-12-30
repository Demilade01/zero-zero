# Design System — `00:00` (ZeroZero)

All components read exclusively from `--zz-*` CSS tokens defined in `client/src/index.css`. Zero raw hex values inside React components.

## Tokens
| Role | Token | Value |
|---|---|---|
| Void | `--zz-void` | `#000000` |
| Ocean surface | `--zz-surface-0` | `#070709` |
| HUD surface | `--zz-surface-1` | `rgba(14, 14, 17, 0.90)` |
| Elevated | `--zz-surface-elevated` | `#141418` |
| Border hairline | `--zz-border` | `#232328` |
| Border focus | `--zz-border-focus` | `#52525b` |
| Ink primary | `--zz-ink-1` | `#fafafa` |
| Ink secondary | `--zz-ink-2` | `#a1a1aa` |
| Ink muted | `--zz-ink-3` | `#52525b` |
| Pure light | `--zz-zero` | `#ffffff` |
| Signal (1% max) | `--zz-signal` | `#ff2e00` |

## Typography
- **UI**: `Geist`, sans-serif (weights `400` and `500` only — no bold/semibold).
- **Chronometer / Telemetry**: `Geist Mono`, `JetBrains Mono`, monospace with `font-variant-numeric: tabular-nums`.
- **Scale**: Countdown `32px–40px` (`font-normal`), Body `13px`, Micro-label `10px–11px` uppercase with `0.08em–0.12em` tracking.

## Radius, Borders & Elevation
- Sharp `2px` radius scale (`--zz-radius: 2px`) everywhere.
- `1px solid var(--zz-border)` borders.
- Zero drop shadows, zero hover shadows, zero gradients on UI chrome.

## Icons & Motion
- Icons: `@radix-ui/react-icons` (sharp 15×15 technical linework matching `2px` radius). No default Lucide, no emojis.
- Durations: `150ms cubic-bezier(0.2, 0, 0, 1)` for hover/inversion transitions. Honours `prefers-reduced-motion`.
- Focus: `1px solid var(--zz-border-focus)` outline on `:focus-visible`.
