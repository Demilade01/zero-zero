import { useEffect, useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@radix-ui/react-icons';
import type { Pulse } from '@shared/types';

interface PulseFeedProps {
  pulses: Pulse[];
  onSelectPulse: (pulse: Pulse) => void;
}

function formatAge(timestamp: number, now: number): string {
  const sec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ago`;
}

export function PulseFeed({ pulses, onSelectPulse }: PulseFeedProps) {
  const [open, setOpen] = useState(() => window.innerWidth > 900);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5_000);
    return () => window.clearInterval(id);
  }, []);

  const recent = pulses.slice(-5).reverse();

  return (
    <aside className="zz-panel zz-feed-panel" aria-label="Live transmission feed">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '8px 10px',
          background: 'transparent',
          border: 'none',
          borderBottom: open ? '1px solid var(--zz-border)' : 'none',
          color: 'var(--zz-ink-2)',
          fontFamily: 'var(--zz-font-mono)',
          fontSize: '10px',
          fontWeight: 500,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          cursor: 'pointer',
        }}
      >
        <span>FEED // {recent.length}</span>
        {open ? <ChevronDownIcon width={12} height={12} /> : <ChevronUpIcon width={12} height={12} />}
      </button>

      {open && (
        <div className="zz-feed-list zz-scroll">
          {recent.length === 0 ? (
            <div
              style={{
                padding: '12px 10px',
                fontSize: '12px',
                color: 'var(--zz-ink-3)',
              }}
            >
              No transmissions yet. Send the first.
            </div>
          ) : (
            recent.map((pulse, idx) => (
              <button
                key={pulse.id}
                type="button"
                onClick={() => {
                  onSelectPulse(pulse);
                  if (window.innerWidth <= 900) {
                    setOpen(false);
                  }
                }}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: idx < recent.length - 1 ? '1px solid var(--zz-border)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  transition: 'background-color var(--zz-dur) var(--zz-ease)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--zz-surface-elevated)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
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
                      letterSpacing: '0.05em',
                      color: 'var(--zz-ink-2)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {pulse.username ? (
                      <>
                        <span style={{ color: 'var(--zz-ink-1)' }}>@{pulse.username}</span>
                        <span
                          style={{
                            color: 'var(--zz-ink-3)',
                            textTransform: 'uppercase',
                            marginLeft: '5px',
                          }}
                        >
                          · {pulse.city}
                        </span>
                      </>
                    ) : (
                      <span style={{ textTransform: 'uppercase' }}>[{pulse.city}]</span>
                    )}
                  </span>
                  <span
                    className="zz-tabular"
                    style={{
                      fontSize: '10px',
                      color: 'var(--zz-ink-3)',
                    }}
                  >
                    {formatAge(pulse.timestamp, now)}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '12px',
                    lineHeight: 1.38,
                    color: 'var(--zz-ink-1)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                  }}
                >
                  {pulse.message}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
