<template>
  <aside :class="['side-nav', { 'is-collapsed': collapsed }]">
    <button
      class="side-nav__toggle"
      type="button"
      :aria-label="collapsed ? '展开导航' : '收起导航'"
      :aria-expanded="!collapsed"
      :title="collapsed ? '展开导航' : '收起导航'"
      @click="collapsed = !collapsed"
    >
      <span
        class="side-nav__toggle-icon"
        aria-hidden="true"
      />
    </button>

    <nav
      class="side-nav__links"
      aria-label="主导航"
    >
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="resolveTarget(item.to)"
        class="side-nav__link"
        active-class="is-active"
        :aria-label="item.label"
        :title="collapsed ? item.label : undefined"
      >
        <span
          v-if="item.icon === 'opgg'"
          class="side-nav__icon side-nav__icon--opgg"
          aria-hidden="true"
        >
          <img
            :src="opggIconUrl"
            alt=""
          >
        </span>
        <span
          v-else
          :class="['side-nav__icon', `side-nav__icon--${item.icon}`]"
          aria-hidden="true"
        />
        <span class="side-nav__link-copy-wrap">
          <span class="side-nav__link-title">{{ item.label }}</span>
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';

import opggIconUrl from '@/assets/icons/opgg.svg';
import { useLeagueStore } from '@/stores/league';

type NavIcon =
  | 'client'
  | 'career'
  | 'history'
  | 'match'
  | 'opgg'
  | 'hextech'
  | 'tools';

interface NavItem {
  to: string;
  label: string;
  icon: NavIcon;
}

const collapsed = defineModel<boolean>('collapsed', { default: false });
const leagueStore = useLeagueStore();
const navItems: NavItem[] = [
  { to: '/client', label: '客户端', icon: 'client' },
  { to: '/career', label: '生涯', icon: 'career' },
  { to: '/match', label: '战绩', icon: 'history' },
  { to: '/live-game', label: '对局信息', icon: 'match' },
  { to: '/opgg', label: 'OP.GG', icon: 'opgg' },
  { to: '/hextech-augments', label: '海克斯大乱斗', icon: 'hextech' },
  { to: '/tools', label: '其他功能', icon: 'tools' },
];

function resolveTarget(path: string) {
  if (path === '/career' && leagueStore.viewedCareerPuuid) {
    return {
      path,
      query: {
        puuid: leagueStore.viewedCareerPuuid,
        ...(leagueStore.viewedCareerSummonerRiotId
          ? { summoner: leagueStore.viewedCareerSummonerRiotId }
          : {}),
      },
    };
  }

  return path;
}
</script>
