<template>
  <section class="page-panel settings-view">
    <div>
      <p class="eyebrow">
        Settings
      </p>
      <h1>Desktop preferences</h1>
      <p>
        These placeholder settings already round-trip through the desktop bridge, so
        later persistence upgrades can slot in without changing the page contract.
      </p>
    </div>

    <form
      class="settings-form"
      @submit.prevent="save"
    >
      <label class="settings-field settings-field--toggle">
        <span>Auto launch</span>
        <input
          v-model="draft.autoLaunchEnabled"
          type="checkbox"
        >
      </label>

      <label class="settings-field settings-field--toggle">
        <span>Compact mode</span>
        <input
          v-model="draft.compactMode"
          type="checkbox"
        >
      </label>

      <label class="settings-field settings-field--toggle">
        <span>Auto Accept Ready Check</span>
        <input
          :checked="settingsStore.autoAcceptEnabled"
          type="checkbox"
          @change="toggleAutoAccept"
        >
      </label>

      <label class="settings-field">
        <span>Preferred region</span>
        <select v-model="draft.preferredRegion">
          <option value="GLOBAL">GLOBAL</option>
          <option value="CN">CN</option>
          <option value="KR">KR</option>
          <option value="EUW">EUW</option>
        </select>
      </label>

      <button
        class="settings-submit"
        type="submit"
      >
        Save settings
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
import type { AppSettings } from '@league-demacia/shared';
import { onMounted, reactive } from 'vue';

import { useSettingsStore } from '@/stores/settings';

const settingsStore = useSettingsStore();

const draft = reactive<AppSettings>({
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
});

function syncDraft(settings: AppSettings) {
  draft.autoLaunchEnabled = settings.autoLaunchEnabled;
  draft.preferredRegion = settings.preferredRegion;
  draft.compactMode = settings.compactMode;
}

async function save() {
  await settingsStore.save({
    autoLaunchEnabled: draft.autoLaunchEnabled,
    preferredRegion: draft.preferredRegion,
    compactMode: draft.compactMode,
  });

  syncDraft(settingsStore.settings);
}

async function toggleAutoAccept(event: Event) {
  const target = event.target as HTMLInputElement;
  await settingsStore.setAutoAcceptEnabled(target.checked);
}

onMounted(async () => {
  await settingsStore.hydrate();
  syncDraft(settingsStore.settings);
});
</script>
