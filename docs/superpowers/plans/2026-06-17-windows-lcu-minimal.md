# Windows LCU Minimal Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the first real Windows-only League Client integration to League Demacia by reading the League lockfile, issuing authenticated local LCU requests, and surfacing real client status, current summoner, and gameflow phase through the existing desktop-to-renderer bridge.

**Architecture:** Keep Windows lockfile discovery in `packages/platform`, real LCU request logic in `packages/lol-core`, service assembly and IPC in `apps/desktop`, and data presentation in `apps/renderer`. This preserves the current layered design while replacing the placeholder mock path with a real read-only client integration.

**Tech Stack:** TypeScript, Electron, Electron Vite, Vue 3, Pinia, Vitest, local HTTPS requests to the League Client Update API (LCU)

---

## File Structure

Planned file additions and modifications for this implementation:

```text
docs/superpowers/plans/
  2026-06-17-windows-lcu-minimal.md

packages/shared/
  src/contracts/
    league.ts                # extend with current summoner + gameflow DTOs
  src/errors/
    app-error.ts             # reuse existing helper; no shape change expected
  tests/
    result.test.ts           # unchanged

packages/platform/
  src/windows/
    league-lockfile.ts       # Windows lockfile discovery + parsing
  src/index.ts               # export new lockfile reader pieces
  tests/
    league-lockfile.test.ts  # parsing + failure cases

packages/lol-core/
  src/providers/
    league-client-provider.ts
    mock-league-client-provider.ts
    lcu-league-client-provider.ts   # real provider
  src/services/
    summoner-service.ts
    gameflow-service.ts
    dashboard-service.ts
  tests/
    lcu-league-client-provider.test.ts

apps/desktop/
  src/main/bootstrap/
    service-container.ts     # switch to real provider assembly
    register-ipc.ts          # add new IPC handlers
  src/preload/index.ts       # expose new bridge methods

apps/renderer/
  src/lib/bridge.ts          # extend renderer bridge interface
  src/stores/
    league.ts                # extend league store with summoner/gameflow
  src/views/
    DashboardView.vue        # show real status, summoner, and gameflow
    DebugView.vue            # surface current summoner + gameflow payloads
```

## Implementation Notes

- Windows only means this plan can intentionally use Windows-specific path handling and return structured “unsupported/unavailable” results outside the intended environment.
- Keep `mock-league-client-provider.ts` in place for tests and fallback behavior.
- Avoid polling, subscriptions, and runtime background refresh. This milestone is about one-shot real reads through the existing bridge.
- Prefer adding small DTOs and typed `Result<T>` wrappers over embedding large raw response objects into the UI contract.
- Keep transport-level details out of the renderer entirely.

### Task 1: Extend Shared DTOs and Error Surface

**Files:**
- Modify: `packages/shared/src/contracts/league.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/league-contracts.test.ts`

- [ ] **Step 1: Write failing shared contract tests**

Create `packages/shared/tests/league-contracts.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueDashboardSnapshotDto,
} from '../src';

describe('league shared contracts', () => {
  it('accepts a minimal current summoner shape', () => {
    const dto: CurrentSummonerDto = {
      displayName: 'Summoner',
      summonerId: 123,
      puuid: 'puuid',
      profileIconId: 12,
      summonerLevel: 30,
    };

    expect(dto.displayName).toBe('Summoner');
  });

  it('accepts a minimal gameflow shape', () => {
    const dto: GameflowPhaseDto = {
      phase: 'Lobby',
    };

    expect(dto.phase).toBe('Lobby');
  });

  it('extends dashboard snapshot cleanly', () => {
    const snapshot: LeagueDashboardSnapshotDto = {
      clientStatus: {
        state: 'mock',
        message: 'ready',
      },
      lastUpdatedAt: '2026-06-17T00:00:00.000Z',
    };

    expect(snapshot.clientStatus.state).toBe('mock');
  });
});
```

- [ ] **Step 2: Run contract test to verify it fails**

Run: `npx vitest run packages/shared/tests/league-contracts.test.ts`
Expected: FAIL because the new DTOs are not defined yet

