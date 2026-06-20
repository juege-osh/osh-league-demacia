<template>
  <section
    v-if="errorMessage"
    class="page-panel error-boundary"
  >
    <p class="eyebrow">
      Runtime Error
    </p>
    <h1>页面渲染失败</h1>
    <p>{{ errorMessage }}</p>
    <pre v-if="errorStack">{{ errorStack }}</pre>
    <button
      class="settings-submit"
      type="button"
      @click="reload"
    >
      重新加载页面
    </button>
  </section>
  <slot v-else />
</template>

<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue';

const errorMessage = ref('');
const errorStack = ref('');

onErrorCaptured((error) => {
  errorMessage.value = error instanceof Error ? error.message : String(error);
  errorStack.value = error instanceof Error ? error.stack ?? '' : '';
  return false;
});

function reload() {
  window.location.reload();
}
</script>
