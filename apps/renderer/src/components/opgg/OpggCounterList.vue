<template>
  <div
    v-if="counters.length > 0"
    class="opgg-counter-list"
  >
    <div
      v-for="counter in visibleCounters"
      :key="counter.championId"
      class="opgg-counter-chip"
    >
      <img
        :src="counter.iconUrl"
        :alt="counter.name"
        :title="counter.name"
        @error="onImageError"
      >
      <span>{{ counter.name }}</span>
    </div>
  </div>
  <p
    v-else
    class="opgg-detail-muted"
  >
    ÔÝÎÞÊý¾Ý
  </p>
</template>

<script setup lang="ts">
import type { OpggChampionCounterDto } from '@league-demacia/shared';
import { computed } from 'vue';

const props = defineProps<{
  counters: OpggChampionCounterDto[];
}>();

const visibleCounters = computed(() => props.counters.slice(0, 5));

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement;
  target.style.opacity = '0.35';
  target.style.filter = 'grayscale(1)';
}
</script>
