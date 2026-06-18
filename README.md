# League Demacia

League Demacia 是一个基于 Electron、Vue 3 和 TypeScript 构建的英雄联盟桌面助手。

## 项目结构

- `apps/desktop`
  Electron 主进程、preload bridge、窗口生命周期和 desktop 构建配置。
- `apps/renderer`
  Vue 前端界面、路由、样式、桥接页面和 Pinia store。
- `packages/shared`
  共享契约、IPC channel、结果包装和 DTO。
- `packages/platform`
  平台能力，如应用信息、日志和配置存储。
- `packages/lol-core`
  League 领域逻辑，包括真实 LCU provider、自动接受和战绩查询。

## 当前能力

- Windows 下支持真实客户端状态读取
- 支持读取当前登录用户信息
- 支持读取 gameflow / ready-check
- 支持自动接受对局
- 支持查看当前登录用户最近战绩
- 支持按“召唤师名#标签”查询其他用户最近战绩
  - 当前优先走同大区客户端本地查询

## 常用命令

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm run test`

## 运行说明

- `npm run dev`
  启动 Electron 桌面开发环境。
- `npm run build`
  构建 desktop 主进程、preload 和 renderer。
- `npm run typecheck`
  执行 desktop 与 renderer 的 TypeScript 类型检查。
- `npm run test`
  运行当前 Vitest 测试套件。

## 战绩查询说明

- 当前登录用户最近战绩：
  直接通过本地 LCU 查询
- 查询其他用户最近战绩：
  输入格式为：

```text
召唤师名#标签
```

当前实现优先使用同大区客户端本地查询能力。如果查不到目标用户，请优先确认：

- 目标用户与你处于同一大区客户端环境
- 输入格式是否正确
- 客户端当前是否能正常返回召唤师搜索结果

## 下一步方向

- 更丰富的战绩详情展示
- 更稳定的 Windows 实机验证与自动接受状态调优
- 查询其他用户战绩时增加更细的错误提示与更完整的大区策略
