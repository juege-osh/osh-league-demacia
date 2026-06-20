import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  LeagueConnectionDiagnosticsDto,
  LeagueDashboardSnapshotDto,
  MatchHistoryDto,
  RankedStatsDto,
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
    rankedStatsResult: null as Result<RankedStatsDto> | null,
    gameflowResult: null as Result<GameflowPhaseDto> | null,
    readyCheckResult: null as Result<ReadyCheckStateDto> | null,
    matchHistoryResult: null as Result<MatchHistoryDto> | null,
    searchedMatchHistoryResult: null as Result<MatchHistoryDto> | null,
    searchedSummoner: null as string | null,
    connectionDiagnosticsResult: null as Result<LeagueConnectionDiagnosticsDto> | null,
    automationStatus: fallbackAutomationStatus as AutomationStatus,
  }),
  actions: {
    async refreshConnection() {
      const [
        statusResult,
        summonerResult,
        rankedStatsResult,
        gameflowResult,
        connectionDiagnosticsResult,
      ] = await Promise.all([
        safeBridgeCall(
          () => getBridge().getLeagueClientStatus(),
          'LEAGUE_CLIENT_STATUS_FAILED',
          'Failed to load League client status.',
        ),
        safeBridgeCall(
          () => getBridge().getCurrentSummoner(),
          'LEAGUE_CURRENT_SUMMONER_FAILED',
          'Failed to load current summoner.',
        ),
        safeBridgeCall(
          () => getBridge().getCurrentSummonerRankedStats(),
          'LEAGUE_RANKED_STATS_FAILED',
          'Failed to load current summoner ranked stats.',
        ),
        safeBridgeCall(
          () => getBridge().getGameflowPhase(),
          'LEAGUE_GAMEFLOW_FAILED',
          'Failed to load gameflow phase.',
        ),
        safeBridgeCall(
          () => callOptionalBridgeMethod<LeagueConnectionDiagnosticsDto>(
            'getConnectionDiagnostics',
            'LEAGUE_CONNECTION_DIAGNOSTICS_UNAVAILABLE',
            'Connection diagnostics bridge method is not available.',
          ),
          'LEAGUE_CONNECTION_DIAGNOSTICS_FAILED',
          'Failed to load League connection diagnostics.',
        ),
      ]);

      this.clientStatus = statusResult.ok
        ? statusResult.data
        : {
            state: 'error',
            message: statusResult.error.message,
          };
      this.snapshot = {
        clientStatus: this.clientStatus,
        lastUpdatedAt: new Date().toISOString(),
      };
      this.currentSummonerResult = summonerResult;
      this.rankedStatsResult = rankedStatsResult;
      this.gameflowResult = gameflowResult;
      this.connectionDiagnosticsResult = connectionDiagnosticsResult;
    },
    async hydrate() {
      const [
        snapshotResult,
        summonerResult,
        rankedStatsResult,
        gameflowResult,
        readyCheckResult,
        automationResult,
        matchHistoryResult,
        connectionDiagnosticsResult,
      ] =
        await Promise.all([
          safeBridgeCall(
            () => getBridge().getLeagueDashboardSnapshot(),
            'LEAGUE_DASHBOARD_SNAPSHOT_FAILED',
            'Failed to load League dashboard snapshot.',
          ),
          safeBridgeCall(
            () => getBridge().getCurrentSummoner(),
            'LEAGUE_CURRENT_SUMMONER_FAILED',
            'Failed to load current summoner.',
          ),
          safeBridgeCall(
            () => getBridge().getCurrentSummonerRankedStats(),
            'LEAGUE_RANKED_STATS_FAILED',
            'Failed to load current summoner ranked stats.',
          ),
          safeBridgeCall(
            () => getBridge().getGameflowPhase(),
            'LEAGUE_GAMEFLOW_FAILED',
            'Failed to load gameflow phase.',
          ),
          safeBridgeCall(
            () => getBridge().getReadyCheckState(),
            'LEAGUE_READY_CHECK_FAILED',
            'Failed to load ready check state.',
          ),
          safeBridgeCall(
            () => getBridge().getAutomationStatus(),
            'LEAGUE_AUTOMATION_STATUS_FAILED',
            'Failed to load automation status.',
          ),
          safeBridgeCall(
            () => getBridge().getCurrentSummonerMatchHistory(),
            'LEAGUE_MATCH_HISTORY_FAILED',
            'Failed to load current summoner match history.',
          ),
          safeBridgeCall(
            () => callOptionalBridgeMethod<LeagueConnectionDiagnosticsDto>(
              'getConnectionDiagnostics',
              'LEAGUE_CONNECTION_DIAGNOSTICS_UNAVAILABLE',
              'Connection diagnostics bridge method is not available.',
            ),
            'LEAGUE_CONNECTION_DIAGNOSTICS_FAILED',
            'Failed to load League connection diagnostics.',
          ),
        ]);

      if (snapshotResult.ok) {
        this.snapshot = snapshotResult.data;
        this.clientStatus = snapshotResult.data.clientStatus;
      }

      if (!snapshotResult.ok) {
        const statusResult = await safeBridgeCall(
          () => getBridge().getLeagueClientStatus(),
          'LEAGUE_CLIENT_STATUS_FAILED',
          'Failed to load League client status.',
        );

        if (statusResult.ok) {
          this.clientStatus = statusResult.data;
          this.snapshot = {
            clientStatus: statusResult.data,
            lastUpdatedAt: '',
          };
        }

        if (!statusResult.ok) {
          this.clientStatus = {
            state: 'error',
            message: statusResult.error.message,
          };
          this.snapshot = {
            clientStatus: this.clientStatus,
            lastUpdatedAt: '',
          };
        }
      }

      this.currentSummonerResult = summonerResult;
      this.rankedStatsResult = rankedStatsResult;
      this.gameflowResult = gameflowResult;
      this.readyCheckResult = readyCheckResult;
      this.matchHistoryResult = matchHistoryResult;
      this.connectionDiagnosticsResult = connectionDiagnosticsResult;

      if (automationResult.ok) {
        this.automationStatus = automationResult.data;
      }
    },
    async searchMatchHistoryByRiotId(riotId: string) {
      const [gameName, tagLine] = riotId.split('#');

      if (!gameName || !tagLine) {
        this.searchedSummoner = riotId;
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
      this.searchedMatchHistoryResult =
        await getBridge().getSummonerMatchHistoryByRiotId(
          gameName.trim(),
          tagLine.trim(),
        );
    },
  },
});

async function safeBridgeCall<T>(
  operation: () => Promise<Result<T>>,
  code: string,
  message: string,
): Promise<Result<T>> {
  try {
    return await operation();
  } catch (error) {
    return {
      ok: false,
      error: {
        code,
        message,
        details: error instanceof Error ? error.message : error,
      },
    };
  }
}

async function callOptionalBridgeMethod<T>(
  methodName: keyof ReturnType<typeof getBridge>,
  code: string,
  message: string,
): Promise<Result<T>> {
  const bridge = getBridge();
  const method = bridge[methodName];

  if (typeof method !== 'function') {
    return {
      ok: false,
      error: {
        code,
        message,
        details: {
          availableMethods: Object.keys(bridge),
        },
      },
    };
  }

  return await (method as () => Promise<Result<T>>)();
}
