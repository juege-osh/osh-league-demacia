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

- The renderer is wired to `window.leagueDemacia` through a typed preload bridge.
- Settings, dashboard, and debug views already consume placeholder data from Electron main.
- `packages/lol-core` is intentionally placeholder-only for now.
  It does not include real LCU lockfile parsing, authentication, or live Riot client requests yet.

## Scripts

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm run test`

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

- Replace the mock League provider with a real LCU-backed implementation behind the existing `lol-core` interfaces.
- Expand renderer views from placeholder bridge-backed panels into richer assistant workflows.
- Add stricter end-to-end validation once the desktop shell and renderer flows stabilize further.
