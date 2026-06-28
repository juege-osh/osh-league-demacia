import type { MatchHistoryPageRequestDto } from '@league-demacia/shared';

export const historyPageSize = 10;
export const historyInitialLoadSize = 20;
export const historyBackgroundLoadSize = 10;

export function createInitialHistoryPageRequest(): MatchHistoryPageRequestDto {
  return {
    startIndex: 0,
    count: historyInitialLoadSize,
  };
}

export function createNextHistoryPageRequest(startIndex: number): MatchHistoryPageRequestDto {
  return {
    startIndex,
    count: historyBackgroundLoadSize,
  };
}
