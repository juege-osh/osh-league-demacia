<template>
  <section class="tools-view page-panel">
    <header class="tools-view__header">
      <p class="eyebrow">
        Tools
      </p>
      <h1>其他功能</h1>
    </header>

    <section class="tool-section">
      <h2>英雄选择</h2>

      <div class="tool-stack">
        <article
          v-for="item in champSelectItems"
          :key="item.id"
          class="tool-card"
        >
          <button
            class="tool-card__summary"
            type="button"
            :aria-expanded="expandedId === item.id"
            @click="toggleExpanded(item.id)"
          >
            <span :class="['tool-card__icon', `tool-card__icon--${item.icon}`]" />
            <span class="tool-card__copy">
              <strong>{{ item.title }}</strong>
              <span>{{ item.description }}</span>
            </span>
            <span class="tool-card__state">{{ item.enabled ? '已启用' : '未启用' }}</span>
            <span
              class="tool-card__chevron"
              aria-hidden="true"
            />
          </button>

          <div
            v-if="expandedId === item.id"
            class="tool-card__body"
          >
            <template v-if="item.id === 'ready-check'">
              <label class="tool-row">
                <span>在对局找到后接受对局前延迟的秒数：</span>
                <input
                  :value="automation.autoAcceptReadyCheckDelaySeconds"
                  min="0"
                  max="30"
                  type="number"
                  @change="updateDelay"
                >
              </label>
            </template>

            <div class="tool-card__footer">
              <span>{{ item.enabled ? '开' : '关' }}</span>
              <button
                :class="['toggle-switch', { 'is-on': item.enabled }]"
                type="button"
                :aria-pressed="item.enabled"
                @click="item.toggle"
              >
                <span />
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { useSettingsStore } from '@/stores/settings';

type ChampSelectItemId = 'ready-check';
type ChampSelectIcon = 'check';

interface ChampSelectItem {
  description: string;
  enabled: boolean;
  icon: ChampSelectIcon;
  id: ChampSelectItemId;
  title: string;
  toggle: () => Promise<void>;
}

const settingsStore = useSettingsStore();
const expandedId = ref<ChampSelectItemId>('ready-check');

const automation = computed(() => settingsStore.automationStatus);

const champSelectItems = computed<ChampSelectItem[]>(() => [
  {
    description: '在你设置的秒数之后自动接受匹配',
    enabled: settingsStore.autoAcceptEnabled,
    icon: 'check',
    id: 'ready-check',
    title: '自动接受对局',
    toggle: () => settingsStore.setAutoAcceptEnabled(!settingsStore.autoAcceptEnabled),
  },
]);

function toggleExpanded(id: ChampSelectItemId) {
  expandedId.value = expandedId.value === id ? 'ready-check' : id;
}

async function updateDelay(event: Event) {
  const target = event.target as HTMLInputElement;
  await settingsStore.updateChampionSelectAutomation({
    autoAcceptReadyCheckDelaySeconds: Number(target.value),
  });
}

onMounted(() => {
  void settingsStore.hydrate();
});
</script>
