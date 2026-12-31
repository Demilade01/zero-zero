export const TARGET_NEW_YEAR_UTC = Date.UTC(2027, 0, 1, 0, 0, 0);

/** UTC+14 hits 2027-01-01 00:00 local time at 2026-12-31 10:00 UTC. */
export const SIM_START_UTC = Date.UTC(2026, 11, 31, 10, 0, 0);

/** UTC-12 hits 2027-01-01 00:00 local time at 2027-01-01 12:00 UTC. */
export const SIM_END_UTC = Date.UTC(2027, 0, 1, 12, 0, 0);

/** Total integer timezone zones from UTC+14 down to UTC-12 (inclusive). */
export const MAX_UTC_OFFSET = 14;
export const MIN_UTC_OFFSET = -12;
export const TOTAL_ZONES = MAX_UTC_OFFSET - MIN_UTC_OFFSET + 1; // 27

export const MAX_MESSAGE_LENGTH = 140;
export const RATE_LIMIT_MS = 10_000;

export type LocationSource = 'gps' | 'ip' | 'tz';

export interface DetectedLocation {
  city: string;
  country: string;
  lat: number;
  lng: number;
  source: 'ip';
}

export interface Pulse {
  id: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  message: string;
  timestamp: number;
  isSimulated?: boolean;
  locationSource?: LocationSource;
}

export interface City {
  name: string;
  country: string;
  lat: number;
  lng: number;
  utcOffset: number;
  timeZones?: string[];
}

export type ConnectionStatus = 'LIVE' | 'RECONNECTING' | 'OFFLINE';

export interface SubmitPulsePayload {
  city: string;
  country: string;
  lat: number;
  lng: number;
  message: string;
  gps?: {
    lat: number;
    lng: number;
  };
}

export type ServerEvent =
  | {
      type: 'INIT_STATE';
      serverTime: number;
      onlineCount: number;
      pulses: Pulse[];
      detectedLocation: DetectedLocation | null;
    }
  | {
      type: 'NEW_PULSE';
      pulse: Pulse;
    }
  | {
      type: 'PRESENCE';
      onlineCount: number;
    }
  | {
      type: 'ERROR';
      code: 'RATE_LIMITED' | 'INVALID_PAYLOAD' | 'INVALID_JSON' | 'SERVER_ERROR';
      message: string;
      retryAfterMs?: number;
    };

export type ClientEvent = {
  type: 'SUBMIT_PULSE';
  payload: SubmitPulsePayload;
};
