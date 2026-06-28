import type {
  CurrentSummonerDto,
  LeagueClientState,
  MatchHistoryDto,
  Result,
} from '@league-demacia/shared';

interface ShouldLoadCurrentHistoryInput {
  clientState: LeagueClientState;
  currentSummoner: CurrentSummonerDto | null;
  matchHistoryResult: Result<MatchHistoryDto> | null;
  hasSearchContext: boolean;
  isLoading: boolean;
}

export function shouldLoadCurrentHistoryAfterConnection({
  clientState,
  currentSummoner,
  matchHistoryResult,
  hasSearchContext,
  isLoading,
}: ShouldLoadCurrentHistoryInput) {
  if (clientState !== 'auth-ready' || !currentSummoner?.puuid || hasSearchContext || isLoading) {
    return false;
  }

  return !matchHistoryResult?.ok;
}
