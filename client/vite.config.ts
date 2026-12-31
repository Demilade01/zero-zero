import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/ws': {
        target: 'ws://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('world-atlas') || id.includes('topojson-client')) {
            return 'vendor-geo';
          }
          if (
            id.includes('react-globe.gl') ||
            id.includes('globe.gl') ||
            id.includes('three') ||
            id.includes('d3-')
          ) {
            return 'vendor-3d';
          }
          if (id.includes('react') || id.includes('@radix-ui')) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
});
