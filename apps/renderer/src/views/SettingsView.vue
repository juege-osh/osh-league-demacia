<template>
  <section class="page-panel settings-view">
    <div>
      <p class="eyebrow">
        设置
      </p>
      <h1>桌面偏好设置</h1>
      <p>
        这些设置已经通过桌面桥接打通，后续即使升级为真实持久化配置，也不需要改页面交互。
      </p>
    </div>

    <form
      class="settings-form"
      @submit.prevent="save"
    >
      <label class="settings-field settings-field--toggle">
        <span>自动启动</span>
        <input
          v-model="draft.autoLaunchEnabled"
          type="checkbox"
        >
      </label>

      <label class="settings-field settings-field--toggle">
        <span>紧凑模式</span>
        <input
          v-model="draft.compactMode"
          type="checkbox"
        >
      </label>

      <label class="settings-field settings-field--toggle">
        <span>自动接受对局</span>
        <input
          :checked="settingsStore.autoAcceptEnabled"
          type="checkbox"
          @change="toggleAutoAccept"
        >
      </label>

      <label class="settings-field">
        <span>偏好大区</span>
        <select v-model="draft.preferredRegion">
          <option value="GLOBAL">全局</option>
          <option value="CN">中国大陆区</option>
          <option value="KR">韩服</option>
          <option value="EUW">欧服西</option>
        </select>
      </label>

      <button
        class="settings-submit"
        type="submit"
      >
        保存设置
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
