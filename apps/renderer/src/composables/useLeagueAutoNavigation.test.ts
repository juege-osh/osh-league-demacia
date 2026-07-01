import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CurrentSummonerDto,
  LeagueClientEventDto,
  LeagueClientProcessEventDto,
  Result,
} from '@league-demacia/shared';
import type { Router } from 'vue-router';

import { createLeagueAutoNavigationController } from './useLeagueAutoNavigation';

const currentSummoner: CurrentSummonerDto = {
  displayName: 'Spys#12270',
  gameName: 'Spys',
  profileIconId: 1,
  puuid: 'self-puuid',
  summonerId: 488,
  summonerLevel: 488,
  tagLine: '12270',
};

function createRouter(
  path = '/client',
  query: Record<string, unknown> = {},
) {
  return {
    currentRoute: {
      value: {
        path,
        query,
      },
    },
    push: vi.fn().mockResolvedValue(undefined),
  } as unknown as Router;
}

function createChampSelectEvent(championLocked: boolean): LeagueClientEventDto {
  return {
    liveGameInfo: {
      phase: 'ChampSelect',
      queueId: 420,
      teams: [
        {
          available: true,
          label: 'ally',
          players: [
            {
              championId: 103,
              championLocked,
              championName: 'Ahri',
              displayName: 'Spys#12270',
              puuid: 'self-puuid',
              recentMatches: [],
              recentSummary: {
                assists: 0,
                deaths: 0,
                games: 0,
                kda: 0,
                kills: 0,
                losses: 0,
                wins: 0,
              },
              selectedPosition: 'middle',
              summonerId: 488,
            },
          ],
          side: 'ally',
        },
      ],
    },
    phase: 'ChampSelect',
    receivedAt: '2026-06-27T00:00:00.000Z',
    type: 'champ-select-session',
  };
}

