# League Demacia Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Git-managed Electron desktop app foundation for League Demacia with Vue 3, TypeScript, typed IPC, placeholder League domain services, and product-oriented UI shells.

**Architecture:** Use `npm` workspaces with two apps (`apps/desktop`, `apps/renderer`) and three shared packages (`packages/shared`, `packages/platform`, `packages/lol-core`). Electron main assembles services and exposes a typed preload bridge; the Vue renderer consumes only that bridge and renders dashboard/settings/debug flows backed by placeholder services.

**Tech Stack:** Electron, Vite, Vue 3, TypeScript, Pinia, Vue Router, Vitest, npm workspaces, ESLint, Prettier, EditorConfig

---

## File Structure

Planned repository structure after implementation:

```text
league-demacia/
  apps/
    desktop/
      electron.vite.config.ts
      package.json
      tsconfig.json
      src/
        main/
          bootstrap/
            create-window.ts
            register-ipc.ts
            service-container.ts
          index.ts
        preload/
          index.ts
    renderer/
      index.html
      package.json
      tsconfig.json
      vite.config.ts
      src/
        main.ts
        App.vue
        styles/
          tokens.css
          main.css
        router/
          index.ts
        layouts/
          AppShell.vue
        views/
          DashboardView.vue
          MatchView.vue
          ToolsView.vue
          SettingsView.vue
          DebugView.vue
        components/
          cards/
            StatusCard.vue
            QuickPanel.vue
          navigation/
            SideNav.vue
        stores/
          app.ts
          settings.ts
          league.ts
        lib/
          bridge.ts
  packages/
    shared/
      package.json
      tsconfig.json
      src/
        index.ts
        contracts/
          app.ts
          config.ts
          league.ts
        errors/
          app-error.ts
        ipc/
          channels.ts
        result/
          result.ts
      tests/
        result.test.ts
        app-error.test.ts
    platform/
      package.json
      tsconfig.json
      src/
        index.ts
        config/
          config-store.ts
        env/
          app-info.ts
        logging/
          logger.ts
      tests/
        config-store.test.ts
    lol-core/
      package.json
      tsconfig.json
      src/
        index.ts
        domain/
          client-status.ts
          dashboard.ts
        providers/
          league-client-provider.ts
          mock-league-client-provider.ts
        services/
          gameflow-service.ts
          summoner-service.ts
          dashboard-service.ts
      tests/
        mock-league-client-provider.test.ts
        dashboard-service.test.ts
  .editorconfig
  .gitignore
  .prettierrc.json
  eslint.config.js
  package.json
  tsconfig.base.json
  README.md
```

## Implementation Notes

- Prefer `npm` rather than `pnpm` or `yarn` to keep the first setup friction low.
- Use `electron-vite` inside `apps/desktop` so Electron main, preload, and renderer build stay ergonomic without collapsing app/package boundaries.
- Use workspace package names such as `@league-demacia/shared`, `@league-demacia/platform`, and `@league-demacia/lol-core`.
- Keep all renderer-to-main calls behind a single typed bridge object: `window.leagueDemacia`.
- Use `Vitest` for package tests and lightweight renderer/store tests later.

### Task 1: Create Workspace and Tooling Baseline

**Files:**
- Create: `.editorconfig`
- Create: `.gitignore`
- Create: `.prettierrc.json`
- Create: `eslint.config.js`
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `README.md`
- Create: `apps/desktop/package.json`
- Create: `apps/desktop/tsconfig.json`
- Create: `apps/renderer/package.json`
- Create: `apps/renderer/tsconfig.json`
- Create: `apps/renderer/index.html`

- [ ] **Step 1: Write the failing workspace sanity check**

Create `package.json` scripts that reference commands before dependencies exist:

```json
{
  "name": "league-demacia",
  "private": true,
  "version": "0.1.0",
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "npm run dev -w apps/desktop",
    "build": "npm run build --workspaces",
    "lint": "eslint .",
    "typecheck": "tsc -p tsconfig.base.json --noEmit",
    "test": "vitest run"
  }
}
```

- [ ] **Step 2: Run command to verify the workspace is not ready yet**

Run: `npm run lint`
Expected: FAIL with missing `eslint` or missing config/dependencies

