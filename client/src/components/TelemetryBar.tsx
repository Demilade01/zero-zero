import { useState } from 'react';
import {
  Cross2Icon,
  MixerHorizontalIcon,
  PauseIcon,
  PlayIcon,
  SpeakerLoudIcon,
  SpeakerOffIcon,
  SymbolIcon,
} from '@radix-ui/react-icons';
import { SIM_END_UTC, SIM_START_UTC, TARGET_YEAR, type ConnectionStatus } from '@shared/types';
import type { SimSpeed } from '../hooks/useMidnightClock';
import type { GlobeTheme } from './GlobeCanvas';

const THEME_OPTIONS: Array<{ value: GlobeTheme; label: string; title: string }> = [
  { value: 'mono', label: 'MONO', title: 'Precision monochrome chronometer theme' },
  { value: 'sat-day', label: 'DAY', title: 'Blue Marble satellite daylight theme' },
  { value: 'sat-night', label: 'NIGHT', title: 'Black Marble city-lights night theme' },
];

interface TelemetryBarProps {
  progressPercent: number;
  zonesCompleted: number;
  totalZones: number;
  onlineCount: number;
  status: ConnectionStatus;
  soundEnabled: boolean;
  onToggleSound: () => void;
  globeTheme: GlobeTheme;
  onChangeTheme: (theme: GlobeTheme) => void;
  simEnabled: boolean;
  simPlaying: boolean;
  simSpeed: SimSpeed;
  simUtcMs: number;
  onToggleSim: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: SimSpeed) => void;
  onScrub: (value: number) => void;
  onTriggerDemoPulse: () => void;
  onTriggerFireworks: () => void;
}

const SPEEDS: SimSpeed[] = [1, 300, 1800];

