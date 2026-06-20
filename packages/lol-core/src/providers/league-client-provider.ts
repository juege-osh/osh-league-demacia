import type {
  AcceptReadyCheckResultDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  MatchHistoryDto,
  NamedSummonerLookupDto,
  RankedStatsDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getRankedStatsByPuuid(puuid: string): Promise<Result<RankedStatsDto>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  getMatchHistoryByPuuid(puuid: string): Promise<Result<MatchHistoryDto>>;
  resolveSummonerByName(name: string): Promise<Result<NamedSummonerLookupDto>>;
  resolveSummonerByRiotId(
    gameName: string,
    tagLine: string,
  ): Promise<Result<NamedSummonerLookupDto>>;
}
