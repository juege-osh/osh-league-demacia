<script setup lang="ts">
import type { OpggChampionAugmentDto } from '@league-demacia/shared';
import { computed } from 'vue';

const props = defineProps<{
  augments: OpggChampionAugmentDto[];
}>();

const groups = computed(() => [
  { key: 'silver' as const, label: '银色强化', items: props.augments.filter((augment) => augment.rarity === 'silver') },
  { key: 'gold' as const, label: '金色强化', items: props.augments.filter((augment) => augment.rarity === 'gold') },
  {
    key: 'prismatic' as const,
    label: '棱彩强化',
    items: props.augments.filter((augment) => augment.rarity === 'prismatic'),
  },
]);

function formatScore(value?: number) {
  return typeof value === 'number' && value > 0 ? String(value) : '--';
}

function getTooltip(augment: OpggChampionAugmentDto) {
  return [augment.name, augment.description].filter(Boolean).join('\n');
}
</script>

<template>
  <section class="augment-recommendations">
    <div class="augment-recommendations__heading">
      <div>
        <h3>强化符文推荐</h3>
        <p>按强化品质展示当前英雄的优先选择。</p>
      </div>
      <span class="augment-recommendations__note">局内选择，无需预设符文</span>
    </div>

    <div
      v-if="augments.length > 0"
      class="augment-recommendations__grid"
    >
      <section
        v-for="group in groups"
        :key="group.key"
        :class="['augment-column', `augment-column--${group.key}`]"
      >
        <h4>{{ group.label }}</h4>
        <ul v-if="group.items.length > 0">
          <li
            v-for="augment in group.items.slice(0, 6)"
            :key="augment.id"
            class="augment-row"
            :title="getTooltip(augment)"
          >
            <img
              :src="augment.iconUrl"
              :alt="augment.name"
            >
            <div class="augment-row__identity">
              <strong>{{ augment.name }}</strong>
              <span>表现分 {{ formatScore(augment.performance) }}</span>
            </div>
            <span class="augment-row__popular">热度 {{ formatScore(augment.popularity) }}</span>
          </li>
        </ul>
        <p
          v-else
          class="augment-column__empty"
        >
          暂无此品质数据
        </p>
      </section>
    </div>

    <p
      v-else
      class="augment-recommendations__empty"
    >
      暂时未获取到该英雄的强化符文数据。
    </p>
  </section>
</template>

<style scoped>
.augment-recommendations {
  display: grid;
  gap: 12px;
}

.augment-recommendations__heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
}

.augment-recommendations__heading h3,
.augment-recommendations__heading p,
.augment-column h4,
.augment-column__empty,
.augment-recommendations__empty {
  margin: 0;
}

.augment-recommendations__heading h3 {
  color: var(--text-primary);
  font-size: 16px;
}

.augment-recommendations__heading p,
.augment-recommendations__note,
.augment-column__empty,
.augment-recommendations__empty {
  color: var(--text-secondary);
  font-size: 12px;
}

.augment-recommendations__note {
  white-space: nowrap;
}

.augment-recommendations__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
}

.augment-column {
  min-width: 0;
  padding: 12px;
}

.augment-column + .augment-column {
  border-left: 1px solid var(--border-subtle);
}

.augment-column h4 {
  margin-bottom: 10px;
  font-size: 13px;
}

.augment-column--silver h4 { color: #a9b6c5; }
.augment-column--gold h4 { color: #d6ab55; }
.augment-column--prismatic h4 { color: #c781ff; }

.augment-column ul {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.augment-row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  min-height: 42px;
}

.augment-row img {
  width: 32px;
  height: 32px;
  border-radius: 4px;
  object-fit: cover;
}

.augment-row__identity {
  min-width: 0;
}

.augment-row__identity strong,
.augment-row__identity span,
.augment-row__popular {
  display: block;
}

.augment-row__identity strong {
  overflow: hidden;
  color: var(--text-primary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.augment-row__identity span,
.augment-row__popular {
  color: var(--text-secondary);
  font-size: 11px;
}

.augment-row__popular {
  font-variant-numeric: tabular-nums;
  text-align: right;
}

@media (max-width: 900px) {
  .augment-recommendations__grid { grid-template-columns: 1fr; }
  .augment-column + .augment-column { border-top: 1px solid var(--border-subtle); border-left: 0; }
}
</style>
