import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SessionRegistry } from '../sessions.js';
import { usernameSchema } from '../validation.js';

describe('usernameSchema', () => {
  it('accepts valid 3-20 char handles and strips leading @', () => {
    const res = usernameSchema.safeParse('  @Demilade_01 ');
    assert.equal(res.success, true);
    if (res.success) assert.equal(res.data, 'Demilade_01');
  });

  it('rejects too-short, invalid characters, and reserved names', () => {
    assert.equal(usernameSchema.safeParse('ab').success, false);
    assert.equal(usernameSchema.safeParse('a'.repeat(21)).success, false);
    assert.equal(usernameSchema.safeParse('bad name!').success, false);
    assert.equal(usernameSchema.safeParse('admin').success, false);
    assert.equal(usernameSchema.safeParse('0000').success, false);
  });
});

describe('SessionRegistry', () => {
  it('enforces single active socket per device and auto-restores handle on reconnect', () => {
    const reg = new SessionRegistry<string>(30 * 60_000);
    try {
      const t0 = 1_000_000;
      const first = reg.registerConnection('dev-a', 'sock-1', t0);
      assert.equal(first.displacedSocket, null);
      assert.equal(first.restoredUsername, null);
      assert.equal(reg.activeCount(), 1);

      const claimed = reg.claim('dev-a', 'Demilade', t0);
      assert.deepEqual(claimed, { ok: true, username: 'Demilade' });

      // Same device opens 2nd tab -> displaces sock-1 and restores handle
      const second = reg.registerConnection('dev-a', 'sock-2', t0 + 1000);
      assert.equal(second.displacedSocket, 'sock-1');
      assert.equal(second.restoredUsername, 'Demilade');
      assert.equal(reg.activeCount(), 1);

      // Displaced sock-1 closing must NOT mark dev-a offline
      assert.equal(reg.unregisterConnection('dev-a', 'sock-1', t0 + 1100), false);
      assert.equal(reg.activeCount(), 1);
    } finally {
      reg.dispose();
    }
  });

  it('blocks different devices case-insensitively while active or in grace, then frees after grace or release', () => {
    const graceMs = 10_000;
    const reg = new SessionRegistry<string>(graceMs);
    try {
      const t0 = 2_000_000;
      reg.registerConnection('dev-a', 'sock-a', t0);
      reg.registerConnection('dev-b', 'sock-b', t0);

      assert.equal(reg.claim('dev-a', 'Demilade', t0).ok, true);

      // Case-insensitive collision on another device is blocked
      const clash = reg.claim('dev-b', 'demilade', t0 + 500);
      assert.equal(clash.ok, false);
      if (!clash.ok) assert.equal(clash.code, 'USERNAME_TAKEN');

      // Device A disconnects -> still reserved during grace window
      reg.unregisterConnection('dev-a', 'sock-a', t0 + 1_000);
      assert.equal(reg.claim('dev-b', 'demilade', t0 + 5_000).ok, false);

      // After grace expires -> Device B can claim
      assert.deepEqual(reg.claim('dev-b', 'demilade', t0 + 12_000), {
        ok: true,
        username: 'demilade',
      });

      // Explicit release frees handle immediately
      reg.release('dev-b');
      assert.equal(reg.getUsername('dev-b', t0 + 12_500), null);
      assert.equal(reg.claim('dev-a', 'Demilade', t0 + 12_500).ok, true);
    } finally {
      reg.dispose();
    }
  });
});