- [ ] **Step 3: Add new League DTOs**

Update `packages/shared/src/contracts/league.ts`:

```ts
export type LeagueClientState = 'offline' | 'mock' | 'unavailable' | 'auth-ready' | 'error';

export interface LeagueClientStatusDto {
  state: LeagueClientState;
  message: string;
}

export interface LeagueDashboardSnapshotDto {
  clientStatus: LeagueClientStatusDto;
  lastUpdatedAt: string;
}

export interface CurrentSummonerDto {
  displayName: string;
  summonerId: number;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
}

export interface GameflowPhaseDto {
  phase: string;
}
```

Ensure `packages/shared/src/index.ts` exports the updated contract surface.

- [ ] **Step 4: Run shared verification**

Run:
- `npx vitest run packages/shared/tests/league-contracts.test.ts`
- `npm run typecheck`

Expected:
- new shared test PASS
- typecheck PASS

- [ ] **Step 5: Commit**

```bash
git add packages/shared
git commit -m "feat: extend shared league contracts"
```

### Task 2: Add Windows Lockfile Reader in Platform

**Files:**
- Create: `packages/platform/src/windows/league-lockfile.ts`
- Modify: `packages/platform/src/index.ts`
- Test: `packages/platform/tests/league-lockfile.test.ts`

- [ ] **Step 1: Write failing lockfile tests**

Create `packages/platform/tests/league-lockfile.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  parseLeagueLockfile,
  type LeagueLockfileInfo,
} from '../src/windows/league-lockfile';

describe('parseLeagueLockfile', () => {
  it('parses a valid lockfile string', () => {
    expect(
      parseLeagueLockfile(
        'LeagueClientUx:12345:52341:secret-password:https',
        'C:/Riot Games/League of Legends/lockfile',
      ),
    ).toEqual({
      processName: 'LeagueClientUx',
      path: 'C:/Riot Games/League of Legends/lockfile',
      port: 52341,
      password: 'secret-password',
      protocol: 'https',
    } satisfies LeagueLockfileInfo);
  });

  it('throws on invalid lockfile format', () => {
    expect(() => parseLeagueLockfile('bad-data', 'C:/lockfile')).toThrow();
  });
});
```

- [ ] **Step 2: Run lockfile tests to verify they fail**

Run: `npx vitest run packages/platform/tests/league-lockfile.test.ts`
Expected: FAIL because the lockfile reader module does not exist yet

- [ ] **Step 3: Implement the Windows lockfile reader**

Create `packages/platform/src/windows/league-lockfile.ts` with:

- `LeagueLockfileInfo`
- `parseLeagueLockfile(contents, path)`
- `createWindowsLeagueLockfileReader()` returning a `read(): Promise<Result<LeagueLockfileInfo>>`

Recommended implementation notes:

```ts
import { readFile } from 'node:fs/promises';
import { createAppError, err, ok, type Result } from '@league-demacia/shared';

const defaultLockfilePath =
  'C:/Riot Games/League of Legends/lockfile';
```

Behavior:
- read the default Windows lockfile path
- parse `process:pid:port:password:protocol`
- return typed failures for not found, invalid, and read errors

- [ ] **Step 4: Export the new platform capability**

Update `packages/platform/src/index.ts`:

```ts
export * from './windows/league-lockfile';
```

- [ ] **Step 5: Run platform verification**

Run:
- `npx vitest run packages/platform/tests/league-lockfile.test.ts`
- `npx vitest run packages/platform/tests/config-store.test.ts`

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add packages/platform
git commit -m "feat: add windows league lockfile reader"
```

### Task 3: Implement Real LCU Provider in lol-core

**Files:**
- Modify: `packages/lol-core/src/providers/league-client-provider.ts`
- Create: `packages/lol-core/src/providers/lcu-league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/mock-league-client-provider.ts`
- Modify: `packages/lol-core/src/index.ts`
- Test: `packages/lol-core/tests/lcu-league-client-provider.test.ts`

- [ ] **Step 1: Write failing provider tests**

Create `packages/lol-core/tests/lcu-league-client-provider.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { ok, type Result } from '@league-demacia/shared';
import { createLcuLeagueClientProvider } from '../src/providers/lcu-league-client-provider';

