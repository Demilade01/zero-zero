import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import type { ServerEvent } from '../../../shared/types.js';
import { createAppServer } from '../app.js';

function nextMessage(ws: WebSocket, predicate?: (e: ServerEvent) => boolean): Promise<ServerEvent> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Timed out waiting for WebSocket message'));
    }, 5_000);

    const onMessage = (raw: WebSocket.RawData) => {
      const event = JSON.parse(raw.toString()) as ServerEvent;
      if (!predicate || predicate(event)) {
        cleanup();
        resolve(event);
      }
    };
    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };
    const cleanup = () => {
      clearTimeout(timer);
      ws.off('message', onMessage);
      ws.off('error', onError);
    };

    ws.on('message', onMessage);
    ws.on('error', onError);
  });
}

describe('HTTP & WebSocket server integration', () => {
  let appServer: ReturnType<typeof createAppServer>;
  let baseUrl: string;
  let wsUrl: string;

  before(async () => {
    appServer = createAppServer({ serveStatic: false, rateLimitMs: 10_000, simRateLimitMs: 50 });
    await new Promise<void>((resolve) => {
      appServer.server.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = appServer.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
    wsUrl = `ws://127.0.0.1:${port}/ws`;
  });

  after(async () => {
    await appServer.close();
  });

  it('serves /health with status ok and 10 seeded pulses', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string; pulseCount: number; onlineCount: number };
    assert.equal(body.status, 'ok');
    assert.equal(body.pulseCount, 10);
    assert.equal(body.onlineCount, 0);
  });

  it('sends INIT_STATE, broadcasts sanitized NEW_PULSE, and enforces RATE_LIMITED', async () => {
    const ws = new WebSocket(wsUrl);
    const initPromise = nextMessage(ws, (e) => e.type === 'INIT_STATE');
    const init = await initPromise;
    assert.equal(init.type, 'INIT_STATE');
    assert.equal(init.pulses.length, 10);
    assert.equal(init.onlineCount, 1);

    // Valid transmission with HTML stripped
    const pulsePromise = nextMessage(ws, (e) => e.type === 'NEW_PULSE');
    ws.send(
      JSON.stringify({
        type: 'SUBMIT_PULSE',
        payload: {
          city: 'Tokyo',
          country: 'Japan',
          lat: 35.6762,
          lng: 139.6503,
          message: '<b>Happy</b> 2027!',
        },
      })
    );
    const pulseEvent = await pulsePromise;
    assert.equal(pulseEvent.type, 'NEW_PULSE');
    assert.equal(pulseEvent.pulse.message, 'Happy 2027!');

    // Immediate second send triggers RATE_LIMITED
    const errPromise = nextMessage(ws, (e) => e.type === 'ERROR');
    ws.send(
      JSON.stringify({
        type: 'SUBMIT_PULSE',
        payload: {
          city: 'Tokyo',
          country: 'Japan',
          lat: 35.6762,
          lng: 139.6503,
          message: 'Second too fast',
        },
      })
    );
    const errEvent = await errPromise;
    assert.equal(errEvent.type, 'ERROR');
    assert.equal(errEvent.code, 'RATE_LIMITED');
    assert.ok((errEvent.retryAfterMs ?? 0) > 0);

    // Malformed JSON triggers INVALID_JSON
    const badJsonPromise = nextMessage(ws, (e) => e.type === 'ERROR');
    ws.send('{not json');
    const badJson = await badJsonPromise;
    assert.equal(badJson.type, 'ERROR');
    assert.equal(badJson.code, 'INVALID_JSON');

    // Out-of-range coordinates trigger INVALID_PAYLOAD
    const badPayloadPromise = nextMessage(ws, (e) => e.type === 'ERROR');
    ws.send(
      JSON.stringify({
        type: 'SUBMIT_PULSE',
        payload: { city: 'X', country: 'Y', lat: 999, lng: 0, message: 'hi' },
      })
    );
    const badPayload = await badPayloadPromise;
    assert.equal(badPayload.type, 'ERROR');
    assert.equal(badPayload.code, 'INVALID_PAYLOAD');

    // POST /api/simulate-pulse broadcasts simulated pulse
    const simPromise = nextMessage(ws, (e) => e.type === 'NEW_PULSE' && Boolean(e.pulse.isSimulated));
    const simRes = await fetch(`${baseUrl}/api/simulate-pulse?lng=15`, { method: 'POST' });
    assert.equal(simRes.status, 201);
    const simEvent = await simPromise;
    assert.equal(simEvent.type, 'NEW_PULSE');
    assert.equal(simEvent.pulse.isSimulated, true);

    ws.close();
  });
});
