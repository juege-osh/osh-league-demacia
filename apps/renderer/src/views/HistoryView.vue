<template>
  <section class="page-panel history-view">
    <header class="history-header">
      <div class="history-search-shell">
        <form
          class="history-search-bar"
          @submit.prevent="searchMatchHistory"
        >
          <input
            v-model.trim="searchInput"
            class="history-search-input"
            :placeholder="searchPlaceholder"
            :disabled="isWaitingForLeagueClient"
            spellcheck="false"
            type="text"
          >
          <button
            class="history-search-button"
            :disabled="isWaitingForLeagueClient || isSearching"
            type="submit"
            aria-label="查询战绩"
          >
            {{ isSearching ? '...' : '⌕' }}
          </button>
        </form>
        <div class="history-search-actions">
          <RouterLink
            class="career-secondary-button"
            to="/career"
          >
            生涯
          </RouterLink>
          <div class="history-filter-menu">
            <button
              class="history-filter-trigger"
              type="button"
              :disabled="isWaitingForLeagueClient"
              @click="toggleFilterMenu"
            >
              <span>{{ selectedFilterLabel }}</span>
              <span class="history-filter-trigger__chevron">⌄</span>
            </button>
            <div
              v-if="isFilterMenuOpen"
              class="history-filter-options"
            >
              <button
                v-for="option in filterOptions"
                :key="option.value"
                :class="[
                  'history-filter-option',
                  selectedFilter === option.value ? 'is-active' : '',
                ]"
                type="button"
                :disabled="isWaitingForLeagueClient"
                @click="selectFilter(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <p
        v-if="!isWaitingForLeagueClient && historySearchError"
        class="history-search-error"
      >
        {{ historySearchError }}
      </p>
    </header>

    <LeagueClientWaitingPanel v-if="isWaitingForLeagueClient" />

    <section
      v-else
      class="history-layout"
    >
      <aside class="debug-card history-sidebar">
        <ul class="history-list">
          <li
            v-for="entry in pagedEntries"
            :key="entry.matchId"
          >
            <button
              :class="[
                'history-list-item',
                selectedMatchId === entry.matchId ? 'is-active' : '',
                entry.win ? 'is-win' : 'is-loss',
              ]"
              type="button"
              @click="selectMatch(entry.matchId)"
            >
              <img
                v-if="entry.championIconUrl"
                :src="entry.championIconUrl"
                :alt="entry.championName"
                class="history-list-item__avatar"
                @error="onImageError"
              >
              <div class="history-list-item__summary">
                <div class="history-list-item__topline">
                  <strong>{{ entry.queueLabel ?? entry.queueType }}</strong>
                </div>
                <div class="history-list-item__meta">
                  <span>{{ formatShortDate(entry.gameCreation) }}</span>
                  <span>{{ entry.kills }}/{{ entry.deaths }}/{{ entry.assists }}</span>
                </div>
              </div>
              <span :class="['history-list-item__result', entry.win ? 'is-win' : 'is-loss']">
                {{ entry.win ? '胜利' : '失败' }}
              </span>
            </button>
          </li>
        </ul>

        <div class="history-pagination">
          <button
            class="history-pagination__button"
            :disabled="currentPage === 1"
            type="button"
            @click="goPrevPage"
          >
            ‹
          </button>
          <span class="history-pagination__page">{{ currentPage }}</span>
          <button
            class="history-pagination__button"
            :disabled="isNextPageDisabled"
            type="button"
            @click="goNextPage"
          >
            {{ isLoadingMoreHistory ? '...' : '›' }}
          </button>
        </div>
      </aside>

      <section class="debug-card history-detail">
        <template v-if="detail?.ok && detail.data">
          <header class="history-detail__header">
            <div class="history-detail__header-top">
              <h2>{{ detail.data.queueLabel }}</h2>
              <span
                :class="[
                  'history-detail__result-badge',
                  didCurrentPlayerWin(detail.data.teams) ? 'is-win' : 'is-loss',
                ]"
              >
                {{ didCurrentPlayerWin(detail.data.teams) ? '胜利' : '失败' }}
              </span>
            </div>
            <p>
              {{ detail.data.mapName }} ·
              {{ formatDuration(detail.data.gameDuration) }} ·
              {{ formatDate(detail.data.gameCreation) }}
            </p>
          </header>

          <section
            v-for="team in detail.data.teams"
            :key="team.teamId"
            class="history-team"
          >
            <div :class="['history-team__header', team.win ? 'is-win' : 'is-loss']">
              <h3>{{ team.win ? '胜方' : '败方' }}</h3>
              <div class="history-team__summary">
                <div
                  v-if="showTeamObjectives(detail.data.queueLabel)"
                  class="history-team__objectives"
                >
                  <span :title="`防御塔 ${team.towerKills ?? 0}`">
                    <img :src="objectiveIcons.tower" alt="防御塔">
                    {{ team.towerKills ?? 0 }}
                  </span>
                  <span :title="`小龙 ${team.dragonKills ?? 0}`">
                    <img :src="objectiveIcons.dragon" alt="小龙">
                    {{ team.dragonKills ?? 0 }}
                  </span>
                  <span :title="`男爵 ${team.baronKills ?? 0}`">
                    <img :src="objectiveIcons.baron" alt="男爵">
                    {{ team.baronKills ?? 0 }}
                  </span>
                  <span :title="`先锋 ${team.riftHeraldKills ?? 0}`">
                    <img :src="objectiveIcons.herald" alt="先锋">
                    {{ team.riftHeraldKills ?? 0 }}
                  </span>
                  <span :title="`水晶 ${team.inhibitorKills ?? 0}`">
                    <img :src="objectiveIcons.inhibitor" alt="水晶">
                    {{ team.inhibitorKills ?? 0 }}
                  </span>
                </div>
              </div>

              <div
                v-if="showTeamObjectives(detail.data.queueLabel) && (team.banChampionIconUrls?.length ?? 0) > 0"
                class="history-team__bans"
                title="Ban 英雄"
              >
                <span class="history-team__bans-label">
                  <img :src="objectiveIcons.ban" alt="Ban">
                </span>
                <img
                  v-for="(banIcon, index) in team.banChampionIconUrls ?? []"
                  :key="`${team.teamId}-ban-${index}`"
                  :src="banIcon"
                  :alt="`Ban ${index + 1}`"
                  @error="onImageError"
                >
              </div>

              <div class="history-team__columns">
                <span title="KDA"><img :src="objectiveIcons.kda" alt="KDA"></span>
                <span title="补刀"><img :src="objectiveIcons.cs" alt="补刀"></span>
                <span title="金币"><img :src="objectiveIcons.gold" alt="金币"></span>
              </div>
            </div>

            <ul class="history-team-list">
              <li
                v-for="player in team.players"
                :key="`${team.teamId}-${player.summonerName}-${player.championName}`"
              >
                <button
                  :class="['history-team-player', isCurrentPlayer(player.puuid) ? 'is-current' : '']"
                  type="button"
                  @click="selectPlayerHistory(player)"
                >
                  <div class="history-team-player__identity">
                    <img
                      v-if="player.runeIconUrl"
                      :src="player.runeIconUrl"
                      alt="符文"
                      class="history-team-player__rune"
                      @error="onImageError"
                    >

                    <div class="history-team-player__spells">
                      <img
                        v-for="(spellIcon, index) in player.spellIconUrls ?? []"
                        :key="`${player.summonerName}-spell-${index}`"
                        :src="spellIcon"
                        :alt="`技能 ${index + 1}`"
                        @error="onImageError"
                      >
                    </div>

                    <span class="history-team-player__level">{{ player.championLevel ?? '-' }}</span>

                    <img
                      v-if="player.championIconUrl"
                      :src="player.championIconUrl"
                      :alt="player.championName"
                      class="history-team-player__avatar"
                      @error="onImageError"
                    >

                    <div class="history-team-player__main">
                      <strong>
                        {{ formatPlayerRiotId(player) }}
                        <span
                          v-if="isMatchHistoryHiddenPlayer(player)"
                          class="history-player-lock"
                          title="该玩家可能隐藏了战绩"
                        >🔒</span>
                      </strong>
                      <span>{{ player.championName }}</span>
                    </div>
                  </div>

                  <div class="history-team-player__items">
                    <img
                      v-for="(itemIcon, index) in player.itemIconUrls ?? []"
                      :key="`${player.summonerName}-item-${index}`"
                      :src="itemIcon"
                      :alt="`装备 ${index + 1}`"
                      @error="onImageError"
                    >
                  </div>

                  <div class="history-team-player__stats">
                    <span>{{ player.kills }}/{{ player.deaths }}/{{ player.assists }}</span>
                    <span>{{ player.cs ?? 0 }}</span>
                    <span>{{ formatGold(player.goldEarned ?? 0) }}</span>
                  </div>
                </button>
              </li>
            </ul>
          </section>
        </template>

        <p v-else-if="detail && !detail.ok">
          {{ detail.error.message }}
        </p>

        <p v-else-if="isInitializingDetail">
          正在加载对局详情...
        </p>

        <p v-else>
          请选择左侧一场对局查看详情。
        </p>
      </section>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import LeagueClientWaitingPanel from '@/components/league/LeagueClientWaitingPanel.vue';
