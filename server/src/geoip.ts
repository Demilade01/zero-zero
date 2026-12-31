import type http from 'node:http';
import geoip from 'geoip-lite';
import type { DetectedLocation } from '../../shared/types.js';

function normalizeIp(rawIp: string): string {
  const trimmed = rawIp.trim();
  if (trimmed.startsWith('::ffff:')) {
    return trimmed.slice(7);
  }
  return trimmed;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip || ip === 'unknown' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  return false;
}

function readHeader(req: http.IncomingMessage, name: string): string | undefined {
  const val = req.headers[name];
  if (typeof val === 'string' && val.trim().length > 0) {
    try {
      return decodeURIComponent(val.trim());
    } catch {
      return val.trim();
    }
  }
  return undefined;
}

/**
 * Resolve visitor location on the server:
 * 1. Trusted edge proxy headers (Cloudflare / Vercel) when deployed behind a CDN.
 * 2. Offline MaxMind GeoLite2 lookup via `geoip-lite` for public IPs.
 * 3. Returns `null` on loopback/private dev IPs so localhost gracefully falls back.
 */
export function resolveIpLocation(
  req: http.IncomingMessage,
  rawIp: string
): DetectedLocation | null {
  // 1. Cloudflare or Vercel edge headers
  const edgeCity = readHeader(req, 'cf-ipcity') ?? readHeader(req, 'x-vercel-ip-city');
  const edgeCountry = readHeader(req, 'cf-ipcountry') ?? readHeader(req, 'x-vercel-ip-country');
  const edgeTimeZone = readHeader(req, 'cf-timezone') ?? readHeader(req, 'x-vercel-ip-timezone');
  const edgeLat = Number(readHeader(req, 'cf-iplatitude') ?? readHeader(req, 'x-vercel-ip-latitude'));
  const edgeLng = Number(
    readHeader(req, 'cf-iplongitude') ?? readHeader(req, 'x-vercel-ip-longitude')
  );

  if (edgeCity && edgeCountry && Number.isFinite(edgeLat) && Number.isFinite(edgeLng)) {
    return {
      city: edgeCity,
      country: edgeCountry,
      lat: edgeLat,
      lng: edgeLng,
      ...(edgeTimeZone ? { timeZone: edgeTimeZone } : {}),
      source: 'ip',
    };
  }

  // 2. Offline geoip-lite lookup for public IPs
  const ip = normalizeIp(rawIp);
  if (isPrivateOrLoopbackIp(ip)) {
    return null;
  }

  const match = geoip.lookup(ip);
  if (!match || !Array.isArray(match.ll) || match.ll.length < 2) {
    return null;
  }

  const [lat, lng] = match.ll;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return {
    city: match.city || match.region || match.country || 'Unknown',
    country: match.country || 'Unknown',
    lat,
    lng,
    ...(match.timezone ? { timeZone: match.timezone } : {}),
    source: 'ip',
  };
}
