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

    <div class="side-nav__brand">
      <img
        class="side-nav__crest"
        src="@/assets/brand/app-icon-256.png"
        alt=""
        aria-hidden="true"
      >
      <div class="side-nav__brand-copy">
        <h1>League Demacia</h1>
      </div>
    </div>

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
          :class="['side-nav__icon', `side-nav__icon--${item.icon}`]"
          aria-hidden="true"
        />
        <span class="side-nav__link-copy-wrap">
          <span class="side-nav__link-title">{{ item.label }}</span>
          <span class="side-nav__link-copy">{{ item.copy }}</span>
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';

import { useLeagueStore } from '@/stores/league';

type NavIcon =
  | 'client'
  | 'career'
  | 'history'
  | 'match'
  | 'opgg'
  | 'tools'
  | 'settings';

interface NavItem {
  to: string;
  label: string;
  copy: string;
  icon: NavIcon;
}

const collapsed = defineModel<boolean>('collapsed', { default: false });
const leagueStore = useLeagueStore();
const navItems: NavItem[] = [
  { to: '/client', label: '客户端', copy: '查看 LCU 连接与账号信息', icon: 'client' },
  { to: '/career', label: '生涯', copy: '查看段位信息与近期对局', icon: 'career' },
  { to: '/match', label: '战绩', copy: '查询自己与他人的历史战绩', icon: 'history' },
  { to: '/live-game', label: '对局信息', copy: '查看当前选人或对局中的玩家信息', icon: 'match' },
  { to: '/opgg', label: 'OP.GG', copy: '查看韩服英雄胜率与克制关系', icon: 'opgg' },
  { to: '/tools', label: '其他功能', copy: '配置选人阶段自动化功能', icon: 'tools' },
  { to: '/settings', label: '设置', copy: '桌面与功能偏好设置', icon: 'settings' },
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
