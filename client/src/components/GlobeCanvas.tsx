import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { TARGET_YEAR, type Pulse } from '@shared/types';
import type { MidnightCrossing } from '../hooks/useMidnightClock';
import { getCitiesForOffset, getRecentlyCrossedCities } from '../data/cities';
import { GlobeFireworksManager, type FireworkTarget } from '../lib/fireworks';
import { chronometerAudio } from '../lib/audio';
import {
  classifyZoneState,
  getCountryFeatures,
  getStaticMeridians,
  getWaveMeridians,
  type CountryFeature,
  type MeridianPath,
} from '../lib/geo';

export type GlobeTheme = 'mono' | 'sat-day' | 'sat-night';

export interface GlobeCanvasHandle {
  flyTo: (lat: number, lng: number, altitude?: number) => void;
  zoomBy: (factor: number) => void;
  launchFireworks: (targets: FireworkTarget[], salvosPerTarget?: number) => void;
}

interface GlobeCanvasProps {
  quantizedOffset: number;
  midnightLng: number;
  crossing: MidnightCrossing | null;
  globeTheme: GlobeTheme;
  soundEnabled: boolean;
  pulses: Pulse[];
  latestIncoming: Pulse | null;
  lockToWave: boolean;
  onUserInteract: () => void;
}

interface ActiveRing {
  id: string;
  lat: number;
  lng: number;
  expiresAt: number;
}

interface ActiveCallout {
  id: string;
  username?: string;
  city: string;
  message: string;
  lat: number;
  lng: number;
  expiresAt: number;
  kind?: 'pulse' | 'celebration-burst' | 'celebration-ambient';
}

