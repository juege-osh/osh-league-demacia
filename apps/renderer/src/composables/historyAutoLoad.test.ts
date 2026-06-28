import { describe, expect, it } from 'vitest';
import { ok, type CurrentSummonerDto, type MatchHistoryDto, type Result } from '@league-demacia/shared';

import { shouldLoadCurrentHistoryAfterConnection } from './historyAutoLoad';

const currentSummoner: CurrentSummonerDto = {
  displayName: 'Spys#12270',
  gameName: 'Spys',
  tagLine: '12270',
  summonerId: 12270,
  puuid: 'current-puuid',
  profileIconId: 1,
  summonerLevel: 488,
};

describe('history auto-load rules', () => {
  it('loads current match history after the client becomes authenticated and history is missing', () => {
    expect(
      shouldLoadCurrentHistoryAfterConnection({
        clientState: 'auth-ready',
        currentSummoner,
        matchHistoryResult: null,
        hasSearchContext: false,
        isLoading: false,
      }),
    ).toBe(true);
  });

  it('does not reload when current history is already available', () => {
    const matchHistoryResult: Result<MatchHistoryDto> = ok({
      entries: [
        {
          matchId: 'GAME-1',
          queueType: 'RANKED_SOLO_5x5',
          championName: 'Garen',
          kills: 2,
          deaths: 4,
          assists: 3,
          win: true,
          gameCreation: 1710000000000,
          gameDuration: 1800,
        },
      ],
    });

    expect(
      shouldLoadCurrentHistoryAfterConnection({
        clientState: 'auth-ready',
        currentSummoner,
        matchHistoryResult,
        hasSearchContext: false,
        isLoading: false,
      }),
    ).toBe(false);
  });

  it('does not load current history while viewing a searched player', () => {
    expect(
      shouldLoadCurrentHistoryAfterConnection({
        clientState: 'auth-ready',
        currentSummoner,
        matchHistoryResult: null,
        hasSearchContext: true,
        isLoading: false,
      }),
    ).toBe(false);
  });
});
