<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue';
import { RouterLink } from 'vue-router';

import type { RankedQueueStatsDto } from '@league-demacia/shared';

import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const isRefreshing = shallowRef(false);
const refreshError = shallowRef('');

const phaseLabels: Record<string, string> = {
  None: '空闲',
  Lobby: '房间中',
  Matchmaking: '匹配中',
  ReadyCheck: '接受对局',
  ChampSelect: '英雄选择',
  GameStart: '游戏启动',
  InProgress: '对局中',
  WaitingForStats: '等待结算',
  PreEndOfGame: '结算中',
  EndOfGame: '赛后',
};

const connectionLabel = computed(() => {
  switch (leagueStore.clientStatus.state) {
    case 'auth-ready':
      return '客户端已连接';
    case 'mock':
      return '模拟模式';
    case 'offline':
      return '客户端未启动';
    case 'error':
      return '连接异常';
    case 'unavailable':
    default:
      return '等待客户端连接';
  }
});

const connectionHint = computed(() => {
  switch (leagueStore.clientStatus.state) {
    case 'auth-ready':
      return '已可以读取账号、战绩、排位与选人阶段数据。';
    case 'mock':
      return '当前使用本地模拟数据，适合预览界面和基础流程。';
    case 'offline':
      return '未检测到英雄联盟客户端，启动客户端后刷新状态。';
    case 'error':
      return '连接过程中出现异常，可刷新状态或查看调试信息。';
    case 'unavailable':
    default:
      return '正在等待客户端连接，部分功能暂不可用。';
  }
});

const connectionTone = computed(() => {
  if (leagueStore.clientStatus.state === 'auth-ready') {
    return 'is-online';
  }

  if (leagueStore.clientStatus.state === 'mock') {
    return 'is-mock';
  }

  if (leagueStore.clientStatus.state === 'error' || leagueStore.clientStatus.state === 'offline') {
    return 'is-warning';
  }

  return 'is-idle';
});

const currentSummoner = computed(() =>
  leagueStore.currentSummonerResult?.ok ? leagueStore.currentSummonerResult.data : null,
);

const summonerName = computed(() => currentSummoner.value?.displayName ?? '未读取到账号');

const summonerRiotId = computed(() => {
  const summoner = currentSummoner.value;

  if (!summoner) {
    return '等待客户端数据';
  }

  return summoner.gameName && summoner.tagLine
    ? `${summoner.gameName}#${summoner.tagLine}`
    : summoner.displayName;
});

const summonerLevel = computed(() =>
  currentSummoner.value ? String(currentSummoner.value.summonerLevel) : '-',
);

const phaseLabel = computed(() => {
  if (!leagueStore.gameflowResult?.ok) {
    return '未同步';
  }

  return phaseLabels[leagueStore.gameflowResult.data.phase] ?? leagueStore.gameflowResult.data.phase;
});

