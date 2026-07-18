<template>
  <div
    v-if="choices.length > 0"
    class="opgg-choice-list"
  >
    <div
      v-for="choice in visibleChoices"
      :key="choice.iconUrls.join('-')"
      :class="['opgg-choice-row', { 'has-no-stats': choice.games === 0 }]"
    >
      <div class="opgg-choice-icons">
        <img
          v-for="icon in getChoiceIcons(choice)"
          :key="`${icon.id}-${icon.iconUrl}`"
          :src="icon.iconUrl"
          :alt="icon.name ?? ''"
          :title="formatIconTitle(icon)"
          @error="onImageError"
        >
      </div>
      <span>{{ choice.games }} 局游戏</span>
      <strong>{{ formatPercent(choice.winRate) }}</strong>
    </div>
  </div>
  <p
    v-else
    class="opgg-detail-muted"
  >
    暂无数据
  </p>
</template>

<script setup lang="ts">
import type {
  OpggBuildIconDto,
  OpggChampionBuildChoiceDto,
} from '@league-demacia/shared';
import { computed } from 'vue';

const props = defineProps<{
  choices: OpggChampionBuildChoiceDto[];
}>();

const visibleChoices = computed(() => props.choices.slice(0, 3));

function formatPercent(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

function getChoiceIcons(choice: OpggChampionBuildChoiceDto): OpggBuildIconDto[] {
  if (choice.iconDetails?.length > 0) {
    return choice.iconDetails;
  }

  return choice.iconUrls.map((iconUrl, index) => ({
    id: choice.ids[index] ?? index,
    iconUrl,
  }));
}

function formatIconTitle(icon: OpggBuildIconDto) {
  return [icon.name, icon.description].filter(Boolean).join('\n');
}

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement;
  target.style.opacity = '0.35';
  target.style.filter = 'grayscale(1)';
}
</script>

<style scoped>
.opgg-choice-row.has-no-stats > span,
.opgg-choice-row.has-no-stats > strong {
  display: none;
}
</style>
