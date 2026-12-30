import crypto from 'node:crypto';
import type { Pulse } from '../../shared/types.js';

const MAX_PULSES = 100;

function seedPulses(): Pulse[] {
  const now = Date.now();
  const seeds: Array<Omit<Pulse, 'id' | 'timestamp'> & { offsetSec: number }> = [
    {
      city: 'Kiritimati',
      country: 'Kiribati',
      lat: 1.8721,
      lng: -157.4278,
      message: 'First light of 2027 from the Line Islands. Clear horizon tonight.',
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
      message: 'Quiet winter air in Shibuya. Wishing everyone a steady 2027.',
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
      message: 'Clear skies over the gulf. Sending calm energy to 2027.',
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

export class PulseStore {
  private buffer: Pulse[];

  constructor() {
    this.buffer = seedPulses();
  }

  public add(pulse: Omit<Pulse, 'id' | 'timestamp'> & { timestamp?: number }): Pulse {
    const record: Pulse = {
      id: crypto.randomUUID(),
      city: pulse.city,
      country: pulse.country,
      lat: pulse.lat,
      lng: pulse.lng,
      message: pulse.message,
      timestamp: pulse.timestamp ?? Date.now(),
      ...(pulse.isSimulated ? { isSimulated: true } : {}),
    };

    this.buffer.push(record);
    if (this.buffer.length > MAX_PULSES) {
      this.buffer.splice(0, this.buffer.length - MAX_PULSES);
    }
    return record;
  }

  public getAll(): Pulse[] {
    return [...this.buffer];
  }

  public count(): number {
    return this.buffer.length;
  }
}
