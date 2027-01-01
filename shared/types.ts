export const TARGET_YEAR = 2028;
export const PREVIOUS_YEAR = TARGET_YEAR - 1;

export const TARGET_NEW_YEAR_UTC = Date.UTC(TARGET_YEAR, 0, 1, 0, 0, 0);

/** UTC+14 hits Jan 1 00:00 local time at Dec 31 10:00 UTC of the previous year. */
export const SIM_START_UTC = Date.UTC(PREVIOUS_YEAR, 11, 31, 10, 0, 0);

/** UTC-12 hits Jan 1 00:00 local time at Jan 1 12:00 UTC of the target year. */
export const SIM_END_UTC = Date.UTC(TARGET_YEAR, 0, 1, 12, 0, 0);

/** Total integer timezone zones from UTC+14 down to UTC-12 (inclusive). */
export const MAX_UTC_OFFSET = 14;
export const MIN_UTC_OFFSET = -12;
export const TOTAL_ZONES = MAX_UTC_OFFSET - MIN_UTC_OFFSET + 1; // 27

export const MAX_MESSAGE_LENGTH = 140;
export const RATE_LIMIT_MS = 10_000;
/** Max transmissions per IP per window, across all devices (leaves room for shared Wi-Fi). */
export const MAX_PULSES_PER_IP = 5;

export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 20;
export const HANDLE_IDLE_GRACE_MS = 30 * 60_000; // 30 minutes
export const WS_CLOSE_DISPLACED = 4001;

export type LocationSource = 'gps' | 'ip' | 'tz';

/** Round a GPS coordinate to 0.1 degrees (about 11 km) so a visitor's exact position is never shared. */
export function coarsenCoord(deg: number): number {
  return Math.round(deg * 10) / 10;
}

export interface DetectedLocation {
  city: string;
  country: string;
  lat: number;
  lng: number;
  timeZone?: string;
  source: 'ip';
}

export interface Pulse {
  id: string;
  username?: string;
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

export type ConnectionStatus = 'LIVE' | 'RECONNECTING' | 'OFFLINE' | 'DISPLACED';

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

export type ServerErrorCode =
  | 'RATE_LIMITED'
  | 'INVALID_PAYLOAD'
  | 'INVALID_JSON'
  | 'SERVER_ERROR'
  | 'USERNAME_TAKEN'
  | 'USERNAME_INVALID'
  | 'USERNAME_REQUIRED';

export type ServerEvent =
  | {
      type: 'INIT_STATE';
      serverTime: number;
      onlineCount: number;
      pulses: Pulse[];
      detectedLocation: DetectedLocation | null;
      username: string | null;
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
      type: 'USERNAME_CLAIMED';
      username: string | null;
    }
  | {
      type: 'SESSION_DISPLACED';
      reason: string;
    }
  | {
      type: 'ERROR';
      code: ServerErrorCode;
      message: string;
      retryAfterMs?: number;
    };

export type ClientEvent =
  | {
      type: 'SUBMIT_PULSE';
      payload: SubmitPulsePayload;
    }
  | {
      type: 'CLAIM_USERNAME';
      payload: {
        username: string;
      };
    }
  | {
      type: 'RELEASE_USERNAME';
    };
