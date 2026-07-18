import { contextBridge, ipcRenderer } from 'electron';
import {
  type AcceptReadyCheckResultDto,
  type ApplyRunePageRequestDto,
  type ApplyRunePageResultDto,
  type AramMayhemAugmentDto,
  type ChampionSelectBanPreferences,
  type ChampionSelectHoverPreferences,
  type ClientToolActionResultDto,
  type GameSettingsLockStatusDto,
  ipcChannels,
  type AppInfoDto,
  type AppSettings,
  type CurrentSummonerDto,
  type LeagueChampionOptionDto,
  type GameflowPhaseDto,
  type LeagueClientStatusDto,
  type LeagueConnectionDiagnosticsDto,
  type LeagueClientEventDto,
  type LeagueClientProcessEventDto,
  type LeagueDashboardSnapshotDto,
  type LeagueProfileCustomizationDto,
  type LeagueProfileCustomizationPatchDto,
  type LiveGameInfoDto,
  type MatchHistoryDetailDto,
  type MatchHistoryDto,
  type MatchHistoryPageRequestDto,
  type OpggChampionBuildDto,
  type OpggChampionTierEntryDto,
  type RankedStatsDto,
  type ReadyCheckStateDto,
  type Result,
} from '@league-demacia/shared';

interface AutomationStatus {
  autoAcceptEnabled: boolean;
  autoAcceptReadyCheckDelaySeconds: number;
  autoReconnectEnabled: boolean;
  autoAcceptChampionTradeRequestsEnabled: boolean;
  autoAcceptPositionSwapRequestsEnabled: boolean;
  autoBanChampionEnabled: boolean;
  autoBanChampionDelaySeconds: number;
  skipAutoBanWhenTeammatePreselected: boolean;
  autoHoverChampionEnabled: boolean;
  lockHoverChampionAtTimerEnd: boolean;
  banChampionId: number | null;
  banPreferences: ChampionSelectBanPreferences;
  hoverPreferences: ChampionSelectHoverPreferences;
  lastAction: string | null;
  lastError: string | null;
}

interface ChampionSelectAutomationPatch {
  autoAcceptReadyCheckDelaySeconds?: number;
  autoReconnectEnabled?: boolean;
  autoAcceptChampionTradeRequestsEnabled?: boolean;
  autoAcceptPositionSwapRequestsEnabled?: boolean;
  autoBanChampionEnabled?: boolean;
  autoBanChampionDelaySeconds?: number;
  skipAutoBanWhenTeammatePreselected?: boolean;
  autoHoverChampionEnabled?: boolean;
  lockHoverChampionAtTimerEnd?: boolean;
  banChampionId?: number | null;
  banPreferences?: Partial<ChampionSelectBanPreferences>;
  hoverPreferences?: Partial<ChampionSelectHoverPreferences>;
}

