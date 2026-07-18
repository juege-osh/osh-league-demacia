import {
  createDashboardService,
  createLcuLeagueClientProvider,
  createMatchHistoryService,
} from '@league-demacia/lol-core';
import {
  createAppInfo,
  createConsoleLogger,
  createInMemoryConfigStore,
  createWindowsLeagueLockfileReader,
} from '@league-demacia/platform';

import { createAutoAcceptLoop } from './auto-accept-loop';
import { createAutomationState } from './automation-state';
import { createLeagueConnectionDiagnosticsService } from './league-connection-diagnostics';
import { createLeagueClientProcessListener } from './league-client-process-listener';

export function createServiceContainer(appVersion: string) {
  const logger = createConsoleLogger();
  const configStore = createInMemoryConfigStore();
  const lockfileReader = createWindowsLeagueLockfileReader();
  const leagueClientProvider = createLcuLeagueClientProvider(lockfileReader);
  // This remote catalog never reads the LCU lockfile, so warm it without
  // delaying window creation or requiring League to be running.
  void leagueClientProvider.getAramMayhemAugmentCatalog().then(
    (result) => {
      if (!result.ok) {
        logger.error('Failed to prefetch the ARAM: Mayhem augment catalog.', result.error);
      }
    },
    (error) => {
      logger.error('Failed to prefetch the ARAM: Mayhem augment catalog.', error);
    },
  );
  const dashboardService = createDashboardService(leagueClientProvider);
  const matchHistoryService = createMatchHistoryService(leagueClientProvider);
  const leagueConnectionDiagnosticsService =
    createLeagueConnectionDiagnosticsService(lockfileReader);
  const leagueClientProcessListener = createLeagueClientProcessListener({
    onError: (error) => {
      logger.error('League client process listener failed.', error);
    },
  });
  const automationState = createAutomationState();
  const autoAcceptLoop = createAutoAcceptLoop(
    leagueClientProvider,
    automationState,
  );
  const appInfo = createAppInfo(appVersion);

  return {
    logger,
    configStore,
    lockfileReader,
    leagueClientProvider,
    dashboardService,
    matchHistoryService,
    leagueConnectionDiagnosticsService,
    leagueClientProcessListener,
    automationState,
    autoAcceptLoop,
    appInfo,
  };
}
