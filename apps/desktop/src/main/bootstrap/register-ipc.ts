import { ipcMain } from 'electron';
import { ipcChannels, ok } from '@league-demacia/shared';

import type { createServiceContainer } from './service-container';

export function registerIpcHandlers(
  container: ReturnType<typeof createServiceContainer>,
) {
  ipcMain.handle(ipcChannels.appGetInfo, async () => ok(container.appInfo));
  ipcMain.handle(
    ipcChannels.configGet,
    async () => ok(await container.configStore.get()),
  );
  ipcMain.handle(
    ipcChannels.configSet,
    async (_event, settings) => ok(await container.configStore.set(settings)),
  );
  ipcMain.handle(
    ipcChannels.leagueGetClientStatus,
    async () => ok(await container.leagueClientProvider.getClientStatus()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetDashboardSnapshot,
    async () => ok(await container.dashboardService.getSnapshot()),
  );
}
