<template>
  <section class="dashboard-view">
    <header class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">
          League Demacia
        </p>
        <h1>把你的对局准备、查询与自动化操作集中在一个清晰的桌面面板里。</h1>
        <p class="hero-text">
          当前总览页会展示桌面桥接返回的实时状态，方便你快速确认客户端、自动接受和召唤师信息。
        </p>
      </div>
      <div class="hero-metrics">
        <StatusCard
          title="客户端状态"
          :state="leagueStore.clientStatus.state"
          :message="leagueStore.clientStatus.message"
          tone="accent"
        />
        <StatusCard
          title="桥接状态"
          :state="appStore.environment || 'development'"
          :message="`前端已连接到 ${appStore.name || 'League Demacia'} ${appStore.version || ''}`"
        />
      </div>
    </header>

    <div class="dashboard-grid">
      <QuickPanel
        title="战绩中心"
        description="查看当前账号最近战绩，并支持查询其他召唤师。"
        route="/match"
      />
      <QuickPanel
        title="工具入口"
        description="后续扩展的实用功能和辅助工具都会放在这里。"
        route="/tools"
      />
      <StatusCard
        title="自动接受"
        :state="settingsStore.autoAcceptEnabled ? '已开启' : '已关闭'"
        :message="leagueStore.automationStatus.lastAction || '当前还没有自动接受动作记录。'"
      />
      <StatusCard
        title="当前召唤师"
        :state="summonerName"
        :message="gameflowMessage"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import StatusCard from '@/components/cards/StatusCard.vue';
import QuickPanel from '@/components/cards/QuickPanel.vue';
import { useAppStore } from '@/stores/app';
import { useLeagueStore } from '@/stores/league';
import { useSettingsStore } from '@/stores/settings';

const appStore = useAppStore();
const settingsStore = useSettingsStore();
const leagueStore = useLeagueStore();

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

onMounted(async () => {
  await Promise.all([
    appStore.hydrate(),
    settingsStore.hydrate(),
    leagueStore.hydrate(),
  ]);
});
</script>
