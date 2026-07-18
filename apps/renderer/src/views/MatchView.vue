<template>
  <section class="page-panel live-game-view live-game-seraphine">
    <header class="live-game-header">
      <div>
        <p class="eyebrow">对局信息</p>
        <h1>当前对局</h1>
        <p>
          {{ statusCopy }}
        </p>
      </div>

      <button
        class="settings-submit live-game-refresh"
        type="button"
        :disabled="isWaitingForLeagueClient"
        @click="refresh"
      >
        刷新
      </button>
    </header>

    <section class="live-game-meta">
      <div>
        <span>阶段</span>
        <strong>{{ phaseLabel }}</strong>
      </div>
      <div>
        <span>模式</span>
        <strong>{{ liveInfo?.queueLabel ?? '待获取' }}</strong>
      </div>
      <div>
        <span>地图</span>
        <strong>{{ liveInfo?.mapName ?? '待获取' }}</strong>
      </div>
    </section>

    <p
      v-if="!isWaitingForLeagueClient && liveGameError"
      class="live-game-error"
    >
      {{ liveGameError }}
    </p>

    <LeagueClientWaitingPanel v-if="isWaitingForLeagueClient" />

    <section v-else class="live-game-team-tabs">
      <button
        v-for="team in teams"
        :key="team.side"
        :class="[
          'live-game-team-tab',
          { 'is-active': activeSide === team.side },
        ]"
        :disabled="!team.available"
        type="button"
        @click="activeSide = team.side"
      >
        {{ team.label }}
        <span>{{ team.players.length }}</span>
      </button>
    </section>

    <section
      v-if="!isWaitingForLeagueClient && activeTeam?.available"
      class="live-game-seraphine-board"
    >
      <aside class="live-game-seraphine-side">
        <button
          v-for="player in activeTeam.players"
          :key="player.puuid ?? player.displayName"
          :class="[
            'live-game-summary-card',
            selectedPlayerKey === getPlayerKey(player) ? 'is-active' : '',
          ]"
          type="button"
          @click="selectPlayer(player)"
        >
          <img
            class="live-game-summary-card__avatar"
            :src="player.championIconUrl || fallbackChampionIcon"
            :alt="player.championName"
            @error="onImageError"
          />

          <div class="live-game-summary-card__body">
            <strong>
              {{ player.displayName }}
              <span
                v-if="player.matchHistoryHidden"
                class="live-game-lock-badge"
                title="该玩家可能隐藏了战绩"
                >🔒</span
              >
            </strong>
            <span>{{ player.championName }}</span>
            <span>KDA: {{ player.recentSummary.kda.toFixed(2) }}</span>
            <span>{{ player.rankLabel ?? '未定级' }}</span>
          </div>
        </button>
      </aside>

      <section class="live-game-seraphine-detail">
        <div class="live-game-match-columns">
          <article
            v-for="player in activeTeam.players"
            :key="`column-${getPlayerKey(player)}`"
            class="live-game-match-column"
          >
            <button
              class="live-game-match-column__header"
              type="button"
              @click="openCareer(player)"
            >
              <strong>
                {{ player.displayName }}
                <span
                  v-if="player.matchHistoryHidden"
                  class="live-game-lock-badge"
                  title="该玩家可能隐藏了战绩"
                  >🔒</span
                >
              </strong>
              <span>{{ player.championName }}</span>
            </button>

            <div class="live-game-match-column__list">
              <div
                v-if="
                  player.matchHistoryHidden && player.recentMatches.length === 0
                "
                class="live-game-mini-match live-game-mini-match--locked"
              >
                <span class="live-game-mini-match__lock">🔒</span>
                <div>
                  <strong>战绩已隐藏</strong>
                  <span>当前无法读取该玩家近期对局</span>
                </div>
              </div>
              <button
                v-for="match in player.recentMatches.slice(0, 5)"
                :key="match.matchId"
                :class="[
                  'live-game-mini-match',
                  match.win ? 'is-win' : 'is-loss',
                ]"
                type="button"
                @click="openMatchHistory(player, match.matchId)"
              >
                <img
                  :src="match.championIconUrl || fallbackChampionIcon"
                  :alt="match.championName"
                  @error="onImageError"
                />
                <div>
                  <strong>{{ match.queueLabel ?? match.queueType }}</strong>
                  <span>{{ formatShortDate(match.gameCreation) }}</span>
                </div>
                <span
                  >{{ match.kills }}/{{ match.deaths }}/{{
                    match.assists
                  }}</span
                >
              </button>
            </div>
          </article>
        </div>
      </section>
    </section>

    <section v-else-if="!isWaitingForLeagueClient" class="live-game-empty">
      <h2>{{ emptyTitle }}</h2>
      <p>{{ emptyCopy }}</p>
    </section>
  </section>
</template>

<script setup lang="ts">
import type {
  LiveGamePlayerDto,
  LiveGameTeamSide,
} from '@league-demacia/shared';
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
} from 'vue';
import { useRouter } from 'vue-router';

