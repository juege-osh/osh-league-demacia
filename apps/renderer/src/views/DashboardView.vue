<template>
  <section class="dashboard-view">
    <header class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">
          League Demacia
        </p>
        <h1>把客户端状态、账号信息与战绩入口集中在一个桌面面板里。</h1>
        <p class="hero-text">
          当前总览展示 League Client 连接、召唤师信息、游戏流程和自动接受状态。
        </p>
      </div>
      <div class="hero-metrics">
        <StatusCard
          title="客户端状态"
          :state="clientStateText"
          :message="leagueStore.clientStatus.message"
          tone="accent"
        />
        <StatusCard
          title="当前召唤师"
          :state="summonerName"
          :message="gameflowMessage"
        />
      </div>
    </header>

    <div class="dashboard-grid">
      <QuickPanel
        title="客户端"
        :description="clientDescription"
        route="/client"
      />
      <QuickPanel
        title="生涯中心"
        description="查看当前账号段位信息、近期对局和基础战绩汇总。"
        route="/career"
      />
      <StatusCard
        title="自动接受"
        :state="settingsStore.autoAcceptEnabled ? '已开启' : '已关闭'"
        :message="leagueStore.automationStatus.lastAction || '当前还没有自动接受动作记录。'"
      />
      <StatusCard
        title="LCU 端口"
        :state="lcuPort"
        :message="tokenSource"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import QuickPanel from '@/components/cards/QuickPanel.vue';
import StatusCard from '@/components/cards/StatusCard.vue';
import { useAppStore } from '@/stores/app';
import { useLeagueStore } from '@/stores/league';
import { useSettingsStore } from '@/stores/settings';

const appStore = useAppStore();
const settingsStore = useSettingsStore();
const leagueStore = useLeagueStore();

const diagnostics = computed(() =>
  leagueStore.connectionDiagnosticsResult?.ok
    ? leagueStore.connectionDiagnosticsResult.data
    : null,
);

const lockfileInfo = computed(() =>
  diagnostics.value?.lockfileResult.ok ? diagnostics.value.lockfileResult.data : null,
);

const clientStateText = computed(() =>
  leagueStore.clientStatus.state === 'auth-ready' ? '已连接' : leagueStore.clientStatus.state,
);

const summonerName = computed(() => {
  if (leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data) {
    return leagueStore.currentSummonerResult.data.displayName;
  }

  return '不可用';
});

const gameflowMessage = computed(() => {
  const phase = leagueStore.gameflowResult?.ok
    ? leagueStore.gameflowResult.data.phase
    : '未知';
  return `当前流程：${phase}`;
});

const lcuPort = computed(() =>
  lockfileInfo.value ? String(lockfileInfo.value.port) : '-',
);

const tokenSource = computed(() => {
  const path = lockfileInfo.value?.path ?? '';
  if (path.endsWith('.log')) {
    return '认证信息来自 LeagueClientUx.log';
  }

  if (path.endsWith('lockfile')) {
    return '认证信息来自 lockfile';
  }

  return '暂未识别认证来源';
});

const clientDescription = computed(() =>
  lockfileInfo.value
    ? `PID、端口与认证来源已识别，当前 LCU 端口：${lockfileInfo.value.port}。`
    : '查看客户端连接诊断、LCU 端口和认证来源。',
);

onMounted(async () => {
  await Promise.all([
    appStore.hydrate(),
    settingsStore.hydrate(),
    leagueStore.hydrate(),
  ]);
});
</script>