import baronIcon from '@/assets/icons/baron.svg';
import banIcon from '@/assets/icons/ban.svg';
import csIcon from '@/assets/icons/cs.svg';
import dragonIcon from '@/assets/icons/dragon.svg';
import goldIcon from '@/assets/icons/gold.svg';
import heraldIcon from '@/assets/icons/herald.svg';
import inhibitorIcon from '@/assets/icons/inhibitor.svg';
import kdaIcon from '@/assets/icons/kda.svg';
import towerIcon from '@/assets/icons/tower.svg';
import { shouldLoadCurrentHistoryAfterConnection } from '@/composables/historyAutoLoad';
import { shouldShowLeagueClientWaitingState } from '@/composables/leagueClientConnection';
import {
  createInitialHistoryPageRequest,
  createNextHistoryPageRequest,
  historyBackgroundLoadSize,
  historyPageSize,
} from '@/composables/historyPagination';
import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const route = useRoute();
const router = useRouter();
const selectedMatchId = ref('');
const isHistoryViewActive = ref(true);
const isLoadingMoreHistory = ref(false);
const isLoadingCurrentHistory = ref(false);
const isLoadingMatchDetail = ref(false);
const isPrefetchingHistory = ref(false);
const hasReachedHistoryEnd = ref(false);
const historyPrefetchRunId = ref(0);
const objectiveIcons = {
  tower: towerIcon,
  dragon: dragonIcon,
  baron: baronIcon,
  herald: heraldIcon,
  inhibitor: inhibitorIcon,
  ban: banIcon,
  kda: kdaIcon,
  cs: csIcon,
  gold: goldIcon,
} as const;
type HistoryFilter =
  | 'all'
  | 'normal'
  | 'aram'
  | 'hextechAram'
  | 'soloDuo'
  | 'flex';

