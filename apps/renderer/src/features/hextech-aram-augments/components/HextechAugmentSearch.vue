<script setup lang="ts">
interface Props {
  disabled: boolean;
}

defineProps<Props>();
const searchQuery = defineModel<string>('searchQuery', { default: '' });
</script>

<template>
  <label class="augment-search">
    <span
      class="augment-search__icon"
      aria-hidden="true"
    />
    <input
      v-model.trim="searchQuery"
      type="search"
      placeholder="搜索强化符文名称、效果或关键词"
      :disabled="disabled"
    >
  </label>
</template>

<style scoped>
.augment-search {
  display: flex;
  align-items: center;
  min-height: 46px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgba(4, 10, 20, 0.5);
}
.augment-search:focus-within {
  border-color: rgba(55, 223, 240, 0.56);
}
.augment-search input {
  width: 100%;
  min-width: 0;
  padding: 11px 14px 11px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
}
.augment-search__icon {
  position: relative;
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin: 0 12px 0 16px;
  border: 2px solid var(--text-muted);
  border-radius: 50%;
}
.augment-search__icon::after {
  position: absolute;
  right: -5px;
  bottom: -3px;
  width: 7px;
  height: 2px;
  background: var(--text-muted);
  content: '';
  transform: rotate(45deg);
}
</style>
