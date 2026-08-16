/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'node:fs';

type CoverageThresholds = {
  statements: number;
  branches: number;
  functions: number;
  lines: number;
};

const coverageThresholdsPath = new URL('./config/coverage-thresholds.json', import.meta.url);
const coverageThresholds = JSON.parse(
  readFileSync(coverageThresholdsPath, 'utf8')
) as CoverageThresholds;

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    outDir: 'dist',
    // Source maps stay local/CI artifacts; not part of shipped gzip budget (#605).
    sourcemap: true,
    chunkSizeWarningLimit: 600,
    // Note: Vite 8/Rolldown `output.codeSplitting.groups` did not emit named
    // vendor chunks in this toolchain revision; route-level React.lazy remains
    // the primary split. See ADR-006 for the critical-path budget definition.
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: parseInt(process.env.VITE_DEV_PORT || '5173'),
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
      '/health': {
        target: process.env.VITE_API_TARGET || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    css: true,
    coverage: {
      enabled: false,
      provider: 'v8',
      reportsDirectory: './coverage',
      reporter: ['text', 'text-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts', 'src/main.tsx', 'src/vite-env.d.ts'],
      thresholds: coverageThresholds,
    },
  },
});
