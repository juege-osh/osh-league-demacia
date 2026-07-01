<template>
  <div :class="['opgg-select', { 'is-disabled': disabled }]">
    <button
      class="opgg-select__trigger"
      type="button"
      :disabled="disabled"
      @click="toggleMenu"
    >
      <span class="opgg-select__icon">{{ selectedOption?.icon ?? '' }}</span>
      <span>{{ selectedOption?.label ?? '' }}</span>
      <span class="opgg-select__chevron">⌄</span>
    </button>

    <div
      v-if="isOpen"
      class="opgg-select__menu"
    >
      <button
        v-for="option in options"
        :key="option.value"
        :class="[
          'opgg-select__option',
          { 'is-active': option.value === modelValue },
        ]"
        type="button"
        @click="selectOption(option.value)"
      >
        <span class="opgg-select__icon">{{ option.icon ?? '' }}</span>
        <span>{{ option.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

export interface OpggSelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: string;
  iconPath?: string;
}

const props = defineProps<{
  modelValue: string;
  options: OpggSelectOption[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const isOpen = ref(false);
const selectedOption = computed(
  () => props.options.find((option) => option.value === props.modelValue) ?? props.options[0],
);

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      isOpen.value = false;
    }
  },
);

function toggleMenu() {
  if (props.disabled) {
    return;
  }

  isOpen.value = !isOpen.value;
}

function selectOption(value: string) {
  if (props.disabled) {
    return;
  }

  emit('update:modelValue', value);
  isOpen.value = false;
}
</script>
