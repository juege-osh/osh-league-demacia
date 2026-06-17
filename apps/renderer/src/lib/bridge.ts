import type {
  AcceptReadyCheckResultDto,
  AppInfoDto,
  AppSettings,
  LeagueClientStatusDto,
  LeagueDashboardSnapshotDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  MatchHistoryDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';

export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}

export interface LeagueDemaciaBridge {
  getAppInfo(): Promise<Result<AppInfoDto>>;
  getSettings(): Promise<Result<AppSettings>>;
  setSettings(settings: AppSettings): Promise<Result<AppSettings>>;
  getLeagueClientStatus(): Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot(): Promise<Result<LeagueDashboardSnapshotDto>>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  getAutomationStatus(): Promise<Result<AutomationStatus>>;
  setAutoAcceptEnabled(enabled: boolean): Promise<Result<AutomationStatus>>;
  getCurrentSummonerMatchHistory(): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByRiotId(
    gameName: string,
    tagLine: string,
    region: string,
  ): Promise<Result<MatchHistoryDto>>;
}

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}

export function getBridge(): LeagueDemaciaBridge {
  return window.leagueDemacia;
}
