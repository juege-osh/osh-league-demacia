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
});