const selectedFilter = ref<HistoryFilter>('all');
const isFilterMenuOpen = ref(false);
const currentPage = ref(1);
const searchInput = ref('');
const isSearching = ref(false);
const pageSize = historyPageSize;
const isWaitingForLeagueClient = computed(() =>
  shouldShowLeagueClientWaitingState(leagueStore.clientStatus.state),
);
const filterOptions: Array<{ value: HistoryFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'soloDuo', label: '单排/双排' },
  { value: 'flex', label: '灵活排位' },
  { value: 'hextechAram', label: '海克斯科技大乱斗' },
  { value: 'aram', label: '极地大乱斗' },
  { value: 'normal', label: '匹配模式' },
];

const searchedRiotId = computed(() => getSearchedRiotId());
const searchedPuuid = computed(() => getSearchedPuuid());

const activeHistoryResult = computed(() =>
  (searchedPuuid.value || searchedRiotId.value) && leagueStore.searchedMatchHistoryResult
    ? leagueStore.searchedMatchHistoryResult
    : leagueStore.matchHistoryResult,
);

const entries = computed(() =>
  activeHistoryResult.value?.ok ? activeHistoryResult.value.data.entries : [],
);

const filteredEntries = computed(() => {
  if (selectedFilter.value === 'all') {
    return entries.value;
  }

  return entries.value.filter((entry) => matchesHistoryFilter(entry));
});

