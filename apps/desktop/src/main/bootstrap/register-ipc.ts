import { ipcMain } from 'electron';
import {
  createAppError,
  err,
  ipcChannels,
  ok,
  type Result,
} from '@league-demacia/shared';
import type { LeagueClientEventSubscription } from '@league-demacia/lol-core';

import type { createServiceContainer } from './service-container';

type CloneableIpcValue =
  | null
  | boolean
  | number
  | string
  | CloneableIpcValue[]
  | { [key: string]: CloneableIpcValue };

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return createAppError('IPC_HANDLER_ERROR', error.message, {
      name: error.name,
    });
  }

  return createAppError(
    'IPC_HANDLER_ERROR',
    'Unknown IPC handler error',
    error,
  );
}

async function handleIpc<T>(
  operation: () => Promise<T> | T,
): Promise<Result<T>> {
  try {
    return toCloneableIpcValue(ok(await operation())) as Result<T>;
  } catch (error) {
    return toCloneableIpcValue(err(normalizeError(error))) as Result<T>;
  }
}

async function handleIpcResult<T>(
  operation: () => Promise<Result<T>> | Result<T>,
): Promise<Result<T>> {
  try {
    return toCloneableIpcValue(await operation()) as Result<T>;
  } catch (error) {
    return toCloneableIpcValue(err(normalizeError(error))) as Result<T>;
  }
}

export function toCloneableIpcValue(
  value: unknown,
  seen = new WeakSet<object>(),
): CloneableIpcValue {
  if (value === null) {
    return null;
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Error) {
    return toCloneableIpcValue(
      {
        name: value.name,
        message: value.message,
        stack: value.stack,
      },
      seen,
    );
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value !== 'object') {
    return null;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    const output = value.map((item) => toCloneableIpcValue(item, seen));
    seen.delete(value);
    return output;
  }

  const output: Record<string, CloneableIpcValue> = {};
  for (const [key, item] of Object.entries(value)) {
    if (
      typeof item === 'function' ||
      typeof item === 'symbol' ||
      item === undefined
    ) {
      continue;
    }

    output[key] = toCloneableIpcValue(item, seen);
  }

  seen.delete(value);
  return output;
}

