<template>
  <section class="page-panel match-view">
    <div>
      <p class="eyebrow">
        战绩助手
      </p>
      <h1>最近战绩</h1>
      <p>
        这里会展示当前登录账号最近战绩，并支持通过 Riot ID 查询其他用户最近战绩。
      </p>
    </div>

    <section class="debug-card match-search-placeholder">
      <h2>查询其他用户</h2>
      <form
        class="match-search-form"
        @submit.prevent="search"
      >
        <input
          v-model="searchInput"
          class="match-search-input"
          placeholder="例如 Summoner#KR1"
          type="text"
        >
        <button
          class="settings-submit"
          type="submit"
        >
          开始查询
        </button>
      </form>

      <ul
        v-if="searchedEntries.length > 0"
        class="match-history-list"
      >
        <li
          v-for="entry in searchedEntries"
          :key="`${searchedSummoner ?? 'searched'}-${entry.matchId}`"
          class="match-history-item"
        >
          <strong>{{ entry.championName }}</strong>
          <span>{{ entry.queueType }}</span>
          <span>{{ entry.kills }}/{{ entry.deaths }}/{{ entry.assists }}</span>
          <span>{{ entry.win ? '胜利' : '失利' }}</span>
        </li>
      </ul>
      <p v-else-if="searchedError">
        {{ searchedError }}
      </p>
      <p v-else>
        输入精确 Riot ID，格式为 `gameName#tagLine`。当前实现优先通过本地客户端同大区能力查询，
        如果查不到，请先确认目标用户与你处于同一客户端环境。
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
          <span>{{ entry.win ? '胜利' : '失利' }}</span>
        </li>
      </ul>
      <p v-else-if="currentMatchHistoryError">
        {{ currentMatchHistoryError }}
      </p>
      <p v-else>
        当前还没有可展示的战绩数据。
      </p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const searchInput = ref('');

const entries = computed(() =>
  leagueStore.matchHistoryResult?.ok ? leagueStore.matchHistoryResult.data.entries : [],
);

const searchedEntries = computed(() =>
  leagueStore.searchedMatchHistoryResult?.ok
    ? leagueStore.searchedMatchHistoryResult.data.entries
    : [],
);

const searchedError = computed(() =>
  leagueStore.searchedMatchHistoryResult && !leagueStore.searchedMatchHistoryResult.ok
    ? leagueStore.searchedMatchHistoryResult.error.message
    : '',
);

const currentMatchHistoryError = computed(() =>
  leagueStore.matchHistoryResult && !leagueStore.matchHistoryResult.ok
    ? leagueStore.matchHistoryResult.error.message
    : '',
);

const searchedSummoner = computed(() => leagueStore.searchedSummoner);

async function search() {
  await leagueStore.searchMatchHistoryByRiotId(searchInput.value.trim());
}

onMounted(async () => {
  await leagueStore.hydrate();
});
</script>
