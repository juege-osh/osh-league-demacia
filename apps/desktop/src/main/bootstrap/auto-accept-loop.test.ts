import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LeagueClientProvider } from '@league-demacia/lol-core';

import type { AutomationState } from './automation-state';
import { createAutoAcceptLoop } from './auto-accept-loop';

describe('createAutoAcceptLoop', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not run unfinished champion select automation features', async () => {
    vi.useFakeTimers();
    const provider = {
      acceptChampionSelectTradeRequests: vi.fn(),
      banChampion: vi.fn(),
      getReadyCheckState: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          playerResponse: 'None',
          state: 'None',
          timer: 0,
        },
      }),
      hoverChampion: vi.fn(),
    } as unknown as LeagueClientProvider;
    const automationState = {
      getStatus: vi.fn(() => ({
        autoAcceptEnabled: true,
        autoAcceptReadyCheckDelaySeconds: 0,
        autoAcceptTradeRequestsEnabled: true,
        autoBanChampionEnabled: true,
        autoHoverChampionEnabled: true,
        banChampionId: 157,
        hoverChampionId: 103,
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

    expect(provider.acceptChampionSelectTradeRequests).not.toHaveBeenCalled();
    expect(provider.hoverChampion).not.toHaveBeenCalled();
    expect(provider.banChampion).not.toHaveBeenCalled();
  });
});