- [ ] **Step 3: Add the minimal root/tooling files**

Create these baseline files:

`.editorconfig`
```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

`.gitignore`
```gitignore
node_modules
dist
.DS_Store
coverage
*.log
apps/desktop/dist
apps/renderer/dist
```

`.prettierrc.json`
```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all"
}
```

`tsconfig.base.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "baseUrl": ".",
    "paths": {
      "@league-demacia/shared": ["packages/shared/src/index.ts"],
      "@league-demacia/platform": ["packages/platform/src/index.ts"],
      "@league-demacia/lol-core": ["packages/lol-core/src/index.ts"]
    }
  }
}
```

`README.md`
```md
# League Demacia

League Demacia is a desktop League of Legends assistant built with Electron, Vue 3, and TypeScript.

## Scripts

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
```

- [ ] **Step 4: Install the workspace dependencies**

Run: `npm install`
Expected: PASS and create `package-lock.json`

Install at least:

```text
electron
electron-vite
vite
vue
vue-router
pinia
typescript
eslint
@eslint/js
typescript-eslint
eslint-plugin-vue
prettier
vitest
@vitejs/plugin-vue
```

- [ ] **Step 5: Add app package manifests and TS configs**

Create `apps/desktop/package.json`:

```json
{
  "name": "@league-demacia/desktop",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build"
  }
}
```

Create `apps/renderer/package.json`:

```json
{
  "name": "@league-demacia/renderer",
  "private": true,
  "type": "module"
}
```

Create `apps/desktop/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "types": ["node", "electron"]
  },
  "include": ["src", "electron.vite.config.ts"]
}
```

Create `apps/renderer/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client"]
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 6: Add ESLint configuration**

Create `eslint.config.js` with Vue and TypeScript support:

```js
import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.{ts,tsx,vue}'],
    languageOptions: {
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    rules: {
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**'],
  },
];
```

- [ ] **Step 7: Run baseline verification**

Run:
- `npm run lint`
- `npm run typecheck`

Expected:
- `lint` may still fail because source files are not created yet, but config should load successfully
- `typecheck` should fail only on missing source/package files, not malformed root config

- [ ] **Step 8: Commit the baseline**

Run:

```bash
git add .editorconfig .gitignore .prettierrc.json eslint.config.js package.json package-lock.json tsconfig.base.json README.md apps/desktop/package.json apps/desktop/tsconfig.json apps/renderer/package.json apps/renderer/tsconfig.json apps/renderer/index.html
git commit -m "chore: add workspace baseline"
```

### Task 2: Build Shared Contracts and Result Helpers

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/src/result/result.ts`
- Create: `packages/shared/src/errors/app-error.ts`
- Create: `packages/shared/src/ipc/channels.ts`
- Create: `packages/shared/src/contracts/app.ts`
- Create: `packages/shared/src/contracts/config.ts`
- Create: `packages/shared/src/contracts/league.ts`
- Create: `packages/shared/tests/result.test.ts`
- Create: `packages/shared/tests/app-error.test.ts`

- [ ] **Step 1: Write failing tests for result helpers**

Create `packages/shared/tests/result.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { err, ok } from '../src/result/result';

describe('result helpers', () => {
  it('creates ok results', () => {
    expect(ok({ ready: true })).toEqual({
      ok: true,
      data: { ready: true },
    });
  });

  it('creates error results', () => {
    expect(err({ code: 'TEST', message: 'boom' })).toEqual({
      ok: false,
      error: { code: 'TEST', message: 'boom' },
    });
  });
});
```

Create `packages/shared/tests/app-error.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createAppError } from '../src/errors/app-error';

