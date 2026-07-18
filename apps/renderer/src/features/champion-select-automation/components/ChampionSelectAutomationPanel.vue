<script setup lang="ts">
import type {
  ChampionSelectHoverPreferences,
  ChampionSelectPosition,
  LeagueChampionOptionDto,
} from '@league-demacia/shared';
import { computed, onMounted, ref, shallowRef } from 'vue';

import { useSettingsStore } from '@/stores/settings';

import ChampionPoolField from './ChampionPoolField.vue';
import ChampionPoolPickerDialog from './ChampionPoolPickerDialog.vue';
import HoverAutomationControls from './HoverAutomationControls.vue';
import { loadChampionCatalog } from '../services/champion-catalog';

type ChampionPoolTarget = 'default' | ChampionSelectPosition;

const positionFields: Array<{ key: ChampionSelectPosition; label: string }> = [
  { key: 'TOP', label: '上路' },
  { key: 'JUNGLE', label: '打野' },
  { key: 'MIDDLE', label: '中路' },
  { key: 'BOTTOM', label: '下路' },
  { key: 'UTILITY', label: '辅助' },
];

const settingsStore = useSettingsStore();
const champions = ref<LeagueChampionOptionDto[]>([]);
const activePoolTarget = shallowRef<ChampionPoolTarget | null>(null);
const isReadyCheckExpanded = shallowRef(false);
const isTradeExpanded = shallowRef(true);
const isBanExpanded = shallowRef(true);
const isHoverExpanded = shallowRef(true);
const activeBanTarget = shallowRef<ChampionPoolTarget | null>(null);
const automation = computed(() => settingsStore.automationStatus);
const hoverPreferences = computed(() => automation.value.hoverPreferences);
const banPreferences = computed(() => automation.value.banPreferences);
const hasBanCandidate = computed(() => {
  if (banPreferences.value.defaultChampionId) {
    return true;
  }

  return Object.values(banPreferences.value.championIdByPosition).some(Boolean);
});
const hasDefaultHoverCandidates = computed(
  () => hoverPreferences.value.defaultChampionIds.length > 0,
);
const hasHoverPositionOverrides = computed(() =>
  Object.values(hoverPreferences.value.championIdsByPosition).some(
    (championIds) => championIds.length > 0,
  ),
);
const hasBanPositionOverrides = computed(() =>
  Object.values(banPreferences.value.championIdByPosition).some(Boolean),
);
const activePoolChampionIds = computed<number[]>({
  get: () => {
    if (activePoolTarget.value === 'default') {
      return hoverPreferences.value.defaultChampionIds;
    }

    if (activePoolTarget.value) {
      return hoverPreferences.value.championIdsByPosition[
        activePoolTarget.value
      ];
    }

    return [];
  },
  set: (championIds) => {
    if (activePoolTarget.value) {
      void updateChampionPool(activePoolTarget.value, championIds);
    }
  },
});
const activePoolTitle = computed(() => {
  if (activePoolTarget.value === 'default') {
    return '默认亮起英雄';
  }

  return `${positionFields.find((field) => field.key === activePoolTarget.value)?.label ?? ''}候选英雄`;
});
const activeBanChampionIds = computed<number[]>({
  get: () => {
    if (activeBanTarget.value === 'default') {
      return banPreferences.value.defaultChampionId
        ? [banPreferences.value.defaultChampionId]
        : [];
    }

    if (activeBanTarget.value) {
      const championId =
        banPreferences.value.championIdByPosition[activeBanTarget.value];
      return championId ? [championId] : [];
    }

    return [];
  },
  set: (championIds) => {
    if (activeBanTarget.value) {
      void updateBanChampion(activeBanTarget.value, championIds[0] ?? null);
    }
  },
});
const activeBanTitle = computed(() => {
  if (activeBanTarget.value === 'default') {
    return '默认禁用英雄';
  }

  return `${positionFields.find((field) => field.key === activeBanTarget.value)?.label ?? ''}禁用英雄`;
});

function openChampionPicker(target: ChampionPoolTarget) {
  activePoolTarget.value = target;
}

// 按位置配置只在该位置有专属英雄时才视为覆盖默认配置，用于突出优先级关系。
function hasHoverPositionOverride(position: ChampionSelectPosition) {
  return hoverPreferences.value.championIdsByPosition[position].length > 0;
}

