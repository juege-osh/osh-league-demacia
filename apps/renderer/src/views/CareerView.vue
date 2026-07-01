<template>
  <section class="page-panel career-view">
    <header class="career-hero">
      <div class="career-profile">
        <div class="career-avatar-wrap">
          <div class="career-avatar-ring">
            <div
              class="career-avatar-progress"
              :style="{ '--progress': `${levelProgressPercent}%` }"
            />
            <div class="career-avatar">
              <img
                v-if="profileIconUrl"
                :src="profileIconUrl"
                :alt="`${summonerDisplayName} 头像`"
              >
              <span v-else>{{ profileInitial }}</span>
            </div>
          </div>
          <span class="career-level-badge">{{ summonerLevel }}</span>
        </div>

        <div class="career-profile-copy">
          <p class="eyebrow">生涯总览</p>
          <div class="career-name-row">
            <h1>{{ summonerDisplayName }}</h1>
            <button
              class="career-copy-button"
              type="button"
              @click="copyRiotId"
            >
              {{ copyButtonText }}
            </button>
          </div>
          <div class="career-xp-row">
            <div class="career-xp-bar">
              <span
                class="career-xp-bar__fill"
                :style="{ width: `${levelProgressPercent}%` }"
              />
            </div>
            <span class="career-xp-copy">{{ xpText }}</span>
          </div>
        </div>
      </div>

      <div class="career-actions">
        <button
          v-if="isViewingOtherSummoner"
          class="career-secondary-button"
          type="button"
          @click="backToSelf"
        >
          回到自己
        </button>
        <button
          class="settings-submit"
          type="button"
          :disabled="isWaitingForLeagueClient"
          @click="refreshCareer"
        >
          刷新
        </button>
        <RouterLink
          :class="[
            'career-secondary-button',
            { 'is-disabled': isWaitingForLeagueClient },
          ]"
          :to="historyLink"
          :aria-disabled="isWaitingForLeagueClient"
          :tabindex="isWaitingForLeagueClient ? -1 : 0"
          @click.prevent="handleHistoryLinkClick"
        >
          历史战绩
        </RouterLink>
      </div>
    </header>

    <LeagueClientWaitingPanel v-if="isWaitingForLeagueClient" />

    <section
      v-else
      class="debug-card career-rank-card"
    >
      <p
        v-if="careerProfileError"
        class="career-error"
      >
        {{ careerProfileError }}
      </p>

      <div class="career-section-header">
        <h2>段位信息</h2>
        <span>仅展示当前可获取的排位队列</span>
      </div>

      <div class="career-rank-table">
        <div class="career-rank-row career-rank-row--head">
          <span>类型</span>
          <span>总场次</span>
          <span>胜率</span>
          <span>胜场</span>
          <span>负场</span>
          <span>段位</span>
          <span>胜点</span>
        </div>
        <div
          v-for="row in rankRows"
          :key="row.label"
          class="career-rank-row"
        >
          <span>{{ row.label }}</span>
          <span>{{ row.totalGames }}</span>
          <span>{{ row.winRate }}</span>
          <span>{{ row.wins }}</span>
          <span>{{ row.losses }}</span>
          <span>{{ row.rank }}</span>
          <span>{{ row.lp }}</span>
        </div>
      </div>
    </section>

    <section
      v-if="!isWaitingForLeagueClient"
      class="debug-card career-matches-card"
    >
      <div class="career-section-header">
        <h2>近期对局（最近 {{ recentEntries.length }} 场）</h2>
        <div class="career-recent-summary">
          <strong>胜 {{ recentWins }}</strong>
          <strong>负 {{ recentLosses }}</strong>
          <span>KDA：{{ recentKills }} / {{ recentDeaths }} / {{ recentAssists }}（{{ recentKdaValue }}）</span>
        </div>
      </div>

      <p
        v-if="matchHistoryError"
        class="career-error"
      >
        {{ matchHistoryError }}
      </p>

      <ul
        v-else-if="recentEntries.length > 0"
        class="career-match-list"
      >
        <li
          v-for="entry in recentEntries"
          :key="entry.matchId"
          :class="['career-match-card', entry.win ? 'is-win' : 'is-loss']"
          tabindex="0"
          role="button"
          @click="openMatchDetail(entry.matchId)"
          @keydown.enter.prevent="openMatchDetail(entry.matchId)"
          @keydown.space.prevent="openMatchDetail(entry.matchId)"
        >
          <div class="career-match-primary">
            <div class="career-match-champion-avatar-wrap">
              <div class="career-match-champion-avatar">
                <img
                  v-if="entry.championIconUrl"
                  :src="entry.championIconUrl"
                  :alt="entry.championName"
                >
                <span v-else>{{ entry.championName.slice(0, 1) }}</span>
              </div>
              <span
                v-if="entry.championLevel"
                class="career-match-level-badge"
              >
                {{ entry.championLevel }}
              </span>
            </div>

            <div class="career-match-summary">
              <div class="career-match-summary__headline">
                <strong class="career-match-result">{{ entry.win ? '胜利' : '失败' }}</strong>
                <p class="career-match-queue">{{ entry.queueLabel ?? formatQueue(entry.queueType, entry.queueId) }}</p>
              </div>

              <div class="career-match-loadout">
                <div class="career-match-spells">
                  <img
                    v-for="(spellIcon, index) in entry.spellIconUrls ?? []"
                    :key="`${entry.matchId}-spell-${index}`"
                    :src="spellIcon"
                    :alt="`召唤师技能 ${index + 1}`"
                    @error="onImageError"
                  >
                </div>
                <div class="career-match-rune">
                  <img
                    v-if="entry.runeIconUrl"
                    :src="entry.runeIconUrl"
                    alt="主系符文"
                    @error="onImageError"
                  >
                </div>
              </div>
            </div>
          </div>

          <div class="career-match-kda">
            <strong>{{ entry.kills }} / {{ entry.deaths }} / {{ entry.assists }}</strong>
            <p>KDA {{ formatKda(entry.kills, entry.deaths, entry.assists) }}</p>
            <small>补刀 {{ entry.cs ?? 0 }}</small>
          </div>

          <div class="career-match-items">
            <div
              v-for="(itemIcon, index) in entry.itemIconUrls ?? []"
              :key="`${entry.matchId}-${index}`"
              class="career-item-slot"
            >
              <img
                :src="itemIcon"
                :alt="`装备 ${index + 1}`"
                @error="onImageError"
              >
            </div>
          </div>

          <div class="career-match-meta">
            <div class="career-match-gold">
              <span class="career-match-meta__icon" title="金币">
                <img :src="careerMetaIcons.gold" alt="金币">
              </span>
              <strong>{{ formatGold(entry.goldEarned ?? 0) }}</strong>
            </div>
            <div class="career-match-map">
              <span class="career-match-meta__icon" title="地图与位置">
                <img :src="careerMetaIcons.map" alt="地图与位置">
              </span>
              <strong>{{ entry.mapName ?? '未知地图' }}<span v-if="entry.position"> - {{ entry.position }}</span></strong>
              <span>
                <img
                  :src="careerMetaIcons.time"
                  alt="时长"
                  class="career-match-inline-icon"
                >
                {{ formatDuration(entry.gameDuration) }} · {{ formatDate(entry.gameCreation) }}
              </span>
            </div>
          </div>
        </li>
      </ul>

      <p v-else>
        当前还没有可展示的近期对局数据。
      </p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import type { RankedQueueStatsDto } from '@league-demacia/shared';
