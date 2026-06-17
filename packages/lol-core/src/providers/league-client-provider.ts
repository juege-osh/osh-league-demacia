import type {
  AcceptReadyCheckResultDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  MatchHistoryDto,
  ReadyCheckStateDto,
  RiotIdSummonerDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  getMatchHistoryByPuuid(puuid: string): Promise<Result<MatchHistoryDto>>;
  resolveSummonerByRiotId(
    gameName: string,
    tagLine: string,
    region: string,
  ): Promise<Result<RiotIdSummonerDto>>;
}