describe('createLcuLeagueClientProvider', () => {
  it('returns offline status when lockfile is unavailable', async () => {
    const lockfileReader = {
      read: vi.fn().mockResolvedValue({
        ok: false,
        error: { code: 'LEAGUE_LOCKFILE_NOT_FOUND', message: 'missing' },
      } as Result<never>),
    };

    const provider = createLcuLeagueClientProvider(lockfileReader, vi.fn());
    await expect(provider.getClientStatus()).resolves.toEqual({
      state: 'offline',
      message: 'League Client lockfile not found.',
    });
  });

  it('maps current summoner payloads', async () => {
    const lockfileReader = {
      read: vi.fn().mockResolvedValue(
        ok({
          processName: 'LeagueClientUx',
          path: 'C:/lockfile',
          port: 2999,
          password: 'secret',
          protocol: 'https',
        }),
      ),
    };

    const request = vi.fn().mockResolvedValue({
      displayName: 'Tester',
      summonerId: 101,
      puuid: 'puuid',
      profileIconId: 22,
      summonerLevel: 88,
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getCurrentSummoner();

    expect(result.ok).toBe(true);
  });
});
```

- [ ] **Step 2: Run provider tests to verify they fail**

Run: `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
Expected: FAIL because the real provider does not exist yet

- [ ] **Step 3: Expand provider interface**

Update `packages/lol-core/src/providers/league-client-provider.ts`:

```ts
import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
}
```

- [ ] **Step 4: Implement the real LCU provider**

Create `packages/lol-core/src/providers/lcu-league-client-provider.ts`.

Recommended shape:

```ts
import {
  createAppError,
  err,
  ok,
  type CurrentSummonerDto,
  type GameflowPhaseDto,
  type Result,
} from '@league-demacia/shared';
import type { LeagueLockfileInfo, LeagueLockfileReader } from '@league-demacia/platform';
import type { LeagueClientProvider } from './league-client-provider';
```

Implementation notes:
- inject `LeagueLockfileReader`
- inject a request function for testability
- expose:
  - `getClientStatus()`
  - `getCurrentSummoner()`
  - `getGameflowPhase()`
- use basic-auth via `riot:${password}`
- map failures to structured `Result<T>`
- return:
  - `offline` when lockfile is missing
  - `auth-ready` when requests can be performed
  - `error` when connection exists but requests fail unexpectedly

- [ ] **Step 5: Keep the mock provider compatible**

Update `packages/lol-core/src/providers/mock-league-client-provider.ts` so it implements the expanded interface, returning placeholder success/failure results consistent with the new shape.

- [ ] **Step 6: Export the real provider**

Update `packages/lol-core/src/index.ts`:

```ts
export * from './providers/lcu-league-client-provider';
```

- [ ] **Step 7: Run lol-core verification**

Run:
- `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/mock-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/dashboard-service.test.ts`

Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add packages/lol-core
git commit -m "feat: add windows lcu provider"
```

### Task 4: Wire Desktop Service Assembly and IPC

**Files:**
- Modify: `apps/desktop/src/main/bootstrap/service-container.ts`
- Modify: `apps/desktop/src/main/bootstrap/register-ipc.ts`
- Modify: `apps/desktop/src/preload/index.ts`
- Test: desktop typecheck + build

- [ ] **Step 1: Write the failing integration signal**

Run: `npm run typecheck -w apps/desktop`
Expected: FAIL because new provider methods and imports do not exist in the current desktop wiring yet

- [ ] **Step 2: Switch service assembly to real provider**

Update `apps/desktop/src/main/bootstrap/service-container.ts`:

- replace `createMockLeagueClientProvider()` with the real Windows provider
- create the Windows lockfile reader
- inject a minimal HTTPS request helper
- keep the existing dashboard service wiring

Recommended helper shape in this file or a local utility:

```ts
async function requestLcu<T>(lockfile: LeagueLockfileInfo, path: string): Promise<T> {
  // use fetch with basic auth header
}
```

- [ ] **Step 3: Extend IPC handlers**

Update `apps/desktop/src/main/bootstrap/register-ipc.ts` to add:

- `league:getCurrentSummoner`
- `league:getGameflowPhase`

and ensure handlers use the existing normalized result pattern.

- [ ] **Step 4: Extend preload bridge**

Update `apps/desktop/src/preload/index.ts`:

```ts
getCurrentSummoner: () => ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummoner),
getGameflowPhase: () => ipcRenderer.invoke(ipcChannels.leagueGetGameflowPhase),
```

Add matching interface members.

- [ ] **Step 5: Add shared IPC channel constants**

Update `packages/shared/src/ipc/channels.ts`:

```ts
leagueGetCurrentSummoner: 'league:getCurrentSummoner',
leagueGetGameflowPhase: 'league:getGameflowPhase',
```

- [ ] **Step 6: Run desktop verification**

Run:
- `npm run typecheck -w apps/desktop`
- `npm run build -w apps/desktop`

Expected:
- `typecheck`: PASS
- `build`: PASS

- [ ] **Step 7: Commit**

```bash
git add apps/desktop packages/shared/src/ipc/channels.ts
git commit -m "feat: wire desktop lcu bridge"
```

### Task 5: Surface Real LCU Data in Renderer

**Files:**
- Modify: `apps/renderer/src/lib/bridge.ts`
- Modify: `apps/renderer/src/stores/league.ts`
- Modify: `apps/renderer/src/views/DashboardView.vue`
- Modify: `apps/renderer/src/views/DebugView.vue`

- [ ] **Step 1: Write the failing renderer verification signal**

Run: `npm run typecheck`
Expected: FAIL once the bridge/store contracts expand until renderer consumes them correctly

- [ ] **Step 2: Extend the bridge interface**

Update `apps/renderer/src/lib/bridge.ts`:

```ts
getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
```

- [ ] **Step 3: Extend the league store**

Update `apps/renderer/src/stores/league.ts` to track:

- `currentSummonerResult`
- `gameflowPhaseResult`

Hydration should call:
- `getLeagueDashboardSnapshot()`
- `getCurrentSummoner()`
- `getGameflowPhase()`

- [ ] **Step 4: Update the dashboard**

Modify `apps/renderer/src/views/DashboardView.vue` to show:

- real client state
- summoner display name + level when available
- gameflow phase

Keep the layout compact and card-based.

- [ ] **Step 5: Update debug view**

Modify `apps/renderer/src/views/DebugView.vue` to render:

- current summoner result JSON
- gameflow result JSON

- [ ] **Step 6: Run renderer verification**

Run:
- `npm run typecheck`
- `npm run build`

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add apps/renderer
git commit -m "feat: surface windows lcu data in renderer"
```

### Task 6: Final Validation and Documentation Update

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README for Windows LCU scope**

Add brief documentation covering:

- Windows-only support for current LCU integration
- real status, summoner, and gameflow support
- placeholder-only future areas still not implemented

- [ ] **Step 2: Run full project verification**

Run:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

Expected: PASS on all commands

- [ ] **Step 3: Inspect Git state**

Run: `git status --short`
Expected: clean except for any acknowledged pre-existing local changes outside this work

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "chore: document windows lcu integration"
```

## Risks to Watch During Implementation

- Windows lockfile location assumptions may be too narrow for some installations; keep the first version intentionally simple and report structured errors rather than guessing aggressively.
- HTTPS requests to the local LCU may need careful auth-header formation and response parsing; keep request logic small and testable.
- The desktop IPC layer must continue returning `Result<T>` envelopes even when real client access fails.
- Renderer state should not assume success; offline and failure paths must remain visible and debuggable.

## Definition of Done

- Windows-only lockfile discovery exists
- real client status is surfaced through the existing bridge
- current summoner and gameflow phase are retrievable through IPC
- dashboard and debug pages show real client-backed data
- `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all pass
