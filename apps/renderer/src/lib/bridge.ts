import type {
  AcceptReadyCheckResultDto,
  ApplyRunePageRequestDto,
  ApplyRunePageResultDto,
  AppInfoDto,
  AppSettings,
  LeagueClientStatusDto,
  LeagueClientEventDto,
  LeagueClientProcessEventDto,
  LeagueConnectionDiagnosticsDto,
  LeagueDashboardSnapshotDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  LiveGameInfoDto,
  MatchHistoryDetailDto,
  MatchHistoryDto,
  MatchHistoryPageRequestDto,
  OpggChampionBuildDto,
  OpggChampionTierEntryDto,
  RankedStatsDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';

export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  autoAcceptReadyCheckDelaySeconds: number;
  autoAcceptTradeRequestsEnabled: boolean;
  autoBanChampionEnabled: boolean;
  autoHoverChampionEnabled: boolean;
  banChampionId: number | null;
  hoverChampionId: number | null;
  lastAction: string | null;
  lastError: string | null;
}

export interface ChampionSelectAutomationPatch {
  autoAcceptReadyCheckDelaySeconds?: number;
  autoAcceptTradeRequestsEnabled?: boolean;
  autoBanChampionEnabled?: boolean;
  autoHoverChampionEnabled?: boolean;
  banChampionId?: number | null;
  hoverChampionId?: number | null;
}

export interface LeagueDemaciaBridge {
  bridgeVersion?: string;
  getAppInfo(): Promise<Result<AppInfoDto>>;
  getSettings(): Promise<Result<AppSettings>>;
  setSettings(settings: AppSettings): Promise<Result<AppSettings>>;
  getLeagueClientStatus(): Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot(): Promise<Result<LeagueDashboardSnapshotDto>>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getSummonerByPuuid(puuid: string): Promise<Result<CurrentSummonerDto>>;
  getCurrentSummonerRankedStats(): Promise<Result<RankedStatsDto>>;
  getRankedStatsByPuuid(puuid: string): Promise<Result<RankedStatsDto>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  getLiveGameInfo(): Promise<Result<LiveGameInfoDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  getAutomationStatus(): Promise<Result<AutomationStatus>>;
  setAutoAcceptEnabled(enabled: boolean): Promise<Result<AutomationStatus>>;
  updateChampionSelectAutomation(
    patch: ChampionSelectAutomationPatch,
  ): Promise<Result<AutomationStatus>>;
  getCurrentSummonerMatchHistory(
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByPuuid(
    puuid: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getMatchHistoryDetailById(matchId: string): Promise<Result<MatchHistoryDetailDto>>;
  getSummonerMatchHistoryByRiotId(
    gameName: string,
    tagLine: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getOpggChampionTierList(
    region: string,
    mode: string,
    tier: string,
    position: string,
  ): Promise<Result<{ version: string; entries: OpggChampionTierEntryDto[] }>>;
  getOpggChampionBuild(
    region: string,
    mode: string,
    tier: string,
    position: string,
    championId: number,
  ): Promise<Result<OpggChampionBuildDto>>;
  applyRunePage(
    request: ApplyRunePageRequestDto,
  ): Promise<Result<ApplyRunePageResultDto>>;
  getConnectionDiagnostics(): Promise<Result<LeagueConnectionDiagnosticsDto>>;
  subscribeLeagueEvents(
    handler: (event: LeagueClientEventDto) => void,
  ): Promise<Result<{ unsubscribe: () => void }>>;
  subscribeLeagueClientProcessEvents?(
    handler: (event: LeagueClientProcessEventDto) => void,
  ): Promise<Result<{ unsubscribe: () => void }>>;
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