import LeagueClientWaitingPanel from '@/components/league/LeagueClientWaitingPanel.vue';
import {
  isLeagueClientReady,
  shouldShowLeagueClientWaitingState,
} from '@/composables/leagueClientConnection';
import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const router = useRouter();
const activeSide = ref<LiveGameTeamSide>('ally');
const selectedPlayerKey = ref('');
const fallbackChampionIcon =
  'league-asset://lcu/lol-game-data/assets/v1/champion-icons/-1.png';
let refreshTimer: number | undefined;

const isLeagueClientConnected = computed(() =>
  isLeagueClientReady(leagueStore.clientStatus.state),
);
const isWaitingForLeagueClient = computed(() =>
  shouldShowLeagueClientWaitingState(leagueStore.clientStatus.state),
);
const liveInfo = computed(() =>
  isLeagueClientConnected.value && leagueStore.liveGameInfoResult?.ok
    ? leagueStore.liveGameInfoResult.data
    : null,
);
const liveGameError = computed(() =>
  leagueStore.liveGameInfoResult && !leagueStore.liveGameInfoResult.ok
    ? leagueStore.liveGameInfoResult.error.message
    : '',
);
const teams = computed(() => liveInfo.value?.teams ?? []);
const activeTeam = computed(
  () =>
    teams.value.find((team) => team.side === activeSide.value) ??
    teams.value[0],
);
const selectedPlayer = computed(
  () =>
    activeTeam.value?.players.find(
      (player) => getPlayerKey(player) === selectedPlayerKey.value,
    ) ??
    activeTeam.value?.players[0] ??
    null,
);
const phaseLabel = computed(() => {
  const phase = liveInfo.value?.phase ?? 'None';
  const labels: Record<string, string> = {
    None: '空闲',
    Lobby: '房间',
    Matchmaking: '匹配中',
    ReadyCheck: '准备确认',
    ChampSelect: '选人阶段',
    GameStart: '游戏启动',
    InProgress: '游戏中',
    WaitingForStats: '等待结算',
  };

  return labels[phase] ?? phase;
});
const statusCopy = computed(() => {
  if (liveInfo.value?.phase === 'ChampSelect') {
    return '进入选人后，会先读取己方队友与他们的近期战绩，进入游戏后再补齐对手信息。';
  }

  if (liveInfo.value?.phase === 'InProgress') {
    return '游戏进行中，已尽量读取双方玩家、段位与最近战绩，方便直接观察其他人的状态。';
  }

  return '进入选人或游戏后，这里会展示当前对局玩家与他们的最近战绩。';
});
const emptyTitle = computed(() =>
  activeSide.value === 'enemy' ? '暂未获取到对手信息' : '暂未获取到队友信息',
);
const emptyCopy = computed(() =>
  activeSide.value === 'enemy'
    ? '选人阶段通常只能先看到队友，进入游戏后会继续尝试读取敌方最近战绩。'
    : '当前不在选人或游戏阶段，或者 LCU 暂未返回对局玩家数据。',
);

watchEffect(() => {
  if (
    !activeTeam.value?.available &&
    teams.value.some((team) => team.available)
  ) {
    activeSide.value =
      teams.value.find((team) => team.available)?.side ?? 'ally';
  }

  if (!selectedPlayer.value && activeTeam.value?.players[0]) {
    selectedPlayerKey.value = getPlayerKey(activeTeam.value.players[0]);
  }
});

async function refresh() {
  if (!isLeagueClientConnected.value) {
    return;
  }

  await leagueStore.loadLiveGameInfo();
}

function startLiveGamePolling() {
  if (refreshTimer || !isLeagueClientConnected.value) {
    return;
  }

  refreshTimer = window.setInterval(refresh, 10000);
}

function stopLiveGamePolling() {
  if (!refreshTimer) {
    return;
  }

  window.clearInterval(refreshTimer);
  refreshTimer = undefined;
}

function getPlayerKey(player: LiveGamePlayerDto) {
  return player.puuid ?? player.displayName;
}

function selectPlayer(player: LiveGamePlayerDto) {
  selectedPlayerKey.value = getPlayerKey(player);
}

async function openCareer(player: LiveGamePlayerDto) {
  if (!player.puuid) {
    return;
  }

  leagueStore.setViewedCareerContext(player.puuid, player.displayName);
  await router.push({
    path: '/career',
    query: {
      puuid: player.puuid,
      summoner: player.displayName,
    },
  });
}

async function openMatchHistory(player: LiveGamePlayerDto, matchId: string) {
  if (!player.puuid) {
    return;
  }

  await router.push({
    path: '/history',
    query: {
      puuid: player.puuid,
      summoner: player.displayName,
      matchId,
    },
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

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement | null;
  if (!target) {
    return;
  }

  target.style.opacity = '0.35';
  target.style.filter = 'grayscale(1)';
}

onMounted(async () => {
  await leagueStore.refreshConnection();
  await refresh();
  startLiveGamePolling();
});

watch(isLeagueClientConnected, async (connected) => {
  if (!connected) {
    stopLiveGamePolling();
    return;
  }

  await refresh();
  startLiveGamePolling();
});

onBeforeUnmount(() => {
  stopLiveGamePolling();
});
</script>
