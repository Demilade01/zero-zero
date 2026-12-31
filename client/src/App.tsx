import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TARGET_NEW_YEAR_UTC, type Pulse } from '@shared/types';
import type { GlobeCanvasHandle, GlobeTheme } from './components/GlobeCanvas';
import { HudOverlay } from './components/HudOverlay';
import {
  CITIES,
  detectUserCity,
  findNearestCity,
  getUtcOffsetForTimeZone,
} from './data/cities';
import { useMidnightClock, type UserLocationHint } from './hooks/useMidnightClock';
import { usePulseSocket } from './hooks/usePulseSocket';
import { chronometerAudio } from './lib/audio';

const GlobeCanvas = lazy(() =>
  import('./components/GlobeCanvas').then((m) => ({ default: m.GlobeCanvas }))
);

function GlobeFallback() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--zz-void)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span
        className="zz-tabular"
        style={{
          fontSize: '11px',
          letterSpacing: '0.16em',
          color: 'var(--zz-ink-3)',
          textTransform: 'uppercase',
        }}
      >
        00:00 // CALIBRATING GLOBE
      </span>
    </div>
  );
}

function readInitialTheme(): GlobeTheme {
  try {
    const saved = window.localStorage.getItem('zz-theme');
    if (saved === 'mono' || saved === 'sat-day' || saved === 'sat-night') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'mono';
}

export function App() {
  const globeRef = useRef<GlobeCanvasHandle | null>(null);
  const [lockToWave, setLockToWave] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [globeTheme, setGlobeTheme] = useState<GlobeTheme>(readInitialTheme);
  const [gpsLocationOverride, setGpsLocationOverride] = useState<UserLocationHint | null>(null);

  const socket = usePulseSocket();

  const userLocation = useMemo<UserLocationHint>(() => {
    if (gpsLocationOverride) return gpsLocationOverride;

    const detected = socket.detectedLocation;
    if (detected) {
      // 1. Exact IANA timezone offset from server geoip (e.g. 'Africa/Lagos' -> +1)
      if (detected.timeZone) {
        const tzOffset = getUtcOffsetForTimeZone(detected.timeZone, new Date(TARGET_NEW_YEAR_UTC));
        if (tzOffset !== null) {
          return { city: detected.city, offsetHours: tzOffset };
        }
      }
      // 2. Fallback to matching city or nearest catalog city's real UTC offset
      const exactCity = CITIES.find(
        (c) => c.name.toLowerCase() === detected.city.toLowerCase()
      );
      const nearest = exactCity ?? findNearestCity(detected.lat, detected.lng);
      return { city: detected.city, offsetHours: nearest.utcOffset };
    }

    // 3. Local dev fallback (loopback IP): browser OS timezone + matching city
    const fallback = detectUserCity();
    const offsetHours = -new Date(2027, 0, 1, 0, 0, 0).getTimezoneOffset() / 60;
    return {
      city: fallback.name,
      offsetHours,
    };
  }, [gpsLocationOverride, socket.detectedLocation]);

  const clock = useMidnightClock(socket.serverTimeOffset, userLocation);

  // Sync active theme to <html data-theme="..."> and localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = globeTheme;
    try {
      window.localStorage.setItem('zz-theme', globeTheme);
    } catch {
      // ignore storage errors
    }
  }, [globeTheme]);

  // Stop ambient drone cleanly on unmount
  useEffect(() => {
    return () => chronometerAudio.stopAmbient();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        chronometerAudio.unlock();
        chronometerAudio.startAmbient();
        chronometerAudio.playTick();
      } else {
        chronometerAudio.stopAmbient();
      }
      return next;
    });
  }, []);

  // Optional audio chime when any timezone crosses 00:00:00
  useEffect(() => {
    if (!soundEnabled || !clock.crossing) return;
    chronometerAudio.playMidnightChime();
  }, [soundEnabled, clock.crossing]);

  // Optional escapement tick & ambient swell during final 10 seconds
  const finalSecondKey =
    clock.isFinalTenSeconds && (!clock.simEnabled || clock.simSpeed === 1)
      ? Math.ceil(clock.nextZone.msRemaining / 1000)
      : null;

  useEffect(() => {
    if (!soundEnabled) return;
    chronometerAudio.setCountdownTension(finalSecondKey !== null);
    if (finalSecondKey !== null) {
      chronometerAudio.playTick();
    }
  }, [soundEnabled, finalSecondKey]);

  const handleUserInteract = useCallback(() => {
    setLockToWave(false);
  }, []);

  const handleSelectPulse = useCallback((pulse: Pulse) => {
    setLockToWave(false);
    globeRef.current?.flyTo(pulse.lat, pulse.lng, 1.6);
  }, []);

  return (
    <main style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <Suspense fallback={<GlobeFallback />}>
        <GlobeCanvas
          ref={globeRef}
          quantizedOffset={clock.quantizedOffset}
          midnightLng={clock.midnightLng}
          crossing={clock.crossing}
          globeTheme={globeTheme}
          pulses={socket.pulses}
          latestIncoming={socket.latestIncoming}
          lockToWave={lockToWave}
          onUserInteract={handleUserInteract}
        />
      </Suspense>

      <HudOverlay
        nextZone={clock.nextZone}
        localZone={clock.localZone}
        crossing={clock.crossing}
        lockToWave={lockToWave}
        onToggleLock={() => setLockToWave((v) => !v)}
        progressPercent={clock.progressPercent}
        zonesCompleted={clock.zonesCompleted}
        totalZones={clock.totalZones}
        onlineCount={socket.onlineCount}
        status={socket.status}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        globeTheme={globeTheme}
        onChangeTheme={setGlobeTheme}
        simEnabled={clock.simEnabled}
        simPlaying={clock.simPlaying}
        simSpeed={clock.simSpeed}
        simUtcMs={clock.simUtcMs}
        onToggleSim={clock.toggleSimulation}
        onTogglePlay={() => clock.setSimPlaying((v) => !v)}
        onChangeSpeed={clock.setSimSpeed}
        onScrub={clock.scrubSimUtc}
        onTriggerDemoPulse={() =>
          socket.triggerDemoPulse(clock.simEnabled ? clock.midnightLng : undefined)
        }
        pulses={socket.pulses}
        onSelectPulse={handleSelectPulse}
        detectedLocation={socket.detectedLocation}
        username={socket.username}
        error={socket.lastError}
        onClearError={socket.clearError}
        onClaimUsername={socket.claimUsername}
        onReleaseUsername={socket.releaseUsername}
        onReclaimSession={socket.reclaimSession}
        onGpsLocated={(city, offsetHours) => setGpsLocationOverride({ city, offsetHours })}
        onSendPulse={socket.sendPulse}
      />
    </main>
  );
}

export default App;