export interface LeagueDemaciaBridge {
  bridgeVersion: string;
  getAppInfo: () => Promise<Result<AppInfoDto>>;
  getSettings: () => Promise<Result<AppSettings>>;
  setSettings: (settings: AppSettings) => Promise<Result<AppSettings>>;
  getLeagueClientStatus: () => Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot: () => Promise<Result<LeagueDashboardSnapshotDto>>;
  getCurrentSummoner: () => Promise<Result<CurrentSummonerDto | null>>;
  getProfileCustomization: () => Promise<Result<LeagueProfileCustomizationDto>>;
  updateProfileCustomization: (
    patch: LeagueProfileCustomizationPatchDto,
  ) => Promise<Result<LeagueProfileCustomizationDto>>;
  clearProfileChallengeTokens: () => Promise<Result<ClientToolActionResultDto>>;
  clearProfileBorder: () => Promise<Result<ClientToolActionResultDto>>;
  getChampionCatalog: () => Promise<Result<LeagueChampionOptionDto[]>>;
  getAramMayhemAugmentCatalog: () => Promise<Result<AramMayhemAugmentDto[]>>;
  getSummonerByPuuid: (puuid: string) => Promise<Result<CurrentSummonerDto>>;
  getCurrentSummonerRankedStats: () => Promise<Result<RankedStatsDto>>;
  getRankedStatsByPuuid: (puuid: string) => Promise<Result<RankedStatsDto>>;
  getGameflowPhase: () => Promise<Result<GameflowPhaseDto>>;
  createPracticeLobby: (
    lobbyName: string,
    password?: string,
  ) => Promise<Result<ClientToolActionResultDto>>;
  spectateSummoner: (
    summonerName: string,
  ) => Promise<Result<ClientToolActionResultDto>>;
  restartLeagueClient: () => Promise<Result<ClientToolActionResultDto>>;
  getGameSettingsLockStatus: () => Promise<Result<GameSettingsLockStatusDto>>;
  setGameSettingsLocked: (
    locked: boolean,
  ) => Promise<Result<GameSettingsLockStatusDto>>;
  repairLeagueClientWindow: () => Promise<Result<ClientToolActionResultDto>>;
  getLiveGameInfo: () => Promise<Result<LiveGameInfoDto>>;
  getReadyCheckState: () => Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck: () => Promise<Result<AcceptReadyCheckResultDto>>;
  getAutomationStatus: () => Promise<Result<AutomationStatus>>;
  setAutoAcceptEnabled: (enabled: boolean) => Promise<Result<AutomationStatus>>;
  updateChampionSelectAutomation: (
    patch: ChampionSelectAutomationPatch,
  ) => Promise<Result<AutomationStatus>>;
  getCurrentSummonerMatchHistory: (
    page?: MatchHistoryPageRequestDto,
  ) => Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByPuuid: (
    puuid: string,
    page?: MatchHistoryPageRequestDto,
  ) => Promise<Result<MatchHistoryDto>>;
  getMatchHistoryDetailById: (
    matchId: string,
  ) => Promise<Result<MatchHistoryDetailDto>>;
  getSummonerMatchHistoryByRiotId: (
    gameName: string,
    tagLine: string,
    page?: MatchHistoryPageRequestDto,
  ) => Promise<Result<MatchHistoryDto>>;
  getOpggChampionTierList: (
    region: string,
    mode: string,
    tier: string,
    position: string,
  ) => Promise<
    Result<{ version: string; entries: OpggChampionTierEntryDto[] }>
  >;
  getOpggChampionBuild: (
    region: string,
    mode: string,
    tier: string,
    position: string,
    championId: number,
  ) => Promise<Result<OpggChampionBuildDto>>;
  applyRunePage: (
    request: ApplyRunePageRequestDto,
  ) => Promise<Result<ApplyRunePageResultDto>>;
  getConnectionDiagnostics: () => Promise<
    Result<LeagueConnectionDiagnosticsDto>
  >;
  subscribeLeagueEvents: (
    handler: (event: LeagueClientEventDto) => void,
  ) => Promise<Result<{ unsubscribe: () => void }>>;
  subscribeLeagueClientProcessEvents: (
    handler: (event: LeagueClientProcessEventDto) => void,
  ) => Promise<Result<{ unsubscribe: () => void }>>;
}

