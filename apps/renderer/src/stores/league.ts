import type {
  CurrentSummonerDto,
  ApplyRunePageRequestDto,
  ApplyRunePageResultDto,
  GameflowPhaseDto,
  LeagueClientStatusDto,
  LeagueConnectionDiagnosticsDto,
  LeagueDashboardSnapshotDto,
  LiveGameInfoDto,
  MatchHistoryDetailDto,
  MatchHistoryDto,
  MatchHistoryPageRequestDto,
  OpggChampionBuildDto,
  OpggChampionTierEntryDto,
  RankedStatsDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';
import { ok } from '@league-demacia/shared';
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
  autoAcceptReadyCheckDelaySeconds: 0,
  autoReconnectEnabled: false,
  autoAcceptChampionTradeRequestsEnabled: false,
  autoAcceptPositionSwapRequestsEnabled: false,
  autoBanChampionEnabled: false,
  autoBanChampionDelaySeconds: 0,
  skipAutoBanWhenTeammatePreselected: false,
  autoHoverChampionEnabled: false,
  lockHoverChampionAtTimerEnd: false,
  banChampionId: null,
  banPreferences: {
    defaultChampionId: null,
    championIdByPosition: {
      TOP: null,
      JUNGLE: null,
      MIDDLE: null,
      BOTTOM: null,
      UTILITY: null,
    },
  },
  hoverPreferences: {
    defaultChampionIds: [],
    championIdsByPosition: {
      TOP: [],
      JUNGLE: [],
      MIDDLE: [],
      BOTTOM: [],
      UTILITY: [],
    },
  },
  lastAction: null,
  lastError: null,
};

