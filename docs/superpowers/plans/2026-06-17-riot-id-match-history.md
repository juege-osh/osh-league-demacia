# Riot ID 查询其他用户战绩实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有“当前登录用户最近战绩”基础上，支持通过精确 `Riot ID`（`gameName#tagLine`）查询其他用户最近战绩。

**Architecture:** 保持 `lol-core -> desktop -> renderer` 三层职责清晰。`lol-core` 负责 Riot ID 解析与战绩查询组合逻辑，`desktop` 负责新 IPC 暴露，`renderer` 负责输入、触发和结果展示。

**Tech Stack:** TypeScript, Electron, Vue 3, Pinia, Vitest, Windows LCU requests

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
  src/main/bootstrap/service-container.ts
  src/main/bootstrap/register-ipc.ts
  src/preload/index.ts

apps/renderer/
  src/lib/bridge.ts
  src/stores/league.ts
  src/views/MatchView.vue

README.md
```

## Implementation Notes

- 这一步不做模糊搜索，只支持精确 `Riot ID`
- 输入格式固定为 `gameName#tagLine`
- 当前登录用户战绩继续保留，查询其他用户作为增强区域叠加在 `Match` 页
- 不做更多搜索建议、候选列表或跨区复杂逻辑

### Task 1: 扩共享 DTO 与 IPC 契约

**Files:**
- Modify: `packages/shared/src/contracts/league.ts`
- Modify: `packages/shared/src/ipc/channels.ts`
- Modify: `packages/shared/tests/league-contracts.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/shared/tests/league-contracts.test.ts` 增加：

```ts
it('accepts a riot id summoner shape', () => {
  const dto: RiotIdSummonerDto = {
    gameName: 'Summoner',
    tagLine: 'KR1',
    puuid: 'puuid',
  };

  expect(dto.tagLine).toBe('KR1');
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/shared/tests/league-contracts.test.ts`
Expected: FAIL，因为 DTO 尚未定义

- [ ] **Step 3: 扩共享类型与 channel**

在 `packages/shared/src/contracts/league.ts` 增加：

```ts
export interface RiotIdSummonerDto {
  gameName: string;
  tagLine: string;
  puuid: string;
}
```

在 `packages/shared/src/ipc/channels.ts` 增加：

```ts
leagueGetSummonerMatchHistoryByRiotId:
  'league:getSummonerMatchHistoryByRiotId',
```

- [ ] **Step 4: 跑验证**

