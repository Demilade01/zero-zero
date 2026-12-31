import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { Pulse } from '@shared/types';
import type { GlobeCanvasHandle } from './components/GlobeCanvas';
import { HudOverlay } from './components/HudOverlay';
import { useMidnightClock } from './hooks/useMidnightClock';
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

export function App() {
  const globeRef = useRef<GlobeCanvasHandle | null>(null);
  const [lockToWave, setLockToWave] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [satelliteMode, setSatelliteMode] = useState(false);

  const socket = usePulseSocket();
  const clock = useMidnightClock(socket.serverTimeOffset);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        chronometerAudio.unlock();
        chronometerAudio.playTick();
      }
      return next;
    });
  }, []);

  // Optional audio chime when any timezone crosses 00:00:00
  useEffect(() => {
    if (!soundEnabled || !clock.crossing) return;
    chronometerAudio.playMidnightChime();
  }, [soundEnabled, clock.crossing]);

  // Optional escapement tick during final 10 seconds before a zone hits 00:00:00 (real-time or 1x sim)
  const finalSecondKey =
    clock.isFinalTenSeconds && (!clock.simEnabled || clock.simSpeed === 1)
      ? Math.ceil(clock.nextZone.msRemaining / 1000)
      : null;

  useEffect(() => {
    if (!soundEnabled || finalSecondKey === null) return;
    chronometerAudio.playTick();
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
          satelliteMode={satelliteMode}
          pulses={socket.pulses}
          latestIncoming={socket.latestIncoming}
          lockToWave={lockToWave}
          onUserInteract={handleUserInteract}
        />
      </Suspense>

      <HudOverlay
        nextZone={clock.nextZone}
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
        satelliteMode={satelliteMode}
        onToggleSatellite={() => setSatelliteMode((v) => !v)}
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
        error={socket.lastError}
        onClearError={socket.clearError}
        onSendPulse={socket.sendPulse}
      />
    </main>
  );
}

export default App;
