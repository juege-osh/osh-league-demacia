<script setup lang="ts">
import type { LeagueChampionOptionDto } from '@league-demacia/shared';
import { computed } from 'vue';

interface Props {
  champions: LeagueChampionOptionDto[];
  championIds: number[];
  highlighted?: boolean;
  label: string;
  muted?: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{ open: [] }>();

const selectedChampions = computed(() => {
  const championById = new Map(
    props.champions.map((champion) => [champion.championId, champion]),
  );

  return props.championIds
    .map((championId) => championById.get(championId))
    .filter((champion): champion is LeagueChampionOptionDto =>
      Boolean(champion),
    );
});
</script>

<template>
  <div
    :class="[
      'champion-pool-field',
      {
        'champion-pool-field--highlighted': props.highlighted,
        'champion-pool-field--muted': props.muted,
      },
    ]"
  >
    <span class="champion-pool-field__label">{{ props.label }}</span>
    <button
      class="champion-pool-field__value"
      type="button"
      @click="emit('open')"
    >
      <span
        v-if="selectedChampions.length === 0"
        class="champion-pool-field__placeholder"
      >
        未设置，将使用默认候选
      </span>
      <span
        v-else
        class="champion-pool-field__avatars"
      >
        <img
          v-for="champion in selectedChampions"
          :key="champion.championId"
          :alt="champion.name"
          :src="champion.iconUrl"
          :title="champion.name"
        >
      </span>
      <span class="champion-pool-field__count">
        {{
          selectedChampions.length > 0
            ? `${selectedChampions.length} 个候选`
            : ''
        }}
      </span>
    </button>
    <button
      class="champion-pool-field__button"
      type="button"
      @click="emit('open')"
    >
      选择
    </button>
  </div>
</template>

<style scoped>
.champion-pool-field {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
}

.champion-pool-field--highlighted .champion-pool-field__label {
  color: #eefbff;
}

.champion-pool-field__label {
  color: var(--text-primary);
  font-weight: 600;
}

.champion-pool-field__value {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 46px;
  gap: 10px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 12, 22, 0.62);
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
}

.champion-pool-field--highlighted .champion-pool-field__value {
  border-color: rgba(55, 223, 240, 0.35);
  background: rgba(55, 223, 240, 0.1);
  box-shadow: inset 0 0 0 1px rgba(55, 223, 240, 0.08);
}

.champion-pool-field--muted .champion-pool-field__value,
.champion-pool-field--muted .champion-pool-field__button {
  opacity: 0.68;
}

.champion-pool-field__value:hover,
.champion-pool-field__value:focus-visible {
  border-color: rgba(55, 223, 240, 0.65);
  outline: none;
}

.champion-pool-field__avatars {
  display: flex;
  min-width: 0;
  gap: 4px;
  overflow: hidden;
}

.champion-pool-field__avatars img {
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 50%;
  object-fit: cover;
}

.champion-pool-field__placeholder,
.champion-pool-field__count {
  color: var(--text-secondary);
  font-size: 0.86rem;
}

.champion-pool-field__count {
  margin-left: auto;
  white-space: nowrap;
}

.champion-pool-field__button {
  min-width: 76px;
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}

.champion-pool-field--highlighted .champion-pool-field__button {
  border-color: rgba(55, 223, 240, 0.32);
  background: rgba(55, 223, 240, 0.08);
}

.champion-pool-field__button:hover,
.champion-pool-field__button:focus-visible {
  border-color: rgba(55, 223, 240, 0.65);
  background: rgba(55, 223, 240, 0.1);
  outline: none;
}

@media (max-width: 700px) {
  .champion-pool-field {
    grid-template-columns: 1fr auto;
  }

  .champion-pool-field__label {
    grid-column: 1 / -1;
  }
}
</style>