function hasBanPositionOverride(position: ChampionSelectPosition) {
  return Boolean(banPreferences.value.championIdByPosition[position]);
}

function closeChampionPicker() {
  activePoolTarget.value = null;
}

function openBanPicker(target: ChampionPoolTarget) {
  activeBanTarget.value = target;
}

function closeBanPicker() {
  activeBanTarget.value = null;
}

async function updateChampionPool(
  target: ChampionPoolTarget,
  championIds: number[],
) {
  const nextPreferences = clonePreferences(hoverPreferences.value);

  if (target === 'default') {
    nextPreferences.defaultChampionIds = championIds;
  } else {
    nextPreferences.championIdsByPosition[target] = championIds;
  }

  await settingsStore.updateChampionSelectAutomation({
    hoverPreferences: nextPreferences,
  });
}

async function toggleChampionTradeRequests() {
  await settingsStore.updateChampionSelectAutomation({
    autoAcceptChampionTradeRequestsEnabled:
      !automation.value.autoAcceptChampionTradeRequestsEnabled,
  });
}

async function toggleReadyCheck() {
  await settingsStore.setAutoAcceptEnabled(!automation.value.autoAcceptEnabled);
}

async function updateReadyCheckDelay(event: Event) {
  const target = event.target as HTMLInputElement;
  await settingsStore.updateChampionSelectAutomation({
    autoAcceptReadyCheckDelaySeconds: Number(target.value),
  });
}

async function togglePositionSwapRequests() {
  await settingsStore.updateChampionSelectAutomation({
    autoAcceptPositionSwapRequestsEnabled:
      !automation.value.autoAcceptPositionSwapRequestsEnabled,
  });
}

async function toggleAutoHover() {
  await settingsStore.updateChampionSelectAutomation({
    autoHoverChampionEnabled: !automation.value.autoHoverChampionEnabled,
  });
}

async function toggleLockHoverAtTimerEnd() {
  await settingsStore.updateChampionSelectAutomation({
    lockHoverChampionAtTimerEnd: !automation.value.lockHoverChampionAtTimerEnd,
  });
}

async function restoreHoverDefaults() {
  await settingsStore.updateChampionSelectAutomation({
    autoHoverChampionEnabled: false,
    lockHoverChampionAtTimerEnd: false,
    hoverPreferences: {
      defaultChampionIds: [],
      championIdsByPosition: {
        TOP: [],
        JUNGLE: [],
        MIDDLE: [],
        BOTTOM: [],
        UTILITY: [],
      },
    },
  });
}

async function updateBanChampion(
  target: ChampionPoolTarget,
  championId: number | null,
) {
  const nextPreferences = cloneBanPreferences(banPreferences.value);
  if (target === 'default') {
    nextPreferences.defaultChampionId = championId;
  } else {
    nextPreferences.championIdByPosition[target] = championId;
  }

  await settingsStore.updateChampionSelectAutomation({
    banPreferences: nextPreferences,
  });
}

async function toggleAutoBan() {
  await settingsStore.updateChampionSelectAutomation({
    autoBanChampionEnabled: !automation.value.autoBanChampionEnabled,
  });
}

async function updateBanDelay(event: Event) {
  await settingsStore.updateChampionSelectAutomation({
    autoBanChampionDelaySeconds: Number(
      (event.target as HTMLInputElement).value,
    ),
  });
}

async function toggleTeammatePreselectProtection() {
  await settingsStore.updateChampionSelectAutomation({
    skipAutoBanWhenTeammatePreselected:
      !automation.value.skipAutoBanWhenTeammatePreselected,
  });
}

async function restoreAutoBanDefaults() {
  await settingsStore.updateChampionSelectAutomation({
    autoBanChampionEnabled: false,
    autoBanChampionDelaySeconds: 0,
    skipAutoBanWhenTeammatePreselected: false,
    banPreferences: {
      defaultChampionId: null,
      championIdByPosition: {
        TOP: null,
        JUNGLE: null,
        MIDDLE: null,
        BOTTOM: null,
        UTILITY: null,
      },
    },
  });
}