const api: LeagueDemaciaBridge = {
  bridgeVersion: '2026-06-18-client-diagnostics-v2',
  getAppInfo: () => ipcRenderer.invoke(ipcChannels.appGetInfo),
  getSettings: () => ipcRenderer.invoke(ipcChannels.configGet),
  setSettings: (settings) =>
    ipcRenderer.invoke(ipcChannels.configSet, settings),
  getLeagueClientStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetClientStatus),
  getLeagueDashboardSnapshot: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetDashboardSnapshot),
  getCurrentSummoner: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummoner),
  getProfileCustomization: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetProfileCustomization),
  updateProfileCustomization: (patch) =>
    ipcRenderer.invoke(ipcChannels.leagueUpdateProfileCustomization, patch),
  clearProfileChallengeTokens: () =>
    ipcRenderer.invoke(ipcChannels.leagueClearProfileChallengeTokens),
  clearProfileBorder: () =>
    ipcRenderer.invoke(ipcChannels.leagueClearProfileBorder),
  getChampionCatalog: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetChampionCatalog),
  getAramMayhemAugmentCatalog: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetAramMayhemAugmentCatalog),
  getSummonerByPuuid: (puuid) =>
    ipcRenderer.invoke(ipcChannels.leagueGetSummonerByPuuid, { puuid }),
  getCurrentSummonerRankedStats: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummonerRankedStats),
  getRankedStatsByPuuid: (puuid) =>
    ipcRenderer.invoke(ipcChannels.leagueGetRankedStatsByPuuid, { puuid }),
  getGameflowPhase: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetGameflowPhase),
  createPracticeLobby: (lobbyName, password) =>
    ipcRenderer.invoke(ipcChannels.leagueCreatePracticeLobby, {
      lobbyName,
      password,
    }),
  spectateSummoner: (summonerName) =>
    ipcRenderer.invoke(ipcChannels.leagueSpectateSummoner, { summonerName }),
  restartLeagueClient: () =>
    ipcRenderer.invoke(ipcChannels.leagueRestartClient),
  getGameSettingsLockStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetGameSettingsLockStatus),
  setGameSettingsLocked: (locked) =>
    ipcRenderer.invoke(ipcChannels.leagueSetGameSettingsLocked, { locked }),
  repairLeagueClientWindow: () =>
    ipcRenderer.invoke(ipcChannels.leagueRepairClientWindow),
  getLiveGameInfo: () => ipcRenderer.invoke(ipcChannels.leagueGetLiveGameInfo),
  getReadyCheckState: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetReadyCheckState),
  acceptReadyCheck: () =>
    ipcRenderer.invoke(ipcChannels.leagueAcceptReadyCheck),
  getAutomationStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetAutomationStatus),
  setAutoAcceptEnabled: (enabled) =>
    ipcRenderer.invoke(ipcChannels.leagueSetAutoAcceptEnabled, enabled),
  updateChampionSelectAutomation: (patch) =>
    ipcRenderer.invoke(ipcChannels.leagueUpdateChampionSelectAutomation, patch),
  getCurrentSummonerMatchHistory: (page) =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummonerMatchHistory, page),
  getSummonerMatchHistoryByPuuid: (puuid, page) =>
    ipcRenderer.invoke(ipcChannels.leagueGetSummonerMatchHistoryByPuuid, {
      ...page,
      puuid,
    }),
  getMatchHistoryDetailById: (matchId) =>
    ipcRenderer.invoke(ipcChannels.leagueGetMatchHistoryDetailById, {
      matchId,
    }),
  getSummonerMatchHistoryByRiotId: (gameName, tagLine, page) =>
    ipcRenderer.invoke(ipcChannels.leagueGetSummonerMatchHistoryByRiotId, {
      ...page,
      gameName,
      tagLine,
    }),
  getOpggChampionTierList: (region, mode, tier, position) =>
    ipcRenderer.invoke(ipcChannels.leagueGetOpggChampionTierList, {
      region,
      mode,
      tier,
      position,
    }),
  getOpggChampionBuild: (region, mode, tier, position, championId) =>
    ipcRenderer.invoke(ipcChannels.leagueGetOpggChampionBuild, {
      region,
      mode,
      tier,
      position,
      championId,
    }),
  applyRunePage: (request) =>
    ipcRenderer.invoke(ipcChannels.leagueApplyRunePage, request),
  getConnectionDiagnostics: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetConnectionDiagnostics),
  subscribeLeagueEvents: async (handler) => {
    const result = (await ipcRenderer.invoke(
      ipcChannels.leagueSubscribeEvents,
    )) as Result<{
      subscriptionId: number;
    }>;
    if (!result.ok) {
      return result;
    }

    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: LeagueClientEventDto,
    ) => {
      handler(payload);
    };
    ipcRenderer.on(ipcChannels.leagueEvent, listener);

    return {
      ok: true,
      data: {
        unsubscribe() {
          ipcRenderer.off(ipcChannels.leagueEvent, listener);
          void ipcRenderer.invoke(ipcChannels.leagueUnsubscribeEvents, {
            subscriptionId: result.data.subscriptionId,
          });
        },
      },
    };
  },
  subscribeLeagueClientProcessEvents: async (handler) => {
    const result = (await ipcRenderer.invoke(
      ipcChannels.leagueSubscribeClientProcessEvents,
    )) as Result<{ subscriptionId: number }>;
    if (!result.ok) {
      return result;
    }

    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: LeagueClientProcessEventDto,
    ) => {
      handler(payload);
    };
    ipcRenderer.on(ipcChannels.leagueClientProcessEvent, listener);

    return {
      ok: true,
      data: {
        unsubscribe() {
          ipcRenderer.off(ipcChannels.leagueClientProcessEvent, listener);
          void ipcRenderer.invoke(
            ipcChannels.leagueUnsubscribeClientProcessEvents,
            {
              subscriptionId: result.data.subscriptionId,
            },
          );
        },
      },
    };
  },
};

contextBridge.exposeInMainWorld('leagueDemacia', api);

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}
