<template>
  <div :class="['app-shell', { 'is-nav-collapsed': isNavCollapsed }]">
    <SideNav v-model:collapsed="isNavCollapsed" />
    <main class="app-content">
      <AppErrorBoundary>
        <RouterView />
      </AppErrorBoundary>
    </main>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue';
import AppErrorBoundary from '@/components/AppErrorBoundary.vue';
import SideNav from '@/components/navigation/SideNav.vue';
import { RouterView, useRouter } from 'vue-router';
import { useLeagueAutoNavigation } from '@/composables/useLeagueAutoNavigation';

const router = useRouter();
const isNavCollapsed = shallowRef(false);

useLeagueAutoNavigation(router);
</script>
