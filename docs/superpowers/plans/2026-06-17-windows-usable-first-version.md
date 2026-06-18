# Windows 可用版第一阶段实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Windows 下交付 League Demacia 的第一阶段可用版本：真实客户端状态、当前召唤师、gameflow、可配置自动接受对局，以及当前登录用户最近战绩展示。

**Architecture:** 保持 `platform -> lol-core -> desktop -> renderer` 四层边界。`platform` 只负责 Windows 平台能力，`lol-core` 负责真实 LCU 读写与战绩读取，`desktop` 负责 provider 装配、自动接受轮询和 IPC，`renderer` 负责状态展示和开关控制。

**Tech Stack:** TypeScript, Electron, Vue 3, Pinia, Vitest, Windows LCU HTTPS requests

---

## 文件结构

```text
packages/shared/
  src/contracts/league.ts
  src/ipc/channels.ts
  tests/league-contracts.test.ts

packages/lol-core/
  src/providers/league-client-provider.ts
  src/providers/lcu-league-client-provider.ts
  src/providers/mock-league-client-provider.ts
  src/services/match-history-service.ts
  tests/lcu-league-client-provider.test.ts
  tests/match-history-service.test.ts

apps/desktop/
  src/main/bootstrap/automation-state.ts
  src/main/bootstrap/auto-accept-loop.ts
  src/main/bootstrap/service-container.ts
  src/main/bootstrap/register-ipc.ts
  src/preload/index.ts

apps/renderer/
  src/lib/bridge.ts
  src/stores/league.ts
  src/stores/settings.ts
  src/views/DashboardView.vue
  src/views/SettingsView.vue
  src/views/DebugView.vue
  src/views/MatchView.vue

README.md
```

## Implementation Notes

- 这轮只做“当前登录用户最近战绩”，不做“查询其他用户真实战绩”，但要在 `lol-core` 的战绩 service 设计里留出 `by puuid` 的扩展位。
- 自动接受优先于战绩，因为它是第一阶段的核心“可用能力”。
- desktop 侧轮询器保持简单，不提前引入复杂调度系统。
- 所有真实 LCU 调用继续走结构化 `Result<T>`，不要把裸异常透给 renderer。

### Task 1: 扩展共享 ready-check / 战绩 DTO 与 IPC 契约

**Files:**
- Modify: `packages/shared/src/contracts/league.ts`
- Modify: `packages/shared/src/ipc/channels.ts`
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/tests/league-contracts.test.ts`

- [ ] **Step 1: 写失败的共享契约测试**

在 `packages/shared/tests/league-contracts.test.ts` 增加：

```ts
it('accepts a minimal ready check shape', () => {
  const dto: ReadyCheckStateDto = {
    state: 'InProgress',
    playerResponse: 'None',
    timer: 10,
  };

  expect(dto.timer).toBe(10);
});

it('accepts a minimal accept result shape', () => {
  const dto: AcceptReadyCheckResultDto = {
    accepted: true,
  };

  expect(dto.accepted).toBe(true);
});

