import path from 'node:path';
import { createAppServer } from './app.js';

const PORT = Number(process.env.PORT ?? 3001);
const ENABLE_SIMULATOR = process.env.ENABLE_SIMULATOR === 'true';
const PERSIST_PULSES = process.env.PERSIST_PULSES !== 'false';
const SEED_SAMPLE_PULSES =
  process.env.SEED_SAMPLE_PULSES !== undefined
    ? process.env.SEED_SAMPLE_PULSES === 'true'
    : process.env.NODE_ENV !== 'production';
const DATA_DIR = process.env.DATA_DIR ?? path.resolve(process.cwd(), 'data');
const DATA_FILE = process.env.DATA_FILE ?? path.join(DATA_DIR, 'pulses.json');

const { server, close } = createAppServer({
  enableSimulator: ENABLE_SIMULATOR,
  persistPath: PERSIST_PULSES ? DATA_FILE : undefined,
  seedSamplePulses: SEED_SAMPLE_PULSES,
});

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
