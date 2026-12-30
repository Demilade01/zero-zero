import type { ConnectionStatus, Pulse, SubmitPulsePayload } from '@shared/types';
import type { NextZoneInfo, SimSpeed } from '../hooks/useMidnightClock';
import { CountdownPanel } from './CountdownPanel';
import { TelemetryBar } from './TelemetryBar';
import { PulseFeed } from './PulseFeed';
import { BroadcastBar } from './BroadcastBar';

interface HudOverlayProps {
  nextZone: NextZoneInfo;
  lockToWave: boolean;
  onToggleLock: () => void;
  progressPercent: number;
  zonesCompleted: number;
  totalZones: number;
  onlineCount: number;
  status: ConnectionStatus;
  simEnabled: boolean;
  simPlaying: boolean;
  simSpeed: SimSpeed;
  simUtcMs: number;
  onToggleSim: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: SimSpeed) => void;
  onScrub: (value: number) => void;
  onTriggerDemoPulse: () => void;
  pulses: Pulse[];
  onSelectPulse: (pulse: Pulse) => void;
  error: string | null;
  onClearError: () => void;
  onSendPulse: (payload: SubmitPulsePayload) => boolean;
}

export function HudOverlay(props: HudOverlayProps) {
  return (
    <div className="zz-hud">
      <div className="zz-hud-top">
        <CountdownPanel
          nextZone={props.nextZone}
          lockToWave={props.lockToWave}
          onToggleLock={props.onToggleLock}
        />

        <TelemetryBar
          progressPercent={props.progressPercent}
          zonesCompleted={props.zonesCompleted}
          totalZones={props.totalZones}
          onlineCount={props.onlineCount}
          status={props.status}
          simEnabled={props.simEnabled}
          simPlaying={props.simPlaying}
          simSpeed={props.simSpeed}
          simUtcMs={props.simUtcMs}
          onToggleSim={props.onToggleSim}
          onTogglePlay={props.onTogglePlay}
          onChangeSpeed={props.onChangeSpeed}
          onScrub={props.onScrub}
          onTriggerDemoPulse={props.onTriggerDemoPulse}
        />
      </div>

      <div className="zz-hud-bottom">
        <PulseFeed pulses={props.pulses} onSelectPulse={props.onSelectPulse} />

        <div
          style={{
            flex: 1,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <BroadcastBar
            status={props.status}
            error={props.error}
            onClearError={props.onClearError}
            onSend={props.onSendPulse}
          />
        </div>

        {/* Spacer balancing PulseFeed on wide viewports so BroadcastBar centers cleanly */}
        <div
          aria-hidden="true"
          style={{
            width: '300px',
            display: 'block',
            flexShrink: 0,
          }}
          className="zz-desktop-spacer"
        />
      </div>
    </div>
  );
}
