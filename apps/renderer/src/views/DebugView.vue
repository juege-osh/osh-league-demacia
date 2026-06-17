<template>
  <section class="page-panel debug-view">
    <div>
      <p class="eyebrow">
        Debug
      </p>
      <h1>Bridge diagnostics</h1>
      <p>
        This page surfaces the current app, settings, and league payloads so we can
        inspect renderer-to-main wiring without cracking open devtools immediately.
      </p>
    </div>

    <div class="debug-grid">
      <article class="debug-card">
        <h2>App Info</h2>
        <pre>{{ appJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>Settings</h2>
        <pre>{{ settingsJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>League Snapshot</h2>
        <pre>{{ snapshotJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>Ready Check</h2>
        <pre>{{ readyCheckJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>Automation Status</h2>
        <pre>{{ automationJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>Current Match History</h2>
        <pre>{{ matchHistoryJson }}</pre>
      </article>
      <article class="debug-card">
        <h2>Searched Match History</h2>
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
