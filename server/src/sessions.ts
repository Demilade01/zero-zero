import { HANDLE_IDLE_GRACE_MS } from '../../shared/types.js';

interface HandleReservation {
  displayName: string;
  deviceId: string;
  disconnectedAt: number | null;
}

export type ClaimResult =
  | { ok: true; username: string }
  | { ok: false; code: 'USERNAME_TAKEN'; message: string };

/**
 * Manages two invariants:
 * 1. Single active socket per deviceId (same device opening a 2nd tab displaces the old tab).
 * 2. Case-insensitive single-device username reservation with a 30-minute idle grace window.
 */
export class SessionRegistry<TSocket> {
  private readonly activeSockets = new Map<string, TSocket>();
  private readonly byHandle = new Map<string, HandleReservation>();
  private readonly handleByDevice = new Map<string, string>(); // deviceId -> lowercase handle key
  private readonly graceMs: number;
  private readonly pruneTimer: NodeJS.Timeout;

  constructor(graceMs: number = HANDLE_IDLE_GRACE_MS) {
    this.graceMs = graceMs;
    this.pruneTimer = setInterval(() => this.pruneExpired(), 5 * 60_000);
    this.pruneTimer.unref();
  }

  private isExpired(res: HandleReservation, now: number): boolean {
    return res.disconnectedAt !== null && now - res.disconnectedAt >= this.graceMs;
  }

  private removeReservation(key: string): void {
    const existing = this.byHandle.get(key);
    if (!existing) return;
    this.byHandle.delete(key);
    if (this.handleByDevice.get(existing.deviceId) === key) {
      this.handleByDevice.delete(existing.deviceId);
    }
  }

  /**
   * Register a newly connected socket for `deviceId`.
   * Returns any previously active socket for that same `deviceId` so the caller can displace it,
   * plus any auto-restored username still reserved for `deviceId`.
   */
  public registerConnection(
    deviceId: string,
    socket: TSocket,
    now: number = Date.now()
  ): { displacedSocket: TSocket | null; restoredUsername: string | null } {
    const displacedSocket = this.activeSockets.get(deviceId) ?? null;
    this.activeSockets.set(deviceId, socket);

    const restoredUsername = this.getUsername(deviceId, now);
    if (restoredUsername) {
      const key = restoredUsername.toLowerCase();
      const res = this.byHandle.get(key);
      if (res) {
        res.disconnectedAt = null;
      }
    }

    return { displacedSocket, restoredUsername };
  }

  /** Mark a socket closed. Only starts the idle grace timer if it is still the active socket for that device. */
  public unregisterConnection(
    deviceId: string,
    socket: TSocket,
    now: number = Date.now()
  ): boolean {
    if (this.activeSockets.get(deviceId) !== socket) {
      return false;
    }
    this.activeSockets.delete(deviceId);

    const key = this.handleByDevice.get(deviceId);
    if (key) {
      const res = this.byHandle.get(key);
      if (res && res.deviceId === deviceId) {
        res.disconnectedAt = now;
      }
    }
    return true;
  }

  /** Look up the currently valid username owned by `deviceId`, pruning if expired. */
  public getUsername(deviceId: string, now: number = Date.now()): string | null {
    const key = this.handleByDevice.get(deviceId);
    if (!key) return null;
    const res = this.byHandle.get(key);
    if (!res || res.deviceId !== deviceId) {
      this.handleByDevice.delete(deviceId);
      return null;
    }
    if (this.isExpired(res, now)) {
      this.removeReservation(key);
      return null;
    }
    return res.displayName;
  }

  /** Claim a handle for `deviceId`, blocking if another device holds an active or in-grace reservation. */
  public claim(deviceId: string, displayName: string, now: number = Date.now()): ClaimResult {
    const key = displayName.toLowerCase();
    const existing = this.byHandle.get(key);

    if (existing) {
      if (this.isExpired(existing, now)) {
        this.removeReservation(key);
      } else if (existing.deviceId !== deviceId) {
        return {
          ok: false,
          code: 'USERNAME_TAKEN',
          message: `@${existing.displayName} is active on another device.`,
        };
      }
    }

    // Release any previous different handle owned by this device
    const prevKey = this.handleByDevice.get(deviceId);
    if (prevKey && prevKey !== key) {
      this.removeReservation(prevKey);
    }

    const isConnected = this.activeSockets.has(deviceId);
    this.byHandle.set(key, {
      displayName,
      deviceId,
      disconnectedAt: isConnected ? null : now,
    });
    this.handleByDevice.set(deviceId, key);

    return { ok: true, username: displayName };
  }

  /** Release any handle currently held by `deviceId`. */
  public release(deviceId: string): void {
    const prevKey = this.handleByDevice.get(deviceId);
    if (prevKey) {
      this.removeReservation(prevKey);
    }
  }

  public activeCount(): number {
    return this.activeSockets.size;
  }

  public pruneExpired(now: number = Date.now()): void {
    for (const [key, res] of this.byHandle.entries()) {
      if (this.isExpired(res, now)) {
        this.removeReservation(key);
      }
    }
  }

  public dispose(): void {
    clearInterval(this.pruneTimer);
  }
}