const selectedFilterLabel = computed(
  () =>
    filterOptions.find((option) => option.value === selectedFilter.value)?.label ??
    '全部',
);

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredEntries.value.length / pageSize)),
);
const canLoadMoreHistory = computed(() =>
  Boolean(activeHistoryResult.value?.ok && activeHistoryResult.value.data.hasMore),
);
const isNextPageDisabled = computed(
  () =>
    isLoadingMoreHistory.value ||
    (currentPage.value >= totalPages.value &&
      (isPrefetchingHistory.value || !canLoadMoreHistory.value)),
);

const pagedEntries = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredEntries.value.slice(start, start + pageSize);
});

const detail = computed(() => leagueStore.matchHistoryDetailResult);
const livePlayers = computed(() =>
  leagueStore.liveGameInfoResult?.ok
    ? leagueStore.liveGameInfoResult.data.teams.flatMap((team) => team.players)
    : [],
);

const currentPuuid = computed(() =>
  leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data
    ? leagueStore.currentSummonerResult.data.puuid
    : '',
);

const summonerDisplayName = computed(() =>
  leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data
    ? leagueStore.currentSummonerResult.data.displayName
    : '历史战绩',
);

const currentRiotId = computed(() => {
  const summoner =
    leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data
      ? leagueStore.currentSummonerResult.data
      : null;

  if (summoner?.gameName && summoner.tagLine) {
    return `${summoner.gameName}#${summoner.tagLine}`;
  }

  return summoner?.displayName ?? '';
});

const searchPlaceholder = computed(() => '输入 Riot ID 查询战绩');

const historySearchError = computed(() =>
  activeHistoryResult.value && !activeHistoryResult.value.ok
    ? formatHistorySearchError(activeHistoryResult.value.error.message)
    : '',
);
const isInitializingDetail = computed(() =>
  isLoadingMatchDetail.value ||
  (Boolean(getRequestedMatchId()) &&
    selectedMatchId.value === '' &&
    (entries.value.length === 0 ||
      isSearching.value ||
      isLoadingCurrentHistory.value ||
      isPrefetchingHistory.value)),
);
const shouldAutoSelectFirstMatch = computed(() => !getRequestedMatchId() && !searchedPuuid.value && !searchedRiotId.value);

onMounted(async () => {
  await leagueStore.hydrate();
  searchInput.value =
    searchedRiotId.value ||
    leagueStore.viewedCareerSummonerRiotId ||
    currentRiotId.value ||
    summonerDisplayName.value;

  if (searchedPuuid.value) {
    await runMatchHistorySearchByPuuid(
      searchedPuuid.value,
      searchedRiotId.value || leagueStore.viewedCareerSummonerRiotId || searchedPuuid.value,
      false,
    );
    return;
  }

  if (searchedRiotId.value) {
    await runMatchHistorySearch(searchedRiotId.value, false);
    return;
  }

  await selectRequestedOrFirstMatch();
});

onBeforeUnmount(() => {
  isHistoryViewActive.value = false;
  resetHistoryPrefetchState();
});

watch(selectedFilter, async () => {
  currentPage.value = 1;
  await selectRequestedOrFirstMatch();
});

watch(pagedEntries, async (nextEntries) => {
  if (nextEntries.length === 0) {
    selectedMatchId.value = '';
    return;
  }

  const stillSelected = entries.value.some((entry) => entry.matchId === selectedMatchId.value);
  if (!stillSelected) {
    await selectRequestedOrFirstMatch();
  }
});

watch(
  filteredEntries,
  async (nextEntries) => {
    if (!shouldAutoSelectFirstMatch.value) {
      return;
    }

    if (nextEntries.length === 0) {
      selectedMatchId.value = '';
      return;
    }

    const stillSelected = nextEntries.some((entry) => entry.matchId === selectedMatchId.value);
    if (!selectedMatchId.value || !stillSelected) {
      await selectFirstVisibleMatch();
    }
  },
  { immediate: true },
);

