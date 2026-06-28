import { describe, expect, it } from 'vitest';
import { err, ok, type MatchHistoryDto, type MatchHistoryEntryDto } from '@league-demacia/shared';

import { mergeMatchHistoryResult } from './league';

function makeEntry(matchId: string): MatchHistoryEntryDto {
  return {
    matchId,
    queueType: 'RANKED_SOLO_5x5',
    championName: 'Garen',
    kills: 1,
    deaths: 2,
    assists: 3,
    win: true,
    gameCreation: 1710000000000,
    gameDuration: 1800,
  };
}

describe('mergeMatchHistoryResult', () => {
  it('appends new history entries without losing existing entries', () => {
    const previous = ok<MatchHistoryDto>({
      entries: [makeEntry('GAME-1'), makeEntry('GAME-2')],
      hasMore: true,
      nextStartIndex: 2,
    });
    const next = ok<MatchHistoryDto>({
      entries: [makeEntry('GAME-3')],
      hasMore: true,
      nextStartIndex: 3,
    });

    expect(mergeMatchHistoryResult(previous, next, true)).toEqual(
      ok({
        entries: [makeEntry('GAME-1'), makeEntry('GAME-2'), makeEntry('GAME-3')],
        hasMore: true,
        nextStartIndex: 3,
      }),
    );
  });

  it('keeps the previous history list when an appended request fails', () => {
    const previous = ok<MatchHistoryDto>({
      entries: [makeEntry('GAME-1')],
      hasMore: true,
      nextStartIndex: 1,
    });
    const next = err({
      code: 'LEAGUE_HISTORY_FAILED',
      message: 'Failed to load more history.',
    });

    expect(mergeMatchHistoryResult(previous, next, true)).toEqual(previous);
  });
});