export const useLeagueStore = defineStore('league', {
  state: () => ({
    clientStatus: fallbackStatus as LeagueClientStatusDto,
    snapshot: fallbackSnapshot as LeagueDashboardSnapshotDto,
    currentSummonerResult: null as Result<CurrentSummonerDto | null> | null,
    viewedCareerSummonerResult: null as Result<CurrentSummonerDto> | null,
    viewedCareerPuuid: null as string | null,
    viewedCareerSummonerRiotId: null as string | null,
    rankedStatsResult: null as Result<RankedStatsDto> | null,
    viewedCareerRankedStatsResult: null as Result<RankedStatsDto> | null,
    gameflowResult: null as Result<GameflowPhaseDto> | null,
    readyCheckResult: null as Result<ReadyCheckStateDto> | null,
    liveGameInfoResult: null as Result<LiveGameInfoDto> | null,
    matchHistoryResult: null as Result<MatchHistoryDto> | null,
    viewedCareerMatchHistoryResult: null as Result<MatchHistoryDto> | null,
    matchHistoryDetailResult: null as Result<MatchHistoryDetailDto> | null,
    searchedMatchHistoryResult: null as Result<MatchHistoryDto> | null,
    searchedSummoner: null as string | null,
    opggTierListResult: null as Result<{
      version: string;
      entries: OpggChampionTierEntryDto[];
    }> | null,
    opggChampionBuildResult: null as Result<OpggChampionBuildDto> | null,
    connectionDiagnosticsResult:
      null as Result<LeagueConnectionDiagnosticsDto> | null,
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
          () =>
            callOptionalBridgeMethod<LeagueConnectionDiagnosticsDto>(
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
      ] = await Promise.all([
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
          () =>
            callOptionalBridgeMethod<LeagueConnectionDiagnosticsDto>(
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
    async searchMatchHistoryByRiotId(
      riotId: string,
      page?: MatchHistoryPageRequestDto,
      options: { append?: boolean } = {},
    ) {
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
      const result = await getBridge().getSummonerMatchHistoryByRiotId(
        gameName.trim(),
        tagLine.trim(),
        page,
      );
      this.searchedMatchHistoryResult = mergeMatchHistoryResult(
        this.searchedMatchHistoryResult,
        result,
        options.append,
      );
    },
    async searchMatchHistoryByPuuid(
      puuid: string,
      displayName?: string,
      page?: MatchHistoryPageRequestDto,
      options: { append?: boolean } = {},
    ) {
      this.searchedSummoner = displayName ?? puuid;
      const result = await getBridge().getSummonerMatchHistoryByPuuid(
        puuid,
        page,
      );
      this.searchedMatchHistoryResult = mergeMatchHistoryResult(
        this.searchedMatchHistoryResult,
        result,
        options.append,
      );
    },
    async loadCurrentSummonerMatchHistory(
      page?: MatchHistoryPageRequestDto,
      options: { append?: boolean } = {},
    ) {
      const result = await getBridge().getCurrentSummonerMatchHistory(page);
      this.matchHistoryResult = mergeMatchHistoryResult(
        this.matchHistoryResult,
        result,
        options.append,
      );
    },
    async loadCareerByPuuid(puuid: string) {
      const [summonerResult, rankedStatsResult, matchHistoryResult] =
        await Promise.all([
          safeBridgeCall(
            () => getBridge().getSummonerByPuuid(puuid),
            'LEAGUE_SUMMONER_BY_PUUID_FAILED',
            'Failed to load summoner profile by puuid.',
          ),
          safeBridgeCall(
            () => getBridge().getRankedStatsByPuuid(puuid),
            'LEAGUE_RANKED_STATS_BY_PUUID_FAILED',
            'Failed to load ranked stats by puuid.',
          ),
          safeBridgeCall(
            () => getBridge().getSummonerMatchHistoryByPuuid(puuid),
            'LEAGUE_MATCH_HISTORY_BY_PUUID_FAILED',
            'Failed to load summoner match history by puuid.',
          ),
        ]);

      this.viewedCareerSummonerResult = summonerResult;
      this.viewedCareerRankedStatsResult = rankedStatsResult;
      this.viewedCareerMatchHistoryResult = matchHistoryResult;

      if (summonerResult.ok) {
        this.viewedCareerPuuid = puuid;
        this.viewedCareerSummonerRiotId =
          summonerResult.data.gameName && summonerResult.data.tagLine
            ? `${summonerResult.data.gameName}#${summonerResult.data.tagLine}`
            : summonerResult.data.displayName;
      }
    },
    setViewedCareerContext(puuid: string, riotId?: string) {
      this.viewedCareerPuuid = puuid;
      this.viewedCareerSummonerRiotId = riotId ?? null;
    },
    clearViewedCareer() {
      this.viewedCareerSummonerResult = null;
      this.viewedCareerRankedStatsResult = null;
      this.viewedCareerMatchHistoryResult = null;
      this.viewedCareerPuuid = null;
      this.viewedCareerSummonerRiotId = null;
    },
    async loadMatchHistoryDetail(matchId: string) {
      this.matchHistoryDetailResult = await safeBridgeCall(
        () =>
          callOptionalBridgeMethod<MatchHistoryDetailDto>(
            'getMatchHistoryDetailById',
            'LEAGUE_MATCH_HISTORY_DETAIL_UNAVAILABLE',
            'Match history detail bridge method is not available.',
            [matchId],
          ),
        'LEAGUE_MATCH_HISTORY_DETAIL_FAILED',
        'Failed to load match history detail.',
      );
    },
    async loadLiveGameInfo() {
      const result = await safeBridgeCall(
        () =>
          callOptionalBridgeMethod<LiveGameInfoDto>(
            'getLiveGameInfo',
            'LEAGUE_LIVE_GAME_INFO_UNAVAILABLE',
            'Live game info bridge method is not available.',
          ),
        'LEAGUE_LIVE_GAME_INFO_FAILED',
        'Failed to load live game info.',
      );
      this.liveGameInfoResult = mergeLiveGameInfoResult(
        this.liveGameInfoResult,
        result,
      );
    },
    async loadOpggTierList(
      region: string,
      mode: string,
      tier: string,
      position: string,
    ) {
      const previousResult = this.opggTierListResult;
      const nextResult = await safeBridgeCall(
        () =>
          callOptionalBridgeMethod<{
            version: string;
            entries: OpggChampionTierEntryDto[];
          }>(
            'getOpggChampionTierList',
            'OPGG_TIER_LIST_UNAVAILABLE',
            'OP.GG tier list bridge method is not available.',
            [region, mode, tier, position],
          ),
        'OPGG_TIER_LIST_FAILED',
        'Failed to load OP.GG tier list.',
      );

      if (!nextResult.ok && previousResult?.ok) {
        return;
      }

      if (
        nextResult.ok &&
        nextResult.data.version === '基础英雄数据' &&
        previousResult?.ok &&
        previousResult.data.version !== '基础英雄数据'
      ) {
        return;
      }

      this.opggTierListResult = nextResult;
    },
    async loadOpggChampionBuild(
      region: string,
      mode: string,
      tier: string,
      position: string,
      championId: number,
    ) {
      this.opggChampionBuildResult = await safeBridgeCall(
        () =>
          callOptionalBridgeMethod<OpggChampionBuildDto>(
            'getOpggChampionBuild',
            'OPGG_CHAMPION_BUILD_UNAVAILABLE',
            'OP.GG champion build bridge method is not available.',
            [region, mode, tier, position, championId],
          ),
        'OPGG_CHAMPION_BUILD_FAILED',
        'Failed to load OP.GG champion build.',
      );
    },
    async applyRunePage(
      request: ApplyRunePageRequestDto,
    ): Promise<Result<ApplyRunePageResultDto>> {
      return await safeBridgeCall(
        () =>
          callOptionalBridgeMethod<ApplyRunePageResultDto>(
            'applyRunePage',
            'LEAGUE_RUNE_PAGE_APPLY_UNAVAILABLE',
            'Rune page apply bridge method is not available.',
            [request],
          ),
        'LEAGUE_RUNE_PAGE_APPLY_FAILED',
        'Failed to apply rune page.',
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
  args: unknown[] = [],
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

  return await (method as (...runtimeArgs: unknown[]) => Promise<Result<T>>)(
    ...args,
  );
}

export function mergeMatchHistoryResult(
  previousResult: Result<MatchHistoryDto> | null,
  nextResult: Result<MatchHistoryDto>,
  append = false,
): Result<MatchHistoryDto> {
  if (!append || !previousResult?.ok) {
    return nextResult;
  }

  if (!nextResult.ok) {
    return previousResult;
  }

  const entriesByMatchId = new Map(
    previousResult.data.entries.map((entry) => [entry.matchId, entry]),
  );

  for (const entry of nextResult.data.entries) {
    entriesByMatchId.set(entry.matchId, entry);
  }

  return {
    ok: true,
    data: {
      ...nextResult.data,
      entries: [...entriesByMatchId.values()],
    },
  };
}

export function mergeLiveGameInfoResult(
  previousResult: Result<LiveGameInfoDto> | null,
  nextResult: Result<LiveGameInfoDto>,
): Result<LiveGameInfoDto> {
  if (!nextResult.ok || !previousResult?.ok) {
    return nextResult;
  }

  if (
    nextResult.data.phase !== 'EndOfGame' ||
    hasLiveGamePlayers(nextResult.data)
  ) {
    return nextResult;
  }

  if (!hasLiveGamePlayers(previousResult.data)) {
    return nextResult;
  }

  return ok({
    ...previousResult.data,
    phase: nextResult.data.phase,
  });
}

function hasLiveGamePlayers(liveGameInfo: LiveGameInfoDto) {
  return liveGameInfo.teams.some((team) => team.players.length > 0);
}
