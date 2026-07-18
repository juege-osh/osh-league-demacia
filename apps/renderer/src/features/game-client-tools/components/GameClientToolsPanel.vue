<script setup lang="ts">
import type { Result } from '@league-demacia/shared';
import { computed, onMounted, shallowRef } from 'vue';

import { getBridge } from '@/lib/bridge';
import { useSettingsStore } from '@/stores/settings';

import GameClientToolCard from './GameClientToolCard.vue';

type Feedback = {
  tone: 'success' | 'error';
  text: string;
};

const settingsStore = useSettingsStore();
const lobbyName = shallowRef('');
const lobbyPassword = shallowRef('');
const spectateName = shallowRef('');
const isPracticeExpanded = shallowRef(false);
const isSpectateExpanded = shallowRef(false);
const isCreatingPractice = shallowRef(false);
const isLaunchingSpectate = shallowRef(false);
const isChangingSettingsLock = shallowRef(false);
const isRepairingWindow = shallowRef(false);
const isRestartingClient = shallowRef(false);
const gameSettingsLock = shallowRef<{
  available: boolean;
  locked: boolean;
} | null>(null);
const feedback = shallowRef<Feedback | null>(null);

const automation = computed(() => settingsStore.automationStatus);
const gameSettingsLockAvailable = computed(
  () => gameSettingsLock.value?.available === true,
);
const gameSettingsLockState = computed(() => {
  if (!gameSettingsLockAvailable.value) {
    return '不可用';
  }

  return gameSettingsLock.value?.locked ? '已锁定' : '未锁定';
});

async function loadGameSettingsLock() {
  const result = await getBridge().getGameSettingsLockStatus();
  if (result.ok) {
    gameSettingsLock.value = result.data;
  }
}

async function toggleAutoReconnect() {
  const result = await settingsStore.updateChampionSelectAutomation({
    autoReconnectEnabled: !automation.value.autoReconnectEnabled,
  });
  reportResult(result, '自动重连设置已更新。');
}

async function createPracticeLobby() {
  if (!lobbyName.value.trim()) {
    feedback.value = { tone: 'error', text: '请先填写练习房名称。' };
    return;
  }

  isCreatingPractice.value = true;
  try {
    const result = await getBridge().createPracticeLobby(
      lobbyName.value,
      lobbyPassword.value,
    );
    reportResult(result, '已创建 5v5 练习模式房间。');
  } finally {
    isCreatingPractice.value = false;
  }
}

async function launchSpectate() {
  if (!spectateName.value.trim()) {
    feedback.value = { tone: 'error', text: '请先填写要观战的召唤师名称。' };
    return;
  }

  isLaunchingSpectate.value = true;
  try {
    const result = await getBridge().spectateSummoner(spectateName.value);
    reportResult(result, '已向客户端发起观战请求。');
  } finally {
    isLaunchingSpectate.value = false;
  }
}

async function toggleGameSettingsLock() {
  if (!gameSettingsLockAvailable.value || !gameSettingsLock.value) {
    return;
  }

  isChangingSettingsLock.value = true;
  try {
    const result = await getBridge().setGameSettingsLocked(
      !gameSettingsLock.value.locked,
    );
    if (result.ok) {
      gameSettingsLock.value = result.data;
    }
    reportResult(
      result,
      result.ok && result.data.locked ? '游戏设置已锁定。' : '游戏设置已解锁。',
    );
  } finally {
    isChangingSettingsLock.value = false;
  }
}

async function repairClientWindow() {
  isRepairingWindow.value = true;
  try {
    const result = await getBridge().repairLeagueClientWindow();
    reportResult(result, '客户端窗口已重置。');
  } finally {
    isRepairingWindow.value = false;
  }
}

async function restartClient() {
  isRestartingClient.value = true;
  try {
    const result = await getBridge().restartLeagueClient();
    reportResult(result, '客户端正在重启。');
  } finally {
    isRestartingClient.value = false;
  }
}