function clonePreferences(
  preferences: ChampionSelectHoverPreferences,
): ChampionSelectHoverPreferences {
  return {
    defaultChampionIds: [...preferences.defaultChampionIds],
    championIdsByPosition: {
      TOP: [...preferences.championIdsByPosition.TOP],
      JUNGLE: [...preferences.championIdsByPosition.JUNGLE],
      MIDDLE: [...preferences.championIdsByPosition.MIDDLE],
      BOTTOM: [...preferences.championIdsByPosition.BOTTOM],
      UTILITY: [...preferences.championIdsByPosition.UTILITY],
    },
  };
}

function cloneBanPreferences(preferences: typeof banPreferences.value) {
  return {
    defaultChampionId: preferences.defaultChampionId,
    championIdByPosition: {
      TOP: preferences.championIdByPosition.TOP,
      JUNGLE: preferences.championIdByPosition.JUNGLE,
      MIDDLE: preferences.championIdByPosition.MIDDLE,
      BOTTOM: preferences.championIdByPosition.BOTTOM,
      UTILITY: preferences.championIdByPosition.UTILITY,
    },
  };
}

onMounted(() => {
  void Promise.all([settingsStore.hydrate(), loadChampionCatalog()]).then(
    ([, catalogResult]) => {
      if (catalogResult.ok) {
        champions.value = catalogResult.data;
      }
    },
  );
});
</script>

