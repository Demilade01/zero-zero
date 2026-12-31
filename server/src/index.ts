import { createAppServer } from './app.js';

const PORT = Number(process.env.PORT ?? 3001);
const ENABLE_SIMULATOR = process.env.ENABLE_SIMULATOR === 'true';

const { server, close } = createAppServer({ enableSimulator: ENABLE_SIMULATOR });

server.listen(PORT, () => {
  console.log(`[00:00 server] listening on http://localhost:${PORT} (ws: /ws)`);
  if (ENABLE_SIMULATOR) {
    console.log('[00:00 server] background simulator enabled');
  }
});

function shutdown(): void {
  void close().finally(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