describe('createLeagueAutoNavigationController', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('navigates to OPGG detail once when champ select websocket event contains self champion', async () => {
    const eventHandlers: Array<(event: LeagueClientEventDto) => void> = [];
    const router = createRouter();
    const controller = createLeagueAutoNavigationController({
      bridge: {
        subscribeLeagueEvents: vi.fn(async (handler) => {
          eventHandlers.push(handler);
          return {
            ok: true,
            data: {
              unsubscribe: vi.fn(),
            },
          } satisfies Result<{ unsubscribe: () => void }>;
        }),
      },
      currentSummoner: () => currentSummoner,
      hydrateCareer: vi.fn(),
      refreshConnection: vi.fn(),
      router,
      setLiveGameInfoResult: vi.fn(),
    });

    await controller.start();
    vi.mocked(router.push).mockClear();
    const event: LeagueClientEventDto = {
      liveGameInfo: {
        phase: 'ChampSelect',
        queueId: 420,
        queueLabel: '召唤师峡谷',
        teams: [
          {
            available: true,
            label: '己方',
            players: [
              {
                championId: 103,
                championLocked: true,
                championName: '阿狸',
                displayName: 'Spys#12270',
                puuid: 'self-puuid',
                recentMatches: [],
                recentSummary: {
                  assists: 0,
                  deaths: 0,
                  games: 0,
                  kda: 0,
                  kills: 0,
                  losses: 0,
                  wins: 0,
                },
                selectedPosition: '中路',
                summonerId: 488,
              },
            ],
            side: 'ally',
          },
        ],
      },
      phase: 'ChampSelect',
      receivedAt: '2026-06-27T00:00:00.000Z',
      type: 'champ-select-session',
    };

    const eventHandler = eventHandlers[0];
    if (!eventHandler) {
      throw new Error('League event handler was not registered.');
    }

    eventHandler(event);
    eventHandler(event);
    await vi.waitFor(() => {
      expect(router.push).toHaveBeenCalledTimes(1);
    });
    expect(router.push).toHaveBeenCalledWith({
      path: '/opgg',
      query: {
        championId: '103',
        mode: 'ranked',
        position: 'mid',
        source: 'champ-select',
        view: 'detail',
      },
    });
  });

  it('opens only OPGG list before self champion is locked', async () => {
    const eventHandlers: Array<(event: LeagueClientEventDto) => void> = [];
    const router = createRouter('/career');
    const controller = createLeagueAutoNavigationController({
      bridge: {
        subscribeLeagueEvents: vi.fn(async (handler) => {
          eventHandlers.push(handler);
          return {
            ok: true,
            data: {
              unsubscribe: vi.fn(),
            },
          } satisfies Result<{ unsubscribe: () => void }>;
        }),
      },
      currentSummoner: () => currentSummoner,
      hydrateCareer: vi.fn(),
      refreshConnection: vi.fn(),
      router,
      setLiveGameInfoResult: vi.fn(),
    });

    await controller.start();
    vi.mocked(router.push).mockClear();
    const eventHandler = eventHandlers[0];
    if (!eventHandler) {
      throw new Error('League event handler was not registered.');
    }

    eventHandler({
      phase: 'ChampSelect',
      receivedAt: '2026-06-27T00:00:00.000Z',
      type: 'gameflow-phase',
    });
    eventHandler(createChampSelectEvent(false));
    eventHandler(createChampSelectEvent(false));
    await vi.waitFor(() => {
      expect(router.push).toHaveBeenCalledTimes(1);
    });
    expect(router.push).toHaveBeenCalledWith({
      path: '/opgg',
      query: {
        source: 'champ-select',
        view: 'list',
      },
    });
  });

  it('opens OPGG list when gameflow enters champ select', async () => {
    const eventHandlers: Array<(event: LeagueClientEventDto) => void> = [];
    const router = createRouter('/career');
    const controller = createLeagueAutoNavigationController({
      bridge: {
        subscribeLeagueEvents: vi.fn(async (handler) => {
          eventHandlers.push(handler);
          return {
            ok: true,
            data: {
              unsubscribe: vi.fn(),
            },
          } satisfies Result<{ unsubscribe: () => void }>;
        }),
      },
      currentSummoner: () => currentSummoner,
      hydrateCareer: vi.fn(),
      refreshConnection: vi.fn(),
      router,
      setLiveGameInfoResult: vi.fn(),
    });

    await controller.start();
    vi.mocked(router.push).mockClear();
    const eventHandler = eventHandlers[0];
    if (!eventHandler) {
      throw new Error('League event handler was not registered.');
    }

    eventHandler({
      phase: 'ChampSelect',
      receivedAt: '2026-06-27T00:00:00.000Z',
      type: 'gameflow-phase',
    });
    eventHandler({
      phase: 'ChampSelect',
      receivedAt: '2026-06-27T00:00:01.000Z',
      type: 'gameflow-phase',
    });
    await vi.waitFor(() => {
      expect(router.push).toHaveBeenCalledTimes(1);
    });
    expect(router.push).toHaveBeenCalledWith({
      path: '/opgg',
      query: {
        source: 'champ-select',
        view: 'list',
      },
    });
  });

  it('does not overwrite an existing OPGG detail route when champ select begins again', async () => {
    const eventHandlers: Array<(event: LeagueClientEventDto) => void> = [];
    const router = createRouter('/opgg', {
      championId: '103',
      mode: 'ranked',
      position: 'mid',
      source: 'champ-select',
      view: 'detail',
    });
    const controller = createLeagueAutoNavigationController({
      bridge: {
        subscribeLeagueEvents: vi.fn(async (handler) => {
          eventHandlers.push(handler);
          return {
            ok: true,
            data: {
              unsubscribe: vi.fn(),
            },
          } satisfies Result<{ unsubscribe: () => void }>;
        }),
      },
      currentSummoner: () => currentSummoner,
      hydrateCareer: vi.fn(),
      refreshConnection: vi.fn(),
      router,
      setLiveGameInfoResult: vi.fn(),
    });

    await controller.start();
    vi.mocked(router.push).mockClear();
    const eventHandler = eventHandlers[0];
    if (!eventHandler) {
      throw new Error('League event handler was not registered.');
    }

    eventHandler({
      phase: 'ChampSelect',
      receivedAt: '2026-06-27T00:00:00.000Z',
      type: 'gameflow-phase',
    });
    await Promise.resolve();

    expect(router.push).not.toHaveBeenCalled();
  });

  it('refreshes connection and rebuilds websocket subscription when League client starts later', async () => {
    vi.stubGlobal('window', {
      clearInterval: vi.fn(),
      setInterval: vi.fn(() => 1),
    });
    const processEventHandlers: Array<(event: LeagueClientProcessEventDto) => void> = [];
    const unsubscribe = vi.fn();
    const refreshConnection = vi.fn();
    const bridge = {
      subscribeLeagueClientProcessEvents: vi.fn(async (handler) => {
        processEventHandlers.push(handler);
        return {
          ok: true,
          data: { unsubscribe: vi.fn() },
        } satisfies Result<{ unsubscribe: () => void }>;
      }),
      subscribeLeagueEvents: vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          error: {
            code: 'LEAGUE_EVENT_SUBSCRIPTION_FAILED',
            message: 'League Client is offline.',
          },
        })
        .mockResolvedValueOnce({
          ok: true,
          data: { unsubscribe },
        }),
    };
    const controller = createLeagueAutoNavigationController({
      bridge,
      currentSummoner: () => currentSummoner,
      hydrateCareer: vi.fn(),
      refreshConnection,
      router: createRouter(),
      setLiveGameInfoResult: vi.fn(),
    });

    await controller.start();
    expect(bridge.subscribeLeagueEvents).toHaveBeenCalledTimes(1);

    const processEventHandler = processEventHandlers[0];
    if (!processEventHandler) {
      throw new Error('League client process event handler was not registered.');
    }

    processEventHandler({
      processId: 20476,
      receivedAt: '2026-06-30T00:00:00.000Z',
      type: 'started',
    });

    await vi.waitFor(() => {
      expect(refreshConnection).toHaveBeenCalledTimes(2);
      expect(bridge.subscribeLeagueEvents).toHaveBeenCalledTimes(2);
    });

    controller.stop();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
