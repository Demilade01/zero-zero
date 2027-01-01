import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_UTC_OFFSET,
  MIN_UTC_OFFSET,
  SIM_END_UTC,
  SIM_START_UTC,
  TARGET_NEW_YEAR_UTC,
  TARGET_YEAR,
  TOTAL_ZONES,
} from '@shared/types';
import { REPRESENTATIVE_CITIES_BY_OFFSET, formatUtcOffset } from '../data/cities';
import { normalizeLng } from '../lib/geo';

export type SimSpeed = 1 | 300 | 1800;

export interface NextZoneInfo {
  status: 'PRE_WINDOW' | 'SWEEPING' | 'COMPLETE';
  offset: number | null;
  label: string;
  cities: string[];
  msRemaining: number;
  formattedCountdown: string;
}

export interface LocalZoneInfo {
  city: string;
  offsetHours: number;
  label: string;
  msRemaining: number;
  hasCrossed: boolean;
  formattedCountdown: string;
}

export interface UserLocationHint {
  city: string;
  offsetHours: number;
}

export interface MidnightCrossing {
  id: number;
  offset: number;
  label: string;
  cities: string[];
  lng: number;
  at: number;
}

function formatHms(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const hms = [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
  return days > 0 ? `${days}D ${hms}` : hms;
}

function computeNextZone(effectiveUtcNow: number, activeOffset: number): NextZoneInfo {
  if (effectiveUtcNow < SIM_START_UTC) {
    const msRemaining = SIM_START_UTC - effectiveUtcNow;
    return {
      status: 'PRE_WINDOW',
      offset: MAX_UTC_OFFSET,
      label: formatUtcOffset(MAX_UTC_OFFSET),
      cities: REPRESENTATIVE_CITIES_BY_OFFSET[MAX_UTC_OFFSET] ?? ['Kiritimati'],
      msRemaining,
      formattedCountdown: formatHms(msRemaining),
    };
  }

  if (effectiveUtcNow >= SIM_END_UTC) {
    return {
      status: 'COMPLETE',
      offset: null,
      label: `GLOBAL ${TARGET_YEAR}`,
      cities: ['ALL ZONES'],
      msRemaining: 0,
      formattedCountdown: '00:00:00',
    };
  }

  // Next integer offset strictly west (smaller) than current activeOffset
  let nextOffset = Math.floor(activeOffset);
  if (nextOffset >= activeOffset) nextOffset -= 1;
  nextOffset = Math.max(MIN_UTC_OFFSET, Math.min(MAX_UTC_OFFSET, nextOffset));

  const targetEpoch = TARGET_NEW_YEAR_UTC - nextOffset * 3_600_000;
  const msRemaining = Math.max(0, targetEpoch - effectiveUtcNow);

  return {
    status: 'SWEEPING',
    offset: nextOffset,
    label: formatUtcOffset(nextOffset),
    cities: REPRESENTATIVE_CITIES_BY_OFFSET[nextOffset] ?? [],
    msRemaining,
    formattedCountdown: formatHms(msRemaining),
  };
}

function formatOffsetLabel(offsetHours: number): string {
  const sign = offsetHours >= 0 ? '+' : '-';
  const abs = Math.abs(offsetHours);
  const whole = Math.floor(abs);
  const mins = Math.round((abs - whole) * 60);
  if (mins === 0) return `UTC${sign}${whole}`;
  return `UTC${sign}${whole}:${String(mins).padStart(2, '0')}`;
}

export function useMidnightClock(serverTimeOffset: number, userLocation?: UserLocationHint) {
  const [simEnabled, setSimEnabled] = useState(false);
  const [simPlaying, setSimPlaying] = useState(false);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(300);
  const [simUtcMs, setSimUtcMs] = useState<number>(SIM_START_UTC + 11 * 3_600_000); // ~UTC+3 default preview
  const [realTick, setRealTick] = useState<number>(() => Date.now());
  const [crossing, setCrossing] = useState<MidnightCrossing | null>(null);

  const lastFrameRef = useRef<number | null>(null);
  const prevZonesCompletedRef = useRef<number | null>(null);
  const prevSimEnabledRef = useRef<boolean>(false);
  const crossingTimerRef = useRef<number | null>(null);

  // Real-time 1Hz tick
  useEffect(() => {
    if (simEnabled) return;
    setRealTick(Date.now());
    const id = window.setInterval(() => setRealTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [simEnabled]);

  // Simulation playback loop (throttled ~10fps to keep React & Three.js smooth)
  useEffect(() => {
    if (!simEnabled || !simPlaying) {
      lastFrameRef.current = null;
      return;
    }

    lastFrameRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const prev = lastFrameRef.current ?? now;
      const dtMs = now - prev;
      lastFrameRef.current = now;

      setSimUtcMs((curr) => {
        const next = curr + dtMs * simSpeed;
        if (next >= SIM_END_UTC) {
          return SIM_START_UTC;
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(id);
  }, [simEnabled, simPlaying, simSpeed]);

  const effectiveUtcNow = simEnabled ? simUtcMs : realTick + serverTimeOffset;

  const derived = useMemo(() => {
    const hoursUntilUtcMidnight = (TARGET_NEW_YEAR_UTC - effectiveUtcNow) / 3_600_000;
    const activeOffset = hoursUntilUtcMidnight;
    const midnightLng = normalizeLng(activeOffset * 15);

    const zonesCompleted = Math.max(
      0,
      Math.min(TOTAL_ZONES, Math.floor(MAX_UTC_OFFSET - activeOffset) + 1)
    );
    const progressPercent = Math.round(
      Math.max(0, Math.min(100, ((effectiveUtcNow - SIM_START_UTC) / (SIM_END_UTC - SIM_START_UTC)) * 100))
    );

    const nextZone = computeNextZone(effectiveUtcNow, activeOffset);

    const localOffsetHours =
      userLocation?.offsetHours ??
      -new Date(TARGET_YEAR, 0, 1, 0, 0, 0).getTimezoneOffset() / 60;
    const localTargetEpoch = TARGET_NEW_YEAR_UTC - localOffsetHours * 3_600_000;
    const localMsRemaining = Math.max(0, localTargetEpoch - effectiveUtcNow);
    const localZone: LocalZoneInfo = {
      city: userLocation?.city ?? 'LOCAL',
      offsetHours: localOffsetHours,
      label: formatOffsetLabel(localOffsetHours),
      msRemaining: localMsRemaining,
      hasCrossed: effectiveUtcNow >= localTargetEpoch,
      formattedCountdown: formatHms(localMsRemaining),
    };

    const isFinalTenSeconds =
      (nextZone.status !== 'COMPLETE' &&
        nextZone.msRemaining > 0 &&
        nextZone.msRemaining <= 10_000) ||
      (!localZone.hasCrossed && localZone.msRemaining > 0 && localZone.msRemaining <= 10_000);

    // Quantize to 0.25h steps so globe country polygons only recolor when the sweep visibly advances
    const quantizedOffset = Math.round(activeOffset * 4) / 4;

    return {
      effectiveUtcNow,
      activeOffset,
      quantizedOffset,
      midnightLng,
      zonesCompleted,
      totalZones: TOTAL_ZONES,
      progressPercent,
      nextZone,
      localZone,
      isFinalTenSeconds,
    };
  }, [effectiveUtcNow, userLocation?.city, userLocation?.offsetHours]);

  // Detect forward integer timezone crossings (live or while scrubbing/playing in SIMULATE)
  useEffect(() => {
    const modeChanged = prevSimEnabledRef.current !== simEnabled;
    prevSimEnabledRef.current = simEnabled;

    const prevZones = prevZonesCompletedRef.current;
    prevZonesCompletedRef.current = derived.zonesCompleted;

    if (modeChanged || prevZones === null) return;
    if (derived.zonesCompleted > prevZones) {
      const crossedOffset = MAX_UTC_OFFSET - (derived.zonesCompleted - 1);
      const cities = REPRESENTATIVE_CITIES_BY_OFFSET[crossedOffset] ?? ['MIDNIGHT'];
      setCrossing({
        id: Date.now(),
        offset: crossedOffset,
        label: formatUtcOffset(crossedOffset),
        cities,
        lng: normalizeLng(crossedOffset * 15),
        at: Date.now(),
      });

      if (crossingTimerRef.current !== null) {
        window.clearTimeout(crossingTimerRef.current);
      }
      crossingTimerRef.current = window.setTimeout(() => {
        setCrossing(null);
      }, 4500);
    }
  }, [derived.zonesCompleted, simEnabled]);

  useEffect(() => {
    return () => {
      if (crossingTimerRef.current !== null) {
        window.clearTimeout(crossingTimerRef.current);
      }
    };
  }, []);

  const toggleSimulation = useCallback(() => {
    setSimEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setSimPlaying(false);
        setRealTick(Date.now());
      }
      return next;
    });
  }, []);

  const scrubSimUtc = useCallback((value: number) => {
    setSimUtcMs(Math.max(SIM_START_UTC, Math.min(SIM_END_UTC, value)));
  }, []);

  return {
    ...derived,
    crossing,
    simEnabled,
    simPlaying,
    simSpeed,
    simUtcMs,
    toggleSimulation,
    setSimPlaying,
    setSimSpeed,
    scrubSimUtc,
  };
}
