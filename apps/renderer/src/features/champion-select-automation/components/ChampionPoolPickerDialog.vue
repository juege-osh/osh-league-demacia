<script setup lang="ts">
import type { LeagueChampionOptionDto } from '@league-demacia/shared';
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue';

import { useVirtualChampionGrid } from '../composables/useVirtualChampionGrid';

interface Props {
  champions: LeagueChampionOptionDto[];
  maxSelections?: number;
  modelValue: number[];
  title: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  'update:modelValue': [championIds: number[]];
}>();

const searchInput = useTemplateRef<HTMLInputElement>('searchInput');
const selectedChampionIds = ref([...props.modelValue]);
const searchQuery = shallowRef('');
const selectedChampions = computed(() => {
  const championById = new Map(
    props.champions.map((champion) => [champion.championId, champion]),
  );

  return selectedChampionIds.value
    .map((championId) => championById.get(championId))
    .filter((champion): champion is LeagueChampionOptionDto =>
      Boolean(champion),
    );
});
const visibleChampions = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('zh-CN');
  if (!query) {
    return props.champions;
  }

  return props.champions.filter((champion) =>
    `${champion.name} ${champion.championId}`
      .toLocaleLowerCase('zh-CN')
      .includes(query),
  );
});
const {
  catalogGrid,
  handleScroll,
  itemsStyle,
  spacerStyle,
  visibleChampions: virtualChampions,
} = useVirtualChampionGrid(visibleChampions);

function toggleChampion(championId: number) {
  if (selectedChampionIds.value.includes(championId)) {
    selectedChampionIds.value = selectedChampionIds.value.filter(
      (selectedId) => selectedId !== championId,
    );
    return;
  }

  if ((props.maxSelections ?? Number.POSITIVE_INFINITY) === 1) {
    selectedChampionIds.value = [championId];
    return;
  }

  selectedChampionIds.value = [...selectedChampionIds.value, championId];
}

function removeChampion(championId: number) {
  selectedChampionIds.value = selectedChampionIds.value.filter(
    (selectedId) => selectedId !== championId,
  );
}

function focusSearch() {
  searchInput.value?.focus();
}

function confirm() {
  emit('update:modelValue', selectedChampionIds.value);
  emit('close');
}

onMounted(focusSearch);
</script>

<template>
  <Teleport to="body">
    <div
      class="champion-picker__scrim"
      role="presentation"
      @click.self="emit('close')"
    >
      <section
        aria-modal="true"
        class="champion-picker"
        role="dialog"
        :aria-label="`${props.title}英雄选择`"
        @keydown.esc="emit('close')"
      >
        <header class="champion-picker__header">
          <div>
            <p class="champion-picker__eyebrow">
              候选优先级
            </p>
            <h2>{{ props.title }}</h2>
            <p>按顺序尝试第一个可用英雄。</p>
          </div>
          <button
            aria-label="关闭选择器"
            class="champion-picker__close"
            type="button"
            @click="emit('close')"
          >
            x
          </button>
        </header>

        <div class="champion-picker__content">
          <section class="champion-picker__selected">
            <h3>已选英雄</h3>
            <p v-if="selectedChampions.length === 0">
              点击右侧头像添加候选英雄。
            </p>
            <ol v-else>
              <li
                v-for="(champion, index) in selectedChampions"
                :key="champion.championId"
              >
                <span class="champion-picker__priority">{{ index + 1 }}</span>
                <img
                  :alt="champion.name"
                  :src="champion.iconUrl"
                >
                <span>{{ champion.name }}</span>
                <button
                  :aria-label="`移除${champion.name}`"
                  type="button"
                  @click="removeChampion(champion.championId)"
                >
                  x
                </button>
              </li>
            </ol>
          </section>

          <section class="champion-picker__catalog">
            <label class="champion-picker__search">
              <span>搜索英雄</span>
              <input
                ref="searchInput"
                v-model="searchQuery"
                placeholder="输入英雄名称或 ID"
                type="search"
              >
            </label>
            <div
              ref="catalogGrid"
              class="champion-picker__grid"
              @scroll="handleScroll"
            >
              <div
                class="champion-picker__grid-spacer"
                :style="spacerStyle"
              >
                <div
                  class="champion-picker__grid-items"
                  :style="itemsStyle"
                >
                  <button
                    v-for="champion in virtualChampions"
                    :key="champion.championId"
                    :aria-label="`${selectedChampionIds.includes(champion.championId) ? '取消选择' : '选择'}${champion.name}`"
                    :class="{
                      'is-selected': selectedChampionIds.includes(
                        champion.championId,
                      ),
                    }"
                    :title="champion.name"
                    type="button"
                    @click="toggleChampion(champion.championId)"
                  >
                    <img
                      :alt="champion.name"
                      decoding="async"
                      loading="lazy"
                      :src="champion.iconUrl"
                    >
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer class="champion-picker__footer">
          <button
            class="champion-picker__confirm"
            type="button"
            @click="confirm"
          >
            完成
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.champion-picker__scrim {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.58);
}

