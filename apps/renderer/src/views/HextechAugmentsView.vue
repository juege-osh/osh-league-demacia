<script setup lang="ts">
import HextechAugmentExplorer from '@/features/hextech-aram-augments/components/HextechAugmentExplorer.vue';
</script>

<template>
  <section class="page-panel hextech-augments-view">
    <header class="hextech-augments-view__header">
      <div>
        <p class="eyebrow">
          ARAM: Mayhem
        </p>
        <h1>海克斯科技大乱斗</h1>
        <p>查询局内强化符文的效果与品质，数据无需连接英雄联盟客户端。</p>
      </div>
      <span class="hextech-augments-view__badge">强化符文查询</span>
    </header>
    <HextechAugmentExplorer />
  </section>
</template>

<style scoped>
.hextech-augments-view {
  grid-template-rows: auto minmax(0, 1fr);
  gap: 18px;
  height: calc(100vh - 24px);
  min-height: 0;
  overflow: hidden;
}
.hextech-augments-view__header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
.hextech-augments-view__header h1 {
  margin: 7px 0 8px;
  font-size: 1.85rem;
  line-height: 1.1;
  letter-spacing: 0;
}
.hextech-augments-view__header p:not(.eyebrow) {
  max-width: 680px;
  font-size: 0.88rem;
}
.hextech-augments-view__badge {
  flex: 0 0 auto;
  padding: 7px 10px;
  border: 1px solid rgba(55, 223, 240, 0.34);
  border-radius: 6px;
  background: rgba(55, 223, 240, 0.08);
  color: #9eeaf2;
  font-size: 0.76rem;
  font-weight: 800;
}
@media (max-width: 760px) {
  .hextech-augments-view {
    height: auto;
    overflow: visible;
  }
  .hextech-augments-view__header {
    align-items: flex-start;
    flex-direction: column;
  }
  .hextech-augments-view__badge {
    display: none;
  }
}
</style>