import LeagueClientWaitingPanel from '@/components/league/LeagueClientWaitingPanel.vue';
import goldIcon from '@/assets/icons/gold.svg';
import mapIcon from '@/assets/icons/map.svg';
import timeIcon from '@/assets/icons/time.svg';
import {
  isLeagueClientReady,
  shouldShowLeagueClientWaitingState,
} from '@/composables/leagueClientConnection';
import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const route = useRoute();
const router = useRouter();
const copyButtonText = ref('复制');
const careerMetaIcons = {
  gold: goldIcon,
  map: mapIcon,
  time: timeIcon,
} as const;
const isLeagueClientConnected = computed(() => isLeagueClientReady(leagueStore.clientStatus.state));
const isWaitingForLeagueClient = computed(() =>
  shouldShowLeagueClientWaitingState(leagueStore.clientStatus.state),
);

const viewedPuuid = computed(() => {
  const value = route.query.puuid;
  if (typeof value === 'string' && value) {
    return value;
  }

  return leagueStore.viewedCareerPuuid ?? '';
});

const isViewingOtherSummoner = computed(() => Boolean(viewedPuuid.value));

const currentSummoner = computed(() =>
  !isLeagueClientConnected.value
    ? null
    : isViewingOtherSummoner.value
    ? (leagueStore.viewedCareerSummonerResult?.ok ? leagueStore.viewedCareerSummonerResult.data : null)
    : (leagueStore.currentSummonerResult?.ok ? leagueStore.currentSummonerResult.data : null),
);

