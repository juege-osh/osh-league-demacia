<template>
  <article class="status-card" :class="toneClass">
    <p class="status-card__label">{{ label }}</p>
    <h2 class="status-card__value">{{ value }}</h2>
    <p class="status-card__description">{{ description }}</p>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    value: string;
    description: string;
    tone?: 'default' | 'accent';
  }>(),
  {
    tone: 'default',
  },
);

const toneClass = computed(() => `status-card--${props.tone}`);
</script>
