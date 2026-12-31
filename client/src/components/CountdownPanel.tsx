import { useState } from 'react';
import { Crosshair2Icon } from '@radix-ui/react-icons';
import type { LocalZoneInfo, NextZoneInfo } from '../hooks/useMidnightClock';

type CountdownMode = 'local' | 'global';

interface CountdownPanelProps {
  nextZone: NextZoneInfo;
  localZone: LocalZoneInfo;
  lockToWave: boolean;
  onToggleLock: () => void;
}

export function CountdownPanel({
  nextZone,
  localZone,
  lockToWave,
  onToggleLock,
}: CountdownPanelProps) {
  const [mode, setMode] = useState<CountdownMode>('local');

  const isLocal = mode === 'local';

  const bigDigits = isLocal ? localZone.formattedCountdown : nextZone.formattedCountdown;

  const primarySubLabel = isLocal
    ? localZone.hasCrossed
      ? `HAPPY NEW YEAR 2027 · ${localZone.city}`
      : `${localZone.city} · ${localZone.label}`
    : nextZone.status === 'COMPLETE'
      ? 'ALL ZONES IN 2027'
      : `NEXT: ${nextZone.label} · ${nextZone.cities.join(' / ')}`;

  const secondaryLine = isLocal
    ? nextZone.status === 'COMPLETE'
      ? 'WAVE: ALL ZONES IN 2027'
      : `WAVE NEXT: ${nextZone.label} · ${nextZone.formattedCountdown}`
    : localZone.hasCrossed
      ? `${localZone.city}: IN 2027`
      : `${localZone.city} (${localZone.label}): ${localZone.formattedCountdown}`;

  return (
    <section
      className="zz-panel"
      aria-label="Midnight countdown"
      style={{
        padding: '12px 14px',
        minWidth: '264px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div
          className="zz-tabular"
          style={{
            fontSize: '10px',
            fontWeight: 500,
            letterSpacing: '0.14em',
            color: 'var(--zz-ink-3)',
            textTransform: 'uppercase',
          }}
        >
          00:00 // {isLocal ? 'LOCAL' : 'GLOBAL'}
        </div>

        <div
          role="radiogroup"
          aria-label="Countdown target mode"
          style={{
            display: 'inline-flex',
            border: '1px solid var(--zz-border)',
            borderRadius: 'var(--zz-radius)',
            overflow: 'hidden',
          }}
        >
          {(['local', 'global'] as const).map((opt, idx) => {
            const active = mode === opt;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(opt)}
                style={{
                  border: 'none',
                  borderRight: idx === 0 ? '1px solid var(--zz-border)' : 'none',
                  padding: '2px 7px',
                  background: active ? 'var(--zz-btn-inv-bg)' : 'transparent',
                  color: active ? 'var(--zz-btn-inv-fg)' : 'var(--zz-ink-3)',
                  fontFamily: 'var(--zz-font-mono)',
                  fontSize: '9px',
                  fontWeight: 500,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="zz-tabular"
        style={{
          fontSize: '36px',
          fontWeight: 400,
          lineHeight: 1,
          letterSpacing: '-0.02em',
          color: 'var(--zz-ink-1)',
        }}
      >
        {bigDigits}
      </div>

      <div
        className="zz-tabular"
        style={{
          fontSize: '10px',
          letterSpacing: '0.06em',
          color: isLocal && localZone.hasCrossed ? 'var(--zz-ink-1)' : 'var(--zz-ink-2)',
          textTransform: 'uppercase',
          lineHeight: 1.4,
        }}
      >
        {primarySubLabel}
      </div>

      <div
        className="zz-tabular"
        style={{
          fontSize: '10px',
          letterSpacing: '0.06em',
          color: 'var(--zz-ink-3)',
          textTransform: 'uppercase',
          paddingTop: '4px',
          borderTop: '1px solid var(--zz-border)',
        }}
      >
        {secondaryLine}
      </div>

      <div style={{ paddingTop: '2px' }}>
        <button
          type="button"
          className={`zz-btn ${lockToWave ? 'zz-btn-inverted' : 'zz-btn-invert-hover'}`}
          onClick={onToggleLock}
          aria-pressed={lockToWave}
        >
          <Crosshair2Icon width={12} height={12} />
          <span>LOCK TO WAVE</span>
        </button>
      </div>
    </section>
  );
}
