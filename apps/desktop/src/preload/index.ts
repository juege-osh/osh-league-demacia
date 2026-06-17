import { contextBridge, ipcRenderer } from 'electron';
import { ipcChannels } from '@league-demacia/shared';

const api = {
  getAppInfo: () => ipcRenderer.invoke(ipcChannels.appGetInfo),
  getSettings: () => ipcRenderer.invoke(ipcChannels.configGet),
  setSettings: (settings: unknown) =>
    ipcRenderer.invoke(ipcChannels.configSet, settings),
  getLeagueClientStatus: () => ipcRenderer.invoke(ipcChannels.leagueGetClientStatus),
  getLeagueDashboardSnapshot: () =>
    ipcRenderer.invoke(ipcChannels.leagueGetDashboardSnapshot),
};

contextBridge.exposeInMainWorld('leagueDemacia', api);
