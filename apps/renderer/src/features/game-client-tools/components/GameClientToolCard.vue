<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string;
    description: string;
    state?: string;
    expanded?: boolean;
    expandable?: boolean;
  }>(),
  {
    state: undefined,
    expanded: false,
    expandable: false,
  },
);

const emit = defineEmits<{
  toggle: [];
}>();

function toggle() {
  if (props.expandable) {
    emit('toggle');
  }
}
</script>

<template>
  <article class="tool-card">
    <button
      v-if="expandable"
      class="tool-card__summary"
      type="button"
      :aria-expanded="expanded"
      @click="toggle"
    >
      <span class="tool-card__copy">
        <strong>{{ title }}</strong>
        <span>{{ description }}</span>
      </span>
      <span v-if="state" class="tool-card__state">{{ state }}</span>
      <span class="tool-card__chevron"></span>
    </button>
    <div v-else class="tool-card__summary tool-card__summary--static">
      <span class="tool-card__copy">
        <strong>{{ title }}</strong>
        <span>{{ description }}</span>
      </span>
      <span v-if="state" class="tool-card__state">{{ state }}</span>
    </div>
    <div v-if="!expandable || expanded" class="tool-card__body">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.tool-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.035);
}

.tool-card__summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 18px;
  align-items: center;
  width: 100%;
  min-height: 74px;
  gap: 16px;
  padding: 14px 18px;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
}

.tool-card__summary--static {
  grid-template-columns: minmax(0, 1fr) auto;
  cursor: default;
}

.tool-card__summary:not(.tool-card__summary--static):hover,
.tool-card__summary:not(.tool-card__summary--static):focus-visible {
  background: rgba(255, 255, 255, 0.045);
  outline: none;
}

.tool-card__copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.tool-card__copy strong {
  font-size: 0.98rem;
}

.tool-card__copy span,
.tool-card__state {
  color: var(--text-secondary);
  font-size: 0.84rem;
}

.tool-card__state {
  white-space: nowrap;
}

.tool-card__chevron {
  width: 9px;
  height: 9px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(45deg);
  transition: transform 140ms ease;
}

.tool-card__summary[aria-expanded='true'] .tool-card__chevron {
  transform: rotate(225deg);
}

.tool-card__body {
  border-top: 1px solid var(--border);
  background: rgba(6, 12, 22, 0.28);
}

@media (max-width: 700px) {
  .tool-card__summary {
    grid-template-columns: minmax(0, 1fr) 18px;
  }

  .tool-card__summary--static {
    grid-template-columns: minmax(0, 1fr);
  }

  .tool-card__state {
    display: none;
  }
}
</style>
