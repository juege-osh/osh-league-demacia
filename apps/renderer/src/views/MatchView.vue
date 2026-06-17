<template>
  <section class="page-panel match-view">
    <div>
      <p class="eyebrow">
        Match Assistant
      </p>
      <h1>最近战绩</h1>
      <p>
        第一阶段先展示当前登录账号最近战绩，后续再扩查询其他用户战绩。
      </p>
    </div>

    <section class="debug-card match-search-placeholder">
      <h2>查询其他用户</h2>
      <p>
        下一阶段开放。当前版本仅支持查看当前登录用户最近战绩。
      </p>
    </section>

    <section class="debug-card">
      <h2>当前用户最近战绩</h2>
      <ul
        v-if="entries.length > 0"
        class="match-history-list"
      >
        <li
          v-for="entry in entries"
          :key="entry.matchId"
          class="match-history-item"
        >
          <strong>{{ entry.championName }}</strong>
          <span>{{ entry.queueType }}</span>
          <span>{{ entry.kills }}/{{ entry.deaths }}/{{ entry.assists }}</span>
          <span>{{ entry.win ? 'Win' : 'Loss' }}</span>
        </li>
      </ul>
      <p v-else>
        当前还没有可展示的战绩数据。
      </p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();

const entries = computed(() =>
  leagueStore.matchHistoryResult?.ok ? leagueStore.matchHistoryResult.data.entries : [],
);

onMounted(async () => {
  await leagueStore.hydrate();
});
</script>
