import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import { MAX_PULSES_PER_IP, WS_CLOSE_DISPLACED, type ServerEvent } from '../../../shared/types.js';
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

  it('enforces @username claim, broadcasts sanitized NEW_PULSE, and enforces RATE_LIMITED', async () => {
    const ws = new WebSocket(`${wsUrl}?deviceId=device_alpha_01`);
    const init = await nextMessage(ws, (e) => e.type === 'INIT_STATE');
    assert.equal(init.type, 'INIT_STATE');
    assert.equal(init.pulses.length, 10);
    assert.equal(init.onlineCount, 1);
    assert.equal(init.username, null);

    // Unclaimed device cannot send a pulse yet
    const reqErrPromise = nextMessage(ws, (e) => e.type === 'ERROR');
    ws.send(
      JSON.stringify({
        type: 'SUBMIT_PULSE',
        payload: { city: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, message: 'Early' },
      })
    );
    const reqErr = await reqErrPromise;
    assert.equal(reqErr.type, 'ERROR');
    assert.equal(reqErr.code, 'USERNAME_REQUIRED');

    // Claim @demilade
    const claimedPromise = nextMessage(ws, (e) => e.type === 'USERNAME_CLAIMED');
    ws.send(JSON.stringify({ type: 'CLAIM_USERNAME', payload: { username: '@Demilade' } }));
    const claimed = await claimedPromise;
    assert.equal(claimed.type, 'USERNAME_CLAIMED');
    assert.equal(claimed.username, 'Demilade');

    // Valid transmission with HTML stripped & server-stamped username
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
    assert.equal(pulseEvent.pulse.username, 'Demilade');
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

  it('caps transmissions per IP even when the client rotates deviceId', async () => {
    const isolated = createAppServer({ serveStatic: false, rateLimitMs: 10_000 });
    await new Promise<void>((resolve) => {
      isolated.server.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = isolated.server.address() as AddressInfo;

    try {
      const results: string[] = [];
      for (let i = 0; i < MAX_PULSES_PER_IP + 2; i++) {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?deviceId=rotating_dev_${i}`);
        await nextMessage(ws, (e) => e.type === 'INIT_STATE');
        const claimP = nextMessage(ws, (e) => e.type === 'USERNAME_CLAIMED');
        ws.send(JSON.stringify({ type: 'CLAIM_USERNAME', payload: { username: `rotator_${i}` } }));
        await claimP;

        const replyP = nextMessage(ws, (e) => e.type === 'NEW_PULSE' || e.type === 'ERROR');
        ws.send(
          JSON.stringify({
            type: 'SUBMIT_PULSE',
            payload: { city: 'Tokyo', country: 'Japan', lat: 35.6, lng: 139.6, message: 'Hi' },
          })
        );
        const reply = await replyP;
        results.push(reply.type === 'ERROR' ? reply.code : reply.type);
        ws.close();
      }
      assert.deepEqual(results, [
        ...Array<string>(MAX_PULSES_PER_IP).fill('NEW_PULSE'),
        'RATE_LIMITED',
        'RATE_LIMITED',
      ]);
    } finally {
      await isolated.close();
    }
  });

  it('displaces older tab on same device and blocks duplicate username from another device', async () => {
    const tab1 = new WebSocket(`${wsUrl}?deviceId=device_tab_owner`);
    await nextMessage(tab1, (e) => e.type === 'INIT_STATE');

    const claimP = nextMessage(tab1, (e) => e.type === 'USERNAME_CLAIMED');
    tab1.send(JSON.stringify({ type: 'CLAIM_USERNAME', payload: { username: 'zero_one' } }));
    await claimP;

    // Different device tries to claim the same handle (case-insensitive) -> blocked
    const otherDevice = new WebSocket(`${wsUrl}?deviceId=device_other_02`);
    await nextMessage(otherDevice, (e) => e.type === 'INIT_STATE');
    const takenP = nextMessage(otherDevice, (e) => e.type === 'ERROR');
    otherDevice.send(JSON.stringify({ type: 'CLAIM_USERNAME', payload: { username: 'ZERO_ONE' } }));
    const taken = await takenP;
    assert.equal(taken.type, 'ERROR');
    assert.equal(taken.code, 'USERNAME_TAKEN');

    // Same device opens a 2nd tab -> tab1 receives SESSION_DISPLACED + close 4001; tab2 inherits handle
    const displacedP = nextMessage(tab1, (e) => e.type === 'SESSION_DISPLACED');
    const closeCodeP = new Promise<number>((resolve) => tab1.once('close', (code) => resolve(code)));

    const tab2 = new WebSocket(`${wsUrl}?deviceId=device_tab_owner`);
    const tab2Init = await nextMessage(tab2, (e) => e.type === 'INIT_STATE');
    assert.equal(tab2Init.type, 'INIT_STATE');
    assert.equal(tab2Init.username, 'zero_one');

    const displaced = await displacedP;
    assert.equal(displaced.type, 'SESSION_DISPLACED');
    assert.equal(await closeCodeP, WS_CLOSE_DISPLACED);

    // Release handle from tab2 -> otherDevice can now claim it
    const releasedP = nextMessage(tab2, (e) => e.type === 'USERNAME_CLAIMED');
    tab2.send(JSON.stringify({ type: 'RELEASE_USERNAME' }));
    const released = await releasedP;
    assert.equal(released.type, 'USERNAME_CLAIMED');
    assert.equal(released.username, null);

    const reclaimP = nextMessage(otherDevice, (e) => e.type === 'USERNAME_CLAIMED');
    otherDevice.send(JSON.stringify({ type: 'CLAIM_USERNAME', payload: { username: 'zero_one' } }));
    const reclaimed = await reclaimP;
    assert.equal(reclaimed.type, 'USERNAME_CLAIMED');
    assert.equal(reclaimed.username, 'zero_one');

    tab2.close();
    otherDevice.close();
  });
});
