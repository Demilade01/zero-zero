import type { ConnectionStatus, DetectedLocation, Pulse, SubmitPulsePayload } from '@shared/types';
import type { LocalZoneInfo, MidnightCrossing, NextZoneInfo, SimSpeed } from '../hooks/useMidnightClock';
import type { GlobeTheme } from './GlobeCanvas';
import { CountdownPanel } from './CountdownPanel';
import { TelemetryBar } from './TelemetryBar';
import { PulseFeed } from './PulseFeed';
import { BroadcastBar } from './BroadcastBar';
import { MidnightBanner } from './MidnightBanner';

interface HudOverlayProps {
  nextZone: NextZoneInfo;
  localZone: LocalZoneInfo;
  crossing: MidnightCrossing | null;
  lockToWave: boolean;
  onToggleLock: () => void;
  progressPercent: number;
  zonesCompleted: number;
  totalZones: number;
  onlineCount: number;
  status: ConnectionStatus;
  soundEnabled: boolean;
  onToggleSound: () => void;
  globeTheme: GlobeTheme;
  onChangeTheme: (theme: GlobeTheme) => void;
  simEnabled: boolean;
  simPlaying: boolean;
  simSpeed: SimSpeed;
  simUtcMs: number;
  onToggleSim: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: SimSpeed) => void;
  onScrub: (value: number) => void;
  onTriggerDemoPulse: () => void;
  onTriggerFireworks: () => void;
  pulses: Pulse[];
  onSelectPulse: (pulse: Pulse) => void;
  detectedLocation: DetectedLocation | null;
  username: string | null;
  error: string | null;
  onClearError: () => void;
  onClaimUsername: (username: string) => boolean;
  onReleaseUsername: () => boolean;
  onReclaimSession: () => void;
  onGpsLocated?: (city: string, offsetHours: number) => void;
  onSendPulse: (payload: SubmitPulsePayload) => boolean;
}

export function HudOverlay(props: HudOverlayProps) {
  return (
    <div className="zz-hud">
      <MidnightBanner crossing={props.crossing} />

      <div className="zz-hud-top">
        <CountdownPanel
          nextZone={props.nextZone}
          localZone={props.localZone}
          lockToWave={props.lockToWave}
          onToggleLock={props.onToggleLock}
        />

        <TelemetryBar
          progressPercent={props.progressPercent}
          zonesCompleted={props.zonesCompleted}
          totalZones={props.totalZones}
          onlineCount={props.onlineCount}
          status={props.status}
          soundEnabled={props.soundEnabled}
          onToggleSound={props.onToggleSound}
          globeTheme={props.globeTheme}
          onChangeTheme={props.onChangeTheme}
          simEnabled={props.simEnabled}
          simPlaying={props.simPlaying}
          simSpeed={props.simSpeed}
          simUtcMs={props.simUtcMs}
          onToggleSim={props.onToggleSim}
          onTogglePlay={props.onTogglePlay}
          onChangeSpeed={props.onChangeSpeed}
          onScrub={props.onScrub}
          onTriggerDemoPulse={props.onTriggerDemoPulse}
          onTriggerFireworks={props.onTriggerFireworks}
        />
      </div>

      <div className="zz-hud-bottom">
        <PulseFeed pulses={props.pulses} onSelectPulse={props.onSelectPulse} />

        <div className="zz-broadcast-slot">
          <BroadcastBar
            status={props.status}
            detectedLocation={props.detectedLocation}
            username={props.username}
            error={props.error}
            onClearError={props.onClearError}
            onClaimUsername={props.onClaimUsername}
            onReleaseUsername={props.onReleaseUsername}
            onReclaimSession={props.onReclaimSession}
            onGpsLocated={props.onGpsLocated}
            onSend={props.onSendPulse}
          />
        </div>
      </div>
    </div>
  );
}
