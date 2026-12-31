import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PulseStore } from '../store.js';
import { buildDemoPulseInput } from '../simulator.js';

describe('PulseStore', () => {
  it('seeds 10 chronological pulses on startup', () => {
    const store = new PulseStore();
    const pulses = store.getAll();
    assert.equal(pulses.length, 10);
    for (let i = 1; i < pulses.length; i++) {
      assert.ok(pulses[i].timestamp >= pulses[i - 1].timestamp);
    }
  });

  it('caps ring buffer at 100 pulses and evicts oldest', () => {
    const store = new PulseStore();
    for (let i = 0; i < 115; i++) {
      store.add({
        city: 'Test',
        country: 'Nowhere',
        lat: 0,
        lng: 0,
        message: `msg-${i}`,
      });
    }
    const pulses = store.getAll();
    assert.equal(pulses.length, 100);
    assert.equal(pulses[pulses.length - 1].message, 'msg-114');
    assert.equal(pulses[0].message, 'msg-15');
  });

  it('starts empty when seed is false (production default)', () => {
    const store = new PulseStore(undefined, { seed: false });
    assert.equal(store.count(), 0);
    assert.deepEqual(store.getAll(), []);
  });
});

describe('buildDemoPulseInput', () => {
  it('prefers cities within 55 degrees of requested longitude', () => {
    const pulse = buildDemoPulseInput(15); // Europe/Africa meridian
    assert.equal(pulse.isSimulated, true);
    const diff = Math.abs(pulse.lng - 15) % 360;
    const angular = diff > 180 ? 360 - diff : diff;
    assert.ok(angular <= 55, `Expected ${pulse.city} (${pulse.lng}) within 55° of 15°`);
  });
});
