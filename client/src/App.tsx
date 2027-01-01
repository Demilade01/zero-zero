import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TARGET_NEW_YEAR_UTC, TARGET_YEAR, type Pulse } from '@shared/types';
import type { GlobeCanvasHandle, GlobeTheme } from './components/GlobeCanvas';
import { HudOverlay } from './components/HudOverlay';
import {
  CITIES,
  detectUserCity,
  findNearestCity,
  getCitiesForOffset,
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
  const [showGestureHint, setShowGestureHint] = useState(true);
  const [gpsLocationOverride, setGpsLocationOverride] = useState<
    (UserLocationHint & { lat: number; lng: number }) | null
  >(null);
  const prevLocalCrossedRef = useRef<boolean | null>(null);

  const socket = usePulseSocket();

  const userLocation = useMemo<UserLocationHint & { lat: number; lng: number }>(() => {
    if (gpsLocationOverride) return gpsLocationOverride;

    const detected = socket.detectedLocation;
    if (detected) {
      // 1. Exact IANA timezone offset from server geoip (e.g. 'Africa/Lagos' -> +1)
      if (detected.timeZone) {
        const tzOffset = getUtcOffsetForTimeZone(detected.timeZone, new Date(TARGET_NEW_YEAR_UTC));
        if (tzOffset !== null) {
          return {
            city: detected.city,
            offsetHours: tzOffset,
            lat: detected.lat,
            lng: detected.lng,
          };
        }
      }
      // 2. Fallback to matching city or nearest catalog city's real UTC offset
      const exactCity = CITIES.find(
        (c) => c.name.toLowerCase() === detected.city.toLowerCase()
      );
      const nearest = exactCity ?? findNearestCity(detected.lat, detected.lng);
      return {
        city: detected.city,
        offsetHours: nearest.utcOffset,
        lat: detected.lat,
        lng: detected.lng,
      };
    }

    // 3. Local dev fallback (loopback IP): browser OS timezone + matching city
    const fallback = detectUserCity();
    const offsetHours = -new Date(TARGET_YEAR, 0, 1, 0, 0, 0).getTimezoneOffset() / 60;
    return {
      city: fallback.name,
      offsetHours,
      lat: fallback.lat,
      lng: fallback.lng,
    };
  }, [gpsLocationOverride, socket.detectedLocation]);

  const clock = useMidnightClock(socket.serverTimeOffset, userLocation);

  // Launch a 5-salvo grand firework finale right over the visitor's own city when their local 00:00 hits
  useEffect(() => {
    const prev = prevLocalCrossedRef.current;
    prevLocalCrossedRef.current = clock.localZone.hasCrossed;
    if (prev === false && clock.localZone.hasCrossed) {
      globeRef.current?.launchFireworks(
        [{ lat: userLocation.lat, lng: userLocation.lng }],
        5
      );
      if (soundEnabled) {
        chronometerAudio.playMidnightChime();
      }
    }
  }, [clock.localZone.hasCrossed, userLocation.lat, userLocation.lng, soundEnabled]);

  const handleTriggerFireworks = useCallback(() => {
    const offset = Math.max(-12, Math.min(14, Math.round(clock.activeOffset)));
    const targets = getCitiesForOffset(offset, 3).map((c) => ({ lat: c.lat, lng: c.lng }));
    globeRef.current?.launchFireworks(
      targets.length > 0 ? targets : [{ lat: userLocation.lat, lng: userLocation.lng }],
      3
    );
    if (soundEnabled) {
      chronometerAudio.playMidnightChime();
    }
  }, [clock.activeOffset, userLocation.lat, userLocation.lng, soundEnabled]);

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
    setShowGestureHint(false);
  }, []);

  const handleZoomIn = useCallback(() => {
    setShowGestureHint(false);
    globeRef.current?.zoomBy(0.75);
  }, []);

  const handleZoomOut = useCallback(() => {
    setShowGestureHint(false);
    globeRef.current?.zoomBy(1.32);
  }, []);

  const handleFlyToMe = useCallback(() => {
    setLockToWave(false);
    setShowGestureHint(false);
    globeRef.current?.flyTo(userLocation.lat, userLocation.lng);
  }, [userLocation.lat, userLocation.lng]);

  const handleSelectPulse = useCallback((pulse: Pulse) => {
    setLockToWave(false);
    setShowGestureHint(false);
    globeRef.current?.flyTo(pulse.lat, pulse.lng, 1.6);
  }, []);

  return (
    <main style={{ width: '100vw', height: '100dvh', position: 'relative', overflow: 'hidden' }}>
      <Suspense fallback={<GlobeFallback />}>
        <GlobeCanvas
          ref={globeRef}
          quantizedOffset={clock.quantizedOffset}
          midnightLng={clock.midnightLng}
          crossing={clock.crossing}
          globeTheme={globeTheme}
          soundEnabled={soundEnabled}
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
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFlyToMe={handleFlyToMe}
        showGestureHint={showGestureHint}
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
        onTriggerFireworks={handleTriggerFireworks}
        pulses={socket.pulses}
        onSelectPulse={handleSelectPulse}
        detectedLocation={socket.detectedLocation}
        username={socket.username}
        error={socket.lastError}
        onClearError={socket.clearError}
        onClaimUsername={socket.claimUsername}
        onReleaseUsername={socket.releaseUsername}
        onReclaimSession={socket.reclaimSession}
        onGpsLocated={(city, offsetHours) => {
          const matched = CITIES.find((c) => c.name === city) ?? detectUserCity();
          setGpsLocationOverride({
            city,
            offsetHours,
            lat: matched.lat,
            lng: matched.lng,
          });
        }}
        onSendPulse={socket.sendPulse}
      />
    </main>
  );
}

export default App;
