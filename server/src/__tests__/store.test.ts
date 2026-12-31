import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

  it('rounds GPS pulses to 0.1 degrees when added and when loading older files', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zz-store-'));
    const file = path.join(dir, 'pulses.json');
    const exact = {
      city: 'London',
      country: 'United Kingdom',
      lat: 51.5073219,
      lng: -0.1276474,
      message: 'Hi',
      locationSource: 'gps' as const,
    };
    try {
      fs.writeFileSync(file, JSON.stringify([{ ...exact, id: 'old', timestamp: 1 }]));
      const store = new PulseStore(file, { seed: false });
      const added = store.add(exact);
      for (const pulse of [store.getAll()[0], added]) {
        assert.equal(pulse.lat, 51.5);
        assert.equal(pulse.lng, -0.1);
      }
      assert.ok(!fs.readFileSync(file, 'utf8').includes('51.5073219'));

      // IP locations are already approximate and stay as they are
      const ip = store.add({ ...exact, locationSource: 'ip' });
      assert.equal(ip.lat, 51.5073219);
      store.flush();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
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
