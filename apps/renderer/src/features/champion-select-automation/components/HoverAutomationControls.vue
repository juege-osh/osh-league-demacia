<script setup lang="ts">
interface Props {
  canEnable: boolean;
  enabled: boolean;
  lockAtTimerEnd: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  restore: [];
  toggleEnabled: [];
  toggleLockAtTimerEnd: [];
}>();
</script>

<template>
  <div class="hover-automation-controls">
    <div
      class="hover-automation-controls__row hover-automation-controls__row--highlight"
    >
      <div>
        <strong>启用自动亮起</strong>
        <p v-if="canEnable">
          只预选，不执行锁定操作。
        </p>
        <p v-else>
          请先配置至少一个默认亮起英雄。
        </p>
      </div>
      <button
        :class="['hover-automation-controls__toggle', { 'is-on': enabled }]"
        :disabled="!canEnable"
        type="button"
        :aria-pressed="enabled"
        @click="emit('toggleEnabled')"
      >
        <span />
      </button>
    </div>

    <div class="hover-automation-controls__row">
      <div>
        <strong>在时间结束时确定选择</strong>
        <p>仅对自动亮起的候选英雄执行锁定，需同时启用自动亮起。</p>
      </div>
      <button
        :class="[
          'hover-automation-controls__toggle',
          { 'is-on': lockAtTimerEnd },
        ]"
        :disabled="!enabled || !canEnable"
        type="button"
        :aria-pressed="lockAtTimerEnd"
        @click="emit('toggleLockAtTimerEnd')"
      >
        <span />
      </button>
    </div>

    <div class="hover-automation-controls__footer">
      <button
        class="hover-automation-controls__reset"
        type="button"
        @click="emit('restore')"
      >
        恢复默认
      </button>
    </div>
  </div>
</template>

<style scoped>
.hover-automation-controls {
  display: grid;
  border-top: 1px solid var(--border);
}

.hover-automation-controls__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 76px;
  padding: 14px 18px 14px 56px;
  border-bottom: 1px solid var(--border);
}

.hover-automation-controls__row strong {
  color: var(--text-primary);
}

.hover-automation-controls__row p {
  margin: 3px 0 0;
  color: var(--text-secondary);
  font-size: 0.84rem;
}

.hover-automation-controls__row--highlight {
  margin: 16px;
  min-height: 64px;
  padding: 12px 14px;
  border: 1px solid rgba(55, 223, 240, 0.28);
  border-radius: var(--radius-sm);
  background: rgba(55, 223, 240, 0.05);
}

.hover-automation-controls__toggle {
  position: relative;
  width: 52px;
  height: 30px;
  flex: 0 0 auto;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  cursor: pointer;
}

.hover-automation-controls__toggle span {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--text-secondary);
  transition: transform 140ms ease;
}

.hover-automation-controls__toggle.is-on {
  border-color: rgba(55, 223, 240, 0.5);
  background: rgba(55, 223, 240, 0.28);
}

.hover-automation-controls__toggle.is-on span {
  background: #37dff0;
  transform: translateX(22px);
}

.hover-automation-controls__toggle:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.hover-automation-controls__footer {
  display: flex;
  justify-content: flex-end;
  padding: 0 16px 16px;
}

.hover-automation-controls__reset {
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}

.hover-automation-controls__reset:hover,
.hover-automation-controls__reset:focus-visible {
  border-color: rgba(55, 223, 240, 0.65);
  background: rgba(55, 223, 240, 0.1);
  outline: none;
}

@media (max-width: 700px) {
  .hover-automation-controls__row {
    padding-left: 16px;
  }
}
</style>
