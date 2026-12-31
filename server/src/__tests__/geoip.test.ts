import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type http from 'node:http';
import { resolveIpLocation } from '../geoip.js';

function fakeReq(headers: Record<string, string> = {}): http.IncomingMessage {
  return { headers } as unknown as http.IncomingMessage;
}

describe('resolveIpLocation', () => {
  it('prefers trusted Cloudflare/Vercel edge headers when present', () => {
    const loc = resolveIpLocation(
      fakeReq({
        'cf-ipcity': 'Lagos',
        'cf-ipcountry': 'NG',
        'cf-timezone': 'Africa/Lagos',
        'cf-iplatitude': '6.5244',
        'cf-iplongitude': '3.3792',
      }),
      '127.0.0.1'
    );
    assert.deepEqual(loc, {
      city: 'Lagos',
      country: 'NG',
      lat: 6.5244,
      lng: 3.3792,
      timeZone: 'Africa/Lagos',
      source: 'ip',
    });
  });

  it('resolves public IPs offline via geoip-lite with IANA timezone', () => {
    const loc = resolveIpLocation(fakeReq(), '8.8.8.8');
    assert.ok(loc !== null);
    assert.equal(loc.source, 'ip');
    assert.equal(loc.country, 'US');
    assert.ok(typeof loc.timeZone === 'string' && loc.timeZone.includes('/'));
    assert.ok(Number.isFinite(loc.lat) && Number.isFinite(loc.lng));
  });

  it('returns null for loopback and private LAN IPs', () => {
    assert.equal(resolveIpLocation(fakeReq(), '127.0.0.1'), null);
    assert.equal(resolveIpLocation(fakeReq(), '::1'), null);
    assert.equal(resolveIpLocation(fakeReq(), '::ffff:127.0.0.1'), null);
    assert.equal(resolveIpLocation(fakeReq(), '192.168.1.42'), null);
  });
});
