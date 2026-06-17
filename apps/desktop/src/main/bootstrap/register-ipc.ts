import { ipcMain } from 'electron';
import {
  createAppError,
  err,
  ipcChannels,
  ok,
  type Result,
} from '@league-demacia/shared';

import type { createServiceContainer } from './service-container';

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return createAppError('IPC_HANDLER_ERROR', error.message, {
      name: error.name,
    });
  }

  return createAppError('IPC_HANDLER_ERROR', 'Unknown IPC handler error', error);
}

async function handleIpc<T>(operation: () => Promise<T> | T): Promise<Result<T>> {
  try {
    return ok(await operation());
  } catch (error) {
    return err(normalizeError(error));
  }
}

export function registerIpcHandlers(
  container: ReturnType<typeof createServiceContainer>,
) {
  ipcMain.handle(ipcChannels.appGetInfo, () =>
    handleIpc(() => container.appInfo),
  );
  ipcMain.handle(
    ipcChannels.configGet,
    () => handleIpc(() => container.configStore.get()),
  );
  ipcMain.handle(
    ipcChannels.configSet,
    (_event, settings) => handleIpc(() => container.configStore.set(settings)),
  );
  ipcMain.handle(
    ipcChannels.leagueGetClientStatus,
    () => handleIpc(() => container.leagueClientProvider.getClientStatus()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetDashboardSnapshot,
    () => handleIpc(() => container.dashboardService.getSnapshot()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetCurrentSummoner,
    () => handleIpc(() => container.leagueClientProvider.getCurrentSummoner()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetGameflowPhase,
    () => handleIpc(() => container.leagueClientProvider.getGameflowPhase()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetReadyCheckState,
    () => handleIpc(() => container.leagueClientProvider.getReadyCheckState()),
  );
  ipcMain.handle(
    ipcChannels.leagueAcceptReadyCheck,
    () => handleIpc(() => container.leagueClientProvider.acceptReadyCheck()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetAutomationStatus,
    () => handleIpc(() => container.automationState.getStatus()),
  );
  ipcMain.handle(
    ipcChannels.leagueSetAutoAcceptEnabled,
    (_event, enabled: boolean) =>
      handleIpc(() => container.automationState.setAutoAcceptEnabled(enabled)),
  );
  ipcMain.handle(
    ipcChannels.leagueGetCurrentSummonerMatchHistory,
    () => handleIpc(() => container.matchHistoryService.getCurrentSummonerMatchHistory()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetSummonerMatchHistoryByRiotId,
    (_event, payload: { gameName: string; tagLine: string; region: string }) =>
      handleIpc(() =>
        container.matchHistoryService.getSummonerMatchHistoryByRiotId(
          payload.gameName,
          payload.tagLine,
          payload.region,
        ),
      ),
  );
}
