# League Demacia Foundation Design

## Goal

Create a product-oriented desktop foundation for a League of Legends assistant using Electron, Vue 3, and TypeScript. The first milestone should feel structurally close to projects like Frank and LeagueAkari, while intentionally stopping short of real LCU integration. Instead, it should provide clean domain boundaries, typed IPC, placeholder League services, and a UI shell ready for future game-client features.

## Scope

This design covers the initial repository structure, Git setup, application layering, typed communication boundaries, placeholder domain services, and the first user-facing screens.

This design does not include:

- Real League Client lockfile parsing
- Real LCU authentication or API requests
- Match history retrieval
- Champion recommendation logic
- Overlay windows or in-game rendering
- Production packaging and release automation

## Product Direction

The project should start as an assistant product, not a generic Electron starter. That means the codebase needs to reflect future responsibilities from day one:

- desktop lifecycle and operating-system integration
- a front-end application with clear product navigation
- League-specific service abstractions
- shared contracts between the desktop and UI layers
- reusable platform services such as config storage and logging

The first version should present a believable assistant shell with dashboard, status panels, settings, and debug views, even though League data is still mocked or unavailable.

## Architecture

The repository should be organized with a monorepo-style layout:

```text
league-demacia/
  apps/
    desktop/
    renderer/
  packages/
    shared/
    platform/
    lol-core/
  docs/
```

### apps/desktop

Responsible for Electron-specific concerns:

- app bootstrap
- BrowserWindow creation
- preload script
- IPC handler registration
- service container assembly
- tray/menu lifecycle in future iterations

This layer should not contain League business rules directly. It only wires platform and domain services together, then exposes safe capabilities to the renderer.

### apps/renderer

Responsible for the Vue application:

- route structure
- page layout
- navigation
- Pinia state management
- status presentation
- settings UI
- development diagnostics view

Renderer code must not access Node APIs directly. It should only use the API exposed by preload.

### packages/shared

Holds shared types and contracts:

- IPC channel names
- request/response DTOs
- `Result` type
- `AppError` model
- shared enums and constants

Anything that must stay consistent across main and renderer should live here.

### packages/platform

Provides desktop-agnostic support services:

- logger abstraction
- configuration storage abstraction
- environment and app metadata helpers
- future filesystem and OS utilities

This package gives the rest of the app stable interfaces for common infrastructure concerns.

### packages/lol-core

Defines League domain boundaries without real integration yet:

- `LeagueClientProvider`
- `SummonerService`
- `GameflowService`
- domain models for client status and gameflow state
- placeholder implementation returning mock or unsupported results

This package is the seam where a future real LCU provider will be introduced. The initial UI should already depend on these interfaces instead of temporary page-level mock data.

## Runtime Flow

The application should use a strict bridge model:

1. Vue pages call methods on `window.leagueDemacia`.
2. Preload validates and forwards requests through typed IPC.
3. Electron main receives the request and invokes assembled services.
4. Services from `platform` or `lol-core` produce typed `Result` responses.
5. Main returns the response back through IPC to the renderer.
6. Renderer updates Pinia state and renders the result.

This keeps the UI independent from Electron internals and prepares the codebase for later swaps from placeholder providers to live League integrations.

## IPC Design

IPC should be treated as a versioned contract, not ad hoc message passing.

Initial capabilities should include:

- `app:getInfo`
- `config:get`
- `config:set`
- `league:getClientStatus`
- `league:getDashboardSnapshot`

These handlers should all return a shared `Result<T>` shape. That keeps the renderer free from unstructured exceptions and makes failure states consistent.

## Error Model

The system should standardize application errors with:

- a stable error code
- a human-readable message
- optional cause details for logs/debugging
- optional retryability metadata

Examples of future League errors:

- `LEAGUE_CLIENT_NOT_FOUND`
- `LEAGUE_LOCKFILE_MISSING`
- `LEAGUE_UNSUPPORTED`
- `CONFIG_READ_FAILED`

Renderer-facing APIs should prefer returning typed failures over throwing whenever the failure is expected and user-recoverable.

## Initial UI Surface

The first UI should feel like a real assistant shell, even without live game data.

### Dashboard

Contains:

- app header and product identity
- League client status card
- quick action area with placeholder modules
- lightweight environment summary

The League client status should initially render `offline`, `mock`, or `unavailable` states based on the placeholder service.

### Feature Navigation

Primary sections:

- Dashboard
- Match
- Tools
- Settings
- Debug

Only Dashboard, Settings, and Debug need real first-pass content. Match and Tools can use intentional placeholders that make future expansion obvious.

### Settings

Should allow managing a small number of local settings, such as:

- auto launch placeholder toggle
- preferred region placeholder
- UI behavior placeholder values

Even if some settings are not fully wired to OS behavior yet, the config storage flow itself should be real.

### Debug

Should help future development by exposing:

- app version and environment
- current config snapshot
- bridge/API readiness
- latest League status payload

This page will make later LCU integration faster to diagnose.

## State Management

Use Pinia in the renderer for app state. The first stores should remain small and responsibility-focused:

- app store for app metadata and startup readiness
- settings store for persisted configuration
- league store for client status and dashboard snapshot

Stores should call bridge APIs and normalize result handling rather than embedding Electron-specific details.

## Styling Direction

The UI should avoid feeling like a bare scaffold. Even in the foundation phase, it should have a clear product feel:

- dark-adjacent but not overly neon
- restrained game-inspired palette
- dashboard cards and section hierarchy
- responsive two-column-to-single-column layout

The visual system can stay simple, but it should already feel intentional enough that future product work builds on a coherent base.

## Build and Tooling

The foundation should include:

- TypeScript across all app and package code
- Vite for renderer development
- Electron-compatible build setup
- ESLint
- Prettier
- EditorConfig
- unified npm scripts for `dev`, `build`, `lint`, and `typecheck`

The exact build tool can be chosen for practicality, but it should not collapse the intended boundaries between desktop, renderer, and shared packages.

## Git Management

The repository should be initialized immediately with:

- default branch `main`
- a project-appropriate `.gitignore`
- `README.md`
- clear npm scripts
- conventional branch naming guidance such as `feat/*`, `fix/*`, and `chore/*`

The first commits should establish:

1. documentation and repo setup
2. project scaffold
3. foundational app modules

This keeps the history understandable as the product grows.

## Testing Strategy

The first milestone should focus on fast, maintainable verification:

- typecheck for all packages
- lint for all packages
- unit tests for shared result/error helpers
- unit tests for placeholder League services
- light renderer store tests where state mapping matters

End-to-end testing is not required for the first scaffold. It can be introduced once the desktop shell and routing stabilize.

## Future Integration Path

When real League support is added later, the intended path is:

1. implement lockfile discovery in a platform-aware adapter
2. add an LCU-backed `LeagueClientProvider`
3. swap placeholder services to call the provider
4. preserve the renderer API surface
5. expand dashboard and feature pages with live data

The key success criterion for this foundation is that those steps can happen without restructuring the whole app.

## Success Criteria

This design is successful if the first implementation delivers:

- a Git-initialized repository
- a working Electron + Vue 3 + TypeScript desktop app
- clear `apps` and `packages` separation
- typed preload-to-renderer bridge
- placeholder `lol-core` domain services
- dashboard, settings, and debug screens
- basic config persistence and app metadata flow
- lint, typecheck, and build scripts that run cleanly
