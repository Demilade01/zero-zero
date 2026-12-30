import { useCallback, useRef, useState } from 'react';
import type { Pulse } from '@shared/types';
import { GlobeCanvas, type GlobeCanvasHandle } from './components/GlobeCanvas';
import { HudOverlay } from './components/HudOverlay';
import { useMidnightClock } from './hooks/useMidnightClock';
import { usePulseSocket } from './hooks/usePulseSocket';

export function App() {
  const globeRef = useRef<GlobeCanvasHandle | null>(null);
  const [lockToWave, setLockToWave] = useState(true);

  const socket = usePulseSocket();
  const clock = useMidnightClock(socket.serverTimeOffset);

  const handleUserInteract = useCallback(() => {
    setLockToWave(false);
  }, []);

  const handleSelectPulse = useCallback((pulse: Pulse) => {
    setLockToWave(false);
    globeRef.current?.flyTo(pulse.lat, pulse.lng, 1.6);
  }, []);

  return (
    <main style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <GlobeCanvas
        ref={globeRef}
        quantizedOffset={clock.quantizedOffset}
        midnightLng={clock.midnightLng}
        pulses={socket.pulses}
        latestIncoming={socket.latestIncoming}
        lockToWave={lockToWave}
        onUserInteract={handleUserInteract}
      />

      <HudOverlay
        nextZone={clock.nextZone}
        lockToWave={lockToWave}
        onToggleLock={() => setLockToWave((v) => !v)}
        progressPercent={clock.progressPercent}
        zonesCompleted={clock.zonesCompleted}
        totalZones={clock.totalZones}
        onlineCount={socket.onlineCount}
        status={socket.status}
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
        error={socket.lastError}
        onClearError={socket.clearError}
        onSendPulse={socket.sendPulse}
      />
    </main>
  );
}

export default App;
