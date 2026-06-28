import { describe, expect, it, vi } from 'vitest';
import type { CurrentSummonerDto, LeagueClientEventDto, Result } from '@league-demacia/shared';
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

function createRouter(path = '/client') {
  return {
    currentRoute: {
      value: {
        path,
      },
    },
    push: vi.fn().mockResolvedValue(undefined),
  } as unknown as Router;
}

describe('createLeagueAutoNavigationController', () => {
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
    await Promise.resolve();

    expect(router.push).toHaveBeenCalledTimes(1);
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
});