it('accepts a minimal match history entry', () => {
  const dto: MatchHistoryEntryDto = {
    matchId: 'GAME-1',
    queueType: 'RANKED_SOLO_5x5',
    championName: 'Ahri',
    kills: 10,
    deaths: 2,
    assists: 8,
    win: true,
    gameCreation: 1710000000000,
    gameDuration: 1800,
  };

  expect(dto.championName).toBe('Ahri');
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/shared/tests/league-contracts.test.ts`
Expected: FAIL，因为 DTO 尚未定义

- [ ] **Step 3: 扩展共享类型与 IPC**

在 `packages/shared/src/contracts/league.ts` 增加：

```ts
export interface ReadyCheckStateDto {
  state: string;
  playerResponse: string;
  timer: number;
}

export interface AcceptReadyCheckResultDto {
  accepted: boolean;
}

export interface MatchHistoryEntryDto {
  matchId: string;
  queueType: string;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  win: boolean;
  gameCreation: number;
  gameDuration: number;
}

export interface MatchHistoryDto {
  entries: MatchHistoryEntryDto[];
}
```

在 `packages/shared/src/ipc/channels.ts` 增加：

```ts
leagueGetReadyCheckState: 'league:getReadyCheckState',
leagueAcceptReadyCheck: 'league:acceptReadyCheck',
leagueGetAutomationStatus: 'league:getAutomationStatus',
leagueSetAutoAcceptEnabled: 'league:setAutoAcceptEnabled',
leagueGetCurrentSummonerMatchHistory: 'league:getCurrentSummonerMatchHistory',
```

- [ ] **Step 4: 运行验证**

Run:
- `npx vitest run packages/shared/tests/league-contracts.test.ts`
- `npm run typecheck`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/shared
git commit -m "feat: add auto accept and match history contracts"
```

### Task 2: 扩展 lol-core 的 ready-check 与 accept 能力

**Files:**
- Modify: `packages/lol-core/src/providers/league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/lcu-league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/mock-league-client-provider.ts`
- Modify: `packages/lol-core/src/index.ts`
- Modify: `packages/lol-core/tests/lcu-league-client-provider.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/lol-core/tests/lcu-league-client-provider.test.ts` 增加：

```ts
it('maps ready check payloads', async () => {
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
    state: 'InProgress',
    playerResponse: 'None',
    timer: 7,
  });

  const provider = createLcuLeagueClientProvider(lockfileReader, request);
  const result = await provider.getReadyCheckState();

  expect(result.ok).toBe(true);
});

it('accepts a ready check', async () => {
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

  const request = vi.fn().mockResolvedValue(null);
  const provider = createLcuLeagueClientProvider(lockfileReader, request);
  const result = await provider.acceptReadyCheck();

  expect(result.ok).toBe(true);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
Expected: FAIL，因为接口尚未扩展

- [ ] **Step 3: 扩 provider 接口与实现**

在 `league-client-provider.ts` 增加：

```ts
getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
```

在 `lcu-league-client-provider.ts` 中：

- `getReadyCheckState()`
  - 读 `/lol-matchmaking/v1/ready-check`
- `acceptReadyCheck()`
  - `POST /lol-matchmaking/v1/ready-check/accept`

mock provider 也补兼容实现。

- [ ] **Step 4: 运行验证**

Run:
- `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/mock-league-client-provider.test.ts`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/lol-core
git commit -m "feat: add ready check lcu actions"
```

### Task 3: 为当前登录用户最近战绩添加 lol-core service

**Files:**
- Create: `packages/lol-core/src/services/match-history-service.ts`
- Modify: `packages/lol-core/src/index.ts`
- Create: `packages/lol-core/tests/match-history-service.test.ts`

- [ ] **Step 1: 写失败测试**

Create `packages/lol-core/tests/match-history-service.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { ok } from '@league-demacia/shared';
import { createMatchHistoryService } from '../src/services/match-history-service';

describe('createMatchHistoryService', () => {
  it('maps current summoner match history entries', async () => {
    const provider = {
      getCurrentSummoner: vi.fn().mockResolvedValue(
        ok({
          displayName: 'Tester',
          summonerId: 1,
          puuid: 'puuid',
          profileIconId: 2,
          summonerLevel: 30,
        }),
      ),
      getMatchHistoryByPuuid: vi.fn().mockResolvedValue(
        ok({
          entries: [
            {
              matchId: 'GAME-1',
              queueType: 'RANKED_SOLO_5x5',
              championName: 'Ahri',
              kills: 10,
              deaths: 2,
              assists: 8,
              win: true,
              gameCreation: 1710000000000,
              gameDuration: 1800,
            },
          ],
        }),
      ),
    };

    const service = createMatchHistoryService(provider as never);
    const result = await service.getCurrentSummonerMatchHistory();

    expect(result.ok).toBe(true);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/lol-core/tests/match-history-service.test.ts`
Expected: FAIL，因为 service 尚不存在

- [ ] **Step 3: 实现战绩 service**

Create `packages/lol-core/src/services/match-history-service.ts`:

- 对外暴露：
  - `getCurrentSummonerMatchHistory()`
  - `getSummonerMatchHistoryByPuuid(puuid)`

第一版只真正使用第一种，但要把第二种接口留出来。

如果当前真实 provider 还没有 match-history 原始调用能力，则先在 provider 上补：
- `getMatchHistoryByPuuid(puuid: string): Promise<Result<MatchHistoryDto>>`

第一版可先约定一个最小返回映射，不做复杂筛选。

- [ ] **Step 4: 跑验证**

Run:
- `npx vitest run packages/lol-core/tests/match-history-service.test.ts`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/lol-core
git commit -m "feat: add current summoner match history service"
```

### Task 4: desktop 接入自动接受状态、轮询与新 IPC

**Files:**
- Create: `apps/desktop/src/main/bootstrap/automation-state.ts`
- Create: `apps/desktop/src/main/bootstrap/auto-accept-loop.ts`
- Modify: `apps/desktop/src/main/bootstrap/service-container.ts`
- Modify: `apps/desktop/src/main/bootstrap/register-ipc.ts`
- Modify: `apps/desktop/src/main/index.ts`
- Modify: `apps/desktop/src/preload/index.ts`

- [ ] **Step 1: 先让 desktop typecheck 失败**

Run: `npm run typecheck -w apps/desktop`
Expected: FAIL，因为新自动化状态与 IPC 还不存在

- [ ] **Step 2: 实现 automation state**

Create `automation-state.ts`:

```ts
export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}
```

加 create/get/set/update helper。

- [ ] **Step 3: 实现轻量轮询器**

Create `auto-accept-loop.ts`：

- 固定间隔轮询 ready-check
- 如果可接受且开关开启，则 accept
- 对同一轮 ready-check 去重
- 更新最近动作 / 最近错误

- [ ] **Step 4: 扩 service container 和 IPC**

在 `service-container.ts` 中装配：
- 真实 provider
- automation state
- auto-accept loop
- 当前用户最近战绩 service

在 `register-ipc.ts` 中增加：
- `league:getCurrentSummoner`
- `league:getGameflowPhase`
- `league:getReadyCheckState`
- `league:acceptReadyCheck`
- `league:getAutomationStatus`
- `league:setAutoAcceptEnabled`
- `league:getCurrentSummonerMatchHistory`

在 preload 中补对应 bridge 方法。

- [ ] **Step 5: 运行 desktop 验证**

Run:
- `npm run typecheck -w apps/desktop`
- `npm run build -w apps/desktop`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/desktop
git commit -m "feat: wire desktop auto accept and match history flow"
```

### Task 5: renderer 展示实时状态、自动接受与当前用户战绩

**Files:**
- Modify: `apps/renderer/src/lib/bridge.ts`
- Modify: `apps/renderer/src/stores/league.ts`
- Modify: `apps/renderer/src/stores/settings.ts`
- Modify: `apps/renderer/src/views/DashboardView.vue`
- Modify: `apps/renderer/src/views/SettingsView.vue`
- Modify: `apps/renderer/src/views/DebugView.vue`
- Modify: `apps/renderer/src/views/MatchView.vue`

- [ ] **Step 1: 先让 renderer typecheck 失败**

Run: `npm run typecheck`
Expected: FAIL，因为 bridge 和 store 还没扩展 ready-check / automation / match history

- [ ] **Step 2: 扩 bridge**

在 `apps/renderer/src/lib/bridge.ts` 增加：

- `getReadyCheckState()`
- `acceptReadyCheck()`
- `getAutomationStatus()`
- `setAutoAcceptEnabled(enabled: boolean)`
- `getCurrentSummonerMatchHistory()`

- [ ] **Step 3: 扩 stores**

在 `league.ts` 中新增：
- `readyCheckResult`
- `automationStatus`
- `matchHistoryResult`

在 `settings.ts` 中增加 auto-accept 开关同步。

- [ ] **Step 4: 更新页面**

Dashboard：
- client status
- summoner
- gameflow
- auto-accept 状态
- 最近自动接受动作

Settings：
- `Auto Accept Ready Check` 开关

Debug：
- ready-check result
- automation status
- 最近错误

Match：
- 当前登录用户最近战绩列表
- 预留“查询其他用户”占位区，但不做真实查询

- [ ] **Step 5: 运行全量验证**

Run:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/renderer
git commit -m "feat: surface auto accept and current match history"
```

### Task 6: 文档与人工验证说明

**Files:**
- Modify: `README.md`

- [ ] **Step 1: 更新 README**

补充：
- Windows-only 第一阶段能力
- 自动接受开关
- 当前登录用户最近战绩
- “查询其他用户战绩”仍为下一阶段

- [ ] **Step 2: 最终检查**

Run:
- `git status --short`

Expected: 干净，或只剩已知外部本地遗留项

- [ ] **Step 3: 提交**

```bash
git add README.md
git commit -m "chore: document windows usable first version"
```

## 风险点

- ready-check 的真实返回字段可能与预期有偏差，需要依靠 Debug 页做实机确认
- 当前用户最近战绩的数据来源和字段形状在真实 LCU 中可能需要一次映射微调
- 自动接受轮询必须避免重复 accept 和无意义高频调用

## Definition of Done

- Windows 下真实状态链可用
- 自动接受对局可配置并可工作
- 当前登录用户最近战绩可查看
- Dashboard / Settings / Debug / Match 页面联动完成
- `lint` / `typecheck` / `test` / `build` 通过
