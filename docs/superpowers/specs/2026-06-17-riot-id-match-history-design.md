# Riot ID 查询其他用户战绩设计

## 目标

在现有 Windows 第一阶段可用版基础上，为 `Match` 页面补上“查询其他用户最近战绩”的能力。用户应当能够输入一个精确的 `Riot ID`（`gameName#tagLine`），然后查看目标用户最近战绩。

这一版设计的重点不是做通用搜索系统，而是用最小功能把：

- `Riot ID -> 目标用户身份 -> PUUID -> 最近战绩`

这条链路打通。

## 范围

本设计包含：

- Riot ID 输入与解析
- 目标用户身份解析
- 根据 `PUUID` 查询目标用户最近战绩
- renderer 中的查询区与结果展示
- 基础错误提示

本设计不包含：

- 模糊搜索
- 搜索建议
- 多结果候选列表
- 批量查询
- 跨区高级策略
- 战绩高级筛选、分页、聚合

## 产品意图

当前版本已经能看当前登录用户最近战绩，但这对“助手型工具”来说还不够。用户下一步最自然的需求就是：

- 查队友 / 对手 / 好友最近战绩

因此第二阶段应优先补一条用户可直接理解的查询路径，而不是先做复杂搜索。

## 方案选择

推荐采用：

- 精确 `Riot ID` 查询

即输入：

- `游戏名#标签`

例如：

- `SummonerName#KR1`

为什么这样做：

- 比 PUUID 查询更可用
- 比“模糊名字搜索”范围小、歧义少
- 容易和现有战绩 service 保持清晰边界

## 架构方向

继续沿用当前边界：

- `packages/lol-core`
  负责根据 Riot ID 解析目标用户，并查询其最近战绩
- `apps/desktop`
  负责把这个能力暴露为 IPC
- `apps/renderer`
  负责输入、触发查询、展示结果

`platform` 不需要参与这一步，因为平台层不应知道 Riot ID 或战绩业务语义。

## lol-core 设计

### 目标接口

在已有：

- `getSummonerMatchHistoryByPuuid(puuid)`

的基础上，补两层能力：

```ts
resolveSummonerByRiotId(gameName: string, tagLine: string)
getSummonerMatchHistoryByRiotId(gameName: string, tagLine: string)
```

建议保持分层：

1. 先解析 Riot ID
2. 拿到目标用户 `PUUID`
3. 复用现有 `byPuuid` 战绩查询

### DTO

建议新增最小目标用户身份 DTO，例如：

```ts
export interface RiotIdSummonerDto {
  gameName: string;
  tagLine: string;
  puuid: string;
}
```

这能保证：

- 当前用户战绩
- 其他用户战绩
- 未来更丰富的用户资料页

都能复用统一身份对象。

### 请求步骤

最小设计思路：

1. 调 LCU 或现有可用身份接口，解析 `Riot ID -> PUUID`
2. 用 `PUUID` 调现有战绩查询接口
3. 返回结构化 `MatchHistoryDto`

### 错误模型

建议增加明确错误码：

- `LEAGUE_RIOT_ID_INVALID`
- `LEAGUE_SUMMONER_NOT_FOUND`
- `LEAGUE_SUMMONER_LOOKUP_FAILED`
- `LEAGUE_MATCH_HISTORY_REQUEST_FAILED`

renderer 不应自行猜测失败原因。

## desktop 设计

### IPC

新增：

- `league:getSummonerMatchHistoryByRiotId`

参数可以是：

```ts
{
  gameName: string;
  tagLine: string;
}
```

返回：

- `Result<MatchHistoryDto>`

### 错误处理

继续保持现有统一策略：

- 所有错误由 desktop 归一成 `Result<T>`
- renderer 不接收裸异常

## renderer 设计

### 页面位置

功能继续放在现有 `Match` 页面中，不新开页面。

### 页面布局

`Match` 页面建议拆成两块：

1. `我的最近战绩`
2. `查询其他用户战绩`

### 查询区

最小可用输入形态：

- 一个 `Riot ID` 输入框
- 占位提示：`例如 Summoner#KR1`
- 一个查询按钮

渲染前端时解析规则：

- 必须包含 `#`
- 左侧作为 `gameName`
- 右侧作为 `tagLine`

### 结果区

查询成功后：

- 显示目标用户的最近战绩列表

查询失败后：

- 显示结构化错误信息

### 状态建议

需要有：

- idle
- loading
- success
- error

但无需做复杂视觉动画。

## 当前用户与他人查询的关系

这一版不替换已有“当前登录用户最近战绩”，而是并存：

- 当前用户最近战绩继续默认展示
- 其他用户查询作为附加能力

这样可以保证：

- 当前页打开就有内容
- 查询其他用户只是增强，不会让页面空白等待

## 测试策略

### lol-core

新增测试：

- Riot ID 输入解析
- 根据 Riot ID 查询到目标用户身份
- 查询失败时返回结构化错误
- 复用 `byPuuid` 战绩查询成功返回

### desktop

验证：

- IPC 参数传递正确
- 返回统一 `Result<T>`

### renderer

以：

- `typecheck`
- `build`
- 手动验证

为主。

## 手工验证

验证清单：

1. 打开 `Match` 页面
2. 能看到“我的最近战绩”
3. 输入合法 `Riot ID`
4. 点击查询
5. 成功显示目标用户最近战绩
6. 输入非法格式时给出明确错误
7. 查不到用户时给出明确错误

## 成功标准

完成后应满足：

- 用户可以输入 `Riot ID`
- 系统可以解析目标用户身份
- 可以显示目标用户最近战绩
- 当前用户最近战绩继续可用
- `lint` / `typecheck` / `test` / `build` 通过

## 下一步

这一步完成后，后续优先级建议为：

1. 查询其他用户身份的更强体验（多输入形式 / 更友好错误）
2. 更丰富的战绩详情
3. 更稳定的自动接受轮询与状态订阅
