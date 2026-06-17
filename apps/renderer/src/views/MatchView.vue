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
      <form
        class="match-search-form"
        @submit.prevent="search"
      >
        <select
          v-model="selectedRegion"
          class="match-search-select"
        >
          <option
            v-for="option in regionOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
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
          查询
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
          <span>{{ entry.win ? 'Win' : 'Loss' }}</span>
        </li>
      </ul>
      <p v-else-if="searchedError">
        {{ searchedError }}
      </p>
      <p v-else>
        输入精确 Riot ID 查询其他用户最近战绩。若提示配置缺失，请先设置
        `RIOT_API_KEY`。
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
import { computed, onMounted, ref } from 'vue';

import { useLeagueStore } from '@/stores/league';

const leagueStore = useLeagueStore();
const searchInput = ref('');
const selectedRegion = ref('CN');

const regionOptions = [
  { value: 'CN', label: '中国大陆区' },
  { value: 'KR', label: '韩服' },
  { value: 'JP', label: '日服' },
  { value: 'EUW', label: '欧服西' },
  { value: 'NA', label: '北美' },
  { value: 'SG', label: '东南亚' },
];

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

const searchedSummoner = computed(() => leagueStore.searchedSummoner);

async function search() {
  await leagueStore.searchMatchHistoryByRiotId(
    searchInput.value.trim(),
    selectedRegion.value,
  );
}

onMounted(async () => {
  await leagueStore.hydrate();
});
</script>
