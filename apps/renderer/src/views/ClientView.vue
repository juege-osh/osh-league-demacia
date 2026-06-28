<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue';

import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const isRefreshing = shallowRef(false);
const refreshError = shallowRef('');
const lastRefreshedAt = shallowRef('');

const diagnostics = computed(() =>
  leagueStore.connectionDiagnosticsResult?.ok
    ? leagueStore.connectionDiagnosticsResult.data
    : null,
);

const lockfileInfo = computed(() =>
  diagnostics.value?.lockfileResult.ok ? diagnostics.value.lockfileResult.data : null,
);

const connectedProbe = computed(() => diagnostics.value?.authenticatedProbe ?? null);

const isConnected = computed(() => leagueStore.clientStatus.state === 'auth-ready');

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

const connectionDescription = computed(() =>
  isConnected.value
    ? '已连接英雄联盟客户端，可以正常读取账号、战绩和对局数据。'
    : '请先启动并登录英雄联盟客户端，应用会在刷新后重新检测连接状态。',
);

const connectionStateClass = computed(() => ({
  'is-online': isConnected.value,
  'is-warning': leagueStore.clientStatus.state === 'mock',
  'is-offline': !isConnected.value && leagueStore.clientStatus.state !== 'mock',
}));

const currentSummoner = computed(() =>
  leagueStore.currentSummonerResult?.ok ? leagueStore.currentSummonerResult.data : null,
);

const summonerName = computed(() => {
  if (!currentSummoner.value) {
    return '未读取到账号';
  }

  if (currentSummoner.value.gameName && currentSummoner.value.tagLine) {
    return `${currentSummoner.value.gameName}#${currentSummoner.value.tagLine}`;
  }

  return currentSummoner.value.displayName;
});

const summonerLevel = computed(() =>
  currentSummoner.value ? String(currentSummoner.value.summonerLevel) : '-',
);

const gameflowPhase = computed(() =>
  leagueStore.gameflowResult?.ok ? leagueStore.gameflowResult.data.phase : '',
);

const gameflowLabel = computed(() => {
  const labels: Record<string, string> = {
    None: '空闲',
    Lobby: '房间中',
    Matchmaking: '匹配中',
    ReadyCheck: '等待接受对局',
    ChampSelect: '选人阶段',
    GameStart: '游戏启动中',
    InProgress: '游戏中',
    WaitingForStats: '等待结算',
    PreEndOfGame: '结算前',
    EndOfGame: '结算页',
  };

  return labels[gameflowPhase.value] ?? gameflowPhase.value ?? '未知';
});

const clientDetails = computed(() => [
  {
    label: '连接端口',
    value: String(lockfileInfo.value?.port ?? connectedProbe.value?.port ?? '-'),
  },
  {
    label: '进程 PID',
    value: String(lockfileInfo.value?.processId ?? connectedProbe.value?.owningProcess ?? '-'),
  },
]);

const lastRefreshText = computed(() =>
  lastRefreshedAt.value ? `上次刷新：${lastRefreshedAt.value}` : '',
);

async function refresh() {
  isRefreshing.value = true;
  refreshError.value = '';

  try {
    await leagueStore.refreshConnection();
    lastRefreshedAt.value = new Date().toLocaleTimeString('zh-CN', {
      hour12: false,
    });
  } catch (error) {
    refreshError.value = error instanceof Error ? error.message : String(error);
  } finally {
    isRefreshing.value = false;
  }
}

onMounted(() => {
  void refresh();
});
</script>

<template>
  <section class="page-panel client-view">
    <header class="client-hero">
      <div>
        <p class="eyebrow">
          客户端
        </p>
        <h1>{{ connectionLabel }}</h1>
        <p>{{ connectionDescription }}</p>
        <p
          v-if="lastRefreshText"
          class="client-refresh-note"
        >
          {{ lastRefreshText }}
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

    <p
      v-if="refreshError"
      class="client-error"
    >
      刷新失败：{{ refreshError }}
    </p>

    <section
      class="client-status-panel"
      :class="connectionStateClass"
    >
      <div class="client-status-line">
        <span
          class="client-status-dot"
          aria-hidden="true"
        />
        <div>
          <strong>{{ connectionLabel }}</strong>
          <p>{{ isConnected ? '连接正常，可以继续使用其他功能。' : '未连接时部分功能无法读取真实数据。' }}</p>
        </div>
      </div>

      <dl class="client-facts">
        <div>
          <dt>当前账号</dt>
          <dd>{{ summonerName }}</dd>
        </div>
        <div>
          <dt>召唤师等级</dt>
          <dd>{{ summonerLevel }}</dd>
        </div>
        <div>
          <dt>游戏阶段</dt>
          <dd>{{ gameflowLabel }}</dd>
        </div>
      </dl>
    </section>

    <section class="client-detail-strip">
      <div
        v-for="detail in clientDetails"
        :key="detail.label"
      >
        <span>{{ detail.label }}</span>
        <strong>{{ detail.value }}</strong>
      </div>
    </section>
  </section>
</template>
