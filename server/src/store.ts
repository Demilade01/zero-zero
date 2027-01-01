import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { TARGET_YEAR, coarsenCoord, type Pulse } from '../../shared/types.js';

const MAX_PULSES = 100;

function seedPulses(): Pulse[] {
  const now = Date.now();
  const seeds: Array<Omit<Pulse, 'id' | 'timestamp'> & { offsetSec: number }> = [
    {
      city: 'Kiritimati',
      country: 'Kiribati',
      lat: 1.8721,
      lng: -157.4278,
      message: `First light of ${TARGET_YEAR} from the Line Islands. Clear horizon tonight.`,
      offsetSec: 18,
    },
    {
      city: 'Auckland',
      country: 'New Zealand',
      lat: -36.8509,
      lng: 174.7645,
      message: 'Checking in from the harbor before the countdown hits zero.',
      offsetSec: 46,
    },
    {
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6762,
      lng: 139.6503,
      message: `Quiet winter air in Shibuya. Wishing everyone a steady ${TARGET_YEAR}.`,
      offsetSec: 94,
    },
    {
      city: 'Seoul',
      country: 'South Korea',
      lat: 37.5665,
      lng: 126.978,
      message: 'Watching the meridian cross the Pacific from Seoul.',
      offsetSec: 138,
    },
    {
      city: 'Singapore',
      country: 'Singapore',
      lat: 1.3521,
      lng: 103.8198,
      message: 'Warm night at the bay. Ready for a fresh ledger.',
      offsetSec: 185,
    },
    {
      city: 'Dubai',
      country: 'UAE',
      lat: 25.2048,
      lng: 55.2708,
      message: `Clear skies over the gulf. Sending calm energy to ${TARGET_YEAR}.`,
      offsetSec: 230,
    },
    {
      city: 'Lagos',
      country: 'Nigeria',
      lat: 6.5244,
      lng: 3.3792,
      message: 'UTC+1 checking in early. Here is to building things that last.',
      offsetSec: 274,
    },
    {
      city: 'London',
      country: 'United Kingdom',
      lat: 51.5072,
      lng: -0.1276,
      message: 'Holding GMT steady. Happy New Year to the east.',
      offsetSec: 320,
    },
    {
      city: 'São Paulo',
      country: 'Brazil',
      lat: -23.5505,
      lng: -46.6333,
      message: 'Summer evening here, waiting for midnight to cross the Atlantic.',
      offsetSec: 382,
    },
    {
      city: 'New York',
      country: 'United States',
      lat: 40.7128,
      lng: -74.006,
      message: 'Cold afternoon on the east coast. Watching the wave head west.',
      offsetSec: 440,
    },
  ];

  return seeds
    .map((s) => ({
      id: crypto.randomUUID(),
      city: s.city,
      country: s.country,
      lat: s.lat,
      lng: s.lng,
      message: s.message,
      timestamp: now - s.offsetSec * 1000,
    }))
    .sort((a, b) => a.timestamp - b.timestamp);
}

function isValidPulseRecord(value: unknown): value is Pulse {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.city === 'string' &&
    typeof p.country === 'string' &&
    typeof p.lat === 'number' &&
    Number.isFinite(p.lat) &&
    typeof p.lng === 'number' &&
    Number.isFinite(p.lng) &&
    typeof p.message === 'string' &&
    typeof p.timestamp === 'number' &&
    Number.isFinite(p.timestamp) &&
    (p.username === undefined || typeof p.username === 'string')
  );
}

/** GPS pulses are public and persisted, so only keep a city-level position. */
function withCoarseGps(pulse: Pulse): Pulse {
  if (pulse.locationSource !== 'gps') return pulse;
  return { ...pulse, lat: coarsenCoord(pulse.lat), lng: coarsenCoord(pulse.lng) };
}

export interface PulseStoreOptions {
  seed?: boolean;
}

export class PulseStore {
  private buffer: Pulse[];
  private readonly persistPath?: string;
  private saveTimer: NodeJS.Timeout | null = null;
  private dirty = false;

  constructor(persistPath?: string, options: PulseStoreOptions = {}) {
    const { seed = true } = options;
    this.persistPath = persistPath;
    const loaded = persistPath ? this.loadFromDisk(persistPath) : null;
    if (loaded && loaded.length > 0) {
      this.buffer = loaded.slice(-MAX_PULSES).map(withCoarseGps);
      // Rewrite the file so exact positions saved by older versions don't stay on disk
      this.dirty = true;
      this.flush();
    } else if (seed) {
      this.buffer = seedPulses();
      if (this.persistPath) {
        this.dirty = true;
        this.flush();
      }
    } else {
      this.buffer = [];
    }
  }

  private loadFromDisk(filePath: string): Pulse[] | null {
    try {
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return null;
      const valid = parsed.filter(isValidPulseRecord);
      return valid.length > 0 ? valid.sort((a, b) => a.timestamp - b.timestamp) : null;
    } catch {
      return null;
    }
  }

  private scheduleSave(): void {
    if (!this.persistPath) return;
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 250);
    this.saveTimer.unref();
  }

  /** Atomically persist buffer to disk (write tmp -> rename). */
  public flush(): void {
    if (!this.persistPath || !this.dirty) return;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    try {
      const dir = path.dirname(this.persistPath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.persistPath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.buffer), 'utf8');
      fs.renameSync(tmpPath, this.persistPath);
      this.dirty = false;
    } catch (err) {
      console.error('[00:00 store] failed to persist pulses:', (err as Error).message);
    }
  }

  public add(pulse: Omit<Pulse, 'id' | 'timestamp'> & { timestamp?: number }): Pulse {
    const record: Pulse = withCoarseGps({
      id: crypto.randomUUID(),
      ...(pulse.username ? { username: pulse.username } : {}),
      city: pulse.city,
      country: pulse.country,
      lat: pulse.lat,
      lng: pulse.lng,
      message: pulse.message,
      timestamp: pulse.timestamp ?? Date.now(),
      ...(pulse.isSimulated ? { isSimulated: true } : {}),
      ...(pulse.locationSource ? { locationSource: pulse.locationSource } : {}),
    });

    this.buffer.push(record);
    if (this.buffer.length > MAX_PULSES) {
      this.buffer.splice(0, this.buffer.length - MAX_PULSES);
    }
    this.scheduleSave();
    return record;
  }

  public getAll(): Pulse[] {
    return [...this.buffer];
  }

  public count(): number {
    return this.buffer.length;
  }
}