const rankedStats = computed(() =>
  !isLeagueClientConnected.value
    ? null
    : isViewingOtherSummoner.value
    ? (leagueStore.viewedCareerRankedStatsResult?.ok ? leagueStore.viewedCareerRankedStatsResult.data : null)
    : (leagueStore.rankedStatsResult?.ok ? leagueStore.rankedStatsResult.data : null),
);

const entries = computed(() =>
  !isLeagueClientConnected.value
    ? []
    : isViewingOtherSummoner.value
    ? (leagueStore.viewedCareerMatchHistoryResult?.ok ? leagueStore.viewedCareerMatchHistoryResult.data.entries : [])
    : (leagueStore.matchHistoryResult?.ok ? leagueStore.matchHistoryResult.data.entries : []),
);
const recentEntries = computed(() => entries.value.slice(0, 10));

const matchHistoryError = computed(() =>
  isViewingOtherSummoner.value
    ? (
        leagueStore.viewedCareerMatchHistoryResult &&
        !leagueStore.viewedCareerMatchHistoryResult.ok
          ? leagueStore.viewedCareerMatchHistoryResult.error.message
          : ''
      )
    : (
        leagueStore.matchHistoryResult && !leagueStore.matchHistoryResult.ok
          ? leagueStore.matchHistoryResult.error.message
          : ''
      ),
);

const careerProfileError = computed(() =>
  isViewingOtherSummoner.value &&
  leagueStore.viewedCareerSummonerResult &&
  !leagueStore.viewedCareerSummonerResult.ok
    ? leagueStore.viewedCareerSummonerResult.error.message
    : '',
);

const summonerDisplayName = computed(() => currentSummoner.value?.displayName ?? '未连接账号');
const profileIconUrl = computed(() => currentSummoner.value?.profileIconUrl ?? '');
const summonerLevel = computed(() => String(currentSummoner.value?.summonerLevel ?? '-'));
const profileInitial = computed(() => summonerDisplayName.value.slice(0, 1).toUpperCase());

const riotIdToCopy = computed(() => {
  if (!currentSummoner.value?.gameName || !currentSummoner.value?.tagLine) {
    return summonerDisplayName.value;
  }

  return `${currentSummoner.value.gameName}#${currentSummoner.value.tagLine}`;
});
const historyLink = computed(() => {
  const firstMatchId = recentEntries.value[0]?.matchId;
  const baseQuery: Record<string, string> = {};

  if (isViewingOtherSummoner.value && viewedPuuid.value) {
    baseQuery.puuid = viewedPuuid.value;
  }

  if (isViewingOtherSummoner.value && riotIdToCopy.value) {
    baseQuery.summoner = riotIdToCopy.value;
  }

  return firstMatchId
    ? { path: '/history', query: { ...baseQuery, matchId: firstMatchId } }
    : { path: '/history', query: baseQuery };
});

const xpSinceLastLevel = computed(() => currentSummoner.value?.xpSinceLastLevel ?? 0);
const xpUntilNextLevel = computed(() => currentSummoner.value?.xpUntilNextLevel ?? 0);

const levelProgressPercent = computed(() => {
  const total = xpSinceLastLevel.value + xpUntilNextLevel.value;
  if (total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((xpSinceLastLevel.value / total) * 100)));
});

const xpText = computed(() => {
  if (!currentSummoner.value) {
    return '未获取到经验数据';
  }

  return `经验 ${xpSinceLastLevel.value} / ${xpSinceLastLevel.value + xpUntilNextLevel.value}`;
});

const recentWins = computed(() => recentEntries.value.filter((entry) => entry.win).length);
const recentLosses = computed(() => recentEntries.value.filter((entry) => !entry.win).length);
const recentKills = computed(() => recentEntries.value.reduce((sum, entry) => sum + entry.kills, 0));
const recentDeaths = computed(() => recentEntries.value.reduce((sum, entry) => sum + entry.deaths, 0));
const recentAssists = computed(() => recentEntries.value.reduce((sum, entry) => sum + entry.assists, 0));
const recentKdaValue = computed(() =>
  formatKda(recentKills.value, recentDeaths.value, recentAssists.value),
);

