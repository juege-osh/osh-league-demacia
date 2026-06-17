import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  LeagueDashboardSnapshotDto,
  MatchHistoryDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';
import { defineStore } from 'pinia';

import { getBridge, type AutomationStatus } from '@/lib/bridge';

const fallbackStatus: LeagueClientStatusDto = {
  state: 'unavailable',
  message: 'League status has not been loaded yet.',
};

const fallbackSnapshot: LeagueDashboardSnapshotDto = {
  clientStatus: fallbackStatus,
  lastUpdatedAt: '',
};

const fallbackAutomationStatus: AutomationStatus = {
  autoAcceptEnabled: false,
  lastAction: null,
  lastError: null,
};

export const useLeagueStore = defineStore('league', {
  state: () => ({
    clientStatus: fallbackStatus as LeagueClientStatusDto,
    snapshot: fallbackSnapshot as LeagueDashboardSnapshotDto,
    currentSummonerResult: null as Result<CurrentSummonerDto | null> | null,
    gameflowResult: null as Result<GameflowPhaseDto> | null,
    readyCheckResult: null as Result<ReadyCheckStateDto> | null,
    matchHistoryResult: null as Result<MatchHistoryDto> | null,
    searchedMatchHistoryResult: null as Result<MatchHistoryDto> | null,
    searchedSummoner: null as string | null,
    searchedRegion: 'CN' as string,
    automationStatus: fallbackAutomationStatus as AutomationStatus,
  }),
  actions: {
    async hydrate() {
      const [
        snapshotResult,
        summonerResult,
        gameflowResult,
        readyCheckResult,
        automationResult,
        matchHistoryResult,
      ] = await Promise.all([
        getBridge().getLeagueDashboardSnapshot(),
        getBridge().getCurrentSummoner(),
        getBridge().getGameflowPhase(),
        getBridge().getReadyCheckState(),
        getBridge().getAutomationStatus(),
        getBridge().getCurrentSummonerMatchHistory(),
      ]);

      if (snapshotResult.ok) {
        this.snapshot = snapshotResult.data;
        this.clientStatus = snapshotResult.data.clientStatus;
      }

      if (!snapshotResult.ok) {
        const statusResult = await getBridge().getLeagueClientStatus();

        if (statusResult.ok) {
          this.clientStatus = statusResult.data;
          this.snapshot = {
            clientStatus: statusResult.data,
            lastUpdatedAt: '',
          };
        }
      }

      this.currentSummonerResult = summonerResult;
      this.gameflowResult = gameflowResult;
      this.readyCheckResult = readyCheckResult;
      this.matchHistoryResult = matchHistoryResult;

      if (automationResult.ok) {
        this.automationStatus = automationResult.data;
      }
    },
    async searchMatchHistoryByRiotId(riotId: string, region: string) {
      const [gameName, tagLine] = riotId.split('#');

      if (!gameName || !tagLine) {
        this.searchedSummoner = riotId;
        this.searchedRegion = region;
        this.searchedMatchHistoryResult = {
          ok: false,
          error: {
            code: 'LEAGUE_RIOT_ID_INVALID',
            message: 'Riot ID must use the format gameName#tagLine.',
          },
        };
        return;
      }

      this.searchedSummoner = riotId;
      this.searchedRegion = region;
      this.searchedMatchHistoryResult =
        await getBridge().getSummonerMatchHistoryByRiotId(
          gameName.trim(),
          tagLine.trim(),
          region,
        );
    },
  },
});