watch(
  () => [
    leagueStore.clientStatus.state,
    currentPuuid.value,
    searchedPuuid.value,
    searchedRiotId.value,
    activeHistoryResult.value?.ok ?? false,
  ],
  async () => {
    if (isWaitingForLeagueClient.value) {
      resetHistoryPrefetchState();
      selectedMatchId.value = '';
      return;
    }

    if (searchedPuuid.value) {
      const displayName =
        searchedRiotId.value || leagueStore.viewedCareerSummonerRiotId || searchedPuuid.value;

      if (leagueStore.searchedSummoner === displayName && leagueStore.searchedMatchHistoryResult?.ok) {
        return;
      }

      searchInput.value = displayName;
      await runMatchHistorySearchByPuuid(searchedPuuid.value, displayName, false);
      return;
    }

    if (searchedRiotId.value) {
      if (leagueStore.searchedSummoner === searchedRiotId.value && leagueStore.searchedMatchHistoryResult?.ok) {
        return;
      }

      searchInput.value = searchedRiotId.value;
      await runMatchHistorySearch(searchedRiotId.value, false);
      return;
    }

    await loadCurrentHistoryAfterConnection();
  },
  { immediate: true },
);

watch(
  () => route.query.matchId,
  async () => {
    await selectRequestedOrFirstMatch();
  },
);

watch(
  () => route.query.summoner,
  async () => {
    if (searchedPuuid.value) {
      const displayName =
        getSearchedRiotId() || leagueStore.viewedCareerSummonerRiotId || searchedPuuid.value;
      searchInput.value = displayName;

      if (displayName === leagueStore.searchedSummoner) {
        return;
      }

      await runMatchHistorySearchByPuuid(searchedPuuid.value, displayName, false);
      return;
    }

    const riotId = getSearchedRiotId();

    if (!riotId) {
      clearSearchedMatchHistory();
      searchInput.value = currentRiotId.value || summonerDisplayName.value;
      currentPage.value = 1;
      await selectRequestedOrFirstMatch();
      return;
    }

    if (riotId === leagueStore.searchedSummoner) {
      return;
    }

    searchInput.value = riotId;
    await runMatchHistorySearch(riotId, false);
  },
);

watch(
  () => route.query.puuid,
  async () => {
    if (!searchedPuuid.value) {
      return;
    }

    const displayName =
      getSearchedRiotId() || leagueStore.viewedCareerSummonerRiotId || searchedPuuid.value;
    searchInput.value = displayName;
    await runMatchHistorySearchByPuuid(searchedPuuid.value, displayName, false);
  },
);

watch(currentRiotId, (nextRiotId) => {
  if (!searchedRiotId.value && !searchInput.value && nextRiotId) {
    searchInput.value = nextRiotId;
  }
});

async function searchMatchHistory() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  const riotId = searchInput.value.trim();
  const normalizedRiotId = riotId.toLowerCase();
  const normalizedCurrentRiotId = currentRiotId.value.toLowerCase();

  if (!riotId) {
    clearSearchedMatchHistory();
    await router.replace({ path: '/history' });
    currentPage.value = 1;
    await selectRequestedOrFirstMatch();
    return;
  }

  // Querying the logged-in account should reuse the already-loaded local match history,
  // which avoids Riot ID lookup edge cases in some LCU environments.
  if (
    currentRiotId.value &&
    (normalizedRiotId === normalizedCurrentRiotId ||
      normalizedRiotId === summonerDisplayName.value.toLowerCase())
  ) {
    clearSearchedMatchHistory();
    searchInput.value = currentRiotId.value;
    await router.replace({ path: '/history' });
    currentPage.value = 1;
    await selectRequestedOrFirstMatch();
    return;
  }

  const matchedPlayer = findPlayerByRiotId(riotId);
  if (matchedPlayer?.puuid) {
    await runMatchHistorySearchByPuuid(matchedPlayer.puuid, riotId, true);
    return;
  }

  await runMatchHistorySearch(riotId, true);
}

async function runMatchHistorySearch(riotId: string, syncRoute: boolean) {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  resetHistoryPrefetchState();
  isSearching.value = true;
  selectedMatchId.value = '';
  currentPage.value = 1;

  try {
    await leagueStore.searchMatchHistoryByRiotId(riotId, createInitialHistoryPageRequest());

    if (syncRoute && canSyncHistoryRoute()) {
      await router.replace({
        path: '/history',
        query: {
          ...(searchedPuuid.value ? { puuid: searchedPuuid.value } : {}),
          summoner: riotId,
        },
      });
    }

    await selectRequestedOrFirstMatch();
    startHistoryPrefetch();
  } finally {
    isSearching.value = false;
  }
}

