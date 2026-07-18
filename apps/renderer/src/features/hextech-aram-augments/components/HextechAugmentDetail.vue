<script setup lang="ts">
import type { AramMayhemAugmentDto } from '@league-demacia/shared';
import { computed, shallowRef, watch } from 'vue';

interface Props {
  augment: AramMayhemAugmentDto | null;
}

type IconStage = 'local' | 'remote' | 'failed';

const props = defineProps<Props>();
const iconStage = shallowRef<IconStage>('local');
const rarityLabel = computed(() =>
  props.augment
    ? { silver: '银色强化', gold: '金色强化', prismatic: '棱彩强化' }[
        props.augment.rarity
      ]
    : '',
);

watch(
  () => props.augment?.id,
  () => {
    iconStage.value = 'local';
  },
);

function getAugmentProtocolIconUrl(augmentId: number) {
  return `league-augment://local/${augmentId}.png`;
}

function getIconSrc() {
  if (!props.augment) {
    return '';
  }

  return iconStage.value === 'remote'
    ? props.augment.iconUrl
    : getAugmentProtocolIconUrl(props.augment.id);
}

// 详情区也先读本地图标包，失败后再回退到远程图。
function handleIconError() {
  if (!props.augment) {
    iconStage.value = 'failed';
    return;
  }

  iconStage.value =
    iconStage.value === 'local' && props.augment.iconUrl ? 'remote' : 'failed';
}
</script>

<template>
  <section
    v-if="props.augment"
    :class="['augment-detail', `is-${props.augment.rarity}`]"
  >
    <div class="augment-detail__header">
      <span
        :class="[
          'augment-detail__icon',
          { 'augment-detail__icon--fallback': iconStage === 'failed' },
        ]"
      >
        <img
          v-if="iconStage !== 'failed'"
          :src="getIconSrc()"
          :alt="props.augment.name"
          @error="handleIconError"
        >
        <span
          v-else
          aria-hidden="true"
        >*</span>
      </span>
      <div>
        <span>{{ rarityLabel }}</span>
        <h2>{{ props.augment.name }}</h2>
      </div>
    </div>
    <p class="augment-detail__description">
      {{ props.augment.description || '暂未获取到该强化符文的效果说明。' }}
    </p>
    <div class="augment-detail__context">
      数据来自 CommunityDragon，启动时在后台加载，不依赖英雄联盟客户端。
    </div>
  </section>
  <section
    v-else
    class="augment-detail augment-detail--empty"
  >
    <span
      class="augment-detail__empty-icon"
      aria-hidden="true"
    >*</span>
    <strong>选择一项强化符文</strong>
    <p>从左侧列表查看效果与推荐数据。</p>
  </section>
</template>

<style scoped>
.augment-detail {
  display: grid;
  align-content: start;
  gap: 22px;
  min-height: 0;
  padding: 22px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: linear-gradient(
    145deg,
    rgba(28, 49, 72, 0.48),
    rgba(8, 15, 27, 0.48)
  );
}

.augment-detail.is-gold {
  border-color: rgba(225, 182, 87, 0.34);
}

.augment-detail.is-prismatic {
  border-color: rgba(209, 153, 255, 0.36);
}

.augment-detail.is-silver {
  border-color: rgba(180, 192, 206, 0.3);
}

.augment-detail__header {
  display: flex;
  align-items: center;
  gap: 15px;
}

.augment-detail__icon {
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border-radius: 7px;
  background: linear-gradient(
    145deg,
    rgba(26, 41, 63, 0.95),
    rgba(17, 28, 46, 0.95)
  );
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    0 8px 22px rgba(0, 0, 0, 0.28);
}

.augment-detail__icon img {
  width: 68px;
  height: 68px;
  border-radius: 7px;
  object-fit: cover;
}

.augment-detail__icon--fallback {
  color: rgba(150, 203, 255, 0.84);
  font-size: 1.6rem;
  font-weight: 700;
}

.augment-detail__header span {
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 800;
}

.augment-detail__header h2 {
  margin: 4px 0 0;
  font-size: 1.4rem;
  letter-spacing: 0;
}

.augment-detail__description {
  min-height: 84px;
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.75;
  white-space: pre-line;
}

.augment-detail__context {
  padding-top: 15px;
  border-top: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.76rem;
  line-height: 1.6;
}

.augment-detail--empty {
  place-items: center;
  align-content: center;
  min-height: 280px;
  color: var(--text-secondary);
  text-align: center;
}

.augment-detail--empty strong {
  color: var(--text-primary);
}

.augment-detail--empty p {
  margin: -12px 0 0;
  color: var(--text-muted);
  font-size: 0.82rem;
}

.augment-detail__empty-icon {
  color: var(--accent);
  font-size: 2rem;
  font-weight: 700;
}
</style>
