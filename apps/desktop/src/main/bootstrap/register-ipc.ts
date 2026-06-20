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

async function handleIpcResult<T>(
  operation: () => Promise<Result<T>> | Result<T>,
): Promise<Result<T>> {
  try {
    return await operation();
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
    () => handleIpcResult(() => container.leagueClientProvider.getCurrentSummoner()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetCurrentSummonerRankedStats,
    async () =>
      handleIpcResult(async () => {
        const summonerResult = await container.leagueClientProvider.getCurrentSummoner();
        if (!summonerResult.ok) {
          return err(summonerResult.error);
        }

        if (!summonerResult.data) {
          return err(
            createAppError(
              'LEAGUE_CURRENT_SUMMONER_NOT_AVAILABLE',
              'Current summoner is not available.',
            ),
          );
        }

        return container.leagueClientProvider.getRankedStatsByPuuid(
          summonerResult.data.puuid,
        );
      }),
  );
  ipcMain.handle(
    ipcChannels.leagueGetGameflowPhase,
    () => handleIpcResult(() => container.leagueClientProvider.getGameflowPhase()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetReadyCheckState,
    () => handleIpcResult(() => container.leagueClientProvider.getReadyCheckState()),
  );
  ipcMain.handle(
    ipcChannels.leagueAcceptReadyCheck,
    () => handleIpcResult(() => container.leagueClientProvider.acceptReadyCheck()),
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
    () => handleIpcResult(() => container.matchHistoryService.getCurrentSummonerMatchHistory()),
  );
  ipcMain.handle(
    ipcChannels.leagueGetSummonerMatchHistoryByRiotId,
    (_event, payload: { gameName: string; tagLine: string }) =>
      handleIpcResult(() =>
        container.matchHistoryService.getSummonerMatchHistoryByRiotId(
          payload.gameName,
          payload.tagLine,
        ),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetConnectionDiagnostics,
    () => handleIpc(() => container.leagueConnectionDiagnosticsService.getDiagnostics()),
  );
}