function formatUtcTimestamp(ms: number): string {
  const d = new Date(ms);
  const mon = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${mon} ${day} ${hh}:${mm} UTC`;
}

export function TelemetryBar({
  progressPercent,
  zonesCompleted,
  totalZones,
  onlineCount,
  status,
  soundEnabled,
  onToggleSound,
  globeTheme,
  onChangeTheme,
  simEnabled,
  simPlaying,
  simSpeed,
  simUtcMs,
  onToggleSim,
  onTogglePlay,
  onChangeSpeed,
  onScrub,
  onTriggerDemoPulse,
  onTriggerFireworks,
}: TelemetryBarProps) {
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const dotClass =
    status === 'LIVE'
      ? 'zz-dot zz-dot-live'
      : status === 'RECONNECTING'
        ? 'zz-dot zz-dot-reconnecting'
        : 'zz-dot zz-dot-offline';

  return (
    <div className="zz-telemetry-wrap">
      <div className="zz-panel zz-telemetry-strip">
        <div
          className="zz-tabular"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '0 11px',
            fontSize: '11px',
            letterSpacing: '0.06em',
            color: 'var(--zz-ink-2)',
            borderRight: '1px solid var(--zz-border)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ color: 'var(--zz-ink-3)' }}>{TARGET_YEAR}</span>
          <span style={{ color: 'var(--zz-ink-1)' }}>{String(progressPercent).padStart(2, '0')}%</span>
          <span style={{ color: 'var(--zz-ink-3)', fontSize: '10px' }}>
            {String(zonesCompleted).padStart(2, '0')}/{totalZones}
          </span>
        </div>

        <div
          className="zz-tabular"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '0 11px',
            fontSize: '11px',
            letterSpacing: '0.06em',
            color: 'var(--zz-ink-2)',
            borderRight: '1px solid var(--zz-border)',
            whiteSpace: 'nowrap',
          }}
          title={`Connection status: ${status}`}
        >
          <span className={dotClass} aria-hidden="true" />
          <span style={{ color: 'var(--zz-ink-3)' }}>NODES</span>
          <span style={{ color: 'var(--zz-ink-1)' }}>{onlineCount}</span>
        </div>

        {/* Desktop inline theme radiogroup */}
        <div
          role="radiogroup"
          aria-label="Orbital globe and site theme"
          className="zz-desktop-only"
          style={{
            alignItems: 'stretch',
            borderRight: '1px solid var(--zz-border)',
          }}
        >
          {THEME_OPTIONS.map((opt, idx) => {
            const active = globeTheme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                title={opt.title}
                onClick={() => onChangeTheme(opt.value)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 8px',
                  border: 'none',
                  borderRight: idx < THEME_OPTIONS.length - 1 ? '1px solid var(--zz-border)' : 'none',
                  background: active ? 'var(--zz-btn-inv-bg)' : 'transparent',
                  color: active ? 'var(--zz-btn-inv-fg)' : 'var(--zz-ink-2)',
                  fontFamily: 'var(--zz-font-mono)',
                  fontSize: '10px',
                  fontWeight: 500,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute chronometer audio' : 'Enable chronometer audio'}
          title={soundEnabled ? 'Audio cues ON' : 'Audio cues muted'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 11px',
            border: 'none',
            borderRight: '1px solid var(--zz-border)',
            background: soundEnabled ? 'var(--zz-surface-elevated)' : 'transparent',
            color: soundEnabled ? 'var(--zz-ink-1)' : 'var(--zz-ink-3)',
            cursor: 'pointer',
          }}
        >
          {soundEnabled ? <SpeakerLoudIcon width={14} height={14} /> : <SpeakerOffIcon width={14} height={14} />}
        </button>

        {/* Desktop SIMULATE toggle */}
        <button
          type="button"
          onClick={onToggleSim}
          aria-pressed={simEnabled}
          className="zz-desktop-only"
          style={{
            alignItems: 'center',
            gap: '6px',
            padding: '0 12px',
            border: 'none',
            background: simEnabled ? 'var(--zz-surface-elevated)' : 'transparent',
            color: simEnabled ? 'var(--zz-ink-1)' : 'var(--zz-ink-2)',
            fontFamily: 'var(--zz-font-mono)',
            fontSize: '11px',
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            borderRadius: '0 2px 2px 0',
          }}
        >
          {simEnabled && (
            <span
              className="zz-dot"
              style={{ backgroundColor: 'var(--zz-signal)' }}
              aria-hidden="true"
            />
          )}
          <span>SIMULATE</span>
        </button>

        {/* Mobile compact CONTROLS drawer trigger */}
        <button
          type="button"
          onClick={() => setMobileControlsOpen((v) => !v)}
          aria-expanded={mobileControlsOpen}
          aria-label="Open theme and simulation controls"
          className="zz-mobile-only"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '0 12px',
            border: 'none',
            background: mobileControlsOpen || simEnabled ? 'var(--zz-surface-elevated)' : 'transparent',
            color: mobileControlsOpen || simEnabled ? 'var(--zz-ink-1)' : 'var(--zz-ink-2)',
            fontFamily: 'var(--zz-font-mono)',
            fontSize: '10px',
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            borderRadius: '0 2px 2px 0',
            flex: 1,
          }}
        >
          {simEnabled && (
            <span
              className="zz-dot"
              style={{ backgroundColor: 'var(--zz-signal)' }}
              aria-hidden="true"
            />
          )}
          {mobileControlsOpen ? (
            <Cross2Icon width={13} height={13} />
          ) : (
            <MixerHorizontalIcon width={13} height={13} />
          )}
          <span>{mobileControlsOpen ? 'CLOSE' : 'CONTROLS'}</span>
        </button>
      </div>

      {/* Mobile collapsible controls drawer (Theme + Simulate toggle) */}
      {mobileControlsOpen && (
        <div
          className="zz-panel zz-mobile-only"
          style={{
            width: '100%',
            padding: '10px 12px',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span
              className="zz-tabular"
              style={{ fontSize: '10px', letterSpacing: '0.1em', color: 'var(--zz-ink-3)' }}
            >
              SURFACE
            </span>
            <div
              role="radiogroup"
              aria-label="Mobile globe theme"
              style={{
                display: 'inline-flex',
                border: '1px solid var(--zz-border)',
                borderRadius: 'var(--zz-radius)',
                overflow: 'hidden',
              }}
            >
              {THEME_OPTIONS.map((opt, idx) => {
                const active = globeTheme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeTheme(opt.value)}
                    style={{
                      padding: '6px 10px',
                      border: 'none',
                      borderRight: idx < THEME_OPTIONS.length - 1 ? '1px solid var(--zz-border)' : 'none',
                      background: active ? 'var(--zz-btn-inv-bg)' : 'transparent',
                      color: active ? 'var(--zz-btn-inv-fg)' : 'var(--zz-ink-2)',
                      fontFamily: 'var(--zz-font-mono)',
                      fontSize: '10px',
                      fontWeight: 500,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              paddingTop: '8px',
              borderTop: '1px solid var(--zz-border)',
            }}
          >
            <button
              type="button"
              className={`zz-btn ${simEnabled ? 'zz-btn-inverted' : ''}`}
              onClick={onToggleSim}
              style={{ flex: 1, padding: '8px 10px' }}
            >
              {simEnabled ? 'EXIT SIMULATE' : 'TIME SCRUBBER'}
            </button>
            <button
              type="button"
              className="zz-btn zz-btn-invert-hover"
              onClick={onTriggerFireworks}
              style={{ padding: '8px 12px' }}
            >
              FIREWORKS
            </button>
          </div>
        </div>
      )}

      {simEnabled && (
        <div
          className="zz-panel"
          style={{
            width: 'min(360px, 100%)',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span
              className="zz-tabular"
              style={{
                fontSize: '10px',
                letterSpacing: '0.08em',
                color: 'var(--zz-ink-2)',
              }}
            >
              {formatUtcTimestamp(simUtcMs)}
            </span>
            <span
              className="zz-tabular"
              style={{
                fontSize: '10px',
                letterSpacing: '0.08em',
                color: 'var(--zz-ink-3)',
              }}
            >
              UTC+14 → UTC-12
            </span>
          </div>

          <input
            type="range"
            className="zz-range"
            min={SIM_START_UTC}
            max={SIM_END_UTC}
            step={60_000}
            value={simUtcMs}
            onChange={(e) => onScrub(Number(e.target.value))}
            aria-label="Simulation UTC timeline scrubber"
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                className={`zz-btn ${simPlaying ? 'zz-btn-inverted' : ''}`}
                onClick={onTogglePlay}
                style={{ padding: '6px 10px' }}
                aria-label={simPlaying ? 'Pause simulation' : 'Play simulation'}
              >
                {simPlaying ? <PauseIcon width={12} height={12} /> : <PlayIcon width={12} height={12} />}
              </button>

              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`zz-btn ${simSpeed === spd ? 'zz-btn-inverted' : ''}`}
                  onClick={() => onChangeSpeed(spd)}
                  style={{ padding: '6px 8px', fontSize: '10px' }}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                className="zz-btn zz-btn-invert-hover"
                onClick={onTriggerFireworks}
                style={{ padding: '6px 8px', fontSize: '10px' }}
              >
                <span>FIREWORKS</span>
              </button>

              <button
                type="button"
                className="zz-btn zz-btn-invert-hover"
                onClick={onTriggerDemoPulse}
                style={{ padding: '6px 8px', fontSize: '10px' }}
              >
                <SymbolIcon width={11} height={11} />
                <span>DEMO</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
