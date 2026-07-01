import { describe, expect, it } from 'vitest';
import {
  err,
  ok,
  type LiveGameInfoDto,
  type MatchHistoryDto,
  type MatchHistoryEntryDto,
} from '@league-demacia/shared';

import { mergeLiveGameInfoResult, mergeMatchHistoryResult } from './league';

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

describe('mergeLiveGameInfoResult', () => {
  it('keeps the previous player list when EndOfGame returns empty teams', () => {
    const previousData: LiveGameInfoDto = {
      phase: 'InProgress',
      queueId: 420,
      queueLabel: '单双排',
      mapName: '召唤师峡谷',
      teams: [
        {
          available: true,
          label: '己方',
          players: [
            {
              championName: '不祥之刃',
              displayName: 'Spys',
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
            },
          ],
          side: 'ally',
        },
        {
          available: false,
          label: '敌方',
          players: [],
          side: 'enemy',
        },
      ],
    };
    const previous = ok<LiveGameInfoDto>(previousData);
    const next = ok<LiveGameInfoDto>({
      phase: 'EndOfGame',
      teams: [
        {
          available: false,
          label: '己方',
          players: [],
          side: 'ally',
        },
        {
          available: false,
          label: '敌方',
          players: [],
          side: 'enemy',
        },
      ],
    });

    expect(mergeLiveGameInfoResult(previous, next)).toEqual(
      ok({
        ...previousData,
        phase: 'EndOfGame',
      }),
    );
  });
});