function reportResult<T>(result: Result<T>, successText: string) {
  feedback.value = result.ok
    ? { tone: 'success', text: successText }
    : { tone: 'error', text: result.error.message };
}

onMounted(() => {
  void Promise.all([settingsStore.hydrate(), loadGameSettingsLock()]);
});
</script>

<template>
  <section class="game-client-tools">
    <header class="game-client-tools__header">
      <p class="game-client-tools__eyebrow">游戏与客户端</p>
      <h2 class="game-client-tools__title">游戏工具</h2>
    </header>

    <div class="game-client-tools__cards">
      <GameClientToolCard
        description="游戏异常退出后，在重连阶段持续尝试恢复对局。"
        :state="automation.autoReconnectEnabled ? '已启用' : '未启用'"
        title="自动重连"
      >
        <div class="tool-row">
          <span>启用自动重连</span>
          <button
            :class="[
              'tool-toggle',
              { 'is-on': automation.autoReconnectEnabled },
            ]"
            type="button"
            :aria-pressed="automation.autoReconnectEnabled"
            @click="toggleAutoReconnect"
          >
            <span />
          </button>
        </div>
      </GameClientToolCard>

      <GameClientToolCard
        description="创建仅限人机玩家加入的峡谷之巅 5v5 练习房。"
        :expanded="isPracticeExpanded"
        expandable
        title="创建 5v5 练习模式"
        @toggle="isPracticeExpanded = !isPracticeExpanded"
      >
        <form class="tool-form" @submit.prevent="createPracticeLobby">
          <label class="tool-field">
            <span>房间名称</span>
            <input
              v-model="lobbyName"
              autocomplete="off"
              maxlength="48"
              required
            />
          </label>
          <label class="tool-field">
            <span>房间密码</span>
            <input
              v-model="lobbyPassword"
              autocomplete="off"
              maxlength="32"
              type="password"
            />
          </label>
          <button
            class="tool-button tool-button--primary"
            :disabled="isCreatingPractice"
            type="submit"
          >
            {{ isCreatingPractice ? '创建中…' : '创建房间' }}
          </button>
        </form>
      </GameClientToolCard>

      <GameClientToolCard
        description="通过当前客户端大区发起对正在游戏中的玩家的观战。"
        :expanded="isSpectateExpanded"
        expandable
        title="观战"
        @toggle="isSpectateExpanded = !isSpectateExpanded"
      >
        <form class="tool-form" @submit.prevent="launchSpectate">
          <label class="tool-field">
            <span>召唤师名称</span>
            <input
              v-model="spectateName"
              autocomplete="off"
              maxlength="64"
              required
            />
          </label>
          <button
            class="tool-button tool-button--primary"
            :disabled="isLaunchingSpectate"
            type="submit"
          >
            {{ isLaunchingSpectate ? '正在发起…' : '发起观战' }}
          </button>
        </form>
      </GameClientToolCard>

      <GameClientToolCard
        description="锁定后，切换账号不会改写游戏的本地设置文件。"
        :state="gameSettingsLockState"
        title="锁定游戏设置"
      >
        <div class="tool-row">
          <span>{{
            gameSettingsLockAvailable
              ? '锁定 PersistedSettings.json'
              : '未找到游戏设置文件'
          }}</span>
          <button
            :class="['tool-toggle', { 'is-on': gameSettingsLock?.locked }]"
            :disabled="!gameSettingsLockAvailable || isChangingSettingsLock"
            type="button"
            :aria-pressed="gameSettingsLock?.locked ?? false"
            @click="toggleGameSettingsLock"
          >
            <span />
          </button>
        </div>
      </GameClientToolCard>

      <GameClientToolCard
        description="将客户端窗口恢复为当前缩放比例下的标准大小和居中位置。"
        title="修复客户端窗口"
      >
        <div class="tool-action-row">
          <span>客户端以管理员身份运行时，应用也需要管理员权限。</span>
          <button
            class="tool-button"
            :disabled="isRepairingWindow"
            type="button"
            @click="repairClientWindow"
          >
            {{ isRepairingWindow ? '修复中…' : '修复窗口' }}
          </button>
        </div>
      </GameClientToolCard>

      <GameClientToolCard
        description="关闭并重新拉起 League Client 的用户界面。"
        title="重启客户端"
      >
        <div class="tool-action-row">
          <span>重启过程中当前客户端操作会短暂中断。</span>
          <button
            class="tool-button tool-button--danger"
            :disabled="isRestartingClient"
            type="button"
            @click="restartClient"
          >
            {{ isRestartingClient ? '重启中…' : '重启客户端' }}
          </button>
        </div>
      </GameClientToolCard>
    </div>

    <p
      v-if="feedback"
      :class="['game-client-tools__feedback', `is-${feedback.tone}`]"
      role="status"
    >
      {{ feedback.text }}
    </p>
  </section>