async function runMatchHistorySearchByPuuid(
  puuid: string,
  displayName: string,
  syncRoute: boolean,
) {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  resetHistoryPrefetchState();
  isSearching.value = true;
  selectedMatchId.value = '';
  currentPage.value = 1;

  try {
    await leagueStore.searchMatchHistoryByPuuid(
      puuid,
      displayName,
      createInitialHistoryPageRequest(),
    );

    if (syncRoute && canSyncHistoryRoute()) {
      await router.replace({
        path: '/history',
        query: {
          puuid,
          summoner: displayName,
        },
      });
    }

    await selectRequestedOrFirstMatch();
    startHistoryPrefetch();
  } finally {
    isSearching.value = false;
  }
}

async function selectPlayerHistory(player: {
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
}) {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  const riotId = formatPlayerRiotId(player);
  if (player.puuid) {
    await router.push({
      path: '/career',
      query: {
        puuid: player.puuid,
        summoner: riotId,
      },
    });
    return;
  }

  searchInput.value = riotId;
  await router.push({
    path: '/career',
    query: {
      summoner: riotId,
    },
  });
}

function clearSearchedMatchHistory() {
  resetHistoryPrefetchState();
  leagueStore.searchedSummoner = null;
  leagueStore.searchedMatchHistoryResult = null;
}

async function selectFirstVisibleMatch() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  const firstEntry = pagedEntries.value[0];
  if (!firstEntry) {
    return;
  }

  await selectMatch(firstEntry.matchId);
}

async function selectRequestedOrFirstMatch() {
  if (isWaitingForLeagueClient.value) {
    selectedMatchId.value = '';
    return;
  }

  const requestedMatchId = getRequestedMatchId();
  if (!requestedMatchId) {
    await selectFirstVisibleMatch();
    return;
  }

  const requestedIndex = filteredEntries.value.findIndex(
    (entry) => entry.matchId === requestedMatchId,
  );
  if (requestedIndex < 0) {
    await selectFirstVisibleMatch();
    return;
  }

  currentPage.value = Math.floor(requestedIndex / pageSize) + 1;
  await selectMatch(requestedMatchId, false);
}

async function selectMatch(matchId: string, syncRoute = true) {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  if (selectedMatchId.value === matchId && detail.value?.ok) {
    return;
  }

  selectedMatchId.value = matchId;
  isLoadingMatchDetail.value = true;
  try {
    await leagueStore.loadMatchHistoryDetail(matchId);
  } finally {
    isLoadingMatchDetail.value = false;
  }

  if (syncRoute && canSyncHistoryRoute() && route.query.matchId !== matchId) {
    await router.replace({
      path: '/history',
      query: {
        ...route.query,
        matchId,
      },
    });
  }
}

async function loadCurrentHistoryAfterConnection() {
  if (
    !shouldLoadCurrentHistoryAfterConnection({
      clientState: leagueStore.clientStatus.state,
      currentSummoner: currentPuuid.value
        ? (leagueStore.currentSummonerResult?.ok ? leagueStore.currentSummonerResult.data : null)
        : null,
      matchHistoryResult: leagueStore.matchHistoryResult,
      hasSearchContext: Boolean(searchedPuuid.value || searchedRiotId.value),
      isLoading: isLoadingCurrentHistory.value,
    })
  ) {
    return;
  }

  isLoadingCurrentHistory.value = true;
  resetHistoryPrefetchState();
  try {
    await leagueStore.loadCurrentSummonerMatchHistory(createInitialHistoryPageRequest());
    await selectRequestedOrFirstMatch();
    startHistoryPrefetch();
  } finally {
    isLoadingCurrentHistory.value = false;
  }
}

function canSyncHistoryRoute() {
  return isHistoryViewActive.value && (route.path === '/history' || route.path === '/match');
}

function getRequestedMatchId() {
  const value = route.query.matchId;
  return typeof value === 'string' ? value : '';
}

function getSearchedRiotId() {
  const value = route.query.summoner;
  return typeof value === 'string' ? value : '';
}

function getSearchedPuuid() {
  const value = route.query.puuid;
  return typeof value === 'string' ? value : '';
}

