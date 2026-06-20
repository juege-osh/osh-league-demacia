import { contextBridge, ipcRenderer } from 'electron';
import {
  type AcceptReadyCheckResultDto,
  ipcChannels,
  type AppInfoDto,
  type AppSettings,
  type CurrentSummonerDto,
  type GameflowPhaseDto,
  type LeagueClientStatusDto,
  type LeagueConnectionDiagnosticsDto,
  type LeagueDashboardSnapshotDto,
  type MatchHistoryDto,
  type RankedStatsDto,
  type ReadyCheckStateDto,
  type Result,
} from '@league-demacia/shared';

interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}

export interface LeagueDemaciaBridge {
  bridgeVersion: string;
  getAppInfo: () => Promise<Result<AppInfoDto>>;
  getSettings: () => Promise<Result<AppSettings>>;
  setSettings: (settings: AppSettings) => Promise<Result<AppSettings>>;
  getLeagueClientStatus: () => Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot: () => Promise<Result<LeagueDashboardSnapshotDto>>;
  getCurrentSummoner: () => Promise<Result<CurrentSummonerDto | null>>;
  getCurrentSummonerRankedStats: () => Promise<Result<RankedStatsDto>>;
  getGameflowPhase: () => Promise<Result<GameflowPhaseDto>>;
  getReadyCheckState: () => Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck: () => Promise<Result<AcceptReadyCheckResultDto>>;
  getAutomationStatus: () => Promise<Result<AutomationStatus>>;
  setAutoAcceptEnabled: (enabled: boolean) => Promise<Result<AutomationStatus>>;
  getCurrentSummonerMatchHistory: () => Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByRiotId: (
    gameName: string,
    tagLine: string,
  ) => Promise<Result<MatchHistoryDto>>;
  getConnectionDiagnostics: () => Promise<Result<LeagueConnectionDiagnosticsDto>>;
}

const api: LeagueDemaciaBridge = {
  bridgeVersion: '2026-06-18-client-diagnostics-v2',
  getAppInfo: () => ipcRenderer.invoke(ipcChannels.appGetInfo),
  getSettings: () => ipcRenderer.invoke(ipcChannels.configGet),
  setSettings: (settings) => ipcRenderer.invoke(ipcChannels.configSet, settings),
  getLeagueClientStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetClientStatus),
  getLeagueDashboardSnapshot: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetDashboardSnapshot),
  getCurrentSummoner: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummoner),
  getCurrentSummonerRankedStats: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummonerRankedStats),
  getGameflowPhase: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetGameflowPhase),
  getReadyCheckState: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetReadyCheckState),
  acceptReadyCheck: () =>
    ipcRenderer.invoke(ipcChannels.leagueAcceptReadyCheck),
  getAutomationStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetAutomationStatus),
  setAutoAcceptEnabled: (enabled) =>
    ipcRenderer.invoke(ipcChannels.leagueSetAutoAcceptEnabled, enabled),
  getCurrentSummonerMatchHistory: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetCurrentSummonerMatchHistory),
  getSummonerMatchHistoryByRiotId: (gameName, tagLine) =>
    ipcRenderer.invoke(
      ipcChannels.leagueGetSummonerMatchHistoryByRiotId,
      { gameName, tagLine },
    ),
  getConnectionDiagnostics: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetConnectionDiagnostics),
};

contextBridge.exposeInMainWorld('leagueDemacia', api);

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}
