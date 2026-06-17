import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@league-demacia/shared': fileURLToPath(
        new URL('./packages/shared/src/index.ts', import.meta.url),
      ),
      '@league-demacia/platform': fileURLToPath(
        new URL('./packages/platform/src/index.ts', import.meta.url),
      ),
      '@league-demacia/lol-core': fileURLToPath(
        new URL('./packages/lol-core/src/index.ts', import.meta.url),
      ),
      '@': fileURLToPath(new URL('./apps/renderer/src', import.meta.url)),
    },
  },
  test: {
    root: rootDir,
  },
});
