<template>
  <section class="dashboard-view">
    <header class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">League Demacia</p>
        <h1>Command your match-day workflow from one calm, focused surface.</h1>
        <p class="hero-text">
          This shell prepares the renderer for live league data, assistant tools, and
          desktop-native controls without exposing unfinished bridge wiring yet.
        </p>
      </div>
      <div class="hero-metrics">
        <StatusCard
          label="Client State"
          value="Shell Online"
          description="Vue renderer booted successfully and is ready for store integration."
          tone="accent"
        />
        <StatusCard
          label="Bridge"
          value="Pending"
          description="Desktop bridge and app stores land next, keeping this task UI-only."
        />
      </div>
    </header>

    <div class="dashboard-grid">
      <QuickPanel
        title="Next Modules"
        description="Reserved routes are already framed for the next implementation pass."
        :items="nextModules"
      />
      <QuickPanel
        title="Operator Notes"
        description="The shell emphasizes quick scanning, steady contrast, and low-noise hierarchy."
        :items="operatorNotes"
      />
      <StatusCard
        label="Navigation"
        value="5 Routes Ready"
        description="Dashboard, Match, Tools, Settings, and Debug are available via the side rail."
      />
      <StatusCard
        label="Visual Language"
        value="Established"
        description="Shared tokens, panels, cards, and responsive layout primitives are now in place."
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import QuickPanel from '@/components/cards/QuickPanel.vue';
import StatusCard from '@/components/cards/StatusCard.vue';

const nextModules = [
  'Live match assistant workspace',
  'Tooling cockpit for future automations',
  'Settings center with desktop preferences',
];

const operatorNotes = [
  'Hash routing keeps Electron navigation simple.',
  'Cards and panels share a consistent chrome layer.',
  'Placeholder pages stay informative without implying unfinished functionality.',
];
</script>
