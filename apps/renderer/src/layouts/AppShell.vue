<template>
  <div class="app-shell">
    <SideNav />
    <main class="app-content">
      <AppErrorBoundary>
        <RouterView />
      </AppErrorBoundary>
    </main>
  </div>
</template>

<script setup lang="ts">
import AppErrorBoundary from '@/components/AppErrorBoundary.vue';
import SideNav from '@/components/navigation/SideNav.vue';
import { RouterView } from 'vue-router';
</script>
