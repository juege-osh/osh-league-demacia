<script setup lang="ts">
import type {
  AramMayhemAugmentDto,
  OpggAugmentRarity,
} from '@league-demacia/shared';
import { shallowRef } from 'vue';

import type { AugmentRarityFilter } from '../composables/useHextechAugmentQuery';

interface Props {
  augments: AramMayhemAugmentDto[];
  isLoading: boolean;
  rarityCounts: Record<OpggAugmentRarity, number>;
  rarityFilter: AugmentRarityFilter;
  selectedAugmentId: number | null;
}

type IconStage = 'local' | 'remote' | 'failed';

const props = defineProps<Props>();
const emit = defineEmits<{
  selectAugment: [augmentId: number];
  updateRarity: [rarity: AugmentRarityFilter];
}>();
const iconStageById = shallowRef<Record<number, IconStage>>({});

const rarityFilters: Array<{ label: string; value: AugmentRarityFilter }> = [
  { label: '全部', value: 'all' },
  { label: '棱彩', value: 'prismatic' },
  { label: '金色', value: 'gold' },
  { label: '银色', value: 'silver' },
];

function getRarityLabel(rarity: OpggAugmentRarity) {
  return { silver: '银色', gold: '金色', prismatic: '棱彩' }[rarity];
}

function getAugmentProtocolIconUrl(augmentId: number) {
  return `league-augment://local/${augmentId}.png`;
}

function getIconStage(augmentId: number) {
  return iconStageById.value[augmentId] ?? 'local';
}

function getIconSrc(augment: AramMayhemAugmentDto) {
  const stage = getIconStage(augment.id);
  if (stage === 'remote') {
    return augment.iconUrl;
  }

  return stage === 'local' ? getAugmentProtocolIconUrl(augment.id) : '';
}

// 先尝试本地图标包，失败后再退回远程源，最后才显示占位图标。
function handleIconError(augment: AramMayhemAugmentDto) {
  const currentStage = getIconStage(augment.id);
  const nextStage =
    currentStage === 'local' && augment.iconUrl ? 'remote' : 'failed';

  iconStageById.value = {
    ...iconStageById.value,
    [augment.id]: nextStage,
  };
}
</script>

<template>
  <section class="augment-list">
    <div class="augment-list__heading">
      <strong>强化符文</strong>
      <span>{{ props.augments.length }} 项结果</span>
    </div>
    <div
      class="augment-list__filters"
      aria-label="品质筛选"
    >
      <button
        v-for="filter in rarityFilters"
        :key="filter.value"
        :class="[
          'augment-list__filter',
          { 'is-active': props.rarityFilter === filter.value },
        ]"
        type="button"
        @click="emit('updateRarity', filter.value)"
      >
        {{ filter.label }}
        <small v-if="filter.value !== 'all'">{{
          props.rarityCounts[filter.value]
        }}</small>
      </button>
    </div>
    <div
      v-if="props.isLoading"
      class="augment-list__placeholder"
    >
      正在读取强化符文...
    </div>
    <div
      v-else-if="props.augments.length === 0"
      class="augment-list__placeholder"
    >
      没有符合条件的强化符文。
    </div>
    <ul
      v-else
      class="augment-list__items"
    >
      <li
        v-for="augment in props.augments"
        :key="augment.id"
      >
        <button
          :class="[
            'augment-list__item',
            `is-${augment.rarity}`,
            { 'is-selected': props.selectedAugmentId === augment.id },
          ]"
          type="button"
          @click="emit('selectAugment', augment.id)"
        >
          <span
            :class="[
              'augment-list__icon',
              { 'augment-list__icon--fallback': getIconStage(augment.id) === 'failed' },
            ]"
          >
            <img
              v-if="getIconStage(augment.id) !== 'failed'"
              :src="getIconSrc(augment)"
              :alt="augment.name"
              @error="handleIconError(augment)"
            >
            <span
              v-else
              aria-hidden="true"
            >*</span>
          </span>
          <span class="augment-list__identity">
            <strong>{{ augment.name }}</strong>
            <span>{{ augment.description || '查看强化效果详情' }}</span>
          </span>
          <span class="augment-list__rarity">
            {{ getRarityLabel(augment.rarity) }}
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.augment-list {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  min-height: 0;
}

.augment-list__heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 0 2px 10px;
}

.augment-list__heading strong {
  font-size: 0.95rem;
}

.augment-list__heading span {
  color: var(--text-muted);
  font-size: 0.78rem;
}

.augment-list__filters {
  display: flex;
  gap: 5px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
}

.augment-list__filter {
  min-height: 29px;
  padding: 4px 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
}

.augment-list__filter:hover,
.augment-list__filter.is-active {
  border-color: rgba(201, 164, 92, 0.42);
  background: var(--accent-soft);
  color: var(--text-primary);
}

.augment-list__filter small {
  margin-left: 3px;
  color: var(--accent);
}

.augment-list__items {
  display: grid;
  align-content: start;
  gap: 4px;
  min-height: 0;
  max-height: 100%;
  margin: 0;
  padding: 10px 6px 0 2px;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(112, 157, 214, 0.46) rgba(255, 255, 255, 0.04);
  list-style: none;
}

.augment-list__items::-webkit-scrollbar {
  width: 10px;
}

.augment-list__items::-webkit-scrollbar-track {
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
}

.augment-list__items::-webkit-scrollbar-thumb {
  border: 2px solid rgba(7, 16, 29, 0.92);
  border-radius: 999px;
  background: linear-gradient(
    180deg,
    rgba(111, 174, 255, 0.68),
    rgba(72, 131, 214, 0.56)
  );
}

.augment-list__items::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(
    180deg,
    rgba(138, 194, 255, 0.82),
    rgba(86, 147, 233, 0.7)
  );
}

.augment-list__item {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  width: 100%;
  gap: 10px;
  min-height: 58px;
  padding: 7px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
}

.augment-list__item:hover {
  background: rgba(255, 255, 255, 0.04);
}

.augment-list__item.is-selected {
  border-color: rgba(55, 223, 240, 0.42);
  background: rgba(55, 223, 240, 0.09);
}

.augment-list__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 5px;
  background: linear-gradient(
    145deg,
    rgba(26, 41, 63, 0.95),
    rgba(17, 28, 46, 0.95)
  );
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
}

.augment-list__icon img {
  width: 38px;
  height: 38px;
  border-radius: 5px;
  object-fit: cover;
}

.augment-list__icon--fallback {
  color: rgba(150, 203, 255, 0.8);
  font-size: 1rem;
  font-weight: 700;
}

.augment-list__identity {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.augment-list__identity strong,
.augment-list__identity span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.augment-list__identity strong {
  font-size: 0.83rem;
}

.augment-list__identity span {
  color: var(--text-muted);
  font-size: 0.72rem;
}

.augment-list__rarity {
  font-size: 0.7rem;
  font-weight: 700;
}

.is-silver .augment-list__rarity {
  color: #b4c0ce;
}

.is-gold .augment-list__rarity {
  color: #e1b657;
}

.is-prismatic .augment-list__rarity {
  color: #d199ff;
}

.augment-list__placeholder {
  display: grid;
  min-height: 180px;
  place-items: center;
  color: var(--text-muted);
  font-size: 0.84rem;
}
</style>
