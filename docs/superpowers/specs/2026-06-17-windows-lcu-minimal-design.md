# Windows LCU Minimal Integration Design

## Goal

Add the first real League Client integration for League Demacia on Windows only. This milestone should replace the current placeholder-only client status path with a real lockfile-based LCU connection flow and expose three real capabilities through the existing desktop architecture:

- detect whether the League Client is available
- read the current summoner
- read the current gameflow phase

The design should preserve the current separation between `platform`, `lol-core`, `desktop`, and `renderer`, while intentionally avoiding polling, websocket subscriptions, or broader game-assistant features.

## Scope

This design covers:

- Windows lockfile discovery and parsing
- structured LCU connection info
- real LCU HTTP requests for a minimal read-only surface
- provider selection and service assembly in Electron main
- new IPC endpoints for summoner and gameflow
- renderer updates for dashboard and debug visibility

This design does not include:

- macOS support
- Linux support
- websocket subscriptions
- periodic polling
- champion select automation
- match history
- live in-game overlays
- Riot Client process orchestration
- multi-install or advanced path heuristics

## Product Intent

This is the first step from “assistant shell” to “assistant connected to a real client.” The purpose is not to maximize feature count. The purpose is to prove that the current architecture can carry a real client integration end to end:

`Windows lockfile -> LCU request -> lol-core provider -> desktop IPC -> renderer`

If that chain is stable, the project can add richer assistant features later without reworking the core boundaries.

## Architectural Direction

The integration should follow the existing package boundaries:

- `packages/platform`
  owns Windows-specific lockfile discovery and parsing
- `packages/lol-core`
  owns LCU-aware League domain behavior and request mapping
- `apps/desktop`
  assembles services and exposes them through IPC
- `apps/renderer`
  consumes the bridge only and displays structured results

This design explicitly avoids putting raw LCU request logic into the Electron main process or renderer components.

## Platform Layer

### Responsibility

`packages/platform` should provide the Windows-specific mechanism for locating and parsing the League lockfile.

It should not know about summoner payloads, gameflow semantics, or renderer-facing UI concerns.

### Proposed Capability

Add a Windows lockfile reader with a small, focused contract such as:

```ts
export interface LeagueLockfileInfo {
  path: string;
  processName: string;
  port: number;
  password: string;
  protocol: 'https';
}
```

and a reader abstraction similar to:

```ts
export interface LeagueLockfileReader {
  read(): Promise<Result<LeagueLockfileInfo>>;
}
```

### Behavior

The reader should:

1. look for the League lockfile in the Windows-supported location strategy used for this project
2. read the file contents
3. parse the expected colon-delimited format
4. return structured connection data or a typed error result

### Error Cases

Expected platform-level failures:

- `LEAGUE_LOCKFILE_NOT_FOUND`
- `LEAGUE_LOCKFILE_INVALID`
- `LEAGUE_LOCKFILE_READ_FAILED`

These should be explicit typed failures rather than thrown raw exceptions when possible.

## League Domain Layer

### Responsibility

`packages/lol-core` should own the real LCU provider and map low-level client access into stable League-facing domain operations.

It should remain read-only for this milestone.

### Provider Shape

The existing `LeagueClientProvider` should expand from client status only to a minimal real integration surface:

```ts
export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
}
```

### New DTOs

Add a minimal summoner DTO and gameflow DTO in `packages/shared`.

Recommended summoner fields:

- `displayName`
- `summonerId`
- `puuid`
- `profileIconId`
- `summonerLevel`

Recommended gameflow DTO:

- `phase`

This should stay intentionally small. The design goal is a working vertical slice, not broad schema coverage.

### Real Provider

Add a real Windows-only LCU provider implementation in `lol-core` that:

1. asks `platform` for lockfile info
2. builds the local HTTPS base URL
3. performs authenticated read-only requests
4. maps raw responses into shared DTOs
5. returns typed failures when calls cannot be completed

The current mock provider should remain available for tests and fallback usage.

### Request Targets

First milestone endpoints:

