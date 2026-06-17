import { defineConfig } from 'electron-vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';

const workspaceAliases = {
  '@league-demacia/shared': resolve(__dirname, '../../packages/shared/src/index.ts'),
  '@league-demacia/platform': resolve(
    __dirname,
    '../../packages/platform/src/index.ts',
  ),
  '@league-demacia/lol-core': resolve(
    __dirname,
    '../../packages/lol-core/src/index.ts',
  ),
};

export default defineConfig({
  main: {
    resolve: {
      alias: workspaceAliases,
    },
    build: {
      outDir: 'dist/main',
    },
  },
  preload: {
    resolve: {
      alias: workspaceAliases,
    },
    build: {
      outDir: 'dist/preload',
    },
  },
  renderer: {
    root: resolve(__dirname, '../renderer'),
    plugins: [vue()],
    build: {
      rollupOptions: {
        input: resolve(__dirname, '../renderer/index.html'),
      },
    },
    resolve: {
      alias: {
        ...workspaceAliases,
        '@': resolve(__dirname, '../renderer/src'),
      },
    },
  },
});
