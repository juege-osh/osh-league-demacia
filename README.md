# League Demacia

League Demacia is a desktop League of Legends assistant built with Electron, Vue 3, and TypeScript.

## Project Layout

- `apps/desktop`
  Electron main process, preload bridge, window lifecycle, and desktop build config.
- `apps/renderer`
  Vue renderer shell, routes, styles, bridge-backed views, and Pinia stores.
- `packages/shared`
  Shared contracts, IPC channel names, result helpers, and DTOs.
- `packages/platform`
  App info, logger, and config-store abstractions for desktop services.
- `packages/lol-core`
  Placeholder League domain services and mock provider wiring for future LCU work.

## Current Scope

- Windows 下已支持真实客户端状态、当前登录用户信息、gameflow、ready-check 与自动接受对局。
- `Match` 页面已支持：
  - 当前登录用户最近战绩
  - 通过 `Riot ID`（`gameName#tagLine`）查询其他用户最近战绩
- 查询其他用户最近战绩依赖 `RIOT_API_KEY`。

## Scripts

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm run test`

## Riot API 配置

若要使用“查询其他用户最近战绩”功能，需要在运行应用前设置：

```bash
RIOT_API_KEY=your-key
```

当前实现要求输入格式为：

```text
gameName#tagLine
```

当前默认按 `KR` 路由做 Riot ID 查询解析，后续可以再扩成用户可选区域。

## Development Notes

- `npm run dev`
  Starts the Electron desktop app through `apps/desktop`.
- `npm run build`
  Builds Electron main, preload, and renderer output through the desktop workspace.
- `npm run typecheck`
  Type-checks both desktop and renderer projects.
- `npm run test`
  Runs the current Vitest suite for shared, platform, and placeholder League packages.

## Next Direction

- 让 Riot ID 查询支持用户可选区域，而不是先默认 `KR`
- 扩展更丰富的战绩详情和展示
- 做更稳定的 Windows 实机验证与自动接受状态调优