export function registerIpcHandlers(
  container: ReturnType<typeof createServiceContainer>,
) {
  const eventSubscriptions = new Map<number, LeagueClientEventSubscription>();
  const processEventSubscriptions = new Map<
    number,
    { unsubscribe: () => void }
  >();
  let nextEventSubscriptionId = 1;
  let nextProcessEventSubscriptionId = 1;

  ipcMain.handle(ipcChannels.appGetInfo, () =>
    handleIpc(() => container.appInfo),
  );
  ipcMain.handle(ipcChannels.configGet, () =>
    handleIpc(() => container.configStore.get()),
  );
  ipcMain.handle(ipcChannels.configSet, (_event, settings) =>
    handleIpc(() => container.configStore.set(settings)),
  );
  ipcMain.handle(ipcChannels.leagueGetClientStatus, () =>
    handleIpc(() => container.leagueClientProvider.getClientStatus()),
  );
  ipcMain.handle(ipcChannels.leagueGetDashboardSnapshot, () =>
    handleIpc(() => container.dashboardService.getSnapshot()),
  );
  ipcMain.handle(ipcChannels.leagueGetCurrentSummoner, () =>
    handleIpcResult(() => container.leagueClientProvider.getCurrentSummoner()),
  );
  ipcMain.handle(ipcChannels.leagueGetProfileCustomization, () =>
    handleIpcResult(() =>
      container.leagueClientProvider.getProfileCustomization(),
    ),
  );
  ipcMain.handle(
    ipcChannels.leagueUpdateProfileCustomization,
    (_event, payload) =>
      handleIpcResult(() =>
        container.leagueClientProvider.updateProfileCustomization(payload),
      ),
  );
  ipcMain.handle(ipcChannels.leagueClearProfileChallengeTokens, () =>
    handleIpcResult(() =>
      container.leagueClientProvider.clearProfileChallengeTokens(),
    ),
  );
  ipcMain.handle(ipcChannels.leagueClearProfileBorder, () =>
    handleIpcResult(() => container.leagueClientProvider.clearProfileBorder()),
  );
  ipcMain.handle(ipcChannels.leagueGetChampionCatalog, () =>
    handleIpcResult(() => container.leagueClientProvider.getChampionCatalog()),
  );
  ipcMain.handle(ipcChannels.leagueGetAramMayhemAugmentCatalog, () =>
    handleIpcResult(() =>
      container.leagueClientProvider.getAramMayhemAugmentCatalog(),
    ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetSummonerByPuuid,
    (_event, payload: { puuid: string }) =>
      handleIpcResult(() =>
        container.leagueClientProvider.getSummonerByPuuid(payload.puuid),
      ),
  );
  ipcMain.handle(ipcChannels.leagueGetCurrentSummonerRankedStats, async () =>
    handleIpcResult(async () => {
      const summonerResult =
        await container.leagueClientProvider.getCurrentSummoner();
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
    ipcChannels.leagueGetRankedStatsByPuuid,
    (_event, payload: { puuid: string }) =>
      handleIpcResult(() =>
        container.leagueClientProvider.getRankedStatsByPuuid(payload.puuid),
      ),
  );
  ipcMain.handle(ipcChannels.leagueGetGameflowPhase, () =>
    handleIpcResult(() => container.leagueClientProvider.getGameflowPhase()),
  );
  ipcMain.handle(
    ipcChannels.leagueCreatePracticeLobby,
    (_event, payload: { lobbyName: string; password?: string }) =>
      handleIpcResult(() =>
        container.leagueClientProvider.createPracticeLobby(
          payload.lobbyName,
          payload.password,
        ),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueSpectateSummoner,
    (_event, payload: { summonerName: string }) =>
      handleIpcResult(() =>
        container.leagueClientProvider.spectateSummoner(payload.summonerName),
      ),
  );
  ipcMain.handle(ipcChannels.leagueRestartClient, () =>
    handleIpcResult(() => container.leagueClientProvider.restartLeagueClient()),
  );
  ipcMain.handle(ipcChannels.leagueGetGameSettingsLockStatus, () =>
    handleIpcResult(() =>
      container.leagueClientProvider.getGameSettingsLockStatus(),
    ),
  );
  ipcMain.handle(
    ipcChannels.leagueSetGameSettingsLocked,
    (_event, payload: { locked: boolean }) =>
      handleIpcResult(() =>
        container.leagueClientProvider.setGameSettingsLocked(payload.locked),
      ),
  );
  ipcMain.handle(ipcChannels.leagueRepairClientWindow, () =>
    handleIpcResult(() =>
      container.leagueClientProvider.repairLeagueClientWindow(),
    ),
  );
  ipcMain.handle(ipcChannels.leagueGetLiveGameInfo, () =>
    handleIpcResult(() => container.leagueClientProvider.getLiveGameInfo()),
  );
  ipcMain.handle(ipcChannels.leagueGetReadyCheckState, () =>
    handleIpcResult(() => container.leagueClientProvider.getReadyCheckState()),
  );
  ipcMain.handle(ipcChannels.leagueAcceptReadyCheck, () =>
    handleIpcResult(() => container.leagueClientProvider.acceptReadyCheck()),
  );
  ipcMain.handle(ipcChannels.leagueGetAutomationStatus, () =>
    handleIpc(() => container.automationState.getStatus()),
  );
  ipcMain.handle(
    ipcChannels.leagueSetAutoAcceptEnabled,
    (_event, enabled: boolean) =>
      handleIpc(() => container.automationState.setAutoAcceptEnabled(enabled)),
  );
  ipcMain.handle(
    ipcChannels.leagueUpdateChampionSelectAutomation,
    (_event, payload) =>
      handleIpc(() =>
        container.automationState.updateChampionSelectAutomation(payload),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetCurrentSummonerMatchHistory,
    (_event, payload?: { count?: number; startIndex?: number }) =>
      handleIpcResult(() =>
        container.matchHistoryService.getCurrentSummonerMatchHistory(payload),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetSummonerMatchHistoryByPuuid,
    (_event, payload: { count?: number; puuid: string; startIndex?: number }) =>
      handleIpcResult(() =>
        container.matchHistoryService.getSummonerMatchHistoryByPuuid(
          payload.puuid,
          payload,
        ),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetMatchHistoryDetailById,
    async (_event, payload: { matchId: string }) =>
      handleIpcResult(async () => {
        const summonerResult =
          await container.leagueClientProvider.getCurrentSummoner();
        if (!summonerResult.ok) {
          return err(summonerResult.error);
        }

        return container.leagueClientProvider.getMatchHistoryDetailById(
          payload.matchId,
          summonerResult.ok && summonerResult.data
            ? summonerResult.data.puuid
            : undefined,
        );
      }),
  );
  ipcMain.handle(
    ipcChannels.leagueGetSummonerMatchHistoryByRiotId,
    (
      _event,
      payload: {
        count?: number;
        gameName: string;
        startIndex?: number;
        tagLine: string;
      },
    ) =>
      handleIpcResult(() =>
        container.matchHistoryService.getSummonerMatchHistoryByRiotId(
          payload.gameName,
          payload.tagLine,
          payload,
        ),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetOpggChampionTierList,
    (
      _event,
      payload: { region: string; mode: string; tier: string; position: string },
    ) =>
      handleIpcResult(() =>
        container.leagueClientProvider.getOpggChampionTierList(
          payload.region,
          payload.mode,
          payload.tier,
          payload.position,
        ),
      ),
  );
  ipcMain.handle(
    ipcChannels.leagueGetOpggChampionBuild,
    (
      _event,
      payload: {
        region: string;
        mode: string;
        tier: string;
        position: string;
        championId: number;
      },
    ) =>
      handleIpcResult(() =>
        container.leagueClientProvider.getOpggChampionBuild(
          payload.region,
          payload.mode,
          payload.tier,
          payload.position,
          payload.championId,
        ),
      ),
  );
  ipcMain.handle(ipcChannels.leagueApplyRunePage, (_event, payload) =>
    handleIpcResult(() =>
      container.leagueClientProvider.applyRunePage(payload),
    ),
  );
  ipcMain.handle(ipcChannels.leagueGetConnectionDiagnostics, () =>
    handleIpc(() =>
      container.leagueConnectionDiagnosticsService.getDiagnostics(),
    ),
  );
  ipcMain.handle(ipcChannels.leagueSubscribeEvents, async (event) =>
    handleIpcResult(async () => {
      if (!container.leagueClientProvider.subscribeToEvents) {
        return err(
          createAppError(
            'LEAGUE_EVENT_SUBSCRIPTION_UNAVAILABLE',
            'League Client event subscription is not available.',
          ),
        );
      }

      const subscriptionResult =
        await container.leagueClientProvider.subscribeToEvents(
          (leagueEvent) => {
            if (!event.sender.isDestroyed()) {
              event.sender.send(ipcChannels.leagueEvent, leagueEvent);
            }
          },
        );

      if (!subscriptionResult.ok) {
        return subscriptionResult;
      }

      const subscriptionId = nextEventSubscriptionId;
      nextEventSubscriptionId += 1;
      eventSubscriptions.set(subscriptionId, subscriptionResult.data);
      event.sender.once('destroyed', () => {
        eventSubscriptions.get(subscriptionId)?.unsubscribe();
        eventSubscriptions.delete(subscriptionId);
      });

      return ok({ subscriptionId });
    }),
  );
  ipcMain.handle(
    ipcChannels.leagueUnsubscribeEvents,
    (_event, payload: { subscriptionId: number }) =>
      handleIpc(() => {
        eventSubscriptions.get(payload.subscriptionId)?.unsubscribe();
        eventSubscriptions.delete(payload.subscriptionId);
        return { unsubscribed: true };
      }),
  );
  ipcMain.handle(ipcChannels.leagueSubscribeClientProcessEvents, (event) =>
    handleIpc(() => {
      const subscription = container.leagueClientProcessListener.onEvent(
        (processEvent) => {
          if (!event.sender.isDestroyed()) {
            event.sender.send(
              ipcChannels.leagueClientProcessEvent,
              processEvent,
            );
          }
        },
      );
      const subscriptionId = nextProcessEventSubscriptionId;
      nextProcessEventSubscriptionId += 1;
      processEventSubscriptions.set(subscriptionId, subscription);
      event.sender.once('destroyed', () => {
        processEventSubscriptions.get(subscriptionId)?.unsubscribe();
        processEventSubscriptions.delete(subscriptionId);
      });

      return { subscriptionId };
    }),
  );
  ipcMain.handle(
    ipcChannels.leagueUnsubscribeClientProcessEvents,
    (_event, payload: { subscriptionId: number }) =>
      handleIpc(() => {
        processEventSubscriptions.get(payload.subscriptionId)?.unsubscribe();
        processEventSubscriptions.delete(payload.subscriptionId);
        return { unsubscribed: true };
      }),
  );
}