<template>
  <section class="champ-select-automation">
    <section class="automation-card automation-card--ban">
      <button
        class="automation-card__summary"
        type="button"
        :aria-expanded="isBanExpanded"
        @click="isBanExpanded = !isBanExpanded"
      >
        <span class="automation-card__icon automation-card__icon--ban" />
        <span class="automation-card__copy">
          <strong>自动禁用英雄</strong>
          <span>进入禁用阶段后，按位置优先禁用配置的英雄。</span>
        </span>
        <span class="automation-card__state">
          {{ automation.autoBanChampionEnabled ? '已启用' : '未启用' }}
        </span>
        <span class="automation-card__chevron" />
      </button>

      <div
        v-if="isBanExpanded"
        class="automation-card__body automation-card__body--hover"
      >
        <section
          class="automation-preference-section automation-preference-section--primary"
        >
          <div class="automation-preference-section__heading">
            <div>
              <h3>默认设置</h3>
              <p>未配置位置或未识别到位置时使用。</p>
            </div>
          </div>
          <ChampionPoolField
            :champion-ids="
              banPreferences.defaultChampionId
                ? [banPreferences.defaultChampionId]
                : []
            "
            :champions="champions"
            :highlighted="true"
            label="默认禁用"
            @open="openBanPicker('default')"
          />
        </section>

        <section
          :class="[
            'automation-preference-section',
            'automation-preference-section--muted',
            {
              'automation-preference-section--active':
                hasBanPositionOverrides,
            },
          ]"
        >
          <div class="automation-preference-section__heading">
            <div>
              <h3>按位置设置</h3>
              <p>位置已配置时优先禁用对应英雄，否则使用默认禁用英雄。</p>
            </div>
          </div>
          <div class="automation-position-list">
            <ChampionPoolField
              v-for="field in positionFields"
              :key="field.key"
              :champion-ids="
                banPreferences.championIdByPosition[field.key]
                  ? [banPreferences.championIdByPosition[field.key]!]
                  : []
              "
              :champions="champions"
              :highlighted="hasBanPositionOverride(field.key)"
              :label="field.label"
              :muted="!hasBanPositionOverride(field.key)"
              @open="openBanPicker(field.key)"
            />
          </div>
        </section>

        <label class="automation-delay-field">
          <span>进入禁用阶段后延迟（秒）</span>
          <input
            :value="automation.autoBanChampionDelaySeconds"
            max="30"
            min="0"
            type="number"
            @change="updateBanDelay"
          >
        </label>

        <div class="automation-toggle-row">
          <div>
            <strong>队友预选目标时空 Ban</strong>
            <p>队友已预选当前禁用目标时，不提交禁用，避免误 Ban 队友英雄。</p>
          </div>
          <button
            :class="[
              'automation-toggle',
              { 'is-on': automation.skipAutoBanWhenTeammatePreselected },
            ]"
            type="button"
            :aria-pressed="automation.skipAutoBanWhenTeammatePreselected"
            @click="toggleTeammatePreselectProtection"
          >
            <span />
          </button>
        </div>

        <div class="automation-toggle-row automation-toggle-row--highlight">
          <div>
            <strong>启用自动禁用</strong>
            <p v-if="hasBanCandidate">
              仅在本地禁用动作可执行时提交，不影响队友。
            </p>
            <p v-else>
              请先设置默认禁用英雄或任意位置的禁用英雄。
            </p>
          </div>
          <button
            :class="[
              'automation-toggle',
              { 'is-on': automation.autoBanChampionEnabled },
            ]"
            :disabled="!hasBanCandidate"
            type="button"
            :aria-pressed="automation.autoBanChampionEnabled"
            @click="toggleAutoBan"
          >
            <span />
          </button>
        </div>

        <div class="automation-card__footer">
          <button
            class="automation-reset-button"
            type="button"
            @click="restoreAutoBanDefaults"
          >
            恢复默认
          </button>
        </div>
      </div>
    </section>

    <section class="automation-card">
      <button
        class="automation-card__summary"
        type="button"
        :aria-expanded="isReadyCheckExpanded"
        @click="isReadyCheckExpanded = !isReadyCheckExpanded"
      >
        <span class="automation-card__icon automation-card__icon--check" />
        <span class="automation-card__copy">
          <strong>自动接受对局</strong>
          <span>在设置的等待时间后自动接受匹配确认。</span>
        </span>
        <span class="automation-card__state">
          {{ automation.autoAcceptEnabled ? '已启用' : '未启用' }}
        </span>
        <span class="automation-card__chevron" />
      </button>

      <div
        v-if="isReadyCheckExpanded"
        class="automation-card__body"
      >
        <label class="automation-delay-field">
          <span>匹配确认延迟（秒）</span>
          <input
            :value="automation.autoAcceptReadyCheckDelaySeconds"
            max="30"
            min="0"
            type="number"
            @change="updateReadyCheckDelay"
          >
        </label>
        <div class="automation-toggle-row">
          <div>
            <strong>启用自动接受对局</strong>
            <p>仅在匹配确认仍处于等待状态时执行。</p>
          </div>
          <button
            :class="[
              'automation-toggle',
              { 'is-on': automation.autoAcceptEnabled },
            ]"
            type="button"
            :aria-pressed="automation.autoAcceptEnabled"
            @click="toggleReadyCheck"
          >
            <span />
          </button>
        </div>
      </div>
    </section>

    <section class="automation-card">
      <button
        class="automation-card__summary"
        type="button"
        :aria-expanded="isTradeExpanded"
        @click="isTradeExpanded = !isTradeExpanded"
      >
        <span class="automation-card__icon automation-card__icon--exchange" />
        <span class="automation-card__copy">
          <strong>自动接受交换请求</strong>
          <span>按类型自动接受队友发来的选人交换请求。</span>
        </span>
        <span class="automation-card__state">
          {{
            automation.autoAcceptChampionTradeRequestsEnabled ||
              automation.autoAcceptPositionSwapRequestsEnabled
              ? '已启用'
              : '未启用'
          }}
        </span>
        <span class="automation-card__chevron" />
      </button>

      <div
        v-if="isTradeExpanded"
        class="automation-card__body"
      >
        <div class="automation-toggle-row">
          <div>
            <strong>自动接受楼层交换请求</strong>
            <p>接受队友发送的位置交换请求。</p>
          </div>
          <button
            :class="[
              'automation-toggle',
              { 'is-on': automation.autoAcceptPositionSwapRequestsEnabled },
            ]"
            type="button"
            :aria-pressed="automation.autoAcceptPositionSwapRequestsEnabled"
            @click="togglePositionSwapRequests"
          >
            <span />
          </button>
        </div>
        <div class="automation-toggle-row">
          <div>
            <strong>自动接受英雄交换请求</strong>
            <p>接受队友发送的英雄交换请求。</p>
          </div>
          <button
            :class="[
              'automation-toggle',
              { 'is-on': automation.autoAcceptChampionTradeRequestsEnabled },
            ]"
            type="button"
            :aria-pressed="automation.autoAcceptChampionTradeRequestsEnabled"
            @click="toggleChampionTradeRequests"
          >
            <span />
          </button>
        </div>
      </div>
    </section>

    <section class="automation-card">
      <button
        class="automation-card__summary"
        type="button"
        :aria-expanded="isHoverExpanded"
        @click="isHoverExpanded = !isHoverExpanded"
      >
        <span class="automation-card__icon automation-card__icon--spark" />
        <span class="automation-card__copy">
          <strong>自动亮起英雄</strong>
          <span>在本轮选人时预选候选英雄，不会自动锁定。</span>
        </span>
        <span class="automation-card__state">
          {{ automation.autoHoverChampionEnabled ? '已启用' : '未启用' }}
        </span>
        <span class="automation-card__chevron" />
      </button>

      <div
        v-if="isHoverExpanded"
        class="automation-card__body automation-card__body--hover"
      >
        <section
          class="automation-preference-section automation-preference-section--primary"
        >
          <div class="automation-preference-section__heading">
            <div>
              <h3 title="按位置候选不可用或未识别位置时，自动回退到默认候选。">
                默认设置（必填）
              </h3>
              <p>所有模式可用；按位置候选不可用时作为兜底。</p>
            </div>
          </div>
          <ChampionPoolField
            :champion-ids="hoverPreferences.defaultChampionIds"
            :champions="champions"
            :highlighted="true"
            label="默认候选"
            @open="openChampionPicker('default')"
          />
        </section>

        <section
          :class="[
            'automation-preference-section',
            'automation-preference-section--muted',
            {
              'automation-preference-section--active':
                hasHoverPositionOverrides,
            },
          ]"
        >
          <div class="automation-preference-section__heading">
            <div>
              <h3>按位置设置</h3>
              <p>仅在可识别分路时覆盖默认候选；默认候选始终保留。</p>
            </div>
          </div>
          <div class="automation-position-list">
            <ChampionPoolField
              v-for="field in positionFields"
              :key="field.key"
              :champion-ids="hoverPreferences.championIdsByPosition[field.key]"
              :champions="champions"
              :highlighted="hasHoverPositionOverride(field.key)"
              :label="field.label"
              :muted="!hasHoverPositionOverride(field.key)"
              @open="openChampionPicker(field.key)"
            />
          </div>
        </section>

        <HoverAutomationControls
          :can-enable="hasDefaultHoverCandidates"
          :enabled="automation.autoHoverChampionEnabled"
          :lock-at-timer-end="automation.lockHoverChampionAtTimerEnd"
          @restore="restoreHoverDefaults"
          @toggle-enabled="toggleAutoHover"
          @toggle-lock-at-timer-end="toggleLockHoverAtTimerEnd"
        />
      </div>
    </section>

    <ChampionPoolPickerDialog
      v-if="activePoolTarget"
      :model-value="activePoolChampionIds"
      :champions="champions"
      :title="activePoolTitle"
      @update:model-value="activePoolChampionIds = $event"
      @close="closeChampionPicker"
    />
    <ChampionPoolPickerDialog
      v-if="activeBanTarget"
      v-model="activeBanChampionIds"
      :champions="champions"
      :max-selections="1"
      :title="activeBanTitle"
      @close="closeBanPicker"
    />
  </section>
