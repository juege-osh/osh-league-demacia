import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LeagueClientProvider } from '@league-demacia/lol-core';

import type { AutomationState } from './automation-state';
import { createAutoAcceptLoop } from './auto-accept-loop';

describe('createAutoAcceptLoop', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs enabled champion select automation features', async () => {
    vi.useFakeTimers();
    const provider = {
      acceptChampionSelectTradeRequests: vi.fn().mockResolvedValue({
        ok: true,
        data: { attempted: 1, completed: 1 },
      }),
      banPreferredChampion: vi.fn().mockResolvedValue({
        ok: true,
        data: { actionId: 8, championId: 157, attempted: 1, completed: 1 },
      }),
      getReadyCheckState: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          playerResponse: 'None',
          state: 'None',
          timer: 0,
        },
      }),
      hoverPreferredChampion: vi.fn().mockResolvedValue({
        ok: true,
        data: { actionId: 7, attempted: 1, completed: 1 },
      }),
    } as unknown as LeagueClientProvider;
    const automationState = {
      getStatus: vi.fn(() => ({
        autoAcceptEnabled: true,
        autoAcceptReadyCheckDelaySeconds: 0,
        autoReconnectEnabled: false,
        autoAcceptChampionTradeRequestsEnabled: true,
        autoAcceptPositionSwapRequestsEnabled: true,
        autoBanChampionEnabled: true,
        autoBanChampionDelaySeconds: 0,
        skipAutoBanWhenTeammatePreselected: false,
        autoHoverChampionEnabled: true,
        lockHoverChampionAtTimerEnd: false,
        banChampionId: 157,
        banPreferences: {
          defaultChampionId: 157,
          championIdByPosition: {
            TOP: null,
            JUNGLE: null,
            MIDDLE: null,
            BOTTOM: null,
            UTILITY: null,
          },
        },
        hoverPreferences: {
          defaultChampionIds: [103],
          championIdsByPosition: {
            TOP: [],
            JUNGLE: [],
            MIDDLE: [],
            BOTTOM: [],
            UTILITY: [],
          },
        },
        lastAction: null,
        lastError: null,
      })),
      setLastAction: vi.fn(),
      setLastError: vi.fn(),
    } as unknown as AutomationState;
    const loop = createAutoAcceptLoop(provider, automationState, 1000);

    loop.start();
    await vi.advanceTimersByTimeAsync(1000);
    loop.stop();

    expect(provider.acceptChampionSelectTradeRequests).toHaveBeenCalledWith({
      acceptChampionTrades: true,
      acceptPositionSwaps: true,
    });
    expect(provider.hoverPreferredChampion).toHaveBeenCalledWith(
      {
        defaultChampionIds: [103],
        championIdsByPosition: {
          TOP: [],
          JUNGLE: [],
          MIDDLE: [],
          BOTTOM: [],
          UTILITY: [],
        },
      },
      false,
    );
    expect(provider.banPreferredChampion).toHaveBeenCalledWith(
      {
        defaultChampionId: 157,
        championIdByPosition: {
          TOP: null,
          JUNGLE: null,
          MIDDLE: null,
          BOTTOM: null,
          UTILITY: null,
        },
      },
      0,
      false,
    );
  });

  it('only retries reconnect while the gameflow is reconnecting', async () => {
    vi.useFakeTimers();
    const provider = {
      getGameflowPhase: vi.fn().mockResolvedValue({
        ok: true,
        data: { phase: 'Reconnect' },
      }),
      reconnectGame: vi.fn().mockResolvedValue({
        ok: true,
        data: { completed: true },
      }),
    } as unknown as LeagueClientProvider;
    const automationState = {
      getStatus: vi.fn(() => ({ autoReconnectEnabled: true })),
      setLastAction: vi.fn(),
      setLastError: vi.fn(),
    } as unknown as AutomationState;
    const loop = createAutoAcceptLoop(provider, automationState, 1000);

    loop.start();
    await vi.advanceTimersByTimeAsync(300);
    loop.stop();

    expect(provider.getGameflowPhase).toHaveBeenCalledTimes(1);
    expect(provider.reconnectGame).toHaveBeenCalledTimes(1);
  });
});
