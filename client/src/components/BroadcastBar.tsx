import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ChevronUpIcon, CornerBottomLeftIcon, MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { MAX_MESSAGE_LENGTH, type City, type ConnectionStatus, type SubmitPulsePayload } from '@shared/types';
import { CITIES, detectUserCity, formatUtcOffset } from '../data/cities';

interface BroadcastBarProps {
  status: ConnectionStatus;
  error: string | null;
  onClearError: () => void;
  onSend: (payload: SubmitPulsePayload) => boolean;
}

export function BroadcastBar({ status, error, onClearError, onSend }: BroadcastBarProps) {
  const [city, setCity] = useState<City>(() => detectUserCity());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(() => window.innerWidth <= 520);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastSubmittedRef = useRef<{ text: string; at: number } | null>(null);

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth <= 520);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Restore draft text if server immediately rejects a submission (e.g. rate limit)
  useEffect(() => {
    if (!error || !lastSubmittedRef.current) return;
    if (Date.now() - lastSubmittedRef.current.at < 2000 && message.length === 0) {
      setMessage(lastSubmittedRef.current.text);
      lastSubmittedRef.current = null;
    }
  }, [error, message.length]);

  useEffect(() => {
    if (pickerOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [pickerOpen]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [pickerOpen]);

  const filteredCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CITIES;
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        formatUtcOffset(c.utcOffset).toLowerCase().includes(q)
    );
  }, [search]);

  const displayedError = localError ?? error;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setLocalError('Enter a message before sending.');
      return;
    }
    if (status !== 'LIVE') {
      setLocalError('Connection lost. Reconnecting...');
      return;
    }

    setLocalError(null);
    onClearError();

    const ok = onSend({
      city: city.name,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      message: trimmed,
    });
    if (ok) {
      lastSubmittedRef.current = { text: trimmed, at: Date.now() };
      setMessage('');
    }
  };

  return (
    <div
      ref={wrapperRef}
      style={{
        position: 'relative',
        width: 'min(640px, 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        pointerEvents: 'auto',
      }}
    >
      {displayedError && (
        <div
          role="alert"
          className="zz-tabular"
          style={{
            fontSize: '11px',
            color: 'var(--zz-signal)',
            textAlign: 'center',
            letterSpacing: '0.03em',
          }}
        >
          {displayedError}
        </div>
      )}

      {pickerOpen && (
        <div
          className="zz-panel"
          role="listbox"
          aria-label="Select broadcast city"
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 8px)',
            left: 0,
            width: 'min(320px, 100%)',
            maxHeight: '280px',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--zz-surface-elevated)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 10px',
              borderBottom: '1px solid var(--zz-border)',
            }}
          >
            <MagnifyingGlassIcon width={13} height={13} color="var(--zz-ink-3)" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city or country..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: 'var(--zz-ink-1)',
                fontFamily: 'var(--zz-font-sans)',
                fontSize: '12px',
                outline: 'none',
              }}
            />
          </div>

          <div className="zz-scroll" style={{ overflowY: 'auto', flex: 1 }}>
            {filteredCities.length === 0 ? (
              <div style={{ padding: '12px 10px', fontSize: '12px', color: 'var(--zz-ink-3)' }}>
                No matching cities.
              </div>
            ) : (
              filteredCities.map((item) => {
                const selected = item.name === city.name && item.country === city.country;
                return (
                  <button
                    key={`${item.name}-${item.country}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setCity(item);
                      setPickerOpen(false);
                      setSearch('');
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '8px 10px',
                      border: 'none',
                      borderBottom: '1px solid var(--zz-border)',
                      background: selected ? 'var(--zz-zero)' : 'transparent',
                      color: selected ? 'var(--zz-void)' : 'var(--zz-ink-1)',
                      cursor: 'pointer',
                      fontFamily: 'var(--zz-font-sans)',
                      fontSize: '12px',
                      textAlign: 'left',
                    }}
                  >
                    <span>
                      {item.name}{' '}
                      <span style={{ color: selected ? 'var(--zz-void)' : 'var(--zz-ink-3)' }}>
                        · {item.country}
                      </span>
                    </span>
                    <span
                      className="zz-tabular"
                      style={{
                        fontSize: '10px',
                        color: selected ? 'var(--zz-void)' : 'var(--zz-ink-2)',
                      }}
                    >
                      {formatUtcOffset(item.utcOffset)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="zz-panel"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '42px',
          width: '100%',
        }}
      >
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          aria-expanded={pickerOpen}
          title="Change broadcast city"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0 12px',
            border: 'none',
            borderRight: '1px solid var(--zz-border)',
            background: 'transparent',
            color: 'var(--zz-ink-1)',
            fontFamily: 'var(--zz-font-mono)',
            fontSize: '11px',
            fontWeight: 500,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span>{city.name}</span>
          <ChevronUpIcon width={12} height={12} color="var(--zz-ink-3)" />
        </button>

        <input
          type="text"
          value={message}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => {
            setMessage(e.target.value);
            if (localError) setLocalError(null);
            if (error) onClearError();
          }}
          placeholder={isCompact ? 'Transmit for 2027...' : 'Drop a transmission for 2027...'}
          aria-label="Broadcast message for 2027"
          style={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            padding: '0 12px',
            color: 'var(--zz-ink-1)',
            fontFamily: 'var(--zz-font-sans)',
            fontSize: '13px',
            outline: 'none',
          }}
        />

        <div
          className="zz-tabular"
          style={{
            display: 'flex',
            alignItems: 'center',
            paddingRight: '10px',
            fontSize: '10px',
            color: message.length >= MAX_MESSAGE_LENGTH ? 'var(--zz-signal)' : 'var(--zz-ink-3)',
            flexShrink: 0,
          }}
        >
          {message.length}/{MAX_MESSAGE_LENGTH}
        </div>

        <button
          type="submit"
          className="zz-btn zz-btn-invert-hover"
          disabled={status !== 'LIVE'}
          style={{
            border: 'none',
            borderLeft: '1px solid var(--zz-border)',
            borderRadius: '0 2px 2px 0',
            padding: '0 14px',
            height: '100%',
            flexShrink: 0,
          }}
        >
          <span>SEND</span>
          <CornerBottomLeftIcon width={12} height={12} />
        </button>
      </form>
    </div>
  );
}
