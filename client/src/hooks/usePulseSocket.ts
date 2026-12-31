import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientEvent,
  ConnectionStatus,
  DetectedLocation,
  Pulse,
  ServerEvent,
  SubmitPulsePayload,
} from '@shared/types';

const BACKOFF_STEPS_MS = [1000, 2000, 4000, 8000, 15000];

function buildWsUrl(): string {
  // In Vite dev, connect directly to the local Express/ws port to bypass Vite's
  // http-proxy WS tunnel (which logs ECONNABORTED on Windows during tab reloads).
  if (import.meta.env.DEV) {
    return `ws://${window.location.hostname}:3001/ws`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export function usePulseSocket() {
  const [status, setStatus] = useState<ConnectionStatus>('RECONNECTING');
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);
  const [detectedLocation, setDetectedLocation] = useState<DetectedLocation | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [latestIncoming, setLatestIncoming] = useState<Pulse | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const attemptRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef<boolean>(false);

  const showError = useCallback((message: string) => {
    setLastError(message);
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
    }
    errorTimerRef.current = window.setTimeout(() => {
      setLastError(null);
    }, 5000);
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;

    try {
      const ws = new WebSocket(buildWsUrl());
      socketRef.current = ws;

      ws.onopen = () => {
        if (socketRef.current !== ws) {
          ws.close();
          return;
        }
        attemptRef.current = 0;
        setStatus('LIVE');
      };

      ws.onmessage = (event) => {
        if (socketRef.current !== ws) return;
        let msg: ServerEvent;
        try {
          msg = JSON.parse(event.data) as ServerEvent;
        } catch {
          return;
        }

        switch (msg.type) {
          case 'INIT_STATE':
            setServerTimeOffset(msg.serverTime - Date.now());
            setOnlineCount(msg.onlineCount);
            setPulses(msg.pulses);
            setDetectedLocation(msg.detectedLocation ?? null);
            setStatus('LIVE');
            break;
          case 'NEW_PULSE':
            setPulses((prev) => {
              if (prev.some((p) => p.id === msg.pulse.id)) return prev;
              const next = [...prev, msg.pulse];
              return next.length > 100 ? next.slice(next.length - 100) : next;
            });
            setLatestIncoming(msg.pulse);
            break;
          case 'PRESENCE':
            setOnlineCount(msg.onlineCount);
            break;
          case 'ERROR':
            showError(msg.message);
            break;
        }
      };

      ws.onclose = () => {
        if (socketRef.current !== ws) return;
        socketRef.current = null;
        if (unmountedRef.current) return;

        const idx = Math.min(attemptRef.current, BACKOFF_STEPS_MS.length - 1);
        const delay = BACKOFF_STEPS_MS[idx];
        attemptRef.current += 1;
        setStatus(attemptRef.current >= 4 ? 'OFFLINE' : 'RECONNECTING');

        reconnectTimerRef.current = window.setTimeout(() => {
          connect();
        }, delay);
      };

      ws.onerror = () => {
        if (socketRef.current !== ws) return;
        ws.close();
      };
    } catch {
      setStatus('OFFLINE');
    }
  }, [showError]);

  useEffect(() => {
    unmountedRef.current = false;
    // Defer connection by one macrotask so React 18 StrictMode's synchronous
    // mount -> unmount -> remount never aborts a half-open WS handshake.
    const initialTimer = window.setTimeout(() => {
      if (!unmountedRef.current) {
        connect();
      }
    }, 0);

    return () => {
      unmountedRef.current = true;
      window.clearTimeout(initialTimer);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
      }
      const existing = socketRef.current;
      socketRef.current = null;
      if (existing && existing.readyState === WebSocket.OPEN) {
        existing.close();
      } else if (existing && existing.readyState === WebSocket.CONNECTING) {
        existing.onopen = () => existing.close();
      }
    };
  }, [connect]);

  const sendPulse = useCallback(
    (payload: SubmitPulsePayload): boolean => {
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        showError('Connection lost. Reconnecting...');
        return false;
      }

      const event: ClientEvent = { type: 'SUBMIT_PULSE', payload };
      ws.send(JSON.stringify(event));
      return true;
    },
    [showError]
  );

  const triggerDemoPulse = useCallback(
    async (nearLng?: number) => {
      try {
        const qs =
          typeof nearLng === 'number' && Number.isFinite(nearLng)
            ? `?lng=${encodeURIComponent(nearLng.toFixed(2))}`
            : '';
        const res = await fetch(`/api/simulate-pulse${qs}`, { method: 'POST' });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          showError(body?.message ?? 'Could not trigger demo pulse.');
        }
      } catch {
        showError('Failed to reach server for demo pulse.');
      }
    },
    [showError]
  );

  return {
    status,
    onlineCount,
    pulses,
    latestIncoming,
    serverTimeOffset,
    detectedLocation,
    lastError,
    sendPulse,
    triggerDemoPulse,
    clearError: () => setLastError(null),
  };
}
