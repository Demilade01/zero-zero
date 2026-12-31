import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import {
  MAX_PULSES_PER_IP,
  WS_CLOSE_DISPLACED,
  type DetectedLocation,
  type ServerEvent,
} from '../../shared/types.js';
import { PulseStore } from './store.js';
import { RateLimiter, clientEventSchema, deviceIdSchema } from './validation.js';
import { buildDemoPulseInput, startBackgroundSimulator } from './simulator.js';
import { resolveIpLocation } from './geoip.js';
import { SessionRegistry } from './sessions.js';

export interface AppServerOptions {
  enableSimulator?: boolean;
  rateLimitMs?: number;
  simRateLimitMs?: number;
  serveStatic?: boolean;
  persistPath?: string;
  seedSamplePulses?: boolean;
  handleGraceMs?: number;
}

interface TrackedSocket extends WebSocket {
  isAlive: boolean;
  clientIp: string;
  deviceId: string;
  ipLocation: DetectedLocation | null;
}

function getClientIp(req: http.IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function getDeviceId(req: http.IncomingMessage): string {
  try {
    const url = new URL(req.url ?? '/ws', 'http://localhost');
    const raw = url.searchParams.get('deviceId');
    if (raw) {
      const parsed = deviceIdSchema.safeParse(raw);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // fallback to ephemeral UUID
  }
  return crypto.randomUUID();
}

export function createAppServer(options: AppServerOptions = {}) {
  const {
    enableSimulator = false,
    rateLimitMs,
    simRateLimitMs = 1_000,
    serveStatic = true,
    persistPath,
    seedSamplePulses = true,
    handleGraceMs,
  } = options;

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '16kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const store = new PulseStore(persistPath, { seed: seedSamplePulses });
  const sessions = new SessionRegistry<TrackedSocket>(handleGraceMs);
  const rateLimiter = new RateLimiter(rateLimitMs);
  const ipRateLimiter = new RateLimiter(rateLimitMs, MAX_PULSES_PER_IP);
  const simRateLimiter = new RateLimiter(simRateLimitMs);

  function sendEvent(ws: WebSocket, event: ServerEvent): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  }

  function broadcast(event: ServerEvent): void {
    const payload = JSON.stringify(event);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  function broadcastPresence(): void {
    broadcast({ type: 'PRESENCE', onlineCount: sessions.activeCount() });
  }

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      onlineCount: sessions.activeCount(),
      pulseCount: store.count(),
      serverTime: Date.now(),
    });
  });

  app.post('/api/simulate-pulse', (req, res) => {
    const ip = getClientIp(req);
    const check = simRateLimiter.check(`sim:${ip}`);
    if (!check.allowed) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Wait a moment before triggering another demo pulse.',
        retryAfterMs: check.retryAfterMs,
      });
      return;
    }

    const rawLng = typeof req.query.lng === 'string' ? Number(req.query.lng) : undefined;
    const nearLng = typeof rawLng === 'number' && Number.isFinite(rawLng) ? rawLng : undefined;

    const pulse = store.add(buildDemoPulseInput(nearLng));
    broadcast({ type: 'NEW_PULSE', pulse });
    res.status(201).json({ pulse });
  });

  wss.on('connection', (rawSocket, req) => {
    const ws = rawSocket as TrackedSocket;
    ws.isAlive = true;
    ws.clientIp = getClientIp(req);
    ws.deviceId = getDeviceId(req);
    ws.ipLocation = resolveIpLocation(req, ws.clientIp);

    const { displacedSocket, restoredUsername } = sessions.registerConnection(ws.deviceId, ws);
    if (displacedSocket && displacedSocket !== ws) {
      sendEvent(displacedSocket, {
        type: 'SESSION_DISPLACED',
        reason: 'Session moved to another tab on this device.',
      });
      displacedSocket.close(WS_CLOSE_DISPLACED, 'Session displaced');
    }

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    sendEvent(ws, {
      type: 'INIT_STATE',
      serverTime: Date.now(),
      onlineCount: sessions.activeCount(),
      pulses: store.getAll(),
      detectedLocation: ws.ipLocation,
      username: restoredUsername,
    });

    broadcastPresence();

    ws.on('message', (data) => {
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(data.toString());
      } catch {
        sendEvent(ws, {
          type: 'ERROR',
          code: 'INVALID_JSON',
          message: 'Malformed transmission payload.',
        });
        return;
      }

      const parsed = clientEventSchema.safeParse(parsedJson);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid transmission.';
        const isClaim =
          typeof parsedJson === 'object' &&
          parsedJson !== null &&
          (parsedJson as { type?: unknown }).type === 'CLAIM_USERNAME';
        sendEvent(ws, {
          type: 'ERROR',
          code: isClaim ? 'USERNAME_INVALID' : 'INVALID_PAYLOAD',
          message: firstIssue,
        });
        return;
      }

      const event = parsed.data;

      if (event.type === 'CLAIM_USERNAME') {
        const result = sessions.claim(ws.deviceId, event.payload.username);
        if (!result.ok) {
          sendEvent(ws, {
            type: 'ERROR',
            code: result.code,
            message: result.message,
          });
          return;
        }
        sendEvent(ws, { type: 'USERNAME_CLAIMED', username: result.username });
        return;
      }

      if (event.type === 'RELEASE_USERNAME') {
        sessions.release(ws.deviceId);
        sendEvent(ws, { type: 'USERNAME_CLAIMED', username: null });
        return;
      }

      // SUBMIT_PULSE requires a claimed username for this device
      const claimedUsername = sessions.getUsername(ws.deviceId);
      if (!claimedUsername) {
        sendEvent(ws, {
          type: 'ERROR',
          code: 'USERNAME_REQUIRED',
          message: 'Claim a @username before sending a transmission.',
        });
        return;
      }

      // deviceId is client-supplied, so the per-IP cap stops rotated IDs from bypassing the limit.
      // Only accepted pulses count, so one device's retries can't lock out others on its network.
      const deviceKey = `${ws.clientIp}:${ws.deviceId}`;
      const retryAfterMs = Math.max(
        rateLimiter.retryAfterMs(deviceKey),
        ipRateLimiter.retryAfterMs(ws.clientIp)
      );
      if (retryAfterMs > 0) {
        const waitSec = Math.max(1, Math.ceil(retryAfterMs / 1000));
        sendEvent(ws, {
          type: 'ERROR',
          code: 'RATE_LIMITED',
          message: `Wait ${waitSec}s before sending another transmission.`,
          retryAfterMs,
        });
        return;
      }
      rateLimiter.record(deviceKey);
      ipRateLimiter.record(ws.clientIp);

      const { payload } = event;
      // Hybrid location enforcement + server-verified username
      const pulseInput = payload.gps
        ? {
            username: claimedUsername,
            city: payload.city,
            country: payload.country,
            lat: payload.gps.lat,
            lng: payload.gps.lng,
            message: payload.message,
            locationSource: 'gps' as const,
          }
        : ws.ipLocation
          ? {
              username: claimedUsername,
              city: ws.ipLocation.city,
              country: ws.ipLocation.country,
              lat: ws.ipLocation.lat,
              lng: ws.ipLocation.lng,
              message: payload.message,
              locationSource: 'ip' as const,
            }
          : {
              username: claimedUsername,
              city: payload.city,
              country: payload.country,
              lat: payload.lat,
              lng: payload.lng,
              message: payload.message,
              locationSource: 'tz' as const,
            };

      const pulse = store.add(pulseInput);
      broadcast({ type: 'NEW_PULSE', pulse });
    });

    ws.on('close', () => {
      if (sessions.unregisterConnection(ws.deviceId, ws)) {
        broadcastPresence();
      }
    });

    ws.on('error', () => {
      ws.terminate();
    });
  });

  const heartbeat = setInterval(() => {
    for (const raw of wss.clients) {
      const ws = raw as TrackedSocket;
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30_000);
  heartbeat.unref();

  const stopSimulator = enableSimulator
    ? startBackgroundSimulator((input) => {
        const pulse = store.add(input);
        broadcast({ type: 'NEW_PULSE', pulse });
      })
    : () => {};

  if (serveStatic) {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const clientDistCandidates = [
      path.resolve(__dirname, '../../../../client/dist'),
      path.resolve(__dirname, '../../client/dist'),
    ];
    const clientDist = clientDistCandidates.find((p) => fs.existsSync(p));
    if (clientDist) {
      app.use(express.static(clientDist));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(clientDist, 'index.html'));
      });
    }
  }

  async function close(): Promise<void> {
    clearInterval(heartbeat);
    stopSimulator();
    store.flush();
    sessions.dispose();
    rateLimiter.dispose();
    ipRateLimiter.dispose();
    simRateLimiter.dispose();
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  return { app, server, wss, store, sessions, close };
}
