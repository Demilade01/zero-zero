import { z } from 'zod';
import {
  MAX_MESSAGE_LENGTH,
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  RATE_LIMIT_MS,
} from '../../shared/types.js';

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'system',
  'server',
  'root',
  '0000',
  'zerozero',
  'official',
  'moderator',
  'mod',
  'support',
]);

/** Strip HTML tags and ASCII control characters, collapse whitespace, trim. */
export function sanitizeText(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeUsername(input: string): string {
  return sanitizeText(input).replace(/^@+/, '').trim();
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(MIN_USERNAME_LENGTH, `Username must be at least ${MIN_USERNAME_LENGTH} characters.`)
      .max(MAX_USERNAME_LENGTH, `Username must be ${MAX_USERNAME_LENGTH} characters or fewer.`)
      .regex(/^[a-zA-Z0-9_-]+$/, 'Use letters, numbers, underscores, or hyphens only.')
      .refine((v) => !RESERVED_USERNAMES.has(v.toLowerCase()), 'That username is reserved.')
  );

export const deviceIdSchema = z
  .string()
  .trim()
  .min(8)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

export const submitPulsePayloadSchema = z.object({
  city: z.string().transform(sanitizeText).pipe(z.string().min(1).max(64)),
  country: z.string().transform(sanitizeText).pipe(z.string().min(1).max(64)),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  gps: z
    .object({
      lat: z.number().finite().min(-90).max(90),
      lng: z.number().finite().min(-180).max(180),
    })
    .optional(),
  message: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(1, 'Enter a message before sending.')
        .max(MAX_MESSAGE_LENGTH, `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`)
    ),
});

export const clientEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('SUBMIT_PULSE'),
    payload: submitPulsePayloadSchema,
  }),
  z.object({
    type: z.literal('CLAIM_USERNAME'),
    payload: z.object({
      username: usernameSchema,
    }),
  }),
  z.object({
    type: z.literal('RELEASE_USERNAME'),
  }),
]);

export class RateLimiter {
  private hits = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxHits: number;
  private cleanupTimer: NodeJS.Timeout;

  constructor(windowMs: number = RATE_LIMIT_MS, maxHits: number = 1) {
    this.windowMs = windowMs;
    this.maxHits = maxHits;
    this.cleanupTimer = setInterval(() => this.prune(), 60_000);
    this.cleanupTimer.unref();
  }

  public check(key: string, now: number = Date.now()): { allowed: boolean; retryAfterMs: number } {
    const retryAfterMs = this.retryAfterMs(key, now);
    if (retryAfterMs > 0) return { allowed: false, retryAfterMs };
    this.record(key, now);
    return { allowed: true, retryAfterMs: 0 };
  }

  /** Time until `key` may act again (0 if allowed now), without using up a slot. */
  public retryAfterMs(key: string, now: number = Date.now()): number {
    const recent = this.recentHits(key, now);
    if (recent.length < this.maxHits) return 0;
    return this.windowMs - (now - recent[recent.length - this.maxHits]);
  }

  public record(key: string, now: number = Date.now()): void {
    this.hits.set(key, [...this.recentHits(key, now), now]);
  }

  private recentHits(key: string, now: number): number[] {
    return (this.hits.get(key) ?? []).filter((ts) => now - ts < this.windowMs);
  }

  private prune(): void {
    const now = Date.now();
    for (const key of this.hits.keys()) {
      if (this.recentHits(key, now).length === 0) {
        this.hits.delete(key);
      }
    }
  }

  public dispose(): void {
    clearInterval(this.cleanupTimer);
  }
}
