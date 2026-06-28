import { describe, expect, it, vi } from 'vitest';

import { ok } from '@league-demacia/shared';

import { createMatchHistoryService } from '../src/services/match-history-service';

describe('createMatchHistoryService', () => {
  it('maps current summoner match history entries', async () => {
    const provider = {
      getCurrentSummoner: vi.fn().mockResolvedValue(
        ok({
          displayName: 'Tester',
          summonerId: 1,
          puuid: 'puuid',
          profileIconId: 2,
          summonerLevel: 30,
        }),
      ),
      getMatchHistoryByPuuid: vi.fn().mockResolvedValue(
        ok({
          entries: [
            {
              matchId: 'GAME-1',
              queueType: 'RANKED_SOLO_5x5',
              championName: 'Ahri',
              kills: 10,
              deaths: 2,
              assists: 8,
              win: true,
              gameCreation: 1710000000000,
              gameDuration: 1800,
            },
          ],
        }),
      ),
    };

    const service = createMatchHistoryService(provider as never);
    const result = await service.getCurrentSummonerMatchHistory();

    expect(result.ok).toBe(true);
  });

  it('gets match history by riot id', async () => {
    const provider = {
      resolveSummonerByRiotId: vi.fn().mockResolvedValue(
        ok({
          displayName: 'Tester#KR1',
          gameName: 'Tester',
          tagLine: 'KR1',
          puuid: 'puuid-2',
        }),
      ),
      getMatchHistoryByPuuid: vi.fn().mockResolvedValue(
        ok({
          entries: [],
        }),
      ),
    };

    const service = createMatchHistoryService(provider as never);
    const result = await service.getSummonerMatchHistoryByRiotId('Tester', 'KR1');

    expect(result.ok).toBe(true);
    expect(provider.resolveSummonerByRiotId).toHaveBeenCalledWith('Tester', 'KR1');
    expect(provider.getMatchHistoryByPuuid).toHaveBeenCalledWith('puuid-2', undefined);
  });

  it('passes pagination when getting match history by riot id', async () => {
    const provider = {
      resolveSummonerByRiotId: vi.fn().mockResolvedValue(
        ok({
          displayName: 'Tester#KR1',
          gameName: 'Tester',
          tagLine: 'KR1',
          puuid: 'puuid-2',
        }),
      ),
      getMatchHistoryByPuuid: vi.fn().mockResolvedValue(
        ok({
          entries: [],
        }),
      ),
    };

    const service = createMatchHistoryService(provider as never);
    const page = { startIndex: 30, count: 10 };
    const result = await service.getSummonerMatchHistoryByRiotId('Tester', 'KR1', page);

    expect(result.ok).toBe(true);
    expect(provider.getMatchHistoryByPuuid).toHaveBeenCalledWith('puuid-2', page);
  });
});
