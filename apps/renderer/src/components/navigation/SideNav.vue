<template>
  <aside class="side-nav">
    <div class="side-nav__brand">
      <div class="side-nav__crest">
        LD
      </div>
      <div>
        <p class="eyebrow">
          Desktop Shell
        </p>
        <h1>League Demacia</h1>
      </div>
    </div>

    <nav
      class="side-nav__links"
      aria-label="Primary"
    >
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="side-nav__link"
        active-class="is-active"
      >
        <span class="side-nav__link-title">{{ item.label }}</span>
        <span class="side-nav__link-copy">{{ item.copy }}</span>
      </RouterLink>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', copy: 'Overview and system posture' },
  { to: '/match', label: 'Match', copy: 'Future live match command center' },
  { to: '/tools', label: 'Tools', copy: 'Assistant utilities and helpers' },
  { to: '/settings', label: 'Settings', copy: 'Desktop and workflow preferences' },
  { to: '/debug', label: 'Debug', copy: 'Diagnostics and bridge visibility' },
];
</script>
