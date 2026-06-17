<template>
  <article
    class="status-card"
    :class="toneClass"
  >
    <p class="status-card__label">
      {{ title }}
    </p>
    <h2 class="status-card__value">
      {{ state }}
    </h2>
    <p class="status-card__description">
      {{ message }}
    </p>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    title: string;
    state: string;
    message: string;
    tone?: 'default' | 'accent';
  }>(),
  {
    tone: 'default',
  },
);

const toneClass = computed(() => `status-card--${props.tone}`);
</script>