function formatHistorySearchError(message: string) {
  if (!message) {
    return '';
  }

  return /[a-z]/i.test(message) ? '暂时无法读取战绩，请确认客户端已连接后重试。' : message;
}

function toggleFilterMenu() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  isFilterMenuOpen.value = !isFilterMenuOpen.value;
}

function selectFilter(value: HistoryFilter) {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  selectedFilter.value = value;
  isFilterMenuOpen.value = false;
}

function matchesHistoryFilter(entry: { win: boolean; queueId?: number; queueLabel?: string; queueType: string }) {
  const queueText = `${entry.queueLabel ?? ''} ${entry.queueType ?? ''}`.toUpperCase();
  const isHextechAram =
    queueText.includes('海克斯') ||
    queueText.includes('HEXTECH') ||
    (queueText.includes('HX') && queueText.includes('ARAM'));

  if (selectedFilter.value === 'soloDuo') {
    return entry.queueId === 420 || entry.queueType === 'RANKED_SOLO_5x5';
  }

  if (selectedFilter.value === 'flex') {
    return entry.queueId === 440 || entry.queueType === 'RANKED_FLEX_SR';
  }

  if (selectedFilter.value === 'normal') {
    return (
      entry.queueId === 400 ||
      entry.queueId === 430 ||
      queueText.includes('NORMAL') ||
      queueText.includes('匹配模式')
    );
  }

  if (selectedFilter.value === 'hextechAram') {
    return isHextechAram;
  }

  if (selectedFilter.value === 'aram') {
    return (
      (entry.queueId === 450 ||
        entry.queueType === 'ARAM_UNRANKED_5x5' ||
        queueText.includes('极地大乱斗') ||
        queueText.includes('ARAM')) &&
      !isHextechAram
    );
  }

  return true;
}

function goPrevPage() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  currentPage.value = Math.max(1, currentPage.value - 1);
}

async function goNextPage() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  const nextPage = currentPage.value + 1;
  const loadedPageCount = totalPages.value;

  if (nextPage > loadedPageCount) {
    const loaded = await loadMoreHistoryEntries({ showLoading: true });
    if (!loaded) {
      return;
    }
  }

  currentPage.value = Math.min(totalPages.value, nextPage);
  await selectFirstVisibleMatch();
}

function resetHistoryPrefetchState() {
  historyPrefetchRunId.value += 1;
  isPrefetchingHistory.value = false;
  hasReachedHistoryEnd.value = false;
}

function startHistoryPrefetch() {
  if (
    isWaitingForLeagueClient.value ||
    isPrefetchingHistory.value ||
    hasReachedHistoryEnd.value ||
    !activeHistoryResult.value?.ok ||
    !activeHistoryResult.value.data.hasMore
  ) {
    return;
  }

  const runId = historyPrefetchRunId.value;
  void prefetchHistoryEntries(runId);
}

async function prefetchHistoryEntries(runId: number) {
  isPrefetchingHistory.value = true;

  try {
    while (
      runId === historyPrefetchRunId.value &&
      !isWaitingForLeagueClient.value &&
      activeHistoryResult.value?.ok &&
      activeHistoryResult.value.data.hasMore
    ) {
      const beforeCount = entries.value.length;
      const loaded = await loadMoreHistoryEntries({ showLoading: false });
      if (!loaded || runId !== historyPrefetchRunId.value) {
        return;
      }

      const loadedCount = entries.value.length - beforeCount;
      if (loadedCount <= 0 || loadedCount < historyBackgroundLoadSize) {
        hasReachedHistoryEnd.value = true;
        return;
      }

      await delay(250);
    }

    if (!activeHistoryResult.value?.ok || !activeHistoryResult.value.data.hasMore) {
      hasReachedHistoryEnd.value = true;
    }
  } finally {
    if (runId === historyPrefetchRunId.value) {
      isPrefetchingHistory.value = false;
    }
  }
}

