import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import type { DetectedLocation, ServerEvent } from '../../shared/types.js';
import { PulseStore } from './store.js';
import { RateLimiter, clientEventSchema } from './validation.js';
import { buildDemoPulseInput, startBackgroundSimulator } from './simulator.js';
import { resolveIpLocation } from './geoip.js';

export interface AppServerOptions {
  enableSimulator?: boolean;
  rateLimitMs?: number;
  simRateLimitMs?: number;
  serveStatic?: boolean;
  persistPath?: string;
  seedSamplePulses?: boolean;
}

interface TrackedSocket extends WebSocket {
  isAlive: boolean;
  clientIp: string;
  ipLocation: DetectedLocation | null;
}

function getClientIp(req: http.IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

export function createAppServer(options: AppServerOptions = {}) {
  const {
    enableSimulator = false,
    rateLimitMs,
    simRateLimitMs = 1_000,
    serveStatic = true,
    persistPath,
    seedSamplePulses = true,
  } = options;

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '16kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const store = new PulseStore(persistPath, { seed: seedSamplePulses });
  const rateLimiter = new RateLimiter(rateLimitMs);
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
    broadcast({ type: 'PRESENCE', onlineCount: wss.clients.size });
  }

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      onlineCount: wss.clients.size,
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
    ws.ipLocation = resolveIpLocation(req, ws.clientIp);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    sendEvent(ws, {
      type: 'INIT_STATE',
      serverTime: Date.now(),
      onlineCount: wss.clients.size,
      pulses: store.getAll(),
      detectedLocation: ws.ipLocation,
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
        sendEvent(ws, {
          type: 'ERROR',
          code: 'INVALID_PAYLOAD',
          message: firstIssue,
        });
        return;
      }

      const limit = rateLimiter.check(ws.clientIp);
      if (!limit.allowed) {
        const waitSec = Math.max(1, Math.ceil(limit.retryAfterMs / 1000));
        sendEvent(ws, {
          type: 'ERROR',
          code: 'RATE_LIMITED',
          message: `Wait ${waitSec}s before sending another transmission.`,
          retryAfterMs: limit.retryAfterMs,
        });
        return;
      }

      const { payload } = parsed.data;
      // Hybrid location enforcement:
      // 1. Exact browser GPS coordinates when user opted in
      // 2. Server-resolved IP location (overrides client coords so cities can't be spoofed)
      // 3. Localhost/private IP fallback to client timezone-detected city
      const pulseInput = payload.gps
        ? {
            city: payload.city,
            country: payload.country,
            lat: payload.gps.lat,
            lng: payload.gps.lng,
            message: payload.message,
            locationSource: 'gps' as const,
          }
        : ws.ipLocation
          ? {
              city: ws.ipLocation.city,
              country: ws.ipLocation.country,
              lat: ws.ipLocation.lat,
              lng: ws.ipLocation.lng,
              message: payload.message,
              locationSource: 'ip' as const,
            }
          : {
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
      broadcastPresence();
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
    rateLimiter.dispose();
    simRateLimiter.dispose();
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  return { app, server, wss, store, close };
}
