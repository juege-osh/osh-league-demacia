# Windows 可用版第一阶段设计

## 目标

在现有 League Demacia Windows 桌面基础上，优先交付一个“能真正用起来”的第一阶段版本。这个版本的核心能力是：

- 真实读取当前登录的 League Client 状态
- 真实读取当前召唤师信息
- 真实读取当前 gameflow phase
- 自动接受 ready-check（可配置开关）
- 展示当前登录用户最近战绩

这一阶段不追求所有 LOL 助手能力齐全，而是先做出一个 Windows 上可感知、可验证、可实际使用的最小闭环。

## 范围

本设计包含：

- Windows lockfile 读取与真实 LCU 连接
- 当前召唤师信息读取
- gameflow phase 读取
- ready-check 状态读取与 accept 调用
- desktop 侧自动接受开关和轻量轮询
- 当前登录用户最近战绩读取
- renderer 中 dashboard / settings / debug / match 页面联动

本设计不包含：

- 查询其他用户战绩的真实功能
- websocket 订阅
- 复杂轮询调度器
- 选人/禁用/对局内自动化
- 跨平台支持
- 战绩的高级筛选、分页和聚合

## 产品意图

这版目标是把产品推进到“Windows 上真实可用”的状态，而不是只停留在桌面骨架和占位页面。

用户应当能够：

- 启动应用后看到真实 League Client 状态
- 看到当前登录的账号信息
- 开启自动接受开关
- 在 ready-check 时自动 accept
- 查看自己最近的战绩列表

## 架构方向

继续沿用现有四层边界：

- `packages/platform`
  只负责 Windows lockfile 和平台相关能力
- `packages/lol-core`
  负责真实 LCU provider、ready-check、accept、战绩查询等 League 领域能力
- `apps/desktop`
  负责 provider 装配、自动接受轮询、IPC 暴露
- `apps/renderer`
  负责展示、交互和配置开关

## 功能优先级

推荐的实现顺序：

1. 真实状态链
2. 自动接受对局
3. 当前登录用户最近战绩

原因：

- 自动接受依赖真实状态链
- 自动接受是“立刻可用”的核心能力
- 战绩虽然重要，但不阻塞自动接受链路落地

## 实时状态链

这一层需要确保现有真实 provider 至少稳定支持：

- `getClientStatus()`
- `getCurrentSummoner()`
- `getGameflowPhase()`

这些结果要继续通过现有 preload bridge 和 IPC 进入 renderer。

## 自动接受对局

### lol-core

扩展 provider 能力：

- `getReadyCheckState()`
- `acceptReadyCheck()`

推荐新增 DTO：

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

### desktop

desktop 侧需要新增一个轻量自动化状态层：

- `autoAcceptEnabled`
- 最近一次自动接受动作
- 最近一次错误

并引入一个简单轮询器：

1. 当 `autoAcceptEnabled = false` 时不轮询
2. 当 `autoAcceptEnabled = true` 时按固定间隔读取 ready-check
3. ready-check 进入可接受状态时调用 accept
4. 对同一轮 ready-check 做去重，避免重复 accept

这一版不需要复杂任务调度器，只要做出可靠的最小轮询即可。

### renderer

自动接受相关可视化建议：

- Dashboard
  - 显示自动接受开关状态
  - 显示最近一次自动接受动作结果
- Settings
  - 提供 `Auto Accept Ready Check` 开关
- Debug
  - 展示 ready-check 原始结果
  - 展示 automation status
  - 展示最近错误

## 当前登录用户最近战绩

### lol-core

建议新增单独的战绩 service，而不是把战绩逻辑挤进已有 provider 文件。

第一版只实现：

```ts
getCurrentSummonerMatchHistory(): Promise<Result<MatchHistoryDto>>
```

同时预留未来接口：

```ts
getSummonerMatchHistoryByPuuid(puuid: string): Promise<Result<MatchHistoryDto>>
```

### 战绩 DTO

第一版战绩字段保持最小：

- `matchId`
- `queueType`
- `championName`
- `kills`
- `deaths`
- `assists`
- `win`
- `gameCreation`
- `gameDuration`

只要够列表展示即可。

### renderer 页面

战绩放到现有 `Match` 路由下。

职责划分建议：

- `Dashboard`
  实时状态、summoner、gameflow、auto-accept
- `Match`
  当前用户最近战绩
- `Settings`
  自动接受开关
- `Debug`
  各类原始结果和调试信息

第一版 `Match` 页面只显示当前用户最近战绩。

## 为“查询其他用户战绩”预留

虽然这一阶段不实现真实“查其他用户”功能，但设计上要避免堵死后路。

建议预留：

- 统一战绩 service
- `by puuid` 的扩展位
- `Match` 页面中搜索区域的占位结构

第二阶段再实现：

- Riot ID / 召唤师身份解析
- 目标用户 PUUID 获取
- 目标用户战绩查询

## 数据流

### 自动接受

1. desktop 侧轮询 ready-check
2. ready-check 命中 accept 条件
3. lol-core 发起 accept
4. desktop 更新 automation status
5. renderer 通过 IPC 读取 automation status

### 当前用户战绩

1. renderer `Match` 页面请求当前用户最近战绩
2. desktop IPC 调用 lol-core service
3. lol-core 通过真实 LCU 请求返回结构化战绩
4. renderer 渲染战绩列表

## 测试策略

### lol-core

新增测试：

- ready-check 状态映射
- accept 成功/失败
- 当前用户最近战绩结果映射

### desktop

验证：

- IPC 返回统一 `Result<T>`
- 自动接受开关状态可读写
- 轮询器不会对同一 ready-check 重复 accept

### renderer

这一阶段以：

- `typecheck`
- `build`
- manual verification

为主，自动 UI 测试可以暂缓。

## 手工验证

Windows 实机验证清单：

1. 启动 League Client
2. 应用显示真实 client status
3. 显示当前召唤师
4. 显示当前 gameflow
5. 打开自动接受开关
6. 触发 ready-check
7. 应用自动 accept
8. `Match` 页显示当前登录用户最近战绩

## 成功标准

这一阶段完成后应满足：

- Windows 下真实状态链打通
- 自动接受对局可工作
- 自动接受开关可配置
- 当前登录用户最近战绩可查看
- Dashboard / Settings / Debug / Match 都能反映真实状态
- `lint` / `typecheck` / `test` / `build` 通过

## 下一阶段

这一阶段完成后，下一步优先级建议为：

1. 查询其他用户最近战绩
2. 更稳定的 ready-check 轮询/状态订阅
3. 更丰富的战绩展示
