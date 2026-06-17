<template>
  <section class="quick-panel">
    <header class="quick-panel__header">
      <p class="eyebrow">
        {{ title }}
      </p>
      <p class="quick-panel__description">
        {{ description }}
      </p>
    </header>

    <RouterLink
      class="quick-panel__link"
      :to="route"
    >
      Open module
    </RouterLink>
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';

defineProps<{
  title: string;
  description: string;
  route: string;
}>();
</script>
