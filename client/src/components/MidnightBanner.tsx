import { TARGET_YEAR } from '@shared/types';
import type { MidnightCrossing } from '../hooks/useMidnightClock';

interface MidnightBannerProps {
  crossing: MidnightCrossing | null;
}

export function MidnightBanner({ crossing }: MidnightBannerProps) {
  if (!crossing) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="zz-crossing-banner"
      style={{
        position: 'fixed',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        pointerEvents: 'none',
        backgroundColor: 'var(--zz-surface-1)',
        border: '1px solid var(--zz-ink-1)',
        borderRadius: 'var(--zz-radius)',
        padding: '8px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <span
        className="zz-tabular"
        style={{
          fontSize: '12px',
          fontWeight: 500,
          letterSpacing: '0.12em',
          color: 'var(--zz-ink-1)',
          whiteSpace: 'nowrap',
        }}
      >
        00:00 // HAPPY NEW YEAR {TARGET_YEAR}
      </span>

      <span
        aria-hidden="true"
        style={{
          width: '1px',
          height: '12px',
          backgroundColor: 'var(--zz-border-focus)',
          flexShrink: 0,
        }}
      />

      <span
        className="zz-tabular"
        style={{
          fontSize: '11px',
          letterSpacing: '0.08em',
          color: 'var(--zz-ink-2)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {crossing.label} · {crossing.cities.join(' / ')}
      </span>
    </div>
  );
}
