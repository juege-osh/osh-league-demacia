<script setup lang="ts">
import { onMounted } from 'vue';

import { useHextechAugmentQuery } from '../composables/useHextechAugmentQuery';
import HextechAugmentDetail from './HextechAugmentDetail.vue';
import HextechAugmentList from './HextechAugmentList.vue';
import HextechAugmentSearch from './HextechAugmentSearch.vue';

const {
  errorMessage,
  isLoading,
  loadAugments,
  rarityCounts,
  rarityFilter,
  searchQuery,
  selectAugment,
  selectedAugment,
  selectedAugmentId,
  visibleAugments,
} = useHextechAugmentQuery();

onMounted(() => {
  void loadAugments();
});
</script>

<template>
  <section class="augment-explorer">
    <HextechAugmentSearch
      v-model:search-query="searchQuery"
      :disabled="isLoading"
    />
    <div
      v-if="errorMessage"
      class="augment-explorer__error"
    >
      <span>{{ errorMessage }}</span>
      <button
        type="button"
        @click="loadAugments"
      >
        重新加载
      </button>
    </div>
    <div class="augment-explorer__content">
      <HextechAugmentList
        :augments="visibleAugments"
        :is-loading="isLoading"
        :rarity-counts="rarityCounts"
        :rarity-filter="rarityFilter"
        :selected-augment-id="selectedAugmentId"
        @select-augment="selectAugment"
        @update-rarity="rarityFilter = $event"
      />
      <HextechAugmentDetail :augment="selectedAugment" />
    </div>
  </section>
</template>

<style scoped>
.augment-explorer {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 14px;
  min-height: 0;
}
.augment-explorer__error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid rgba(255, 143, 143, 0.28);
  border-radius: 7px;
  background: rgba(185, 48, 48, 0.12);
  color: #ffb2b2;
  font-size: 0.82rem;
}
.augment-explorer__error button {
  flex: 0 0 auto;
  min-height: 30px;
  padding: 4px 9px;
  border: 1px solid rgba(255, 178, 178, 0.48);
  border-radius: 5px;
  background: transparent;
  color: inherit;
  font-size: 0.76rem;
  cursor: pointer;
}
.augment-explorer__content {
  display: grid;
  grid-template-columns: minmax(260px, 0.85fr) minmax(320px, 1.15fr);
  min-height: 0;
  gap: 18px;
  padding-top: 4px;
}
.augment-explorer__content > :first-child {
  min-height: 0;
  padding: 4px 14px 4px 0;
  border-right: 1px solid var(--border);
}
@media (max-width: 840px) {
  .augment-explorer__content {
    grid-template-columns: 1fr;
    overflow: visible;
  }
  .augment-explorer__content > :first-child {
    max-height: 340px;
    padding: 0 0 12px;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
}
</style>
