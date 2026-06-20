<template>
  <section class="page-panel client-view">
    <header class="client-hero">
      <div>
        <p class="eyebrow">
          League Client
        </p>
        <h1>{{ connectionTitle }}</h1>
        <p>{{ connectionSubtitle }}</p>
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
        {{ isRefreshing ? 'Refreshing...' : 'Refresh connection' }}
      </button>
    </header>

    <p
      v-if="refreshError"
      class="client-error"
    >
      {{ refreshError }}
    </p>

    <section class="client-summary">
      <article class="debug-card client-success-card">
        <h2>Client connection</h2>
        <div class="client-status-line">
          <span :class="['client-status-dot', isConnected ? 'is-online' : 'is-offline']" />
          <strong>{{ isConnected ? 'Client connected' : 'Client disconnected' }}</strong>
        </div>
        <dl class="client-facts">
          <div>
            <dt>PID</dt>
            <dd>{{ lockfileInfo?.processId ?? connectedProbe?.owningProcess ?? '-' }}</dd>
          </div>
          <div>
            <dt>app-port</dt>
            <dd>{{ lockfileInfo?.port ?? connectedProbe?.port ?? '-' }}</dd>
          </div>
          <div>
            <dt>token source</dt>
            <dd>{{ tokenSource }}</dd>
          </div>
          <div>
            <dt>source path</dt>
            <dd>{{ lockfileInfo?.path ?? lockfileError }}</dd>
          </div>
        </dl>
      </article>

      <article class="debug-card">
        <h2>Current summoner</h2>
        <dl class="client-facts">
          <div>
            <dt>Name</dt>
            <dd>{{ summonerName }}</dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{{ summonerLevel }}</dd>
          </div>
          <div>
            <dt>Gameflow</dt>
            <dd>{{ gameflowPhase }}</dd>
          </div>
        </dl>
      </article>
    </section>

    <section class="debug-card">
      <h2>Authenticated probe</h2>
      <pre>{{ authenticatedProbeJson }}</pre>
    </section>

    <section class="debug-card">
      <h2>LCU port probes</h2>
      <ul
        v-if="probedPorts.length > 0"
        class="client-probe-list"
      >
        <li
          v-for="probe in probedPorts"
          :key="`${probe.owningProcess ?? 'unknown'}-${probe.port}`"
          class="client-probe-item"
        >
          <span>{{ probe.port }}</span>
          <strong>{{ probe.status }}</strong>
          <small>PID {{ probe.owningProcess ?? '-' }}</small>
          <p>{{ probe.message }}</p>
        </li>
      </ul>
      <p v-else>
        No local LeagueClient listening port was found.
      </p>
    </section>

    <section class="debug-card">
      <h2>Raw diagnostics</h2>
      <pre>{{ diagnosticsJson }}</pre>
    </section>

    <section class="debug-card">
      <h2>Bridge results</h2>
      <pre>{{ bridgeResultsJson }}</pre>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { getOptionalBridge } from '@/lib/bridge';
import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const isRefreshing = ref(false);
const refreshError = ref('');
const lastRefreshedAt = ref('');

const diagnostics = computed(() =>
  leagueStore.connectionDiagnosticsResult?.ok
    ? leagueStore.connectionDiagnosticsResult.data
    : null,
);

const lockfileInfo = computed(() =>
  diagnostics.value?.lockfileResult.ok ? diagnostics.value.lockfileResult.data : null,
);

const lockfileError = computed(() => {
  if (!leagueStore.connectionDiagnosticsResult) {
    return '-';
  }

  if (!leagueStore.connectionDiagnosticsResult.ok) {
    return leagueStore.connectionDiagnosticsResult.error.message;
  }

  const lockfileResult = leagueStore.connectionDiagnosticsResult.data.lockfileResult;
  return lockfileResult.ok ? '-' : lockfileResult.error.message;
});

const probedPorts = computed(() => diagnostics.value?.probedPorts ?? []);

const connectedProbe = computed(() =>
  probedPorts.value.find((probe) => probe.port === lockfileInfo.value?.port) ??
  probedPorts.value.find((probe) => probe.status === 'unauthorized' || probe.status === 'reachable'),
);

const isConnected = computed(() => leagueStore.clientStatus.state === 'auth-ready');

const connectionTitle = computed(() =>
  isConnected.value ? 'Client connected' : 'Waiting for client',
);

const connectionSubtitle = computed(() =>
  isConnected.value
    ? 'League Client LCU is available. Summoner, gameflow, and match data can be requested.'
    : leagueStore.clientStatus.message,
);

const tokenSource = computed(() => {
  if (lockfileInfo.value?.source === 'league-client-ux-log') {
    return 'LeagueClientUx.log';
  }

  if (lockfileInfo.value?.source === 'process-command-line') {
    return 'LeagueClientUx process';
  }

  if (lockfileInfo.value?.source === 'lockfile') {
    return 'lockfile';
  }

  return '-';
});

const summonerName = computed(() => {
  if (leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data) {
    return leagueStore.currentSummonerResult.data.displayName;
  }

  return 'Unavailable';
});

const summonerLevel = computed(() => {
  if (leagueStore.currentSummonerResult?.ok && leagueStore.currentSummonerResult.data) {
    return String(leagueStore.currentSummonerResult.data.summonerLevel);
  }

  return '-';
});

const gameflowPhase = computed(() =>
  leagueStore.gameflowResult?.ok ? leagueStore.gameflowResult.data.phase : 'Unknown',
);

const authenticatedProbeJson = computed(() =>
  JSON.stringify(diagnostics.value?.authenticatedProbe ?? null, null, 2),
);

const diagnosticsJson = computed(() =>
  JSON.stringify(leagueStore.connectionDiagnosticsResult, null, 2),
);

const bridgeInfo = computed(() => {
  const bridge = getOptionalBridge();

  return {
    bridgeAvailable: Boolean(bridge),
    bridgeVersion: bridge?.bridgeVersion ?? null,
    availableBridgeMethods: bridge ? Object.keys(bridge) : [],
  };
});

const bridgeResultsJson = computed(() =>
  JSON.stringify(
    {
      clientStatus: leagueStore.clientStatus,
      currentSummonerResult: leagueStore.currentSummonerResult,
      gameflowResult: leagueStore.gameflowResult,
      ...bridgeInfo.value,
    },
    null,
    2,
  ),
);

const lastRefreshText = computed(() =>
  lastRefreshedAt.value ? `Last refresh: ${lastRefreshedAt.value}` : '',
);

async function refresh() {
  isRefreshing.value = true;
  refreshError.value = '';

  try {
    await leagueStore.refreshConnection();
    lastRefreshedAt.value = new Date().toLocaleTimeString();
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
