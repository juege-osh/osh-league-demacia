<template>
  <section class="quick-panel">
    <header class="quick-panel__header">
      <p class="eyebrow">{{ title }}</p>
      <p class="quick-panel__description">{{ description }}</p>
    </header>

    <ul class="quick-panel__list">
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description: string;
  items: string[];
}>();
</script>
