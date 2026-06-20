import type {
  AcceptReadyCheckResultDto,
  AppInfoDto,
  AppSettings,
  LeagueClientStatusDto,
  LeagueConnectionDiagnosticsDto,
  LeagueDashboardSnapshotDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  MatchHistoryDto,
  RankedStatsDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';

export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}

export interface LeagueDemaciaBridge {
  bridgeVersion?: string;
  getAppInfo(): Promise<Result<AppInfoDto>>;
  getSettings(): Promise<Result<AppSettings>>;
  setSettings(settings: AppSettings): Promise<Result<AppSettings>>;
  getLeagueClientStatus(): Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot(): Promise<Result<LeagueDashboardSnapshotDto>>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getCurrentSummonerRankedStats(): Promise<Result<RankedStatsDto>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  getAutomationStatus(): Promise<Result<AutomationStatus>>;
  setAutoAcceptEnabled(enabled: boolean): Promise<Result<AutomationStatus>>;
  getCurrentSummonerMatchHistory(): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByRiotId(
    gameName: string,
    tagLine: string,
  ): Promise<Result<MatchHistoryDto>>;
  getConnectionDiagnostics(): Promise<Result<LeagueConnectionDiagnosticsDto>>;
}

declare global {
  interface Window {
    leagueDemacia?: LeagueDemaciaBridge;
  }
}

export function getOptionalBridge(): LeagueDemaciaBridge | undefined {
  return window.leagueDemacia;
}

export function getBridge(): LeagueDemaciaBridge {
  const bridge = getOptionalBridge();

  if (!bridge) {
    throw new Error('League Demacia preload bridge is not available.');
  }

  return bridge;
}
