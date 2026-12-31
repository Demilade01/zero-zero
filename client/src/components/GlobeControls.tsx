import { Crosshair2Icon, MinusIcon, PlusIcon, SewingPinIcon } from '@radix-ui/react-icons';

interface GlobeControlsProps {
  lockToWave: boolean;
  userCity: string;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleLock: () => void;
  onFlyToMe: () => void;
}

export function GlobeControls({
  lockToWave,
  userCity,
  onZoomIn,
  onZoomOut,
  onToggleLock,
  onFlyToMe,
}: GlobeControlsProps) {
  return (
    <div className="zz-panel zz-camera-rail" role="group" aria-label="Globe navigation controls">
      <button
        type="button"
        className="zz-rail-btn"
        onClick={onZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <PlusIcon width={14} height={14} />
      </button>

      <button
        type="button"
        className="zz-rail-btn"
        onClick={onZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <MinusIcon width={14} height={14} />
      </button>

      <button
        type="button"
        className={`zz-rail-btn ${lockToWave ? 'zz-rail-btn-active' : ''}`}
        onClick={onToggleLock}
        aria-pressed={lockToWave}
        aria-label={lockToWave ? 'Unlock from midnight wave' : 'Lock camera to midnight wave'}
        title={lockToWave ? 'Locked to 00:00 wave' : 'Recenter & lock to 00:00 wave'}
      >
        <Crosshair2Icon width={14} height={14} />
      </button>

      <button
        type="button"
        className="zz-rail-btn"
        onClick={onFlyToMe}
        aria-label={`Fly to ${userCity}`}
        title={`Fly to ${userCity}`}
      >
        <SewingPinIcon width={14} height={14} />
      </button>
    </div>
  );
}