async function loadMoreHistoryEntries(options: { showLoading?: boolean } = {}) {
  if (isWaitingForLeagueClient.value) {
    return false;
  }

  if (!activeHistoryResult.value?.ok || !activeHistoryResult.value.data.hasMore) {
    return false;
  }

  if (options.showLoading ?? true) {
    isLoadingMoreHistory.value = true;
  }

  const nextStartIndex =
    activeHistoryResult.value.data.nextStartIndex ?? entries.value.length;

  try {
    if (searchedPuuid.value) {
      await leagueStore.searchMatchHistoryByPuuid(
        searchedPuuid.value,
        searchedRiotId.value || leagueStore.searchedSummoner || searchedPuuid.value,
        createNextHistoryPageRequest(nextStartIndex),
        { append: true },
      );
      return true;
    }

    if (searchedRiotId.value) {
      await leagueStore.searchMatchHistoryByRiotId(
        searchedRiotId.value,
        createNextHistoryPageRequest(nextStartIndex),
        { append: true },
      );
      return true;
    }

    await leagueStore.loadCurrentSummonerMatchHistory(
      createNextHistoryPageRequest(nextStartIndex),
      { append: true },
    );
    return true;
  } finally {
    if (options.showLoading ?? true) {
      isLoadingMoreHistory.value = false;
    }
  }
}

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function isCurrentPlayer(puuid?: string) {
  return Boolean(puuid && puuid === currentPuuid.value);
}

function isMatchHistoryHiddenPlayer(player: {
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
}) {
  const matched = findLivePlayer(player);
  return Boolean(matched?.matchHistoryHidden);
}

function findLivePlayer(player: {
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
}) {
  if (player.puuid) {
    const byPuuid = livePlayers.value.find((livePlayer) => livePlayer.puuid === player.puuid);
    if (byPuuid) {
      return byPuuid;
    }
  }

  const playerRiotId = normalizeRiotId(formatPlayerRiotId(player));
  if (playerRiotId) {
    const byRiotId = livePlayers.value.find(
      (livePlayer) => normalizeRiotId(formatLivePlayerRiotId(livePlayer)) === playerRiotId,
    );
    if (byRiotId) {
      return byRiotId;
    }
  }

  const playerName = normalizeRiotId(player.summonerName);
  if (!playerName) {
    return null;
  }

  return (
    livePlayers.value.find(
      (livePlayer) =>
        normalizeRiotId(livePlayer.displayName) === playerName ||
        normalizeRiotId(livePlayer.gameName) === playerName,
    ) ?? null
  );
}

function formatLivePlayerRiotId(player: {
  displayName: string;
  gameName?: string;
  tagLine?: string;
}) {
  if (player.gameName && player.tagLine) {
    return `${player.gameName}#${player.tagLine}`;
  }

  return player.displayName;
}

function normalizeRiotId(value?: string) {
  return value?.trim().toLowerCase() ?? '';
}

function formatDate(timestamp: number) {
  if (!timestamp) {
    return '-';
  }

  return new Date(timestamp).toLocaleString('zh-CN', {
    hour12: false,
  });
}

function formatShortDate(timestamp: number) {
  if (!timestamp) {
    return '-';
  }

  return new Date(timestamp).toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  });
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatGold(gold: number) {
  return gold.toLocaleString('zh-CN');
}

function showTeamObjectives(queueLabel: string) {
  return queueLabel.includes('单排') || queueLabel.includes('双排') || queueLabel.includes('排位');
}

function didCurrentPlayerWin(
  teams: Array<{
    win: boolean;
    players: Array<{
      puuid?: string;
    }>;
  }>,
) {
  const team = teams.find((item) => item.players.some((player) => player.puuid === currentPuuid.value));
  return team?.win ?? false;
}

function formatPlayerRiotId(player: {
  summonerName: string;
  gameName?: string;
  tagLine?: string;
}) {
  if (player.gameName && player.tagLine) {
    return `${player.gameName}#${player.tagLine}`;
  }

  return player.summonerName;
}

function findPlayerByRiotId(riotId: string) {
  const normalizedRiotId = riotId.trim().toLowerCase();
  if (!normalizedRiotId || !detail.value?.ok || !detail.value.data) {
    return null;
  }

  for (const team of detail.value.data.teams) {
    for (const player of team.players) {
      const playerRiotId = formatPlayerRiotId(player).trim().toLowerCase();
      if (playerRiotId === normalizedRiotId) {
        return player;
      }
    }
  }

  return null;
}

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement | null;
  if (!target) {
    return;
  }

  target.style.opacity = '0.35';
  target.style.filter = 'grayscale(1)';
}
</script>