const rankRows = computed(() => {
  const rows: Array<{ label: string; queue: RankedQueueStatsDto | null }> = [
    { label: '单排 / 双排', queue: rankedStats.value?.soloDuo ?? null },
    { label: '灵活排位', queue: rankedStats.value?.flex ?? null },
    { label: '云顶之弈', queue: rankedStats.value?.tft ?? null },
  ];

  return rows.map(({ label, queue }) => {
    const totalGames = (queue?.wins ?? 0) + (queue?.losses ?? 0);

    return {
      label,
      totalGames: totalGames > 0 ? String(totalGames) : '0',
      winRate: `${queue?.winRate ?? 0}%`,
      wins: String(queue?.wins ?? 0),
      losses: String(queue?.losses ?? 0),
      rank: formatRankName(queue),
      lp: String(queue?.leaguePoints ?? 0),
    };
  });
});

async function refreshCareer() {
  if (!isLeagueClientConnected.value) {
    await leagueStore.refreshConnection();
    if (!isLeagueClientConnected.value) {
      return;
    }
  }

  if (viewedPuuid.value) {
    leagueStore.setViewedCareerContext(viewedPuuid.value, riotIdToCopy.value);
    await leagueStore.loadCareerByPuuid(viewedPuuid.value);
    return;
  }

  leagueStore.clearViewedCareer();
  await leagueStore.hydrate();
}

async function openMatchDetail(matchId: string) {
  const query: Record<string, string> = { matchId };

  if (isViewingOtherSummoner.value && viewedPuuid.value) {
    query.puuid = viewedPuuid.value;
  }

  if (isViewingOtherSummoner.value && riotIdToCopy.value) {
    query.summoner = riotIdToCopy.value;
  }

  await router.push({ path: '/history', query });
}

async function backToSelf() {
  leagueStore.clearViewedCareer();
  await router.push({ path: '/career' });
}

async function handleHistoryLinkClick() {
  if (isWaitingForLeagueClient.value) {
    return;
  }

  await router.push(historyLink.value);
}

async function copyRiotId() {
  try {
    await navigator.clipboard.writeText(riotIdToCopy.value);
    copyButtonText.value = '已复制';
    setTimeout(() => {
      copyButtonText.value = '复制';
    }, 1600);
  } catch {
    copyButtonText.value = '复制失败';
    setTimeout(() => {
      copyButtonText.value = '复制';
    }, 1600);
  }
}

onMounted(async () => {
  await refreshCareer();
});

watch(
  () => route.query.puuid,
  async () => {
    await refreshCareer();
  },
);

watch(isLeagueClientConnected, async (connected) => {
  if (connected) {
    await refreshCareer();
  }
});

function formatRankName(queue: RankedQueueStatsDto | null) {
  if (!queue || queue.tier === 'UNRANKED') {
    return '未定级';
  }

  return `${translateTier(queue.tier)} ${queue.division}`.trim();
}

function translateTier(tier: string) {
  const tierMap: Record<string, string> = {
    IRON: '黑铁',
    BRONZE: '青铜',
    SILVER: '白银',
    GOLD: '黄金',
    PLATINUM: '铂金',
    EMERALD: '翡翠',
    DIAMOND: '钻石',
    MASTER: '大师',
    GRANDMASTER: '宗师',
    CHALLENGER: '王者',
    UNRANKED: '未定级',
  };

  return tierMap[tier] ?? tier;
}

function formatQueue(queueType: string, queueId?: number) {
  if (queueType.includes('HEXTECH') || (queueType.includes('HX') && queueType.includes('ARAM'))) {
    return '海克斯科技大乱斗';
  }

  const queueMap: Record<string, string> = {
    RANKED_SOLO_5x5: '排位赛 - 单双排',
    RANKED_FLEX_SR: '排位赛 - 灵活排位',
    RANKED_TFT: '云顶之弈 - 排位',
    ARAM_UNRANKED_5x5: '极地大乱斗',
    CHERRY: '斗魂竞技场',
  };

  return queueMap[queueType] ?? (queueId ? `队列 ${queueId}` : queueType);
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatKda(kills: number, deaths: number, assists: number) {
  const value = (kills + assists) / Math.max(deaths, 1);
  return value.toFixed(2);
}

function formatGold(gold: number) {
  return gold.toLocaleString('zh-CN');
}

function formatDate(timestamp: number) {
  if (!timestamp) {
    return '-';
  }

  return new Date(timestamp).toLocaleString('zh-CN', {
    hour12: false,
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
</script>
