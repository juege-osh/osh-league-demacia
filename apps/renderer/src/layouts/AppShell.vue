<template>
  <div class="app-shell">
    <SideNav />
    <main class="app-content">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import SideNav from '@/components/navigation/SideNav.vue';
import { RouterView } from 'vue-router';
</script>