.champion-picker {
  display: grid;
  width: min(860px, 100%);
  max-height: min(720px, calc(100vh - 48px));
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: #101a2a;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.42);
}

.champion-picker__header,
.champion-picker__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border);
}

.champion-picker__header h2,
.champion-picker__header p,
.champion-picker__selected h3,
.champion-picker__selected p {
  margin: 0;
}

.champion-picker__header h2 {
  font-size: 1.3rem;
}

.champion-picker__header p,
.champion-picker__selected p {
  color: var(--text-secondary);
  font-size: 0.86rem;
}

.champion-picker__eyebrow {
  margin-bottom: 4px !important;
  color: #37dff0 !important;
  font-weight: 700;
}

.champion-picker__close,
.champion-picker__selected li button {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
}

.champion-picker__close {
  min-width: 40px;
  min-height: 40px;
  font-size: 1.3rem;
}

.champion-picker__content {
  display: grid;
  min-height: 0;
  grid-template-columns: minmax(230px, 0.8fr) minmax(0, 1.2fr);
}

.champion-picker__selected,
.champion-picker__catalog {
  min-height: 0;
  padding: 20px;
}

.champion-picker__selected {
  overflow: auto;
  border-right: 1px solid var(--border);
}

.champion-picker__selected,
.champion-picker__grid {
  scrollbar-color: rgba(55, 223, 240, 0.68) rgba(255, 255, 255, 0.045);
  scrollbar-width: thin;
}

.champion-picker__selected::-webkit-scrollbar,
.champion-picker__grid::-webkit-scrollbar {
  width: 10px;
}

.champion-picker__selected::-webkit-scrollbar-track,
.champion-picker__grid::-webkit-scrollbar-track {
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.045);
}

.champion-picker__selected::-webkit-scrollbar-thumb,
.champion-picker__grid::-webkit-scrollbar-thumb {
  border: 2px solid rgba(12, 24, 40, 0.92);
  border-radius: 999px;
  background: rgba(55, 223, 240, 0.62);
}

.champion-picker__selected::-webkit-scrollbar-thumb:hover,
.champion-picker__grid::-webkit-scrollbar-thumb:hover {
  background: rgba(55, 223, 240, 0.9);
}

.champion-picker__selected ol {
  display: grid;
  gap: 8px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.champion-picker__selected li {
  display: grid;
  grid-template-columns: 24px 34px minmax(0, 1fr) 28px;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.035);
}

.champion-picker__selected img {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
}

.champion-picker__priority {
  color: #37dff0;
  font-size: 0.84rem;
  font-weight: 700;
  text-align: center;
}

.champion-picker__search {
  display: grid;
  gap: 7px;
  color: var(--text-secondary);
  font-size: 0.84rem;
}

.champion-picker__search input {
  min-height: 42px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 12, 22, 0.62);
  color: var(--text-primary);
}

.champion-picker__grid {
  position: relative;
  height: 380px;
  margin-top: 14px;
  overflow: auto;
  overflow-anchor: none;
  padding: 2px;
  contain: strict;
}

.champion-picker__grid-spacer {
  position: relative;
  min-height: 100%;
}

.champion-picker__grid-items {
  position: absolute;
  top: 0;
  left: 2px;
  display: grid;
  grid-template-columns: repeat(var(--catalog-columns), 48px);
  gap: 8px;
  will-change: transform;
}

.champion-picker__grid button {
  position: relative;
  width: 48px;
  height: 48px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}

.champion-picker__grid button:hover,
.champion-picker__grid button:focus-visible,
.champion-picker__grid button.is-selected {
  border-color: #37dff0;
  outline: none;
}

.champion-picker__grid img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.champion-picker__footer {
  justify-content: flex-end;
  border-top: 1px solid var(--border);
  border-bottom: 0;
}

.champion-picker__confirm {
  min-width: 140px;
  min-height: 42px;
  border: 0;
  border-radius: var(--radius-sm);
  background: #37dff0;
  color: #07131d;
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 700px) {
  .champion-picker__scrim {
    place-items: end center;
    padding: 0;
  }

  .champion-picker {
    max-height: 92vh;
    border-radius: var(--radius-md) var(--radius-md) 0 0;
  }

  .champion-picker__content {
    grid-template-columns: 1fr;
    overflow: auto;
  }

  .champion-picker__selected {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
}
</style>