Run:
- `npx vitest run packages/shared/tests/league-contracts.test.ts`
- `npm run typecheck`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/shared
git commit -m "feat: add riot id match history contracts"
```

### Task 2: 扩 lol-core 的 Riot ID 解析与战绩组合逻辑

**Files:**
- Modify: `packages/lol-core/src/providers/league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/lcu-league-client-provider.ts`
- Modify: `packages/lol-core/src/providers/mock-league-client-provider.ts`
- Modify: `packages/lol-core/src/services/match-history-service.ts`
- Modify: `packages/lol-core/tests/lcu-league-client-provider.test.ts`
- Modify: `packages/lol-core/tests/match-history-service.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/lol-core/tests/match-history-service.test.ts` 增加：

```ts
it('gets match history by riot id', async () => {
  const provider = {
    resolveSummonerByRiotId: vi.fn().mockResolvedValue(
      ok({
        gameName: 'Summoner',
        tagLine: 'KR1',
        puuid: 'puuid',
      }),
    ),
    getMatchHistoryByPuuid: vi.fn().mockResolvedValue(
      ok({
        entries: [],
      }),
    ),
  };

  const service = createMatchHistoryService(provider as never);
  const result = await service.getSummonerMatchHistoryByRiotId('Summoner', 'KR1');

  expect(result.ok).toBe(true);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/lol-core/tests/match-history-service.test.ts`
Expected: FAIL，因为接口尚未扩展

- [ ] **Step 3: 扩 provider 接口**

在 `packages/lol-core/src/providers/league-client-provider.ts` 增加：

```ts
resolveSummonerByRiotId(
  gameName: string,
  tagLine: string,
): Promise<Result<RiotIdSummonerDto>>;
```

- [ ] **Step 4: 扩真实 provider**

在 `lcu-league-client-provider.ts` 中新增：

- `resolveSummonerByRiotId(gameName, tagLine)`

第一版要求：
- 先走最小真实请求链
- 把结果映射成 `RiotIdSummonerDto`
- 查不到返回结构化失败

mock provider 也补兼容实现。

- [ ] **Step 5: 扩战绩 service**

在 `match-history-service.ts` 中新增：

```ts
getSummonerMatchHistoryByRiotId(gameName: string, tagLine: string)
```

流程：
1. 先 `resolveSummonerByRiotId`
2. 再 `getMatchHistoryByPuuid`

- [ ] **Step 6: 跑 lol-core 验证**

Run:
- `npx vitest run packages/lol-core/tests/match-history-service.test.ts`
- `npx vitest run packages/lol-core/tests/lcu-league-client-provider.test.ts`

Expected: PASS

- [ ] **Step 7: 提交**

```bash
git add packages/lol-core
git commit -m "feat: add riot id match history lookup"
```

### Task 3: desktop 暴露 Riot ID 查询 IPC

**Files:**
- Modify: `apps/desktop/src/main/bootstrap/service-container.ts`
- Modify: `apps/desktop/src/main/bootstrap/register-ipc.ts`
- Modify: `apps/desktop/src/preload/index.ts`

- [ ] **Step 1: 先让 desktop typecheck 失败**

Run: `npm run typecheck -w apps/desktop`
Expected: FAIL，因为新查询接口还不存在

- [ ] **Step 2: 扩 service container**

确保 desktop 层的 match history service 被装配并可供 IPC 调用。

- [ ] **Step 3: 扩 register-ipc**

新增：

```ts
league:getSummonerMatchHistoryByRiotId
```

参数：

```ts
{ gameName: string; tagLine: string }
```

- [ ] **Step 4: 扩 preload bridge**

新增：

```ts
getSummonerMatchHistoryByRiotId(
  gameName: string,
  tagLine: string,
)
```

- [ ] **Step 5: 跑 desktop 验证**

Run:
- `npm run typecheck -w apps/desktop`
- `npm run build -w apps/desktop`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/desktop
git commit -m "feat: expose riot id match history bridge"
```

### Task 4: renderer 在 Match 页接入 Riot ID 查询

**Files:**
- Modify: `apps/renderer/src/lib/bridge.ts`
- Modify: `apps/renderer/src/stores/league.ts`
- Modify: `apps/renderer/src/views/MatchView.vue`

- [ ] **Step 1: 先让 renderer typecheck 失败**

Run: `npm run typecheck`
Expected: FAIL，因为 bridge/store/page 还没扩展

- [ ] **Step 2: 扩前端 bridge**

在 `apps/renderer/src/lib/bridge.ts` 增加：

```ts
getSummonerMatchHistoryByRiotId(
  gameName: string,
  tagLine: string,
): Promise<Result<MatchHistoryDto>>;
```

- [ ] **Step 3: 扩 league store**

新增：

- `searchedMatchHistoryResult`
- `searchedSummoner`
- `searchMatchHistoryByRiotId(riotId: string)`

输入解析规则：
- 必须包含 `#`
- 左边 `gameName`
- 右边 `tagLine`

格式不对时返回本地结构化错误。

- [ ] **Step 4: 更新 Match 页**

Match 页新增：

- 一个 `Riot ID` 输入框
- 一个查询按钮
- 一个 loading / error / success 结果区

同时保留：

- 当前登录用户最近战绩

- [ ] **Step 5: 跑全量验证**

Run:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add apps/renderer
git commit -m "feat: add riot id match history search"
```

### Task 5: 文档补充

**Files:**
- Modify: `README.md`

- [ ] **Step 1: 更新 README**

增加：
- 当前支持查询当前用户最近战绩
- 支持通过 `Riot ID` 查询其他用户最近战绩
- 输入格式要求：`gameName#tagLine`

- [ ] **Step 2: 最终检查**

Run:
- `git status --short`

Expected: 干净，或只剩已知外部本地遗留项

- [ ] **Step 3: 提交**

```bash
git add README.md
git commit -m "chore: document riot id match history search"
```

## 风险点

- Riot ID 到目标用户身份的真实解析接口可能在你的客户端环境里有字段差异，需要靠 Debug 页或错误信息快速校准
- 需要严格区分“当前用户最近战绩”和“查询结果战绩”，不要相互覆盖
- 输入格式校验要尽早做，否则 renderer 容易把错误请求直接打到 desktop

## Definition of Done

- 输入 `gameName#tagLine` 能触发查询
- 能展示目标用户最近战绩
- 当前登录用户最近战绩仍然可用
- `lint` / `typecheck` / `test` / `build` 通过
