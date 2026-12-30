import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, Geometry, Position } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';

export interface CountryFeature {
  type: 'Feature';
  id?: string | number;
  properties: {
    name?: string;
    centroidLng: number;
    tzOffset: number;
  };
  geometry: Geometry;
}

export interface MeridianPath {
  id: string;
  coords: Array<[number, number, number]>; // [lat, lng, alt]
  kind: 'grid' | 'wave' | 'trail';
}

export type ZoneState = 'IS_2027' | 'ACTIVE_WINDOW' | 'IS_2026';

/** Normalize any longitude into [-180, 180]. */
export function normalizeLng(lng: number): number {
  let result = ((lng + 180) % 360 + 360) % 360 - 180;
  if (result === -180 && lng > 0) result = 180;
  return result;
}

/**
 * Circular mean of longitudes so polygons crossing the antimeridian
 * (e.g., Fiji, Russia, Kiribati) don't average out to 0°.
 */
function collectLngs(coords: unknown, out: number[]): void {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    const pos = coords as Position;
    out.push(pos[0]);
    return;
  }
  for (const child of coords) {
    collectLngs(child, out);
  }
}

function computeCentroidLng(geometry: Geometry): number {
  const lngs: number[] = [];
  if ('coordinates' in geometry) {
    collectLngs(geometry.coordinates, lngs);
  }
  if (lngs.length === 0) return 0;

  let sinSum = 0;
  let cosSum = 0;
  for (const lng of lngs) {
    const rad = (lng * Math.PI) / 180;
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
  }
  const meanRad = Math.atan2(sinSum, cosSum);
  return (meanRad * 180) / Math.PI;
}

/** Classify any timezone offset relative to the current active midnight offset. */
export function classifyZoneState(tzOffset: number, activeOffset: number): ZoneState {
  if (Math.abs(tzOffset - activeOffset) <= 0.5) {
    return 'ACTIVE_WINDOW';
  }
  if (tzOffset >= activeOffset) {
    return 'IS_2027';
  }
  return 'IS_2026';
}

let cachedCountries: CountryFeature[] | null = null;

/** Load & convert countries-110m.json once, memoized globally. */
export function getCountryFeatures(): CountryFeature[] {
  if (cachedCountries) return cachedCountries;

  const topology = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const fc = feature(topology, topology.objects.countries);

  cachedCountries = fc.features.map((f: Feature<Geometry, { name?: string }>) => {
    const centroidLng = computeCentroidLng(f.geometry);
    const tzOffset = Math.max(-12, Math.min(12, centroidLng / 15));
    return {
      type: 'Feature',
      id: f.id,
      properties: {
        name: f.properties?.name,
        centroidLng,
        tzOffset,
      },
      geometry: f.geometry,
    };
  });

  return cachedCountries;
}

/** Generate 24 static longitudinal meridians from -85° to +85° every 15°. */
export function getStaticMeridians(): MeridianPath[] {
  const paths: MeridianPath[] = [];
  for (let lng = -180; lng < 180; lng += 15) {
    const coords: Array<[number, number, number]> = [];
    for (let lat = -85; lat <= 85; lat += 5) {
      coords.push([lat, lng, 0.008]);
    }
    paths.push({
      id: `grid-${lng}`,
      coords,
      kind: 'grid',
    });
  }
  return paths;
}

/** Build the active 00:00 wave meridian + thin trailing edge band. */
export function getWaveMeridians(midnightLng: number): MeridianPath[] {
  const coreCoords: Array<[number, number, number]> = [];
  const trailCoords: Array<[number, number, number]> = [];
  const trailLng = normalizeLng(midnightLng + 2.5);

  for (let lat = -88; lat <= 88; lat += 4) {
    coreCoords.push([lat, midnightLng, 0.025]);
    trailCoords.push([lat, trailLng, 0.02]);
  }

  return [
    { id: 'wave-trail', coords: trailCoords, kind: 'trail' },
    { id: 'wave-core', coords: coreCoords, kind: 'wave' },
  ];
}
