import { contextBridge, ipcRenderer } from 'electron';
import {
  ipcChannels,
  type AppInfoDto,
  type AppSettings,
  type LeagueClientStatusDto,
  type LeagueDashboardSnapshotDto,
  type Result,
} from '@league-demacia/shared';

export interface LeagueDemaciaBridge {
  getAppInfo: () => Promise<Result<AppInfoDto>>;
  getSettings: () => Promise<Result<AppSettings>>;
  setSettings: (settings: AppSettings) => Promise<Result<AppSettings>>;
  getLeagueClientStatus: () => Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot: () => Promise<Result<LeagueDashboardSnapshotDto>>;
}

const api: LeagueDemaciaBridge = {
  getAppInfo: () => ipcRenderer.invoke(ipcChannels.appGetInfo),
  getSettings: () => ipcRenderer.invoke(ipcChannels.configGet),
  setSettings: (settings) => ipcRenderer.invoke(ipcChannels.configSet, settings),
  getLeagueClientStatus: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetClientStatus),
  getLeagueDashboardSnapshot: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetDashboardSnapshot),
};

contextBridge.exposeInMainWorld('leagueDemacia', api);

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}
