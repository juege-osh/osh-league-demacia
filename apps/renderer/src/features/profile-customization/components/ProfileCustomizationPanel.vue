<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';

import ProfileSettingCard from './ProfileSettingCard.vue';
import { useProfileCustomization } from '../composables/useProfileCustomization';

const rankTiers = [
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
  'CHALLENGER',
];
const rankDivisions = ['IV', 'III', 'II', 'I'];
const availabilityOptions = [
  { value: 'online', label: '在线' },
  { value: 'away', label: '离开' },
  { value: 'dnd', label: '请勿打扰' },
  { value: 'mobile', label: '移动端' },
  { value: 'offline', label: '隐身' },
];

const {
  clearChallengeTokens,
  clearProfileBorder,
  errorMessage,
  isLoading,
  load,
  pendingAction,
  profile,
  update,
} = useProfileCustomization();

const expandedCard = shallowRef<string | null>(null);
const signature = shallowRef('');
const backgroundSkinId = shallowRef('0');
const availability = shallowRef('online');
const rankTier = shallowRef('ACTUAL');
const rankDivision = shallowRef('I');
const formError = shallowRef('');

const signatureSummary = computed(() => profile.value?.signature || '未设置');
const backgroundSummary = computed(() => {
  const id = profile.value?.backgroundSkinId;
  return id && id > 0 ? `皮肤 ID ${id}` : '客户端默认';
});
const rankSummary = computed(() => {
  if (!profile.value?.rankedLeagueTier) {
    return '真实段位';
  }

  return [profile.value.rankedLeagueTier, profile.value.rankedLeagueDivision]
    .filter(Boolean)
    .join(' ');
});
const availabilitySummary = computed(() => {
  return (
    availabilityOptions.find(
      (item) => item.value === profile.value?.availability,
    )?.label ??
    profile.value?.availability ??
    '在线'
  );
});
const isBusy = computed(() => pendingAction.value !== null);

watch(
  profile,
  (value) => {
    if (!value) {
      return;
    }

    signature.value = value.signature;
    backgroundSkinId.value = String(value.backgroundSkinId ?? 0);
    availability.value = value.availability;
    rankTier.value = value.rankedLeagueTier ?? 'ACTUAL';
    rankDivision.value = value.rankedLeagueDivision ?? 'I';
  },
  { immediate: true },
);

function toggleCard(card: string) {
  expandedCard.value = expandedCard.value === card ? null : card;
}

async function saveSignature() {
  await update('signature', { signature: signature.value.trim() });
}

async function saveBackground() {
  const nextId = Number(backgroundSkinId.value);
  if (!Number.isInteger(nextId) || nextId < 0) {
    formError.value = '背景皮肤 ID 必须是大于或等于 0 的整数。';
    return;
  }

  formError.value = '';
  await update('background', { backgroundSkinId: nextId || null });
}

async function saveRank() {
  await update('rank', {
    rankedLeagueTier: rankTier.value === 'ACTUAL' ? null : rankTier.value,
    rankedLeagueDivision:
      rankTier.value === 'ACTUAL' ? null : rankDivision.value,
  });
}

async function saveAvailability() {
  await update('availability', { availability: availability.value });
}

async function removeChallengeTokens() {
  await clearChallengeTokens();
}

async function removeProfileBorder() {
  await clearProfileBorder();
}
</script>

