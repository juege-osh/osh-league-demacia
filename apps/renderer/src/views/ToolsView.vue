<script setup lang="ts">
import ChampionSelectAutomationPanel from '@/features/champion-select-automation/components/ChampionSelectAutomationPanel.vue';
import GameClientToolsPanel from '@/features/game-client-tools/components/GameClientToolsPanel.vue';
import ProfileCustomizationPanel from '@/features/profile-customization/components/ProfileCustomizationPanel.vue';
</script>

<template>
  <section class="tools-view page-panel">
    <header class="tools-view__header">
      <p class="eyebrow">其他功能</p>
      <h1>工具中心</h1>
    </header>
    <section class="tools-view__section">
      <h2>选人自动化</h2>
      <ChampionSelectAutomationPanel />
    </section>
    <GameClientToolsPanel />
    <ProfileCustomizationPanel />
  </section>
</template>

<style scoped>
.tools-view {
  display: grid;
  gap: 30px;
}

.tools-view__section {
  display: grid;
  gap: 12px;
}

.tools-view__section h2 {
  margin: 0;
  font-size: 1.25rem;
}
</style>