</template>

<style scoped>
.champ-select-automation {
  display: grid;
  gap: 12px;
}

.automation-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.035);
}

.automation-card--ban {
  order: 10;
}

.automation-card__summary {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto 24px;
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

.automation-card__summary:hover,
.automation-card__summary:focus-visible {
  background: rgba(255, 255, 255, 0.045);
  outline: none;
}

.automation-card__copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.automation-card__copy strong {
  font-size: 0.98rem;
}

.automation-card__copy span,
.automation-card__state,
.automation-toggle-row p,
.automation-preference-section__heading p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.84rem;
}

.automation-card__state {
  white-space: nowrap;
}

.automation-card__chevron {
  width: 9px;
  height: 9px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(45deg);
  transition: transform 140ms ease;
}

.automation-card__summary[aria-expanded='true'] .automation-card__chevron {
  transform: rotate(225deg);
}

.automation-card__icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  color: #37dff0;
}

.automation-card__icon::before,
.automation-card__icon::after {
  position: absolute;
  content: '';
}

.automation-card__icon--exchange::before {
  width: 18px;
  height: 2px;
  border-radius: 999px;
  background: currentColor;
  box-shadow: 0 8px 0 currentColor;
}

.automation-card__icon--check::before {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.automation-card__icon--check::after {
  width: 9px;
  height: 5px;
  border-bottom: 2px solid currentColor;
  border-left: 2px solid currentColor;
  transform: translateY(-1px) rotate(-45deg);
}

.automation-card__icon--exchange::after {
  width: 7px;
  height: 7px;
  border-right: 2px solid currentColor;
  border-top: 2px solid currentColor;
  box-shadow: -12px 8px 0 -1px currentColor;
  transform: translate(6px, -4px) rotate(45deg);
}

.automation-card__icon--spark::before {
  width: 18px;
  height: 18px;
  background: currentColor;
  clip-path: polygon(
    50% 0,
    62% 36%,
    100% 50%,
    62% 64%,
    50% 100%,
    38% 64%,
    0 50%,
    38% 36%
  );
}

.automation-card__icon--ban::before {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.automation-card__icon--ban::after {
  width: 16px;
  height: 2px;
  border-radius: 999px;
  background: currentColor;
  transform: rotate(-45deg);
}

.automation-card__body {
  display: grid;
  gap: 1px;
  border-top: 1px solid var(--border);
  background: rgba(6, 12, 22, 0.28);
}

.automation-card__body--hover {
  gap: 0;
}

.automation-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 76px;
  padding: 14px 18px 14px 56px;
  border-bottom: 1px solid var(--border);
}

.automation-delay-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(160px, 260px);
  align-items: center;
  gap: 16px;
  padding: 18px 18px 18px 56px;
  border-bottom: 1px solid var(--border);
  color: var(--text-primary);
  font-weight: 600;
}

