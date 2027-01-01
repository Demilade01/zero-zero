import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CornerBottomLeftIcon, TargetIcon } from '@radix-ui/react-icons';
import {
  MAX_MESSAGE_LENGTH,
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  TARGET_YEAR,
  coarsenCoord,
  type ConnectionStatus,
  type DetectedLocation,
  type LocationSource,
  type SubmitPulsePayload,
} from '@shared/types';
import { detectUserCity, findNearestCity } from '../data/cities';

interface BroadcastBarProps {
  status: ConnectionStatus;
  detectedLocation: DetectedLocation | null;
  username: string | null;
  error: string | null;
  onClearError: () => void;
  onClaimUsername: (username: string) => boolean;
  onReleaseUsername: () => boolean;
  onReclaimSession: () => void;
  onGpsLocated?: (city: string, offsetHours: number) => void;
  onSend: (payload: SubmitPulsePayload) => boolean;
}

interface VerifiedLocation {
  city: string;
  country: string;
  lat: number;
  lng: number;
  source: LocationSource;
}

export function BroadcastBar({
  status,
  detectedLocation,
  username,
  error,
  onClearError,
  onClaimUsername,
  onReleaseUsername,
  onReclaimSession,
  onGpsLocated,
  onSend,
}: BroadcastBarProps) {
  const [fallbackCity] = useState(() => detectUserCity());
  const [gpsLocation, setGpsLocation] = useState<VerifiedLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [handleInput, setHandleInput] = useState('');
  const [editingHandle, setEditingHandle] = useState(false);
  const [message, setMessage] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(() => window.innerWidth <= 520);

  const lastSubmittedRef = useRef<{ text: string; at: number } | null>(null);

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth <= 520);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Exit handle-editing mode as soon as a username is claimed
  useEffect(() => {
    if (username) {
      setEditingHandle(false);
      setHandleInput('');
    }
  }, [username]);

  // Restore draft text if server immediately rejects a submission (e.g. rate limit)
  useEffect(() => {
    if (!error || !lastSubmittedRef.current) return;
    if (Date.now() - lastSubmittedRef.current.at < 2000 && message.length === 0) {
      setMessage(lastSubmittedRef.current.text);
      lastSubmittedRef.current = null;
    }
  }, [error, message.length]);

  const activeLocation: VerifiedLocation = gpsLocation
    ? gpsLocation
    : detectedLocation
      ? {
          city: detectedLocation.city,
          country: detectedLocation.country,
          lat: detectedLocation.lat,
          lng: detectedLocation.lng,
          source: 'ip',
        }
      : {
          city: fallbackCity.name,
          country: fallbackCity.country,
          lat: fallbackCity.lat,
          lng: fallbackCity.lng,
          source: 'tz',
        };

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocalError('Geolocation is not supported in this browser.');
      return;
    }

    setLocating(true);
    setLocalError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestCity(latitude, longitude);
        setGpsLocation({
          city: nearest.name,
          country: nearest.country,
          lat: coarsenCoord(latitude),
          lng: coarsenCoord(longitude),
          source: 'gps',
        });
        onGpsLocated?.(nearest.name, nearest.utcOffset);
        setLocating(false);
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocalError('Location permission denied. Using network location.');
        } else {
          setLocalError('Could not lock GPS coordinates. Using network location.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 }
    );
  };

  const displayedError = localError ?? error;

  const handleClaimSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = handleInput.trim().replace(/^@+/, '');
    if (cleaned.length < MIN_USERNAME_LENGTH) {
      setLocalError(`Username must be at least ${MIN_USERNAME_LENGTH} characters.`);
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cleaned)) {
      setLocalError('Use letters, numbers, underscores, or hyphens only.');
      return;
    }
    setLocalError(null);
    onClearError();
    // Unchanged handle: nothing to claim, and `username` won't change to close the form for us
    if (cleaned === username) {
      setEditingHandle(false);
      setHandleInput('');
      return;
    }
    onClaimUsername(cleaned);
  };

  const handlePulseSubmit = (e: FormEvent) => {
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
      city: activeLocation.city,
      country: activeLocation.country,
      lat: activeLocation.lat,
      lng: activeLocation.lng,
      ...(activeLocation.source === 'gps'
        ? { gps: { lat: activeLocation.lat, lng: activeLocation.lng } }
        : {}),
      message: trimmed,
    });
    if (ok) {
      lastSubmittedRef.current = { text: trimmed, at: Date.now() };
      setMessage('');
    }
  };

  const sourceTag =
    activeLocation.source === 'gps'
      ? 'GPS'
      : activeLocation.source === 'ip'
        ? 'IP'
        : 'LOCAL';

  // State 1: Same device opened a newer tab -> pause this tab cleanly
  if (status === 'DISPLACED') {
    return (
      <div
        style={{
          position: 'relative',
          width: 'min(640px, 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          pointerEvents: 'auto',
        }}
      >
        <div
          className="zz-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            height: '42px',
            padding: '0 8px 0 14px',
          }}
        >
          <span
            className="zz-tabular"
            style={{
              fontSize: '11px',
              letterSpacing: '0.08em',
              color: 'var(--zz-ink-2)',
              textTransform: 'uppercase',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            SESSION ACTIVE IN ANOTHER TAB
          </span>
          <button
            type="button"
            className="zz-btn zz-btn-inverted"
            onClick={onReclaimSession}
            style={{ flexShrink: 0 }}
          >
            USE HERE
          </button>
        </div>
      </div>
    );
  }

  const showClaimForm = !username || editingHandle;

  return (
    <div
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

      {showClaimForm ? (
        <form
          onSubmit={handleClaimSubmit}
          className="zz-panel"
          style={{
            display: 'flex',
            alignItems: 'stretch',
            height: '42px',
            width: '100%',
          }}
        >
          <div
            title={`${sourceTag} · ${activeLocation.city}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0 10px',
              borderRight: '1px solid var(--zz-border)',
              color: 'var(--zz-ink-2)',
              fontFamily: 'var(--zz-font-mono)',
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: '9px', color: 'var(--zz-ink-3)' }}>{sourceTag}</span>
            <span>{activeLocation.city}</span>
          </div>

          <div
            className="zz-tabular"
            style={{
              display: 'flex',
              alignItems: 'center',
              paddingLeft: '12px',
              fontSize: '13px',
              color: 'var(--zz-ink-3)',
              flexShrink: 0,
            }}
          >
            @
          </div>

          <input
            id="zz-username"
            name="username"
            type="text"
            value={handleInput}
            maxLength={MAX_USERNAME_LENGTH}
            onChange={(e) => {
              setHandleInput(e.target.value);
              if (localError) setLocalError(null);
              if (error) onClearError();
            }}
            placeholder={isCompact ? 'username' : 'Choose a username to broadcast...'}
            aria-label="Choose a username"
            autoComplete="off"
            spellCheck={false}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              padding: '0 10px 0 4px',
              color: 'var(--zz-ink-1)',
              fontFamily: 'var(--zz-font-mono)',
              fontSize: '12px',
              outline: 'none',
            }}
          />

          {username && editingHandle && (
            <button
              type="button"
              onClick={() => {
                onReleaseUsername();
                setEditingHandle(false);
                setHandleInput('');
              }}
              style={{
                border: 'none',
                borderLeft: '1px solid var(--zz-border)',
                background: 'transparent',
                color: 'var(--zz-ink-3)',
                fontFamily: 'var(--zz-font-mono)',
                fontSize: '10px',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                padding: '0 10px',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              RELEASE
            </button>
          )}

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
            <span>CLAIM</span>
            <CornerBottomLeftIcon width={12} height={12} />
          </button>
        </form>
      ) : (
        <form
          onSubmit={handlePulseSubmit}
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
            onClick={() => {
              setHandleInput(username);
              setEditingHandle(true);
              setLocalError(null);
            }}
            title={`@${username} (${sourceTag} · ${activeLocation.city}) — click to switch or release handle`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0 10px',
              border: 'none',
              borderRight: '1px solid var(--zz-border)',
              background: 'transparent',
              color: 'var(--zz-ink-1)',
              fontFamily: 'var(--zz-font-mono)',
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <span>@{username}</span>
            {!isCompact && (
              <span
                style={{
                  fontSize: '9px',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--zz-ink-3)',
                }}
              >
                · {activeLocation.city}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleRequestGps}
            disabled={locating}
            aria-label="Use approximate GPS location"
            title={
              activeLocation.source === 'gps'
                ? `GPS locked, approximate (${activeLocation.lat.toFixed(1)}, ${activeLocation.lng.toFixed(1)})`
                : 'Use GPS location (shared at city level only)'
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 9px',
              border: 'none',
              borderRight: '1px solid var(--zz-border)',
              background:
                activeLocation.source === 'gps' ? 'var(--zz-surface-elevated)' : 'transparent',
              color: activeLocation.source === 'gps' ? 'var(--zz-ink-1)' : 'var(--zz-ink-3)',
              cursor: locating ? 'wait' : 'pointer',
              flexShrink: 0,
            }}
          >
            <TargetIcon width={13} height={13} />
          </button>

          <input
            id="zz-message"
            name="message"
            type="text"
            value={message}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(e) => {
              setMessage(e.target.value);
              if (localError) setLocalError(null);
              if (error) onClearError();
            }}
            placeholder={
              isCompact
                ? `Transmit for ${TARGET_YEAR}...`
                : `Drop a transmission for ${TARGET_YEAR}...`
            }
            aria-label={`Broadcast message for ${TARGET_YEAR}`}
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
      )}
    </div>
  );
}