<template>
  <section class="profile-customization">
    <div class="profile-customization__header">
      <div>
        <h2>个人主页</h2>
        <p>修改客户端个人卡片的展示信息。</p>
      </div>
      <button
        class="profile-customization__refresh"
        type="button"
        :disabled="isLoading || isBusy"
        @click="load"
      >
        刷新
      </button>
    </div>

    <p
      v-if="errorMessage || formError"
      class="profile-customization__error"
      aria-live="polite"
    >
      {{ formError || errorMessage }}
    </p>

    <div
      v-if="isLoading"
      class="profile-customization__loading"
    >
      正在读取个人主页设置...
    </div>

    <div
      v-else
      class="profile-customization__list"
    >
      <ProfileSettingCard
        description="修改你个人卡片中的签名。"
        :expanded="expandedCard === 'signature'"
        icon="signature"
        :summary="signatureSummary"
        title="个人签名"
        @toggle="toggleCard('signature')"
      >
        <label class="profile-customization__field">
          <span>签名</span>
          <textarea
            v-model="signature"
            maxlength="128"
            placeholder="输入个人签名"
            rows="3"
          />
        </label>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__primary"
            type="button"
            :disabled="isBusy"
            @click="saveSignature"
          >
            {{ pendingAction === 'signature' ? '保存中...' : '保存签名' }}
          </button>
        </div>
      </ProfileSettingCard>

      <ProfileSettingCard
        description="修改个人主页背景皮肤图片。"
        :expanded="expandedCard === 'background'"
        icon="background"
        :summary="backgroundSummary"
        title="个人主页背景"
        @toggle="toggleCard('background')"
      >
        <label class="profile-customization__field">
          <span>背景皮肤 ID</span>
          <input
            v-model="backgroundSkinId"
            min="0"
            step="1"
            type="number"
          >
          <small>填写 0 恢复客户端默认背景。</small>
        </label>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__primary"
            type="button"
            :disabled="isBusy"
            @click="saveBackground"
          >
            {{ pendingAction === 'background' ? '应用中...' : '应用背景' }}
          </button>
        </div>
      </ProfileSettingCard>

      <ProfileSettingCard
        description="修改好友卡片中显示的段位。"
        :expanded="expandedCard === 'rank'"
        icon="rank"
        :summary="rankSummary"
        title="段位展示"
        @toggle="toggleCard('rank')"
      >
        <div class="profile-customization__field-grid">
          <label class="profile-customization__field">
            <span>段位</span>
            <select v-model="rankTier">
              <option value="ACTUAL">真实段位</option>
              <option
                v-for="tier in rankTiers"
                :key="tier"
                :value="tier"
              >
                {{ tier }}
              </option>
            </select>
          </label>
          <label class="profile-customization__field">
            <span>分段</span>
            <select
              v-model="rankDivision"
              :disabled="
                rankTier === 'ACTUAL' ||
                  ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(rankTier)
              "
            >
              <option
                v-for="division in rankDivisions"
                :key="division"
                :value="division"
              >
                {{ division }}
              </option>
            </select>
          </label>
        </div>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__primary"
            type="button"
            :disabled="isBusy"
            @click="saveRank"
          >
            {{ pendingAction === 'rank' ? '应用中...' : '应用段位展示' }}
          </button>
        </div>
      </ProfileSettingCard>

      <ProfileSettingCard
        description="修改你在好友列表中的在线状态。"
        :expanded="expandedCard === 'availability'"
        icon="status"
        :summary="availabilitySummary"
        title="在线状态"
        @toggle="toggleCard('availability')"
      >
        <label class="profile-customization__field">
          <span>状态</span>
          <select v-model="availability">
            <option
              v-for="option in availabilityOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__primary"
            type="button"
            :disabled="isBusy"
            @click="saveAvailability"
          >
            {{ pendingAction === 'availability' ? '保存中...' : '保存状态' }}
          </button>
        </div>
      </ProfileSettingCard>

      <ProfileSettingCard
        description="卸下个人卡片中展示的所有勋章。"
        :expanded="expandedCard === 'tokens'"
        icon="tokens"
        summary="一键卸下"
        title="卸下勋章"
        @toggle="toggleCard('tokens')"
      >
        <p class="profile-customization__notice">
          此操作会清空当前展示的挑战勋章。
        </p>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__secondary"
            type="button"
            :disabled="isBusy"
            @click="removeChallengeTokens"
          >
            {{ pendingAction === 'challengeTokens' ? '卸下中...' : '卸下勋章' }}
          </button>
        </div>
      </ProfileSettingCard>

      <ProfileSettingCard
        description="卸下个人卡片中展示的头像框。"
        :expanded="expandedCard === 'border'"
        icon="border"
        summary="一键卸下"
        title="卸下头像框"
        @toggle="toggleCard('border')"
      >
        <p class="profile-customization__notice">
          此操作会清空客户端当前装备的个人主页旗帜外观。
        </p>
        <div class="profile-customization__actions">
          <button
            class="profile-customization__secondary"
            type="button"
            :disabled="isBusy"
            @click="removeProfileBorder"
          >
            {{ pendingAction === 'profileBorder' ? '卸下中...' : '卸下头像框' }}
          </button>
        </div>
      </ProfileSettingCard>
    </div>
  </section>
</template>

<style scoped>
.profile-customization {
  display: grid;
  gap: 12px;
}
.profile-customization__header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
}
.profile-customization__header h2 {
  margin: 0 0 4px;
  font-size: 1.25rem;
}
.profile-customization__header p,
.profile-customization__notice {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.86rem;
}
.profile-customization__refresh,
.profile-customization__primary,
.profile-customization__secondary {
  min-height: 40px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  font-weight: 700;
  cursor: pointer;
}
.profile-customization__refresh,
.profile-customization__secondary {
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-primary);
}
.profile-customization__primary {
  border: 1px solid rgba(55, 223, 240, 0.6);
  background: rgba(55, 223, 240, 0.12);
  color: #a8f5fb;
}
.profile-customization__refresh:hover:not(:disabled),
.profile-customization__secondary:hover:not(:disabled) {
  border-color: rgba(55, 223, 240, 0.65);
  background: rgba(55, 223, 240, 0.08);
}
.profile-customization__primary:hover:not(:disabled) {
  background: rgba(55, 223, 240, 0.2);
}
.profile-customization__refresh:disabled,
.profile-customization__primary:disabled,
.profile-customization__secondary:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.profile-customization__error,
.profile-customization__loading {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(240, 107, 107, 0.4);
  border-radius: var(--radius-sm);
  background: rgba(240, 107, 107, 0.08);
  color: #ffb4b4;
}
.profile-customization__loading {
  border-color: var(--border);
  background: rgba(255, 255, 255, 0.035);
  color: var(--text-secondary);
}
.profile-customization__list,
.profile-customization__field,
.profile-customization__field-grid {
  display: grid;
  gap: 10px;
}
.profile-customization__field {
  color: var(--text-primary);
  font-weight: 600;
}
.profile-customization__field input,
.profile-customization__field select,
.profile-customization__field textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 12, 22, 0.82);
  color: var(--text-primary);
  font: inherit;
}
.profile-customization__field textarea {
  resize: vertical;
}
.profile-customization__field small {
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 400;
}
.profile-customization__field-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.profile-customization__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
:deep(.profile-setting-card__body) {
  display: grid;
  gap: 16px;
  padding: 18px 18px 18px 56px;
}
@media (max-width: 720px) {
  .profile-customization__header {
    align-items: start;
  }
  .profile-customization__field-grid {
    grid-template-columns: 1fr;
  }
  :deep(.profile-setting-card__body) {
    padding-left: 18px;
  }
}
</style>
