import {
  createDashboardService,
  createMockLeagueClientProvider,
} from '@league-demacia/lol-core';
import {
  createAppInfo,
  createConsoleLogger,
  createInMemoryConfigStore,
} from '@league-demacia/platform';

export function createServiceContainer(appVersion: string) {
  const logger = createConsoleLogger();
  const configStore = createInMemoryConfigStore();
  const leagueClientProvider = createMockLeagueClientProvider();
  const dashboardService = createDashboardService(leagueClientProvider);
  const appInfo = createAppInfo(appVersion);

  return {
    logger,
    configStore,
    leagueClientProvider,
    dashboardService,
    appInfo,
  };
}