describe('createAppError', () => {
  it('builds a stable error shape', () => {
    expect(createAppError('LEAGUE_UNSUPPORTED', 'Not ready')).toEqual({
      code: 'LEAGUE_UNSUPPORTED',
      message: 'Not ready',
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:
- `npx vitest run packages/shared/tests/result.test.ts`
- `npx vitest run packages/shared/tests/app-error.test.ts`

Expected: FAIL because the shared package files do not exist yet

- [ ] **Step 3: Implement the shared package**

Create `packages/shared/src/result/result.ts`:

```ts
export interface AppError {
  code: string;
  message: string;
  retryable?: boolean;
  details?: unknown;
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: AppError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err(error: AppError): Result<never> {
  return { ok: false, error };
}
```

Create `packages/shared/src/errors/app-error.ts`:

```ts
import type { AppError } from '../result/result';

export function createAppError(
  code: string,
  message: string,
  details?: unknown,
  retryable?: boolean,
): AppError {
  return {
    code,
    message,
    ...(details === undefined ? {} : { details }),
    ...(retryable === undefined ? {} : { retryable }),
  };
}
```

Create `packages/shared/src/ipc/channels.ts`:

```ts
export const ipcChannels = {
  appGetInfo: 'app:getInfo',
  configGet: 'config:get',
  configSet: 'config:set',
  leagueGetClientStatus: 'league:getClientStatus',
  leagueGetDashboardSnapshot: 'league:getDashboardSnapshot',
} as const;
```

Create `packages/shared/src/contracts/app.ts`:

```ts
export interface AppInfoDto {
  name: string;
  version: string;
  environment: 'development' | 'production';
}
```

Create `packages/shared/src/contracts/config.ts`:

```ts
export interface AppSettings {
  autoLaunchEnabled: boolean;
  preferredRegion: string;
  compactMode: boolean;
}
```

Create `packages/shared/src/contracts/league.ts`:

```ts
export type LeagueClientState = 'offline' | 'mock' | 'unavailable';

export interface LeagueClientStatusDto {
  state: LeagueClientState;
  message: string;
}

export interface LeagueDashboardSnapshotDto {
  clientStatus: LeagueClientStatusDto;
  lastUpdatedAt: string;
}
```

Create `packages/shared/src/index.ts`:

```ts
export * from './contracts/app';
export * from './contracts/config';
export * from './contracts/league';
export * from './errors/app-error';
export * from './ipc/channels';
export * from './result/result';
```

- [ ] **Step 4: Add package metadata**

Create `packages/shared/package.json`:

```json
{
  "name": "@league-demacia/shared",
  "private": true,
  "type": "module"
}
```

Create `packages/shared/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "tests"]
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run:
- `npx vitest run packages/shared/tests/result.test.ts`
- `npx vitest run packages/shared/tests/app-error.test.ts`

Expected: PASS

- [ ] **Step 6: Commit the shared package**

Run:

```bash
git add packages/shared
git commit -m "feat: add shared contracts and result helpers"
```

### Task 3: Add Platform Services for App Info and Config Storage

**Files:**
- Create: `packages/platform/package.json`
- Create: `packages/platform/tsconfig.json`
- Create: `packages/platform/src/index.ts`
- Create: `packages/platform/src/env/app-info.ts`
- Create: `packages/platform/src/logging/logger.ts`
- Create: `packages/platform/src/config/config-store.ts`
- Create: `packages/platform/tests/config-store.test.ts`

- [ ] **Step 1: Write the failing config store test**

Create `packages/platform/tests/config-store.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createInMemoryConfigStore } from '../src/config/config-store';

describe('config store', () => {
  it('persists settings values in memory', async () => {
    const store = createInMemoryConfigStore();

    await store.set({
      autoLaunchEnabled: true,
      preferredRegion: 'CN',
      compactMode: false,
    });

    await expect(store.get()).resolves.toEqual({
      autoLaunchEnabled: true,
      preferredRegion: 'CN',
      compactMode: false,
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run packages/platform/tests/config-store.test.ts`
Expected: FAIL because the platform package does not exist yet

- [ ] **Step 3: Implement the platform package**

Create `packages/platform/src/config/config-store.ts`:

```ts
import type { AppSettings } from '@league-demacia/shared';

const defaultSettings: AppSettings = {
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
};

export interface ConfigStore {
  get(): Promise<AppSettings>;
  set(settings: AppSettings): Promise<AppSettings>;
}

export function createInMemoryConfigStore(
  initial: AppSettings = defaultSettings,
): ConfigStore {
  let current = initial;

  return {
    async get() {
      return current;
    },
    async set(settings) {
      current = settings;
      return current;
    },
  };
}
```

Create `packages/platform/src/env/app-info.ts`:

```ts
import type { AppInfoDto } from '@league-demacia/shared';

export function createAppInfo(version: string): AppInfoDto {
  return {
    name: 'League Demacia',
    version,
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  };
}
```

Create `packages/platform/src/logging/logger.ts`:

```ts
export interface Logger {
  info(message: string, details?: unknown): void;
  error(message: string, details?: unknown): void;
}

export function createConsoleLogger(): Logger {
  return {
    info(message, details) {
      console.info(message, details);
    },
    error(message, details) {
      console.error(message, details);
    },
  };
}
```

Create `packages/platform/src/index.ts`:

```ts
export * from './config/config-store';
export * from './env/app-info';
export * from './logging/logger';
```

- [ ] **Step 4: Add package metadata**

Create `packages/platform/package.json`:

```json
{
  "name": "@league-demacia/platform",
  "private": true,
  "type": "module"
}
```

Create `packages/platform/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "tests"]
}
```

- [ ] **Step 5: Run the platform test**

Run: `npx vitest run packages/platform/tests/config-store.test.ts`
Expected: PASS

- [ ] **Step 6: Commit the platform package**

Run:

```bash
git add packages/platform
git commit -m "feat: add platform services"
```

### Task 4: Add Placeholder League Domain Package

**Files:**
- Create: `packages/lol-core/package.json`
- Create: `packages/lol-core/tsconfig.json`
- Create: `packages/lol-core/src/index.ts`
- Create: `packages/lol-core/src/domain/client-status.ts`
- Create: `packages/lol-core/src/domain/dashboard.ts`
- Create: `packages/lol-core/src/providers/league-client-provider.ts`
- Create: `packages/lol-core/src/providers/mock-league-client-provider.ts`
- Create: `packages/lol-core/src/services/dashboard-service.ts`
- Create: `packages/lol-core/src/services/gameflow-service.ts`
- Create: `packages/lol-core/src/services/summoner-service.ts`
- Create: `packages/lol-core/tests/mock-league-client-provider.test.ts`
- Create: `packages/lol-core/tests/dashboard-service.test.ts`

- [ ] **Step 1: Write failing tests for placeholder League behavior**

Create `packages/lol-core/tests/mock-league-client-provider.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createMockLeagueClientProvider } from '../src/providers/mock-league-client-provider';

describe('mock league client provider', () => {
  it('returns a mock client status', async () => {
    const provider = createMockLeagueClientProvider();
    await expect(provider.getClientStatus()).resolves.toEqual({
      state: 'mock',
      message: 'LCU integration not enabled yet',
    });
  });
});
```

Create `packages/lol-core/tests/dashboard-service.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createDashboardService } from '../src/services/dashboard-service';
import { createMockLeagueClientProvider } from '../src/providers/mock-league-client-provider';

describe('dashboard service', () => {
  it('builds a dashboard snapshot', async () => {
    const service = createDashboardService(createMockLeagueClientProvider());
    const snapshot = await service.getSnapshot();

    expect(snapshot.clientStatus.state).toBe('mock');
    expect(snapshot.lastUpdatedAt).toMatch(/T/);
  });
});
```

- [ ] **Step 2: Run the failing tests**

Run:
- `npx vitest run packages/lol-core/tests/mock-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/dashboard-service.test.ts`

Expected: FAIL because the package does not exist yet

- [ ] **Step 3: Implement provider and service interfaces**

Create `packages/lol-core/src/providers/league-client-provider.ts`:

```ts
import type { LeagueClientStatusDto } from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
}
```

Create `packages/lol-core/src/providers/mock-league-client-provider.ts`:

```ts
import type { LeagueClientProvider } from './league-client-provider';

export function createMockLeagueClientProvider(): LeagueClientProvider {
  return {
    async getClientStatus() {
      return {
        state: 'mock',
        message: 'LCU integration not enabled yet',
      };
    },
  };
}
```

Create `packages/lol-core/src/services/dashboard-service.ts`:

```ts
import type { LeagueDashboardSnapshotDto } from '@league-demacia/shared';
import type { LeagueClientProvider } from '../providers/league-client-provider';

export interface DashboardService {
  getSnapshot(): Promise<LeagueDashboardSnapshotDto>;
}

export function createDashboardService(
  provider: LeagueClientProvider,
): DashboardService {
  return {
    async getSnapshot() {
      return {
        clientStatus: await provider.getClientStatus(),
        lastUpdatedAt: new Date().toISOString(),
      };
    },
  };
}
```

Create `packages/lol-core/src/services/gameflow-service.ts`:

```ts
export interface GameflowService {
  getPhase(): Promise<'unavailable'>;
}

export function createGameflowService(): GameflowService {
  return {
    async getPhase() {
      return 'unavailable';
    },
  };
}
```

Create `packages/lol-core/src/services/summoner-service.ts`:

```ts
export interface SummonerService {
  getCurrentSummoner(): Promise<null>;
}

export function createSummonerService(): SummonerService {
  return {
    async getCurrentSummoner() {
      return null;
    },
  };
}
```

Create `packages/lol-core/src/domain/client-status.ts`:

```ts
export type LocalClientState = 'offline' | 'mock' | 'unavailable';
```

Create `packages/lol-core/src/domain/dashboard.ts`:

```ts
export interface DashboardModuleStatus {
  id: string;
  title: string;
  enabled: boolean;
}
```

Create `packages/lol-core/src/index.ts`:

```ts
export * from './providers/league-client-provider';
export * from './providers/mock-league-client-provider';
export * from './services/dashboard-service';
export * from './services/gameflow-service';
export * from './services/summoner-service';
```

- [ ] **Step 4: Add package metadata**

Create `packages/lol-core/package.json`:

```json
{
  "name": "@league-demacia/lol-core",
  "private": true,
  "type": "module"
}
```

Create `packages/lol-core/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "tests"]
}
```

- [ ] **Step 5: Run the League package tests**

Run:
- `npx vitest run packages/lol-core/tests/mock-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/dashboard-service.test.ts`

Expected: PASS

- [ ] **Step 6: Commit the League domain package**

Run:

```bash
git add packages/lol-core
git commit -m "feat: add placeholder league domain services"
```

### Task 5: Build Electron Main, Preload, and Typed IPC

**Files:**
- Create: `apps/desktop/electron.vite.config.ts`
- Create: `apps/desktop/src/main/index.ts`
- Create: `apps/desktop/src/main/bootstrap/create-window.ts`
- Create: `apps/desktop/src/main/bootstrap/service-container.ts`
- Create: `apps/desktop/src/main/bootstrap/register-ipc.ts`
- Create: `apps/desktop/src/preload/index.ts`
- Modify: `apps/desktop/package.json`

- [ ] **Step 1: Write the failing IPC registration test by booting typecheck**

Add script placeholders to `apps/desktop/package.json` and rely on missing source files:

```json
{
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "typecheck": "tsc -p tsconfig.json --noEmit"
  }
}
```

- [ ] **Step 2: Run desktop typecheck to verify it fails**

Run: `npm run typecheck -w apps/desktop`
Expected: FAIL because `src/main/index.ts` and related modules do not exist

- [ ] **Step 3: Implement the service container**

Create `apps/desktop/src/main/bootstrap/service-container.ts`:

```ts
import { createMockLeagueClientProvider, createDashboardService } from '@league-demacia/lol-core';
import { createInMemoryConfigStore, createConsoleLogger, createAppInfo } from '@league-demacia/platform';

export function createServiceContainer(appVersion: string) {
  const logger = createConsoleLogger();
  const configStore = createInMemoryConfigStore();
  const leagueClientProvider = createMockLeagueClientProvider();
  const dashboardService = createDashboardService(leagueClientProvider);
  const appInfo = createAppInfo(appVersion);

  return {
    logger,
    configStore,
    leagueClientProvider,
    dashboardService,
    appInfo,
  };
}
```

- [ ] **Step 4: Implement window creation and IPC registration**

Create `apps/desktop/src/main/bootstrap/create-window.ts`:

```ts
import { BrowserWindow } from 'electron';
import { join } from 'node:path';

export function createMainWindow() {
  return new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1180,
    minHeight: 720,
    title: 'League Demacia',
    backgroundColor: '#0d1526',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
}
```

Create `apps/desktop/src/main/bootstrap/register-ipc.ts`:

```ts
import { ipcMain } from 'electron';
import { ipcChannels, ok } from '@league-demacia/shared';

export function registerIpcHandlers(container: ReturnType<typeof import('./service-container').createServiceContainer>) {
  ipcMain.handle(ipcChannels.appGetInfo, async () => ok(container.appInfo));
  ipcMain.handle(ipcChannels.configGet, async () => ok(await container.configStore.get()));
  ipcMain.handle(ipcChannels.configSet, async (_event, settings) => ok(await container.configStore.set(settings)));
  ipcMain.handle(ipcChannels.leagueGetClientStatus, async () => ok(await container.leagueClientProvider.getClientStatus()));
  ipcMain.handle(ipcChannels.leagueGetDashboardSnapshot, async () => ok(await container.dashboardService.getSnapshot()));
}
```

- [ ] **Step 5: Implement Electron bootstrap and preload bridge**

Create `apps/desktop/src/preload/index.ts`:

```ts
import { contextBridge, ipcRenderer } from 'electron';
import { ipcChannels } from '@league-demacia/shared';

const api = {
  getAppInfo: () => ipcRenderer.invoke(ipcChannels.appGetInfo),
  getSettings: () => ipcRenderer.invoke(ipcChannels.configGet),
  setSettings: (settings: unknown) => ipcRenderer.invoke(ipcChannels.configSet, settings),
  getLeagueClientStatus: () => ipcRenderer.invoke(ipcChannels.leagueGetClientStatus),
  getLeagueDashboardSnapshot: () => ipcRenderer.invoke(ipcChannels.leagueGetDashboardSnapshot),
};

contextBridge.exposeInMainWorld('leagueDemacia', api);
```

Create `apps/desktop/src/main/index.ts`:

```ts
import { app } from 'electron';
import { createMainWindow } from './bootstrap/create-window';
import { registerIpcHandlers } from './bootstrap/register-ipc';
import { createServiceContainer } from './bootstrap/service-container';

const container = createServiceContainer(app.getVersion());

app.whenReady().then(() => {
  registerIpcHandlers(container);
  const window = createMainWindow();

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile('index.html');
  }
});
```

Create `apps/desktop/electron.vite.config.ts`:

```ts
import { defineConfig } from 'electron-vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';

export default defineConfig({
  main: {
    build: {
      outDir: 'dist/main',
    },
  },
  preload: {
    build: {
      outDir: 'dist/preload',
    },
  },
  renderer: {
    root: resolve(__dirname, '../renderer'),
    plugins: [vue()],
    resolve: {
      alias: {
        '@': resolve(__dirname, '../renderer/src'),
      },
    },
  },
});
```

- [ ] **Step 6: Run desktop typecheck/build**

Run:
- `npm run typecheck -w apps/desktop`
- `npm run build -w apps/desktop`

Expected:
- `typecheck`: PASS
- `build`: PASS or reveal only renderer-missing issues that Task 6 will resolve

- [ ] **Step 7: Commit the desktop shell**

Run:

```bash
git add apps/desktop
git commit -m "feat: add electron shell and typed ipc bridge"
```

### Task 6: Build the Vue Renderer Shell

**Files:**
- Create: `apps/renderer/vite.config.ts`
- Create: `apps/renderer/src/main.ts`
- Create: `apps/renderer/src/App.vue`
- Create: `apps/renderer/src/styles/tokens.css`
- Create: `apps/renderer/src/styles/main.css`
- Create: `apps/renderer/src/router/index.ts`
- Create: `apps/renderer/src/layouts/AppShell.vue`
- Create: `apps/renderer/src/views/DashboardView.vue`
- Create: `apps/renderer/src/views/MatchView.vue`
- Create: `apps/renderer/src/views/ToolsView.vue`
- Create: `apps/renderer/src/views/SettingsView.vue`
- Create: `apps/renderer/src/views/DebugView.vue`
- Create: `apps/renderer/src/components/cards/StatusCard.vue`
- Create: `apps/renderer/src/components/cards/QuickPanel.vue`
- Create: `apps/renderer/src/components/navigation/SideNav.vue`

- [ ] **Step 1: Write the failing renderer boot command**

Create `apps/renderer/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>League Demacia</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 2: Run renderer build to verify it fails**

Run: `npm run build -w apps/desktop`
Expected: FAIL because renderer source files do not exist yet

- [ ] **Step 3: Implement the renderer entry and router**

Create `apps/renderer/src/main.ts`:

```ts
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { router } from './router';
import './styles/tokens.css';
import './styles/main.css';

createApp(App).use(createPinia()).use(router).mount('#app');
```

Create `apps/renderer/src/router/index.ts`:

```ts
import { createRouter, createWebHashHistory } from 'vue-router';
import DashboardView from '@/views/DashboardView.vue';
import MatchView from '@/views/MatchView.vue';
import ToolsView from '@/views/ToolsView.vue';
import SettingsView from '@/views/SettingsView.vue';
import DebugView from '@/views/DebugView.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', component: DashboardView },
    { path: '/match', component: MatchView },
    { path: '/tools', component: ToolsView },
    { path: '/settings', component: SettingsView },
    { path: '/debug', component: DebugView },
  ],
});
```

- [ ] **Step 4: Implement the shell and placeholder views**

Create `apps/renderer/src/App.vue`:

```vue
<template>
  <AppShell />
</template>

<script setup lang="ts">
import AppShell from '@/layouts/AppShell.vue';
</script>
```

Create `apps/renderer/src/layouts/AppShell.vue`:

```vue
<template>
  <div class="app-shell">
    <SideNav />
    <main class="app-content">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import SideNav from '@/components/navigation/SideNav.vue';
</script>
```

Create `apps/renderer/src/views/MatchView.vue` and `ToolsView.vue` as simple placeholders:

```vue
<template>
  <section class="page-panel">
    <h1>Coming Soon</h1>
    <p>This module is reserved for future League assistant features.</p>
  </section>
</template>
```

- [ ] **Step 5: Implement the visual language**

Create `apps/renderer/src/styles/tokens.css`:

```css
:root {
  --bg-root: #09111f;
  --bg-panel: rgba(13, 21, 38, 0.88);
  --bg-soft: rgba(23, 35, 58, 0.92);
  --text-primary: #f3f6fb;
  --text-secondary: #9fb2c8;
  --accent: #c9a45c;
  --accent-soft: rgba(201, 164, 92, 0.16);
  --border: rgba(160, 186, 212, 0.12);
}
```

Create `apps/renderer/src/styles/main.css` with app shell, card, grid, typography, and responsive layout rules.

- [ ] **Step 6: Run renderer build**

Run: `npm run build -w apps/desktop`
Expected: PASS or fail only on missing bridge/store wiring to be added next

- [ ] **Step 7: Commit the renderer shell**

Run:

```bash
git add apps/renderer
git commit -m "feat: add renderer shell and product layout"
```

### Task 7: Wire Stores and Bridge-Backed Views

**Files:**
- Create: `apps/renderer/src/lib/bridge.ts`
- Create: `apps/renderer/src/stores/app.ts`
- Create: `apps/renderer/src/stores/settings.ts`
- Create: `apps/renderer/src/stores/league.ts`
- Modify: `apps/renderer/src/views/DashboardView.vue`
- Modify: `apps/renderer/src/views/SettingsView.vue`
- Modify: `apps/renderer/src/views/DebugView.vue`
- Modify: `apps/renderer/src/components/cards/StatusCard.vue`
- Modify: `apps/renderer/src/components/cards/QuickPanel.vue`

- [ ] **Step 1: Write the failing store smoke test or typecheck**

If renderer tests are not set up yet, use typecheck as the failing signal.

Run: `npm run build -w apps/desktop`
Expected: FAIL or incomplete UI because views are still placeholders and do not consume the bridge

- [ ] **Step 2: Add the typed global bridge helper**

Create `apps/renderer/src/lib/bridge.ts`:

```ts
import type {
  AppInfoDto,
  AppSettings,
  LeagueClientStatusDto,
  LeagueDashboardSnapshotDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueDemaciaBridge {
  getAppInfo(): Promise<Result<AppInfoDto>>;
  getSettings(): Promise<Result<AppSettings>>;
  setSettings(settings: AppSettings): Promise<Result<AppSettings>>;
  getLeagueClientStatus(): Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot(): Promise<Result<LeagueDashboardSnapshotDto>>;
}

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}

export function getBridge(): LeagueDemaciaBridge {
  return window.leagueDemacia;
}
```

- [ ] **Step 3: Implement Pinia stores**

Create `apps/renderer/src/stores/app.ts`:

```ts
import { defineStore } from 'pinia';
import { getBridge } from '@/lib/bridge';

export const useAppStore = defineStore('app', {
  state: () => ({
    name: '',
    version: '',
    environment: '',
  }),
  actions: {
    async hydrate() {
      const result = await getBridge().getAppInfo();
      if (result.ok) {
        this.name = result.data.name;
        this.version = result.data.version;
        this.environment = result.data.environment;
      }
    },
  },
});
```

Create `apps/renderer/src/stores/settings.ts` and `league.ts` with the same pattern for config and dashboard data.

- [ ] **Step 4: Replace placeholder views with bridge-backed content**

`DashboardView.vue` should:
- fetch league snapshot on mount
- show status card
- show quick panels for Match, Tools, Settings

`SettingsView.vue` should:
- load settings on mount
- allow toggling `autoLaunchEnabled` and `compactMode`
- allow changing `preferredRegion`
- save through the bridge

`DebugView.vue` should:
- show app name/version/environment
- show current settings JSON
- show current league snapshot JSON

- [ ] **Step 5: Add renderer components**

`StatusCard.vue` should accept:

```ts
defineProps<{
  title: string;
  state: string;
  message: string;
}>();
```

`QuickPanel.vue` should accept:

```ts
defineProps<{
  title: string;
  description: string;
  route: string;
}>();
```

- [ ] **Step 6: Run full app verification**

Run:
- `npm run typecheck`
- `npm run build`

Expected: PASS

- [ ] **Step 7: Commit the bridge-backed UI**

Run:

```bash
git add apps/renderer
git commit -m "feat: wire bridge-backed stores and views"
```

### Task 8: Final Cleanup, Verification, and Documentation

**Files:**
- Modify: `README.md`
- Modify: `package.json`
- Modify: `apps/desktop/package.json`
- Modify: `apps/renderer/package.json`

- [ ] **Step 1: Tighten root scripts**

Ensure root `package.json` scripts are final:

```json
{
  "scripts": {
    "dev": "npm run dev -w apps/desktop",
    "build": "npm run build -w apps/desktop",
    "lint": "eslint .",
    "typecheck": "tsc -p tsconfig.base.json --noEmit && npm run typecheck -w apps/desktop",
    "test": "vitest run"
  }
}
```

- [ ] **Step 2: Update README with exact usage**

Document:
- project layout
- why `lol-core` is placeholder-only for now
- how to run dev/build/test
- future LCU integration direction

- [ ] **Step 3: Run final verification**

Run:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

Expected: PASS on all commands

- [ ] **Step 4: Inspect Git state**

Run: `git status --short`
Expected: empty output

- [ ] **Step 5: Commit the finished foundation**

Run:

```bash
git add README.md package.json apps/desktop/package.json apps/renderer/package.json
git commit -m "chore: finalize league demacia foundation"
```

## Risks to Watch During Implementation

- `electron-vite` path resolution between `apps/desktop` and `apps/renderer` can be picky; verify preload and renderer root paths early.
- Root `tsc -p tsconfig.base.json --noEmit` is not enough by itself for a workspace monorepo; if it becomes noisy, replace it with explicit project references or workspace-level `typecheck` scripts.
- Flat ESLint config for `.vue` files may need a Vue parser bridge if the initial config reports parser issues.
- `process.env.NODE_ENV` typing in shared/platform code may require `@types/node` or Electron/Node type exposure in package tsconfigs.
- In-memory config storage is intentional for the first pass, but it should be kept behind the `ConfigStore` interface so later file-backed persistence is a drop-in replacement.

## Definition of Done

- Git repo remains clean and readable with meaningful commit history
- `npm install` works from the root
- `npm run dev` launches the Electron app with the Vue renderer
- Dashboard, Settings, and Debug pages render real bridge-backed data
- `window.leagueDemacia` is the only renderer entrypoint to desktop capabilities
- `packages/lol-core` contains placeholder League abstractions ready for real providers later
- `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all pass