function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export const GlobeCanvas = forwardRef<GlobeCanvasHandle, GlobeCanvasProps>(function GlobeCanvas(
  {
    quantizedOffset,
    midnightLng,
    crossing,
    globeTheme,
    soundEnabled,
    pulses,
    latestIncoming,
    lockToWave,
    onUserInteract,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const fireworksRef = useRef<GlobeFireworksManager | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const initializedViewRef = useRef(false);

  const [size, setSize] = useState<{ width: number; height: number }>(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [rings, setRings] = useState<ActiveRing[]>([]);
  const [callouts, setCallouts] = useState<ActiveCallout[]>([]);
  const [burstCelebrations, setBurstCelebrations] = useState<ActiveCallout[]>([]);
  const [waveFlaring, setWaveFlaring] = useState(false);

  // Brief meridian flare + animated HAPPY NEW YEAR 2027 bursts on every flagship city crossing 00:00
  useEffect(() => {
    if (!crossing) return;
    setWaveFlaring(true);
    const now = Date.now();
    const crossedCities = getCitiesForOffset(crossing.offset, 3);

    const celebrationRings: ActiveRing[] =
      crossedCities.length > 0
        ? crossedCities.map((c) => ({
            id: `crossing-${crossing.id}-${c.name}`,
            lat: c.lat,
            lng: c.lng,
            expiresAt: now + 7_500,
          }))
        : [
            {
              id: `crossing-${crossing.id}`,
              lat: 12,
              lng: crossing.lng,
              expiresAt: now + 4_000,
            },
          ];

    setRings((prev) => [...prev.filter((r) => r.expiresAt > now), ...celebrationRings]);

    if (crossedCities.length > 0) {
      setBurstCelebrations((prev) => [
        ...prev.filter((c) => c.expiresAt > now),
        ...crossedCities.map((c) => ({
          id: `hny-burst-${crossing.id}-${c.name}`,
          city: c.name,
          message: `HAPPY NEW YEAR ${TARGET_YEAR}`,
          lat: c.lat,
          lng: c.lng,
          expiresAt: now + 9_500,
          kind: 'celebration-burst' as const,
        })),
      ]);

      // Launch 3D spherical fireworks right above each city entering 2027
      fireworksRef.current?.launchSalvo(
        crossedCities.map((c) => ({ lat: c.lat, lng: c.lng })),
        globeTheme === 'mono' ? 'mono' : 'satellite',
        3
      );
    } else {
      fireworksRef.current?.launchSalvo(
        [{ lat: 12, lng: crossing.lng }],
        globeTheme === 'mono' ? 'mono' : 'satellite',
        3
      );
    }

    const flareTimer = window.setTimeout(() => setWaveFlaring(false), 1200);
    return () => window.clearTimeout(flareTimer);
  }, [crossing, globeTheme]);

  // Re-read palette tokens whenever the active site theme changes
  const palette = useMemo(
    () => ({
      void: readToken('--zz-void'),
      ocean: readToken('--zz-surface-0'),
      oceanEmissive: readToken('--zz-ocean-emissive'),
      oceanSpecular: readToken('--zz-ocean-specular'),
      atmosphere: readToken('--zz-atmosphere'),
      land2026Fill: readToken('--zz-land-2026-fill'),
      land2026Stroke: readToken('--zz-land-2026-stroke'),
      land2027Fill: readToken('--zz-land-2027-fill'),
      land2027Stroke: readToken('--zz-land-2027-stroke'),
      landActiveFill: readToken('--zz-land-active-fill'),
      landActiveStroke: readToken('--zz-land-active-stroke'),
      meridianGrid: readToken('--zz-meridian-grid'),
      waveTrail: readToken('--zz-wave-trail'),
      zero: readToken('--zz-zero'),
      ink1: readToken('--zz-ink-1'),
      ink3: readToken('--zz-ink-3'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [globeTheme]
  );

  const isSatellite = globeTheme !== 'mono';
  const globeImageUrl =
    globeTheme === 'sat-day'
      ? 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'
      : globeTheme === 'sat-night'
        ? 'https://unpkg.com/three-globe/example/img/earth-night.jpg'
        : undefined;
  const bumpImageUrl = isSatellite
    ? 'https://unpkg.com/three-globe/example/img/earth-topology.png'
    : undefined;
  const atmosphereAltitude = globeTheme === 'sat-day' ? 0.14 : globeTheme === 'sat-night' ? 0.12 : 0.1;

  // Memoized static geometry
  const countries = useMemo(() => getCountryFeatures(), []);
  const staticMeridians = useMemo(() => getStaticMeridians(), []);

  // Combined meridians updated cleanly as the wave advances
  const allPaths = useMemo<MeridianPath[]>(() => {
    return [...staticMeridians, ...getWaveMeridians(midnightLng)];
  }, [staticMeridians, midnightLng]);

  // Custom matte ocean material
  const globeMaterial = useMemo(() => {
    return new THREE.MeshPhongMaterial({
      color: new THREE.Color(palette.ocean),
      emissive: new THREE.Color(palette.oceanEmissive),
      specular: new THREE.Color(palette.oceanSpecular),
      shininess: 3,
    });
  }, [palette.ocean, palette.oceanEmissive, palette.oceanSpecular]);

  useEffect(() => {
    return () => {
      globeMaterial.dispose();
    };
  }, [globeMaterial]);

  // Responsive container sizing via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setSize({ width: Math.round(width), height: Math.round(height) });
      }
    });
    ro.observe(el);

    return () => ro.disconnect();
  }, []);

  // Attach 3D fireworks manager directly to the Three.js globe scene
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const scene = globe.scene();
    if (!scene) return;

    const manager = new GlobeFireworksManager(
      scene,
      (lat, lng, alt = 0) => globe.getCoords(lat, lng, alt),
      {
        onLaunch: () => {
          if (soundEnabledRef.current) chronometerAudio.playFireworkLaunch();
        },
        onBurst: () => {
          if (soundEnabledRef.current) chronometerAudio.playFireworkBurst();
        },
      }
    );
    fireworksRef.current = manager;
    return () => {
      manager.dispose();
      if (fireworksRef.current === manager) {
        fireworksRef.current = null;
      }
    };
  }, []);

  // Expose flyTo, zoomBy & launchFireworks imperatively
  useImperativeHandle(
    ref,
    () => ({
      flyTo(lat: number, lng: number, altitude?: number) {
        const defaultAlt = window.innerWidth < 768 ? 2.1 : 1.65;
        globeRef.current?.pointOfView({ lat, lng, altitude: altitude ?? defaultAlt }, 900);
      },
      zoomBy(factor: number) {
        const globe = globeRef.current;
        if (!globe) return;
        const curr = globe.pointOfView();
        const nextAlt = Math.max(0.55, Math.min(3.8, (curr.altitude ?? 2.3) * factor));
        globe.pointOfView({ lat: curr.lat, lng: curr.lng, altitude: nextAlt }, 260);
      },
      launchFireworks(targets: FireworkTarget[], salvosPerTarget: number = 3) {
        fireworksRef.current?.launchSalvo(
          targets,
          globeTheme === 'mono' ? 'mono' : 'satellite',
          salvosPerTarget
        );
      },
    }),
    [globeTheme]
  );

  // Initial camera orientation & touch/pinch/mouse controls setup
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const controls = globe.controls();
    if (controls) {
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enableZoom = true;
      controls.zoomSpeed = 1.15;
      controls.rotateSpeed = 0.65;
      controls.minDistance = 118;
      controls.maxDistance = 480;
      controls.enablePan = false;
      if ('touches' in controls && controls.touches) {
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
      }

      const handleStart = () => {
        onUserInteract();
      };
      controls.addEventListener('start', handleStart);

      if (!initializedViewRef.current) {
        initializedViewRef.current = true;
        const startAlt = window.innerWidth < 768 ? 2.85 : 2.3;
        globe.pointOfView({ lat: 15, lng: midnightLng, altitude: startAlt }, 0);
      }

      return () => {
        controls.removeEventListener('start', handleStart);
      };
    }
    return undefined;
  }, [midnightLng, onUserInteract]);

  // Gently follow the midnight meridian when LOCK TO WAVE is enabled
  useEffect(() => {
    if (!lockToWave || !initializedViewRef.current) return;
    const targetAlt = window.innerWidth < 768 ? 2.85 : 2.3;
    globeRef.current?.pointOfView({ lat: 15, lng: midnightLng, altitude: targetAlt }, 600);
  }, [lockToWave, midnightLng]);

  // Spawn expanding ring (6s TTL) and floating callout (10s TTL, max 3) on each incoming pulse
  useEffect(() => {
    if (!latestIncoming) return;
    const now = Date.now();

    setRings((prev) => [
      ...prev.filter((r) => r.expiresAt > now),
      {
        id: latestIncoming.id,
        lat: latestIncoming.lat,
        lng: latestIncoming.lng,
        expiresAt: now + 6_000,
      },
    ]);

    setCallouts((prev) => {
      const next = [
        ...prev.filter((c) => c.expiresAt > now && c.id !== latestIncoming.id),
        {
          id: latestIncoming.id,
          username: latestIncoming.username,
          city: latestIncoming.city,
          message: latestIncoming.message,
          lat: latestIncoming.lat,
          lng: latestIncoming.lng,
          expiresAt: now + 10_000,
        },
      ];
      return next.slice(-3);
    });
  }, [latestIncoming]);

  // Prune expired rings, pulse callouts, and celebration bursts cleanly
  useEffect(() => {
    if (rings.length === 0 && callouts.length === 0 && burstCelebrations.length === 0) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setRings((prev) => {
        const filtered = prev.filter((r) => r.expiresAt > now);
        return filtered.length === prev.length ? prev : filtered;
      });
      setCallouts((prev) => {
        const filtered = prev.filter((c) => c.expiresAt > now);
        return filtered.length === prev.length ? prev : filtered;
      });
      setBurstCelebrations((prev) => {
        const filtered = prev.filter((c) => c.expiresAt > now);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [rings.length, callouts.length, burstCelebrations.length]);

  // Combine latest 3 pulse callouts + newly crossed bursts + subtle 2027 greetings on recently crossed cities
  const allHtmlElements = useMemo<ActiveCallout[]>(() => {
    const burstCityNames = new Set(burstCelebrations.map((b) => b.city));
    const ambientCrossed: ActiveCallout[] = getRecentlyCrossedCities(quantizedOffset, 3)
      .filter((c) => !burstCityNames.has(c.name))
      .map((c) => ({
        id: `hny-ambient-${c.name}`,
        city: c.name,
        message: 'HAPPY NEW YEAR 2027',
        lat: c.lat,
        lng: c.lng,
        expiresAt: Number.MAX_SAFE_INTEGER,
        kind: 'celebration-ambient',
      }));

    return [...ambientCrossed, ...burstCelebrations, ...callouts];
  }, [quantizedOffset, burstCelebrations, callouts]);

  // Recent pulse spikes scaled by recency
  const spikeData = useMemo(() => {
    const now = Date.now();
    return pulses.map((p) => {
      const ageMs = Math.max(0, now - p.timestamp);
      const isFresh = ageMs < 5 * 60_000;
      const recency = Math.max(0, 1 - ageMs / (60 * 60_000));
      return {
        ...p,
        spikeAlt: 0.02 + recency * 0.13,
        spikeColor: isFresh ? palette.ink1 : palette.ink3,
      };
    });
  }, [pulses, palette.ink1, palette.ink3]);

  return (
    <div
      ref={containerRef}
      className="zz-globe-stage"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        backgroundColor: palette.void,
        cursor: 'grab',
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        e.currentTarget.style.cursor = 'grabbing';
      }}
      onPointerUp={(e) => {
        e.currentTarget.style.cursor = 'grab';
      }}
    >
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor={palette.void}
        globeImageUrl={globeImageUrl}
        bumpImageUrl={bumpImageUrl}
        globeMaterial={isSatellite ? undefined : globeMaterial}
        showGraticules={false}
        showAtmosphere
        atmosphereColor={palette.atmosphere}
        atmosphereAltitude={atmosphereAltitude}
        // Country polygons colored & elevated by 2026 / active / 2027 state
        polygonsData={countries}
        polygonGeoJsonGeometry={(d: object) => (d as CountryFeature).geometry as never}
        polygonCapColor={(d: object) => {
          const state = classifyZoneState((d as CountryFeature).properties.tzOffset, quantizedOffset);
          if (globeTheme === 'sat-day') {
            if (state === 'ACTIVE_WINDOW') return 'rgba(255, 255, 255, 0.22)';
            return state === 'IS_2027' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(5, 10, 20, 0.52)';
          }
          if (globeTheme === 'sat-night') {
            if (state === 'ACTIVE_WINDOW') return 'rgba(255, 255, 255, 0.18)';
            return state === 'IS_2027' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(2, 3, 8, 0.48)';
          }
          if (state === 'ACTIVE_WINDOW') return palette.landActiveFill;
          return state === 'IS_2027' ? palette.land2027Fill : palette.land2026Fill;
        }}
        polygonSideColor={() => (isSatellite ? 'rgba(0, 0, 0, 0.25)' : palette.void)}
        polygonStrokeColor={(d: object) => {
          const state = classifyZoneState((d as CountryFeature).properties.tzOffset, quantizedOffset);
          if (isSatellite) {
            if (state === 'ACTIVE_WINDOW') return palette.zero;
            return state === 'IS_2027' ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.10)';
          }
          if (state === 'ACTIVE_WINDOW') return palette.landActiveStroke;
          return state === 'IS_2027' ? palette.land2027Stroke : palette.land2026Stroke;
        }}
        polygonAltitude={(d: object) => {
          const state = classifyZoneState((d as CountryFeature).properties.tzOffset, quantizedOffset);
          if (isSatellite) return state === 'IS_2026' ? 0.002 : 0.004;
          return state === 'IS_2026' ? 0.005 : 0.012;
        }}
        polygonsTransitionDuration={280}
        // 24 static timezone meridians + active 00:00 wave + trailing band
        pathsData={allPaths}
        pathPoints="coords"
        pathPointLat={(p: unknown) => (p as [number, number, number])[0]}
        pathPointLng={(p: unknown) => (p as [number, number, number])[1]}
        pathPointAlt={(p: unknown) => (p as [number, number, number])[2]}
        pathColor={(d: object) => {
          const kind = (d as MeridianPath).kind;
          if (kind === 'wave') return palette.zero;
          if (kind === 'trail') return palette.waveTrail;
          return palette.meridianGrid;
        }}
        pathStroke={(d: object) => {
          const kind = (d as MeridianPath).kind;
          if (kind === 'wave') return waveFlaring ? 4.2 : 2.2;
          if (kind === 'trail') return waveFlaring ? 10 : 5.5;
          return 0.6;
        }}
        pathTransitionDuration={0}
        // Expanding ripple rings on incoming pulses
        ringsData={rings}
        ringLat="lat"
        ringLng="lng"
        ringColor={() => (t: number) => `rgba(255, 255, 255, ${Math.max(0, 1 - t)})`}
        ringMaxRadius={6}
        ringPropagationSpeed={3}
        ringRepeatPeriod={800}
        // Persistent vertical activity spikes
        pointsData={spikeData}
        pointLat="lat"
        pointLng="lng"
        pointAltitude="spikeAlt"
        pointRadius={0.18}
        pointColor="spikeColor"
        pointsMerge={false}
        // Latest 3 floating pulse tags + animated HAPPY NEW YEAR 2027 celebrations on crossed locations
        htmlElementsData={allHtmlElements}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.18}
        htmlElement={(d) => {
          const item = d as ActiveCallout;
          const el = document.createElement('div');
          if (item.kind === 'celebration-burst' || item.kind === 'celebration-ambient') {
            el.className =
              item.kind === 'celebration-burst' ? 'zz-hny-tag zz-hny-tag-burst' : 'zz-hny-tag';
            const msgSpan = document.createElement('span');
            msgSpan.textContent = item.message;
            el.appendChild(msgSpan);
            const citySpan = document.createElement('span');
            citySpan.className = 'zz-hny-tag-city';
            citySpan.textContent = item.city;
            el.appendChild(citySpan);
            return el;
          }

          el.className = 'zz-globe-tag';
          const citySpan = document.createElement('span');
          citySpan.className = 'zz-globe-tag-city';
          citySpan.textContent = item.username
            ? `@${item.username} · ${item.city}`
            : item.city;
          el.appendChild(citySpan);
          const msgSpan = document.createElement('span');
          msgSpan.textContent = item.message;
          el.appendChild(msgSpan);
          return el;
        }}
      />
    </div>
  );
});
