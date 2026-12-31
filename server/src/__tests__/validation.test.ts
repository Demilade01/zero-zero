import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RateLimiter, clientEventSchema, sanitizeText } from '../validation.js';

describe('sanitizeText', () => {
  it('strips HTML tags, control characters, and collapses whitespace', () => {
    assert.equal(sanitizeText('  <b>Hello</b>\u0007   <i>2027</i>\n\t!  '), 'Hello 2027!');
    assert.equal(sanitizeText('<script>alert(1)</script>ok'), 'alert(1)ok');
  });
});

describe('clientEventSchema', () => {
  it('accepts valid SUBMIT_PULSE payload and trims/sanitizes fields', () => {
    const res = clientEventSchema.safeParse({
      type: 'SUBMIT_PULSE',
      payload: {
        city: '  Lagos  ',
        country: 'Nigeria',
        lat: 6.5244,
        lng: 3.3792,
        message: '<b>Happy</b> 2027!',
      },
    });
    assert.equal(res.success, true);
    if (res.success && res.data.type === 'SUBMIT_PULSE') {
      assert.equal(res.data.payload.city, 'Lagos');
      assert.equal(res.data.payload.message, 'Happy 2027!');
    }
  });

  it('rejects empty messages, >140 char messages, and out-of-range coordinates', () => {
    assert.equal(
      clientEventSchema.safeParse({
        type: 'SUBMIT_PULSE',
        payload: { city: 'Lagos', country: 'NG', lat: 0, lng: 0, message: '<b></b>   ' },
      }).success,
      false
    );

    assert.equal(
      clientEventSchema.safeParse({
        type: 'SUBMIT_PULSE',
        payload: { city: 'Lagos', country: 'NG', lat: 0, lng: 0, message: 'a'.repeat(141) },
      }).success,
      false
    );

    assert.equal(
      clientEventSchema.safeParse({
        type: 'SUBMIT_PULSE',
        payload: { city: 'Lagos', country: 'NG', lat: 95, lng: 0, message: 'ok' },
      }).success,
      false
    );

    assert.equal(
      clientEventSchema.safeParse({
        type: 'SUBMIT_PULSE',
        payload: { city: 'Lagos', country: 'NG', lat: 0, lng: -181, message: 'ok' },
      }).success,
      false
    );
  });
});

describe('RateLimiter', () => {
  it('allows maxHits per sliding window and does not count checks that only peek', () => {
    const limiter = new RateLimiter(10_000, 2);
    try {
      const t0 = 1_000_000;
      assert.equal(limiter.retryAfterMs('ip', t0), 0);
      assert.equal(limiter.check('ip', t0).allowed, true);
      assert.equal(limiter.check('ip', t0 + 4_000).allowed, true);
      assert.deepEqual(limiter.check('ip', t0 + 5_000), { allowed: false, retryAfterMs: 5_000 });
      // Oldest hit has expired, the second has not
      assert.equal(limiter.check('ip', t0 + 10_000).allowed, true);
      assert.deepEqual(limiter.check('ip', t0 + 10_000), { allowed: false, retryAfterMs: 4_000 });
    } finally {
      limiter.dispose();
    }
  });

  it('enforces window per key and resets once window elapses', () => {
    const limiter = new RateLimiter(10_000);
    try {
      const t0 = 1_000_000;
      assert.deepEqual(limiter.check('1.1.1.1', t0), { allowed: true, retryAfterMs: 0 });
      assert.deepEqual(limiter.check('1.1.1.1', t0 + 3_000), { allowed: false, retryAfterMs: 7_000 });
      // Different IP is independent
      assert.deepEqual(limiter.check('2.2.2.2', t0 + 3_000), { allowed: true, retryAfterMs: 0 });
      // Allowed again after full window
      assert.deepEqual(limiter.check('1.1.1.1', t0 + 10_000), { allowed: true, retryAfterMs: 0 });
    } finally {
      limiter.dispose();
    }
  });
});
