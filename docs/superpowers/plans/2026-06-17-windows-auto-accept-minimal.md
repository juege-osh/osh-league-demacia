# Windows 自动接受对局最小可用实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Windows 下打通真实 League Client 状态、summoner、gameflow、ready-check 读取，并实现可开关的自动接受对局。

**Architecture:** 保持 `platform -> lol-core -> desktop -> renderer` 四层边界。`platform` 负责 lockfile，`lol-core` 负责 LCU provider 与 accept 能力，`desktop` 负责轮询与自动化状态，`renderer` 负责展示和开关控制。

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
  tests/lcu-league-client-provider.test.ts

apps/desktop/
  src/main/bootstrap/service-container.ts
  src/main/bootstrap/register-ipc.ts
  src/main/bootstrap/automation-state.ts
  src/main/bootstrap/auto-accept-loop.ts
  src/preload/index.ts

apps/renderer/
  src/lib/bridge.ts
  src/stores/league.ts
  src/stores/settings.ts
  src/views/DashboardView.vue
  src/views/SettingsView.vue
  src/views/DebugView.vue
```

### Task 1: 扩展共享 DTO 和 IPC 契约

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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/shared/tests/league-contracts.test.ts`
Expected: FAIL，因为 DTO 尚未定义

- [ ] **Step 3: 补共享 DTO 和 IPC channel**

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
```

在 `packages/shared/src/ipc/channels.ts` 增加：

```ts
leagueGetReadyCheckState: 'league:getReadyCheckState',
leagueAcceptReadyCheck: 'league:acceptReadyCheck',
leagueGetAutomationStatus: 'league:getAutomationStatus',
leagueSetAutoAcceptEnabled: 'league:setAutoAcceptEnabled',
```

- [ ] **Step 4: 运行验证**

Run:
- `npx vitest run packages/shared/tests/league-contracts.test.ts`
- `npm run typecheck`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/shared
git commit -m "feat: add ready check shared contracts"
```

### Task 2: 扩展真实 LCU provider 的 ready-check 能力

**Files:**
- Modify: `packages/lol-core/src/providers/league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/lcu-league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/mock-league-client-provider.ts`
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
Expected: FAIL，因为接口尚未扩展

- [ ] **Step 3: 扩展 provider 接口与实现**

在 `packages/lol-core/src/providers/league-client-provider.ts` 增加：

```ts
getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
```

在 `packages/lol-core/src/providers/lcu-league-client-provider.ts` 实现：

- `getReadyCheckState()`
  - 调 `/lol-matchmaking/v1/ready-check`
- `acceptReadyCheck()`
  - 调 `/lol-matchmaking/v1/ready-check/accept`
  - 使用 `POST`

mock provider 也补齐兼容实现。

- [ ] **Step 4: 跑 lol-core 验证**

Run:
- `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`
- `npx vitest run packages/lol-core/tests/mock-league-client-provider.test.ts`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/lol-core
git commit -m "feat: add ready check lcu actions"
```

### Task 3: desktop 接入自动接受状态与轮询

**Files:**
- Create: `apps/desktop/src/main/bootstrap/automation-state.ts`
- Create: `apps/desktop/src/main/bootstrap/auto-accept-loop.ts`
- Modify: `apps/desktop/src/main/bootstrap/service-container.ts`
- Modify: `apps/desktop/src/main/bootstrap/register-ipc.ts`
- Modify: `apps/desktop/src/main/index.ts`
- Modify: `apps/desktop/src/preload/index.ts`

- [ ] **Step 1: 先让 desktop typecheck 失败**

Run: `npm run typecheck -w apps/desktop`
Expected: FAIL，因为新自动化状态与 IPC 尚不存在

- [ ] **Step 2: 加自动接受状态容器**

Create `apps/desktop/src/main/bootstrap/automation-state.ts`:

```ts
export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}
```

加 create/get/set/update helper。

- [ ] **Step 3: 加轻量轮询器**

Create `apps/desktop/src/main/bootstrap/auto-accept-loop.ts`:

- 固定间隔轮询
- 读取 ready-check
- 条件满足则 accept
- 记录最近动作
- 同一轮状态避免重复 accept

- [ ] **Step 4: 扩 service container 和 IPC**

在 `service-container.ts` 中：
- 使用真实 provider
- 装配 automation state
- 装配 auto-accept loop

在 `register-ipc.ts` 中增加：
- `league:getCurrentSummoner`
- `league:getGameflowPhase`
- `league:getReadyCheckState`
- `league:acceptReadyCheck`
- `league:getAutomationStatus`
- `league:setAutoAcceptEnabled`

在 preload 中补 bridge 方法。

- [ ] **Step 5: desktop 验证**

Run:
- `npm run typecheck -w apps/desktop`
- `npm run build -w apps/desktop`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/desktop
git commit -m "feat: wire desktop auto accept flow"
```

### Task 4: renderer 展示实时状态与自动接受开关

**Files:**
- Modify: `apps/renderer/src/lib/bridge.ts`
- Modify: `apps/renderer/src/stores/league.ts`
- Modify: `apps/renderer/src/stores/settings.ts`
- Modify: `apps/renderer/src/views/DashboardView.vue`
- Modify: `apps/renderer/src/views/SettingsView.vue`
- Modify: `apps/renderer/src/views/DebugView.vue`

- [ ] **Step 1: 先让 renderer typecheck 失败**

Run: `npm run typecheck`
Expected: FAIL，因为 bridge 和 store 还没扩 ready-check / automation

- [ ] **Step 2: 扩前端 bridge**

在 `apps/renderer/src/lib/bridge.ts` 增加：

```ts
getCurrentSummoner()
getGameflowPhase()
getReadyCheckState()
acceptReadyCheck()
getAutomationStatus()
setAutoAcceptEnabled(enabled: boolean)
```

- [ ] **Step 3: 扩 stores**

在 `league.ts` 增加：
- `currentSummonerResult`
- `gameflowResult`
- `readyCheckResult`
- `automationStatus`

Settings store 增加对 auto-accept 开关的读写协作。

- [ ] **Step 4: 更新页面**

Dashboard：
- client status
- summoner
- gameflow
- auto-accept 状态
- 最近一次 accept 动作

Settings：
- `Auto Accept Ready Check` 开关

Debug：
- current summoner result
- gameflow result
- ready-check result
- automation status

- [ ] **Step 5: 全量验证**

Run:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/renderer
git commit -m "feat: surface auto accept status in renderer"
```

### Task 5: 最终文档与人工验证提示

**Files:**
- Modify: `README.md`

- [ ] **Step 1: 更新 README**

增加：
- Windows-only 说明
- 当前支持的真实能力
- 自动接受对局能力说明
- 尚未支持战绩查询的说明

- [ ] **Step 2: 最终检查**

Run:
- `git status --short`

Expected: 干净，或只剩已知的外部本地遗留项

- [ ] **Step 3: 提交**

```bash
git add README.md
git commit -m "chore: document auto accept capability"
```

## 风险点

- Windows lockfile 路径仍然是假定安装路径，实机可能需要补探测策略
- ready-check 接口字段可能与预期存在轻微差异，需要 Debug 页帮助确认
- 轮询器需要避免重复 accept，同一轮 ready-check 只能触发一次

## Definition of Done

- Windows 下能读到真实客户端状态
- 能读 current summoner
- 能读 gameflow
- 能读 ready-check
- 开启开关后能自动 accept 对局
- Dashboard / Settings / Debug 有对应可视化
- `lint` / `typecheck` / `test` / `build` 全部通过