const lastUpdatedLabel = computed(() => {
  if (!leagueStore.snapshot.lastUpdatedAt) {
    return '尚未刷新';
  }

  const updatedAt = new Date(leagueStore.snapshot.lastUpdatedAt);

  if (Number.isNaN(updatedAt.getTime())) {
    return '时间未知';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(updatedAt);
});

const sourceLabels: Record<string, string> = {
  lockfile: '客户端锁文件',
  'league-client-ux-log': '客户端日志',
  'process-command-line': '客户端进程',
};

const dataSourceLabel = computed(() => {
  if (leagueStore.clientStatus.state === 'mock') {
    return '模拟数据';
  }

  if (leagueStore.connectionDiagnosticsResult?.ok) {
    const lockfile = leagueStore.connectionDiagnosticsResult.data.lockfileResult;

    if (lockfile.ok) {
      return sourceLabels[lockfile.data.source ?? 'lockfile'];
    }
  }

  return leagueStore.clientStatus.state === 'auth-ready' ? 'LCU 客户端' : '未连接';
});

const rankedQueues = computed(() => {
  const stats = leagueStore.rankedStatsResult?.ok ? leagueStore.rankedStatsResult.data : null;

  return [
    createRankedQueueSummary('单双排', stats?.soloDuo),
    createRankedQueueSummary('灵活排位', stats?.flex),
    createRankedQueueSummary('云顶之弈', stats?.tft),
  ];
});

const featureSummaries = computed(() => [
  {
    label: '账号读取',
    value: currentSummoner.value ? '可用' : '等待连接',
  },
  {
    label: '排位数据',
    value: leagueStore.rankedStatsResult?.ok ? '已同步' : '未同步',
  },
  {
    label: '对局阶段',
    value: phaseLabel.value,
  },
  {
    label: 'OP.GG 跳转',
    value: leagueStore.clientStatus.state === 'auth-ready' ? '监听中' : '待连接',
  },
]);

async function refresh() {
  isRefreshing.value = true;
  refreshError.value = '';

  try {
    await leagueStore.refreshConnection();
  } catch (error) {
    refreshError.value = error instanceof Error ? error.message : String(error);
  } finally {
    isRefreshing.value = false;
  }
}

onMounted(() => {
  void refresh();
});

function createRankedQueueSummary(label: string, stats?: RankedQueueStatsDto | null) {
  if (!stats) {
    return {
      label,
      rank: '未定级',
      record: '暂无排位数据',
      winRate: '-',
    };
  }

  return {
    label,
    rank: `${stats.tier} ${stats.division}`,
    record: `${stats.wins} 胜 ${stats.losses} 负 · ${stats.leaguePoints} LP`,
    winRate: `${stats.winRate}%`,
  };
}
</script>

<template>
  <section class="page-panel client-view">
    <header class="client-hero">
      <div>
        <p class="eyebrow">
          客户端
        </p>
        <h1>{{ connectionLabel }}</h1>
        <p class="client-hero__copy">
          {{ connectionHint }}
        </p>
      </div>

      <button
        class="settings-submit"
        type="button"
        :disabled="isRefreshing"
        @click="refresh"
      >
        {{ isRefreshing ? '刷新中...' : '刷新状态' }}
      </button>
    </header>

    <div class="client-overview">
      <article class="client-status-card">
        <div :class="['client-status-card__dot', connectionTone]" />
        <div>
          <span>连接状态</span>
          <strong>{{ connectionLabel }}</strong>
          <p>{{ dataSourceLabel }} · {{ lastUpdatedLabel }}</p>
        </div>
      </article>

      <article class="client-account-card">
        <img
          v-if="currentSummoner?.profileIconUrl"
          class="client-account-card__avatar"
          :src="currentSummoner.profileIconUrl"
          :alt="`${summonerName} 头像`"
        >
        <div
          v-else
          class="client-account-card__placeholder"
          aria-hidden="true"
        >
          LD
        </div>
        <div>
          <span>当前账号</span>
          <strong>{{ summonerName }}</strong>
          <p>{{ summonerRiotId }} · 等级 {{ summonerLevel }}</p>
        </div>
      </article>

      <article class="client-status-card">
        <div class="client-status-card__badge">
          {{ phaseLabel.slice(0, 2) }}
        </div>
        <div>
          <span>游戏阶段</span>
          <strong>{{ phaseLabel }}</strong>
          <p>选人阶段会自动联动 OP.GG 英雄详情。</p>
        </div>
      </article>
    </div>

    <section class="client-section">
      <header class="client-section__header">
        <h2>排位概览</h2>
        <span>仅展示当前账号可读取的队列</span>
      </header>

      <div class="client-rank-grid">
        <article
          v-for="queue in rankedQueues"
          :key="queue.label"
          class="client-rank-card"
        >
          <span>{{ queue.label }}</span>
          <strong>{{ queue.rank }}</strong>
          <p>{{ queue.record }}</p>
          <b>{{ queue.winRate }}</b>
        </article>
      </div>
    </section>

    <section class="client-section">
      <header class="client-section__header">
        <h2>功能状态</h2>
        <span>这些状态会跟随客户端刷新</span>
      </header>

      <div class="client-feature-grid">
        <article
          v-for="feature in featureSummaries"
          :key="feature.label"
          class="client-feature-card"
        >
          <span>{{ feature.label }}</span>
          <strong>{{ feature.value }}</strong>
        </article>
      </div>
    </section>

    <section class="client-quick-actions">
      <RouterLink
        class="client-action-link"
        to="/career"
      >
        查看生涯
      </RouterLink>
      <RouterLink
        class="client-action-link"
        to="/match"
      >
        查看战绩
      </RouterLink>
      <RouterLink
        class="client-action-link"
        to="/opgg"
      >
        打开 OP.GG
      </RouterLink>
    </section>

    <p
      v-if="refreshError"
      class="client-error"
    >
      刷新失败：{{ refreshError }}
    </p>
  </section>
</template>
