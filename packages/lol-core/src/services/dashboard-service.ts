import type { LeagueDashboardSnapshotDto } from '@league-demacia/shared';
import type { LeagueClientProvider } from '../providers/league-client-provider';

export interface DashboardService {
  getSnapshot(): Promise<LeagueDashboardSnapshotDto>;
}

export function createDashboardService(
  provider: LeagueClientProvider,
): DashboardService {
  return {
    async getSnapshot() {
      return {
        clientStatus: await provider.getClientStatus(),
        lastUpdatedAt: new Date().toISOString(),
      };
    },
  };
}
