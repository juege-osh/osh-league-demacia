import type {
  LeagueClientStatusDto,
  LeagueDashboardSnapshotDto,
} from '@league-demacia/shared';
import { defineStore } from 'pinia';

import { getBridge } from '@/lib/bridge';

const fallbackStatus: LeagueClientStatusDto = {
  state: 'unavailable',
  message: 'League status has not been loaded yet.',
};

const fallbackSnapshot: LeagueDashboardSnapshotDto = {
  clientStatus: fallbackStatus,
  lastUpdatedAt: '',
};

export const useLeagueStore = defineStore('league', {
  state: () => ({
    clientStatus: fallbackStatus as LeagueClientStatusDto,
    snapshot: fallbackSnapshot as LeagueDashboardSnapshotDto,
  }),
  actions: {
    async hydrate() {
      const snapshotResult = await getBridge().getLeagueDashboardSnapshot();

      if (snapshotResult.ok) {
        this.snapshot = snapshotResult.data;
        this.clientStatus = snapshotResult.data.clientStatus;
        return;
      }

      const statusResult = await getBridge().getLeagueClientStatus();

      if (statusResult.ok) {
        this.clientStatus = statusResult.data;
        this.snapshot = {
          clientStatus: statusResult.data,
          lastUpdatedAt: '',
        };
      }
    },
  },
});