- `/lol-summoner/v1/current-summoner`
- `/lol-gameflow/v1/gameflow-phase`

Client status should be derived from whether the provider can discover and use connection info, not from UI-local assumptions.

### Domain Errors

Expected LCU-facing failures:

- `LEAGUE_CLIENT_NOT_FOUND`
- `LEAGUE_AUTH_FAILED`
- `LEAGUE_REQUEST_FAILED`
- `LEAGUE_ENDPOINT_UNAVAILABLE`

The renderer should never have to interpret raw transport exceptions.

## Desktop Layer

### Responsibility

`apps/desktop` should assemble the correct provider and expose the minimal real integration through IPC.

### Service Assembly

Update the service container so the desktop app uses the real LCU provider for Windows flow instead of the placeholder-only mock path.

If lockfile discovery fails, the provider should still return stable offline/unavailable results rather than crashing startup.

### IPC Surface

Keep existing app/settings/league status handlers and add:

- `league:getCurrentSummoner`
- `league:getGameflowPhase`

All handlers should return the shared `Result<T>` envelope or a compatible typed status response, preserving the renderer contract.

### Error Normalization

The current IPC safety pattern should remain in place: thrown errors from lower layers must be normalized into structured results instead of surfacing as raw IPC rejections.

## Renderer Layer

### Responsibility

`apps/renderer` should not learn any new LCU internals. It should continue to consume the bridge only.

### Dashboard

Update the dashboard so it shows real bridge-backed placeholder-live data:

- client state
- summoner identity summary
- gameflow phase

The page should stay compact and readable rather than turning into a full debug dump.

### Debug View

The debug view should display:

- app info
- settings payload
- league snapshot
- current summoner result
- gameflow result

This page is important for validating the first real LCU connection and for diagnosing auth or path issues.

### Settings

No major settings expansion is needed for this milestone.

## Data Flow

The expected runtime flow is:

1. renderer calls an existing or new `window.leagueDemacia.*` method
2. preload forwards to the correct IPC channel
3. Electron main invokes the assembled League service/provider
4. provider requests lockfile info from `platform`
5. provider performs authenticated local HTTPS request to the LCU
6. provider maps raw payloads to shared DTOs
7. IPC returns typed `Result<T>` values to renderer
8. stores update and views render the result

This keeps every layer narrow and testable.

## Testing Strategy

### Platform Tests

Add tests for:

- valid lockfile parsing
- missing lockfile
- invalid lockfile format

### League Domain Tests

Add tests for:

- provider behavior when lockfile is missing
- response mapping for current summoner
- response mapping for gameflow phase

Prefer mocking raw platform input and raw HTTP responses rather than hitting a real client in automated tests.

### Desktop Verification

Verify:

- new IPC handlers return structured results
- runtime errors are normalized

### Renderer Verification

Automated tests are optional here for the first pass. The debug page plus manual Windows validation is sufficient for this milestone if typecheck/build remain green.

## Manual Validation

Primary manual validation target:

- Windows machine with League Client running

Validation checklist:

1. app launches
2. dashboard shows real client state
3. debug page shows current summoner payload
4. debug page shows gameflow phase
5. closing the client transitions the app back to offline/unavailable cleanly

## Implementation Sequence

Recommended execution order:

1. extend shared DTOs and error codes
2. add Windows lockfile reader in `platform`
3. add real LCU provider in `lol-core`
4. update desktop service assembly and IPC
5. update renderer stores and views
6. run full validation

## Success Criteria

This design is successful if the implementation delivers:

- Windows-only real League Client detection
- real current summoner retrieval
- real gameflow phase retrieval
- structured errors through the existing bridge
- dashboard visibility into real client state
- debug visibility into summoner and gameflow payloads
- passing `typecheck`, `test`, and `build`

## Future Path

After this milestone, the next sensible expansions are:

- periodic refresh or polling
- richer gameflow-dependent UI
- additional read-only endpoints
- real persistence and user-facing diagnostics
- eventually websocket/event-based updates

Those should build on this same provider/IPC/view structure rather than replacing it.