</template>

<style scoped>
.game-client-tools {
  display: grid;
  gap: 12px;
  margin-top: 20px;
}

.game-client-tools__header {
  display: grid;
  gap: 4px;
}

.game-client-tools__eyebrow {
  margin: 0;
  color: #37dff0;
  font-size: 0.78rem;
  font-weight: 700;
}

.game-client-tools__title {
  margin: 0;
  color: var(--text-primary);
  font-size: 1.18rem;
}

.game-client-tools__cards {
  display: grid;
  gap: 12px;
}

.tool-row,
.tool-action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 68px;
  padding: 14px 18px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.tool-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: 12px;
  padding: 16px 18px;
}

.tool-field {
  display: grid;
  gap: 7px;
  color: var(--text-secondary);
  font-size: 0.82rem;
}

.tool-field input {
  min-width: 0;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 12, 22, 0.62);
  color: var(--text-primary);
}

.tool-field input:focus-visible,
.tool-button:focus-visible,
.tool-toggle:focus-visible {
  border-color: #37dff0;
  outline: 2px solid rgba(55, 223, 240, 0.24);
  outline-offset: 2px;
}

.tool-button {
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-primary);
  cursor: pointer;
}

.tool-button:hover:not(:disabled) {
  border-color: rgba(55, 223, 240, 0.65);
  background: rgba(55, 223, 240, 0.1);
}

.tool-button--primary {
  border-color: rgba(55, 223, 240, 0.5);
  background: #25c9db;
  color: #07141f;
  font-weight: 700;
}

.tool-button--primary:hover:not(:disabled) {
  background: #37dff0;
}

.tool-button--danger:hover:not(:disabled) {
  border-color: rgba(255, 120, 120, 0.75);
  background: rgba(255, 104, 104, 0.12);
}

.tool-button:disabled,
.tool-toggle:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.tool-toggle {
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

.tool-toggle span {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--text-secondary);
  transition: transform 140ms ease;
}

.tool-toggle.is-on {
  border-color: rgba(55, 223, 240, 0.5);
  background: rgba(55, 223, 240, 0.28);
}

.tool-toggle.is-on span {
  background: #37dff0;
  transform: translateX(22px);
}

.game-client-tools__feedback {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 0.88rem;
}

.game-client-tools__feedback.is-success {
  border-color: rgba(55, 223, 240, 0.36);
  color: #7eeaf4;
}

.game-client-tools__feedback.is-error {
  border-color: rgba(255, 120, 120, 0.4);
  color: #ffb2b2;
}

@media (max-width: 700px) {
  .tool-form {
    grid-template-columns: 1fr;
  }

  .tool-row,
  .tool-action-row {
    align-items: flex-start;
  }

  .tool-action-row {
    flex-direction: column;
  }

  .tool-action-row .tool-button {
    align-self: stretch;
  }
}
</style>
