<template>
  <aside class="side-nav">
    <div class="side-nav__brand">
      <div class="side-nav__crest">
        LD
      </div>
      <div>
        <p class="eyebrow">
          桌面助手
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
  { to: '/dashboard', label: '总览', copy: '查看系统状态与核心信息' },
  { to: '/client', label: '客户端', copy: '查看 LCU 连接与账号信息' },
  { to: '/career', label: '生涯', copy: '查看段位信息与近期对局' },
  { to: '/match', label: '战绩', copy: '查询自己与他人的最近战绩' },
  { to: '/tools', label: '工具', copy: '后续扩展的助手工具入口' },
  { to: '/settings', label: '设置', copy: '桌面与功能偏好设置' },
  { to: '/debug', label: '调试', copy: '桥接状态与诊断信息' },
];
</script>
