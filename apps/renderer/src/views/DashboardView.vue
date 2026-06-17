<template>
  <section class="dashboard-view">
    <header class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">
          League Demacia
        </p>
        <h1>Command your match-day workflow from one calm, focused surface.</h1>
        <p class="hero-text">
          This dashboard now reflects live bridge-backed placeholder data from the
          desktop shell while keeping the assistant experience calm and legible.
        </p>
      </div>
      <div class="hero-metrics">
        <StatusCard
          title="Client State"
          :state="leagueStore.clientStatus.state"
          :message="leagueStore.clientStatus.message"
          tone="accent"
        />
        <StatusCard
          title="Bridge"
          :state="appStore.environment || 'development'"
          :message="`Renderer is connected to ${appStore.name || 'League Demacia'} ${appStore.version || ''}`"
        />
      </div>
    </header>

    <div class="dashboard-grid">
      <QuickPanel
        title="Match"
        description="Live match assistant workflows route through this shell next."
        route="/match"
      />
      <QuickPanel
        title="Tools"
        description="Future utilities and helper flows sit behind the tools route."
        route="/tools"
      />
      <StatusCard
        title="Settings"
        :state="settingsStore.settings.preferredRegion"
        :message="`Auto launch: ${settingsStore.settings.autoLaunchEnabled ? 'On' : 'Off'} · Compact mode: ${settingsStore.settings.compactMode ? 'On' : 'Off'}`"
      />
      <StatusCard
        title="Snapshot"
        :state="leagueStore.snapshot.lastUpdatedAt ? 'Updated' : 'Pending'"
        :message="leagueStore.snapshot.lastUpdatedAt || 'Awaiting first dashboard snapshot.'"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';

import StatusCard from '@/components/cards/StatusCard.vue';
import QuickPanel from '@/components/cards/QuickPanel.vue';
import { useAppStore } from '@/stores/app';
import { useLeagueStore } from '@/stores/league';
import { useSettingsStore } from '@/stores/settings';

const appStore = useAppStore();
const settingsStore = useSettingsStore();
const leagueStore = useLeagueStore();

onMounted(async () => {
  await Promise.all([
    appStore.hydrate(),
    settingsStore.hydrate(),
    leagueStore.hydrate(),
  ]);
});
</script>
