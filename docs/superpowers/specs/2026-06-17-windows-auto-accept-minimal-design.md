# Windows 自动接受对局最小可用设计

## 目标

在现有 League Demacia Windows LCU 接入基础上，优先做出“能真正用起来”的第一版，范围收敛为：

- Windows 下真实读取 League Client 状态
- 读取当前召唤师
- 读取当前 gameflow phase
- 读取 ready-check 状态
- 在用户开启开关后自动接受对局

这一版不追求功能全，而是尽快把“真实客户端接入 + 自动接受对局”这条链路做通。

## 范围

本设计包含：

- Windows lockfile 读取
- LCU 真实请求
- ready-check 状态读取
- accept 调用
- desktop 侧轻量轮询
- renderer 中 dashboard/settings/debug 的自动接受可视化

本设计不包含：

- 战绩查询
- websocket 订阅
- 复杂任务调度器
- 多客户端路径兼容
- 自动选英雄、自动禁用、自动确认以外的自动化
- macOS/Linux 支持

## 架构方向

沿用现有边界：

- `packages/platform`
  负责 Windows lockfile 读取
- `packages/lol-core`
  负责真实 LCU provider、ready-check 和 accept 能力
- `apps/desktop`
  负责 provider 装配、轮询、自动接受开关和 IPC
- `apps/renderer`
  负责展示状态与开关，不直接知道 LCU 细节

## lol-core 能力

在当前真实 provider 基础上，扩展最小可用接口：

- `getClientStatus()`
- `getCurrentSummoner()`
- `getGameflowPhase()`
- `getReadyCheckState()`
- `acceptReadyCheck()`

建议新增 DTO：

- `ReadyCheckStateDto`
  - `state`
  - `playerResponse`
  - `timer`

- `AcceptReadyCheckResultDto`
  - `accepted`

## desktop 能力

desktop 侧增加一层轻量自动化控制：

- 内存态 `autoAcceptEnabled`
- 最近一次自动接受结果
- 轻量轮询器

轮询策略：

1. 开关关闭时不轮询
2. 开关开启时按固定间隔读取：
   - gameflow
   - ready-check
3. 当 ready-check 进入可接受状态时，调用 accept
4. 对同一轮 ready-check 做一次性去重，避免重复 accept

第一版不做复杂调度，只做最小稳定轮询。

## IPC 与前端

新增 IPC：

- `league:getReadyCheckState`
- `league:acceptReadyCheck`
- `league:getAutomationStatus`
- `league:setAutoAcceptEnabled`

前端表现：

- Dashboard
  - client status
  - summoner
  - gameflow
  - auto-accept 状态
  - 最近一次自动接受结果

- Settings
  - `Auto Accept Ready Check` 开关

- Debug
  - summoner result
  - gameflow result
  - ready-check result
  - automation status
  - 最近 accept 结果或错误

## 成功标准

这一版完成后，应当满足：

- Windows 下可读取真实客户端状态
- 可读取当前召唤师
- 可读取 gameflow phase
- 可读取 ready-check 状态
- 开启自动接受后，可在 ready-check 时自动 accept
- renderer 中可看到自动接受状态与最近动作
- `lint` / `typecheck` / `test` / `build` 通过

## 下一步

这版做完后，再进入：

- 战绩查询
- 更稳定的状态订阅/轮询优化
- 更多自动化能力