.automation-delay-field input {
  min-height: 42px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 12, 22, 0.62);
  color: var(--text-primary);
}

.automation-toggle-row strong {
  color: var(--text-primary);
}

.automation-toggle-row--highlight {
  margin: 16px;
  min-height: 64px;
  padding: 12px 14px;
  border: 1px solid rgba(55, 223, 240, 0.28);
  border-radius: var(--radius-sm);
  background: rgba(55, 223, 240, 0.05);
}

.automation-card__footer {
  display: flex;
  justify-content: flex-end;
  padding: 0 16px 16px;
}

.automation-reset-button {
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}

.automation-reset-button:hover,
.automation-reset-button:focus-visible {
  border-color: rgba(55, 223, 240, 0.65);
  background: rgba(55, 223, 240, 0.1);
  outline: none;
}

.automation-toggle {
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

.automation-toggle span {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--text-secondary);
  transition: transform 140ms ease;
}

.automation-toggle.is-on {
  border-color: rgba(55, 223, 240, 0.5);
  background: rgba(55, 223, 240, 0.28);
}

.automation-toggle.is-on span {
  background: #37dff0;
  transform: translateX(22px);
}

.automation-toggle:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.automation-preference-section {
  display: grid;
  gap: 14px;
  padding: 18px 18px 20px 56px;
  border-bottom: 1px solid var(--border);
}

.automation-preference-section--primary {
  background:
    linear-gradient(
      90deg,
      rgba(55, 223, 240, 0.12),
      rgba(55, 223, 240, 0.04) 38%,
      rgba(255, 255, 255, 0.02)
    );
}

.automation-preference-section--muted {
  background: rgba(255, 255, 255, 0.018);
}

.automation-preference-section--muted .automation-preference-section__heading {
  opacity: 0.72;
}

.automation-preference-section--active {
  background:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.03),
      rgba(55, 223, 240, 0.04)
    );
}

.automation-preference-section--active .automation-preference-section__heading {
  opacity: 1;
}

.automation-preference-section__heading h3 {
  margin: 0 0 4px;
  font-size: 1rem;
}

.automation-position-list {
  display: grid;
  gap: 10px;
}

@media (max-width: 700px) {
  .automation-card__summary {
    grid-template-columns: 28px minmax(0, 1fr) 18px;
  }

  .automation-card__state {
    display: none;
  }

  .automation-toggle-row,
  .automation-preference-section,
  .automation-delay-field {
    padding-left: 16px;
  }

  .automation-delay-field {
    grid-template-columns: 1fr;
  }
}
</style>
