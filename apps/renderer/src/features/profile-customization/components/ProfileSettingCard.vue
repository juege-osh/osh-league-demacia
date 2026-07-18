<script setup lang="ts">
interface Props {
  description: string;
  expanded: boolean;
  icon: string;
  summary: string;
  title: string;
}

defineProps<Props>();

const emit = defineEmits<{
  toggle: [];
}>();
</script>

<template>
  <section class="profile-setting-card">
    <button
      class="profile-setting-card__summary"
      type="button"
      :aria-expanded="expanded"
      @click="emit('toggle')"
    >
      <span
        :class="[
          'profile-setting-card__icon',
          `profile-setting-card__icon--${icon}`,
        ]"
      />
      <span class="profile-setting-card__copy">
        <strong>{{ title }}</strong>
        <span>{{ description }}</span>
      </span>
      <span class="profile-setting-card__value">{{ summary }}</span>
      <span class="profile-setting-card__chevron" />
    </button>

    <div
      v-if="expanded"
      class="profile-setting-card__body"
    >
      <slot />
    </div>
  </section>
</template>

<style scoped>
.profile-setting-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.035);
}

.profile-setting-card__summary {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) minmax(0, 180px) 24px;
  align-items: center;
  width: 100%;
  min-height: 76px;
  gap: 12px;
  padding: 14px 16px;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
}

.profile-setting-card__summary:hover,
.profile-setting-card__summary:focus-visible {
  background: rgba(255, 255, 255, 0.045);
  outline: none;
}

.profile-setting-card__copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.profile-setting-card__copy strong {
  font-size: 0.98rem;
}

.profile-setting-card__copy span,
.profile-setting-card__value {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 0.84rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-setting-card__value {
  text-align: right;
}

.profile-setting-card__icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  color: #37dff0;
}

.profile-setting-card__icon::before,
.profile-setting-card__icon::after {
  position: absolute;
  content: '';
}

.profile-setting-card__icon--signature::before {
  width: 16px;
  height: 11px;
  border: 2px solid currentColor;
  border-radius: 3px;
}

.profile-setting-card__icon--signature::after {
  width: 7px;
  height: 7px;
  border-bottom: 2px solid currentColor;
  border-left: 2px solid currentColor;
  transform: translate(-3px, 7px) rotate(-45deg);
}

.profile-setting-card__icon--background::before {
  width: 18px;
  height: 15px;
  border: 2px solid currentColor;
  border-radius: 3px;
}

.profile-setting-card__icon--background::after {
  width: 9px;
  height: 5px;
  border-right: 2px solid currentColor;
  border-top: 2px solid currentColor;
  transform: translate(2px, 2px) rotate(-45deg);
}

.profile-setting-card__icon--rank::before {
  width: 15px;
  height: 15px;
  border: 2px solid currentColor;
  transform: rotate(45deg);
}

.profile-setting-card__icon--status::before {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.profile-setting-card__icon--status::after {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.profile-setting-card__icon--tokens::before {
  width: 15px;
  height: 15px;
  border: 2px solid currentColor;
  border-radius: 50%;
  box-shadow: 8px 7px 0 -5px currentColor;
}

.profile-setting-card__icon--border::before {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.profile-setting-card__icon--border::after {
  width: 19px;
  height: 2px;
  border-radius: 999px;
  background: currentColor;
  transform: rotate(-45deg);
}

.profile-setting-card__chevron {
  width: 9px;
  height: 9px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(45deg);
  transition: transform 140ms ease;
}

.profile-setting-card__summary[aria-expanded='true']
  .profile-setting-card__chevron {
  transform: rotate(225deg);
}

.profile-setting-card__body {
  border-top: 1px solid var(--border);
  background: rgba(6, 12, 22, 0.28);
}

@media (max-width: 720px) {
  .profile-setting-card__summary {
    grid-template-columns: 28px minmax(0, 1fr) 20px;
  }

  .profile-setting-card__value {
    display: none;
  }
}
</style>
