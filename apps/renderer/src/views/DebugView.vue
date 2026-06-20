<template>
  <section class="page-panel debug-view">
    <div>
      <p class="eyebrow">
        调试
      </p>
      <h1>桥接诊断</h1>
      <p>
        这里展示应用、设置、League 连接和战绩请求结果，方便快速定位客户端连接问题。
      </p>
    </div>

    <div class="debug-grid">
      <article class="debug-card">
        <h2>应用信息</h2>
        <pre>{{ appJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>设置</h2>
        <pre>{{ settingsJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>League 快照</h2>
        <pre>{{ snapshotJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>连接诊断</h2>
        <pre>{{ connectionDiagnosticsJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>接受对局状态</h2>
        <pre>{{ readyCheckJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>自动化状态</h2>
        <pre>{{ automationJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>当前用户战绩结果</h2>
        <pre>{{ matchHistoryJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>其他用户查询结果</h2>
        <pre>{{ searchedMatchHistoryJson }}</pre>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import { useAppStore } from '@/stores/app';
import { useLeagueStore } from '@/stores/league';
import { useSettingsStore } from '@/stores/settings';

const appStore = useAppStore();
const settingsStore = useSettingsStore();
const leagueStore = useLeagueStore();

const appJson = computed(() =>
  JSON.stringify(
    {
      name: appStore.name,
      version: appStore.version,
      environment: appStore.environment,
    },
    null,
    2,
  ),
);

const settingsJson = computed(() =>
  JSON.stringify(settingsStore.settings, null, 2),
);

const snapshotJson = computed(() =>
  JSON.stringify(leagueStore.snapshot, null, 2),
);

const connectionDiagnosticsJson = computed(() =>
  JSON.stringify(leagueStore.connectionDiagnosticsResult, null, 2),
);

const readyCheckJson = computed(() =>
  JSON.stringify(leagueStore.readyCheckResult, null, 2),
);

const automationJson = computed(() =>
  JSON.stringify(leagueStore.automationStatus, null, 2),
);

const matchHistoryJson = computed(() =>
  JSON.stringify(leagueStore.matchHistoryResult, null, 2),
);

const searchedMatchHistoryJson = computed(() =>
  JSON.stringify(
    {
      searchedSummoner: leagueStore.searchedSummoner,
      searchedMatchHistoryResult: leagueStore.searchedMatchHistoryResult,
    },
    null,
    2,
  ),
);

onMounted(async () => {
  await Promise.all([
    appStore.hydrate(),
    settingsStore.hydrate(),
    leagueStore.hydrate(),
  ]);
});
</script>
