import { Crosshair2Icon } from '@radix-ui/react-icons';
import type { NextZoneInfo } from '../hooks/useMidnightClock';

interface CountdownPanelProps {
  nextZone: NextZoneInfo;
  lockToWave: boolean;
  onToggleLock: () => void;
}

export function CountdownPanel({ nextZone, lockToWave, onToggleLock }: CountdownPanelProps) {
  const subLabel =
    nextZone.status === 'COMPLETE'
      ? 'ALL ZONES IN 2027'
      : nextZone.status === 'PRE_WINDOW'
        ? `NEXT: ${nextZone.label} · ${nextZone.cities.join(' / ')}`
        : `NEXT: ${nextZone.label} · ${nextZone.cities.join(' / ')}`;

  return (
    <section
      className="zz-panel"
      aria-label="Midnight countdown"
      style={{
        padding: '12px 14px',
        minWidth: '248px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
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
        00:00 // GLOBAL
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
        {nextZone.formattedCountdown}
      </div>

      <div
        className="zz-tabular"
        style={{
          fontSize: '10px',
          letterSpacing: '0.06em',
          color: 'var(--zz-ink-2)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '280px',
        }}
      >
        {subLabel}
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
