import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
}
