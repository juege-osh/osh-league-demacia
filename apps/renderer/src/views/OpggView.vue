<template>
  <section class="page-panel opgg-view">
    <div
      v-if="runeApplyMessage"
      :class="['opgg-rune-toast', `is-${runeApplyTone}`]"
      role="status"
      aria-live="polite"
    >
      <strong>{{ runeApplyTitle }}</strong>
      <span>{{ runeApplyMessage }}</span>
    </div>

    <header class="opgg-toolbar">
      <div class="opgg-toolbar-actions">
        <button
          :class="[
            'opgg-view-switch__button',
            { 'is-list-mode': viewMode === 'list' },
          ]"
          type="button"
          :aria-label="viewModeSwitchTitle"
          :aria-disabled="isOpggWaitingForClient || viewMode === 'list'"
          :disabled="isOpggWaitingForClient || viewMode === 'list'"
          :title="viewModeSwitchTitle"
          @click="toggleViewMode"
        >
          <span :class="viewModeSwitchIconClass" />
          <span v-if="viewMode === 'detail'" class="opgg-view-switch__text">
            {{ viewModeSwitchLabel }}
          </span>
        </button>

        <button
          type="button"
          class="opgg-current-champion-button"
          :disabled="isCurrentChampionButtonDisabled"
          :title="currentChampionButtonTitle"
          @click="openCurrentChampionDetail"
        >
          {{ isOpeningCurrentChampion ? '读取中...' : '当前英雄' }}
        </button>
      </div>

      <div class="opgg-controls">
        <label
          :class="[
            'opgg-search',
            {
              'is-expanded': searchFocused || searchText,
              'is-disabled': isOpggWaitingForClient,
            },
          ]"
        >
          <span class="opgg-search__icon" aria-hidden="true" />
          <input
            v-model.trim="searchText"
            type="search"
            placeholder="输入英雄名称"
            :disabled="isOpggWaitingForClient"
            @focus="searchFocused = true"
            @blur="searchFocused = false"
          />
        </label>

        <OpggDropdown
          v-model="selectedMode"
          :options="modes"
          :disabled="isOpggWaitingForClient"
        />
        <OpggDropdown
          v-model="selectedRegion"
          :options="regions"
          :disabled="isOpggWaitingForClient"
        />
        <OpggDropdown
          v-if="showTierFilter"
          v-model="selectedTier"
          :options="tiers"
          :disabled="isOpggWaitingForClient"
        />
        <OpggDropdown
          v-if="showPositionFilter"
          v-model="selectedPosition"
          :options="positions"
          :disabled="isOpggWaitingForClient"
        />

        <div class="opgg-version">游戏版本：{{ activeGameVersion }}</div>
      </div>
    </header>

    <LeagueClientWaitingPanel v-if="isOpggWaitingForClient" />

    <section v-else-if="viewMode === 'list'" class="opgg-table-card">
      <div v-if="isFallbackTierList" class="opgg-source-note">
        OP.GG 当前不可用，已切换到基础英雄列表；胜率、梯队和克制数据会在 OP.GG
        恢复后自动显示。
      </div>
      <div class="opgg-table-head">
        <span>#</span>
        <span>英雄</span>
        <span>梯队</span>
        <span>胜率</span>
        <span>登场率</span>
        <span>禁用率</span>
        <span>劣势对抗</span>
      </div>

      <ul v-if="filteredChampions.length > 0" class="opgg-champion-list">
        <li
          v-for="champion in filteredChampions"
          :key="`${champion.championId}-${champion.position ?? 'all'}`"
          :class="[
            'opgg-champion-row',
            `is-tier-${normalizeTier(champion.tier)}`,
            { 'is-selected': selectedChampionId === champion.championId },
          ]"
          @click="selectChampion(champion)"
        >
          <span class="opgg-rank">{{ champion.rank }}</span>

          <div class="opgg-champion">
            <img
              :src="champion.iconUrl"
              :alt="champion.name"
              @error="onImageError"
            />
            <strong>{{ champion.name }}</strong>
          </div>

          <span class="opgg-tier-badge">{{ champion.tier || '-' }}</span>
          <span>{{ formatPercent(champion.winRate, isFallbackTierList) }}</span>
          <span>{{
            formatPercent(champion.pickRate, isFallbackTierList)
          }}</span>
          <span>{{
            formatPercent(champion.banRate ?? 0, isFallbackTierList)
          }}</span>

          <div class="opgg-counters">
            <template v-if="champion.counters.length > 0">
              <img
                v-for="counter in champion.counters"
                :key="`${champion.championId}-${counter.championId}`"
                :src="counter.iconUrl"
                :alt="counter.name"
                :title="counter.name"
                @error="onImageError"
              />
            </template>
            <span v-else class="opgg-counters__empty"> -- </span>
          </div>
        </li>
      </ul>

      <p v-else-if="isLoadingTierList" class="opgg-empty">
        正在获取 OP.GG 数据...
      </p>
      <div v-else-if="tierListError" class="opgg-error-state">
        <strong>暂时无法获取 OP.GG 数据</strong>
        <span>{{ opggErrorCopy }}</span>
        <button type="button" @click="loadTierList">重新获取</button>
      </div>
      <p v-else class="opgg-empty">没有找到匹配的英雄，换个关键词试试。</p>
    </section>

    <section v-else class="opgg-detail-card">
      <template v-if="selectedChampion">
        <div class="opgg-detail-hero">
          <img
            :src="selectedChampion.iconUrl"
            :alt="selectedChampion.name"
            @error="onImageError"
          />
          <div class="opgg-detail-identity">
            <strong>{{ selectedChampion.name }}</strong>
            <span>{{ positionLabel }} {{ selectedModeLabel }}</span>
          </div>
          <div class="opgg-detail-stat">
            <span>胜率</span>
            <strong>{{ formatPercent(detailSummary.winRate) }}</strong>
          </div>
          <div class="opgg-detail-stat">
            <span>登场率</span>
            <strong>{{ formatPercent(detailSummary.pickRate) }}</strong>
          </div>
          <div class="opgg-detail-stat">
            <span>禁用率</span>
            <strong>{{ formatPercent(detailSummary.banRate ?? 0) }}</strong>
          </div>
          <span class="opgg-detail-tier">{{ detailSummary.tier || '-' }}</span>
        </div>

        <p v-if="isLoadingBuild" class="opgg-empty">
          正在获取 {{ selectedChampion.name }} 的英雄详情...
        </p>
        <div v-else-if="buildError" class="opgg-error-state">
          <strong>暂时无法获取英雄详情</strong>
          <span>{{ buildErrorCopy }}</span>
          <button type="button" @click="loadSelectedChampionBuild">
            重新获取
          </button>
        </div>

        <div v-else class="opgg-detail-body">
          <section
            v-if="!isHextechAramMode"
            class="opgg-build-section opgg-build-section--skills"
          >
            <h3>技能加点</h3>
            <div v-if="championBuild?.skills" class="opgg-skill-layout">
              <div class="opgg-skill-panel">
                <div class="opgg-skill-priority">
                  <template
                    v-for="(skill, index) in championBuild.skills.masteries"
                    :key="`mastery-${index}-${skill}`"
                  >
                    <span class="opgg-skill-token">
                      {{ skill }}
                    </span>
                    <span
                      v-if="index < championBuild.skills.masteries.length - 1"
                      class="opgg-skill-arrow"
                      aria-hidden="true"
                    >
                      >
                    </span>
                  </template>
                </div>
                <div class="opgg-skill-order">
                  <span
                    v-for="(skill, index) in championBuild.skills.order"
                    :key="`order-${index}-${skill}`"
                    class="opgg-skill-token"
                  >
                    {{ skill }}
                  </span>
                </div>
              </div>
              <div class="opgg-skill-summary">
                <strong>{{
                  formatPercent(championBuild.skills.winRate)
                }}</strong>
                <span>胜率</span>
                <strong>{{
                  formatPercent(championBuild.skills.pickRate)
                }}</strong>
                <span>登场率</span>
                <strong>{{ championBuild.skills.games }} 局游戏</strong>
                <span>样本数</span>
              </div>
            </div>
            <p v-else class="opgg-detail-muted">暂无技能加点数据</p>
          </section>

          <section
            v-if="isHextechAramMode"
            class="opgg-build-section opgg-build-section--full"
          >
            <OpggAugmentRecommendations
              :augments="championBuild?.augments ?? []"
            />
          </section>

          <section
            v-else
            class="opgg-build-section opgg-build-section--runes opgg-build-section--full"
          >
            <div class="opgg-section-title">
              <h3>符文推荐</h3>
            </div>
            <div
              v-if="selectedRuneChoice"
              class="opgg-rune-layout opgg-rune-layout--seraphine"
            >
              <article class="opgg-rune-preview">
                <div class="opgg-rune-preview__board">
                  <div class="opgg-rune-preview__style-row">
                    <span
                      class="opgg-rune-preview__style"
                      :data-tooltip="
                        formatRuneStyleTitle(
                          '主系',
                          selectedRuneChoice.primaryStyleName,
                        )
                      "
                    >
                      <img
                        v-if="selectedRuneChoice.primaryStyleIconUrl"
                        :src="selectedRuneChoice.primaryStyleIconUrl"
                        :alt="selectedRuneChoice.primaryStyleName ?? ''"
                        @error="onImageError"
                      />
                    </span>
                    <span
                      class="opgg-rune-preview__style"
                      :data-tooltip="
                        formatRuneStyleTitle(
                          '副系',
                          selectedRuneChoice.secondaryStyleName,
                        )
                      "
                    >
                      <img
                        v-if="selectedRuneChoice.secondaryStyleIconUrl"
                        :src="selectedRuneChoice.secondaryStyleIconUrl"
                        :alt="selectedRuneChoice.secondaryStyleName ?? ''"
                        @error="onImageError"
                      />
                    </span>
                  </div>
                  <div class="opgg-rune-preview__trees">
                    <div class="opgg-rune-tree opgg-rune-tree--primary">
                      <div
                        v-for="(slot, slotIndex) in getRuneTreeSlots(
                          selectedRuneChoice.primaryTree,
                        )"
                        :key="`primary-${slotIndex}`"
                        class="opgg-rune-tree__slot"
                      >
                        <span
                          v-for="icon in slot"
                          :key="`primary-${slotIndex}-${icon.id}`"
                          :class="[
                            'opgg-rune-preview__node',
                            {
                              'is-selected': isRuneSelected(
                                icon.id,
                                selectedRuneChoice.primaryIds,
                              ),
                            },
                          ]"
                          :data-tooltip="formatIconTitle(icon)"
                        >
                          <img
                            :src="icon.iconUrl"
                            :alt="icon.name ?? ''"
                            :title="formatIconTitle(icon)"
                            @error="onImageError"
                          />
                        </span>
                      </div>
                    </div>

                    <div class="opgg-rune-tree opgg-rune-tree--secondary">
                      <div
                        v-for="(slot, slotIndex) in getSecondaryRuneSlots(
                          selectedRuneChoice,
                        )"
                        :key="`secondary-${slotIndex}`"
                        class="opgg-rune-tree__slot"
                      >
                        <span
                          v-for="icon in slot"
                          :key="`secondary-${slotIndex}-${icon.id}`"
                          :class="[
                            'opgg-rune-preview__node',
                            {
                              'is-selected': isRuneSelected(
                                icon.id,
                                selectedRuneChoice.secondaryIds,
                              ),
                            },
                          ]"
                          :data-tooltip="formatIconTitle(icon)"
                        >
                          <img
                            :src="icon.iconUrl"
                            :alt="icon.name ?? ''"
                            :title="formatIconTitle(icon)"
                            @error="onImageError"
                          />
                        </span>
                      </div>
                    </div>

                    <div class="opgg-rune-tree opgg-rune-tree--shards">
                      <div
                        v-for="(
                          slot, slotIndex
                        ) in selectedRuneChoice.statModSlots"
                        :key="`shard-${slotIndex}`"
                        class="opgg-rune-tree__slot"
                      >
                        <span
                          v-for="icon in slot"
                          :key="`shard-${slotIndex}-${icon.id}`"
                          :class="[
                            'opgg-rune-preview__node',
                            {
                              'is-selected': isShardSelected(
                                icon.id,
                                slotIndex,
                                selectedRuneChoice.statModIds,
                              ),
                            },
                          ]"
                          :data-tooltip="formatIconTitle(icon)"
                        >
                          <img
                            :src="icon.iconUrl"
                            :alt="icon.name ?? ''"
                            :title="formatIconTitle(icon)"
                            @error="onImageError"
                          />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              <div class="opgg-rune-choice-list">
                <button
                  v-for="(choice, index) in visibleRunes"
                  :key="`rune-${choice.iconUrls.join('-')}`"
                  :class="[
                    'opgg-rune-choice-card',
                    { 'is-active': selectedRuneIndex === index },
                  ]"
                  type="button"
                  @click="selectRuneChoice(index)"
                >
                  <div class="opgg-rune-choice-card__icons">
                    <img
                      v-for="icon in getChoiceIcons(choice).slice(0, 2)"
                      :key="`${choice.ids.join('-')}-${icon.id}`"
                      :src="icon.iconUrl"
                      :alt="icon.name ?? ''"
                      :title="formatIconTitle(icon)"
                      @error="onImageError"
                    />
                  </div>
                  <div class="opgg-rune-choice-card__meta">
                    <strong>{{ formatPercent(choice.winRate) }}</strong>
                    <span>{{ choice.games }} 局游戏</span>
                    <small>{{ formatPercent(choice.pickRate) }}</small>
                  </div>
                </button>

                <button
                  type="button"
                  class="opgg-apply-button opgg-rune-apply-button"
                  :disabled="isApplyingRunePage"
                  @click="applySelectedRunePage"
                >
                  {{ isApplyingRunePage ? '应用中...' : '一键应用' }}
                </button>
              </div>
            </div>
          </section>

          <section class="opgg-build-section opgg-build-section--items">
            <h3>出装路线</h3>
            <div class="opgg-item-columns">
              <div>
                <span>出门装</span>
                <OpggChoiceList :choices="championBuild?.items.starter ?? []" />
              </div>
              <div>
                <span>鞋子</span>
                <OpggChoiceList :choices="championBuild?.items.boots ?? []" />
              </div>
              <div>
                <span>核心装</span>
                <OpggChoiceList :choices="championBuild?.items.core ?? []" />
              </div>
            </div>
            <div class="opgg-last-items">
              <img
                v-for="iconUrl in championBuild?.items.last ?? []"
                :key="iconUrl"
                :src="iconUrl"
                alt=""
                @error="onImageError"
              />
            </div>
            <div v-if="itemRoutes.length > 0" class="opgg-item-routes">
              <article
                v-for="choice in itemRoutes"
                :key="`route-${choice.ids.join('-')}`"
                class="opgg-item-route"
              >
                <div class="opgg-item-route__icons">
                  <template
                    v-for="(icon, index) in getChoiceIcons(choice)"
                    :key="`${icon.id}-${index}`"
                  >
                    <img
                      :src="icon.iconUrl"
                      :alt="icon.name ?? ''"
                      :title="formatIconTitle(icon)"
                      @error="onImageError"
                    />
                    <span
                      v-if="index < getChoiceIcons(choice).length - 1"
                      class="opgg-item-route__arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </template>
                </div>
                <span>{{ choice.games }} 局游戏</span>
                <strong>{{ formatPercent(choice.winRate) }}</strong>
                <small>{{ formatPercent(choice.pickRate) }}</small>
              </article>
            </div>
          </section>

          <section
            v-if="!isHextechAramMode"
            class="opgg-build-section opgg-build-section--counters"
          >
            <h3>对抗关系</h3>
            <div class="opgg-counter-columns">
              <div>
                <span>优势对抗</span>
                <div
                  v-if="strongCounters.length > 0"
                  class="opgg-counter-table"
                >
                  <article
                    v-for="counter in strongCounters"
                    :key="`strong-${counter.championId}`"
                    class="opgg-counter-row"
                  >
                    <img
                      :src="counter.iconUrl"
                      :alt="counter.name"
                      :title="counter.name"
                      @error="onImageError"
                    />
                    <strong>{{ counter.name }}</strong>
                    <span>{{ formatCounterGames(counter) }}</span>
                    <small class="is-strong">{{
                      formatCounterRate(counter)
                    }}</small>
                  </article>
                </div>
                <p v-else class="opgg-detail-muted">暂无数据</p>
              </div>
              <div>
                <span>劣势对抗</span>
                <div v-if="weakCounters.length > 0" class="opgg-counter-table">
                  <article
                    v-for="counter in weakCounters"
                    :key="`weak-${counter.championId}`"
                    class="opgg-counter-row"
                  >
                    <img
                      :src="counter.iconUrl"
                      :alt="counter.name"
                      :title="counter.name"
                      @error="onImageError"
                    />
                    <strong>{{ counter.name }}</strong>
                    <span>{{ formatCounterGames(counter) }}</span>
                    <small class="is-weak">{{
                      formatCounterRate(counter)
                    }}</small>
                  </article>
                </div>
                <p v-else class="opgg-detail-muted">暂无数据</p>
              </div>
            </div>
          </section>
        </div>
      </template>

      <p v-else class="opgg-empty">请先在列表中选择一个英雄。</p>
    </section>
  </section>
</template>

<script setup lang="ts">
import type {
  OpggBuildIconDto,
  OpggChampionBuildChoiceDto,
  OpggChampionCounterDto,
  OpggChampionRuneChoiceDto,
  OpggChampionTierEntryDto,
} from '@league-demacia/shared';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

import LeagueClientWaitingPanel from '@/components/league/LeagueClientWaitingPanel.vue';
import OpggAugmentRecommendations from '@/components/opgg/OpggAugmentRecommendations.vue';
import OpggChoiceList from '@/components/opgg/OpggChoiceList.vue';
import OpggDropdown from '@/components/opgg/OpggDropdown.vue';
import {
  isLeagueClientReady,
  shouldShowLeagueClientWaitingState,
} from '@/composables/leagueClientConnection';
import {
  resolveCurrentChampionSelection,
  resolveOpggPosition,
} from '@/composables/leagueAutoNavigation';
import { formatRuneApplyError } from '@/composables/runeApplyFeedback';
import { formatLeagueDemaciaRunePageName } from '@/composables/runePageName';
import { useLeagueStore } from '@/stores/league';
import { useRoute } from 'vue-router';

type OpggMode =
  | 'ranked'
  | 'aram'
  | 'hextech_aram'
  | 'arena'
  | 'urf'
  | 'nexus_blitz';
type OpggRegion = 'global' | 'kr';
type OpggPosition = 'top' | 'jungle' | 'mid' | 'adc' | 'support';
type OpggViewMode = 'list' | 'detail';
type OpggTier =
  | 'all'
  | 'gold_plus'
  | 'platinum_plus'
  | 'emerald_plus'
  | 'diamond_plus'
  | 'master'
  | 'master_plus'
  | 'challenger';

interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: string;
  iconPath?: string;
}

const leagueStore = useLeagueStore();
const route = useRoute();
const searchText = ref('');
const searchFocused = ref(false);
const selectedMode = ref<OpggMode>('ranked');
const selectedRegion = ref<OpggRegion>('kr');
const selectedTier = ref<OpggTier>('emerald_plus');
const selectedPosition = ref<OpggPosition>('mid');
const selectedChampionId = ref<number | null>(null);
const selectedRuneIndex = ref(0);
const viewMode = ref<OpggViewMode>('list');
const isLoadingTierList = ref(false);
const isLoadingBuild = ref(false);
const isApplyingRunePage = ref(false);
const isOpeningCurrentChampion = ref(false);
const runeApplyMessage = ref('');
const runeApplyTone = ref<'success' | 'error'>('success');
const runeApplyTitle = ref('');
let tierListRequestId = 0;
let championBuildRequestId = 0;
let runeApplyMessageTimer: ReturnType<typeof window.setTimeout> | null = null;

const modes: Array<SelectOption<OpggMode>> = [
  { value: 'ranked', label: '召唤师峡谷', icon: '●' },
  { value: 'aram', label: '极地大乱斗', icon: '▲' },
  { value: 'hextech_aram', label: '海克斯大乱斗', icon: '◈' },
  { value: 'arena', label: '斗魂竞技场', icon: '◆' },
  { value: 'urf', label: '无限火力', icon: '▲' },
  { value: 'nexus_blitz', label: '极限闪击', icon: '▲' },
];

const regions: Array<SelectOption<OpggRegion>> = [
  { value: 'global', label: '全球', icon: '▲' },
  { value: 'kr', label: '韩服', icon: 'KR' },
];

const tiers: Array<SelectOption<OpggTier>> = [
  { value: 'all', label: '全部', icon: '▲' },
  { value: 'gold_plus', label: '黄金 +', icon: '▲' },
  { value: 'platinum_plus', label: '铂金 +', icon: '▲' },
  { value: 'emerald_plus', label: '翡翠 +', icon: '▲' },
  { value: 'diamond_plus', label: '钻石 +', icon: '▲' },
  { value: 'master', label: '大师', icon: '▲' },
  { value: 'master_plus', label: '大师 +', icon: '▲' },
  { value: 'challenger', label: '王者', icon: '▲' },
];

const positions: Array<SelectOption<OpggPosition>> = [
  { value: 'top', label: '上路', icon: '▲' },
  { value: 'jungle', label: '打野', icon: '▲' },
  { value: 'mid', label: '中路', icon: '▲' },
  { value: 'adc', label: '下路', icon: '▲' },
  { value: 'support', label: '辅助', icon: '◆' },
];

const runeNameOverrides: Record<number, string> = {
  5001: '成长生命值',
  5002: '护甲',
  5003: '魔法抗性',
  5005: '攻击速度',
  5007: '技能急速',
  5008: '适应之力',
  5011: '生命值',
};

const runeAssetPrefix =
  'league-asset://lcu/lol-game-data/assets/v1/perk-images';

const secondaryRuneFallbacks: Record<
  number,
  Pick<OpggBuildIconDto, 'iconUrl' | 'name'>
> = {
  8009: {
    name: '气定神闲',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/PresenceOfMind/PresenceOfMind.png`,
  },
  8014: {
    name: '致命一击',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/CoupDeGrace/CoupDeGrace.png`,
  },
  8017: {
    name: '砍倒',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/CutDown/CutDown.png`,
  },
  8105: {
    name: '无情猎手',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/RelentlessHunter/RelentlessHunter.png`,
  },
  8106: {
    name: '终极猎人',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/UltimateHunter/UltimateHunter.png`,
  },
  8120: {
    name: '幽灵魄罗',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/GhostPoro/GhostPoro.png`,
  },
  8126: {
    name: '恶意中伤',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/CheapShot/CheapShot.png`,
  },
  8135: {
    name: '寻宝猎人',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/TreasureHunter/TreasureHunter.png`,
  },
  8136: {
    name: '僵尸守卫',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/ZombieWard/ZombieWard.png`,
  },
  8138: {
    name: '眼球收集器',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/EyeballCollection/EyeballCollection.png`,
  },
  8139: {
    name: '血之滋味',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/TasteOfBlood/GreenTerror_TasteOfBlood.png`,
  },
  8143: {
    name: '猛然冲击',
    iconUrl: `${runeAssetPrefix}/Styles/Domination/SuddenImpact/SuddenImpact.png`,
  },
  8210: {
    name: '超然',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/Transcendence/Transcendence.png`,
  },
  8224: {
    name: '公理秘术',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/NullifyingOrb/Axiom_Arcanist.png`,
  },
  8226: {
    name: '法力流系带',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/ManaflowBand/ManaflowBand.png`,
  },
  8232: {
    name: '水上行走',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/Waterwalking/Waterwalking.png`,
  },
  8233: {
    name: '绝对专注',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/AbsoluteFocus/AbsoluteFocus.png`,
  },
  8234: {
    name: '迅捷',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/Celerity/CelerityTemp.png`,
  },
  8236: {
    name: '风暴聚集',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/GatheringStorm/GatheringStorm.png`,
  },
  8237: {
    name: '焦灼',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/Scorch/Scorch.png`,
  },
  8242: {
    name: '坚定',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/Unflinching/Unflinching.png`,
  },
  8275: {
    name: '灵光披风',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/NimbusCloak/6361.png`,
  },
  8299: {
    name: '坚毅不倒',
    iconUrl: `${runeAssetPrefix}/Styles/Sorcery/LastStand/LastStand.png`,
  },
  8304: {
    name: '神奇之鞋',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/MagicalFootwear/MagicalFootwear.png`,
  },
  8306: {
    name: '海克斯科技闪现罗网',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/HextechFlashtraption/HextechFlashtraption.png`,
  },
  8313: {
    name: '三重补药',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/PerfectTiming/AlchemistCabinet.png`,
  },
  8321: {
    name: '返现',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/CashBack/CashBack2.png`,
  },
  8345: {
    name: '饼干配送',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/BiscuitDelivery/BiscuitDelivery.png`,
  },
  8347: {
    name: '星界洞悉',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/CosmicInsight/CosmicInsight.png`,
  },
  8352: {
    name: '时间扭曲补药',
    iconUrl: `${runeAssetPrefix}/Styles/Inspiration/TimeWarpTonic/TimeWarpTonic.png`,
  },
  8353: {
    name: '行近速率',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/ApproachVelocity/ApproachVelocity.png`,
  },
  8401: {
    name: '护盾猛击',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/MirrorShell/MirrorShell.png`,
  },
  8410: {
    name: '行近速率',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/ApproachVelocity/ApproachVelocity.png`,
  },
  8429: {
    name: '调节',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/Conditioning/Conditioning.png`,
  },
  8444: {
    name: '复苏之风',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/SecondWind/SecondWind.png`,
  },
  8446: {
    name: '爆破',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/Demolish/Demolish.png`,
  },
  8451: {
    name: '过度生长',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/Overgrowth/Overgrowth.png`,
  },
  8453: {
    name: '复苏',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/Revitalize/Revitalize.png`,
  },
  8463: {
    name: '生命源泉',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/FontOfLife/FontOfLife.png`,
  },
  8473: {
    name: '骸骨镀层',
    iconUrl: `${runeAssetPrefix}/Styles/Resolve/BonePlating/BonePlating.png`,
  },
  9101: {
    name: '吸收生命力',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/AbsorbLife/AbsorbLife.png`,
  },
  9103: {
    name: '传说：血统',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/LegendBloodline/LegendBloodline.png`,
  },
  9104: {
    name: '传说：欢欣',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/LegendAlacrity/LegendAlacrity.png`,
  },
  9105: {
    name: '传说：急速',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/LegendHaste/LegendHaste.png`,
  },
  9111: {
    name: '凯旋',
    iconUrl: `${runeAssetPrefix}/Styles/Precision/Triumph.png`,
  },
};

const secondaryRuneSlotIdsByStyleId: Record<number, number[][]> = {
  8000: [
    [9101, 9111, 8009],
    [9104, 9105, 9103],
    [8014, 8017, 8299],
  ],
  8100: [
    [8126, 8139, 8143],
    [8136, 8120, 8138],
    [8135, 8105, 8106],
  ],
  8200: [
    [8224, 8226, 8275],
    [8210, 8234, 8233],
    [8237, 8232, 8236],
  ],
  8300: [
    [8306, 8304, 8321],
    [8313, 8352, 8345],
    [8347, 8410, 8353],
  ],
  8400: [
    [8446, 8463, 8401],
    [8429, 8444, 8473],
    [8451, 8453, 8242],
  ],
};

const showTierFilter = computed(
  () => selectedMode.value === 'ranked' || selectedMode.value === 'aram',
);
const showPositionFilter = computed(() => selectedMode.value === 'ranked');
const requestTier = computed(() =>
  showTierFilter.value ? selectedTier.value : 'all',
);
const requestPosition = computed(() =>
  showPositionFilter.value ? selectedPosition.value : 'none',
);
const isLeagueClientConnected = computed(() =>
  isLeagueClientReady(leagueStore.clientStatus.state),
);
const isOpggWaitingForClient = computed(() =>
  shouldShowLeagueClientWaitingState(leagueStore.clientStatus.state),
);
const currentSummoner = computed(() =>
  leagueStore.currentSummonerResult?.ok
    ? leagueStore.currentSummonerResult.data
    : null,
);
const liveGameInfo = computed(() =>
  leagueStore.liveGameInfoResult?.ok
    ? leagueStore.liveGameInfoResult.data
    : null,
);
const currentChampionSelection = computed(() =>
  resolveCurrentChampionSelection(liveGameInfo.value, currentSummoner.value),
);
const isCurrentChampionButtonDisabled = computed(
  () => !isLeagueClientConnected.value || isOpeningCurrentChampion.value,
);
const currentChampionButtonTitle = computed(() =>
  currentChampionSelection.value
    ? '打开当前游戏选中英雄的 OP.GG 详情'
    : '读取当前游戏选中英雄并打开详情',
);
const tierList = computed(() =>
  leagueStore.opggTierListResult?.ok
    ? leagueStore.opggTierListResult.data.entries
    : [],
);
const activeGameVersion = computed(() =>
  leagueStore.opggTierListResult?.ok
    ? leagueStore.opggTierListResult.data.version
    : '获取中...',
);
const isFallbackTierList = computed(
  () =>
    leagueStore.opggTierListResult?.ok &&
    leagueStore.opggTierListResult.data.version === '基础英雄数据',
);
const tierListError = computed(() =>
  leagueStore.opggTierListResult && !leagueStore.opggTierListResult.ok
    ? leagueStore.opggTierListResult.error.message
    : '',
);
const opggErrorCopy = computed(() => {
  const error = tierListError.value.toLocaleLowerCase();
  if (error.includes('timeout') || error.includes('timed out')) {
    return 'OP.GG 接口响应超时，可能是网络波动或上游临时限流。可以稍等几秒再试一次。';
  }

  return 'OP.GG 数据源暂时不可用，请稍后重试。';
});
const filteredChampions = computed(() => {
  const keyword = searchText.value.trim().toLocaleLowerCase();
  if (!keyword) {
    return tierList.value;
  }

  return tierList.value.filter((champion) =>
    champion.name.toLocaleLowerCase().includes(keyword),
  );
});
const selectedChampion = computed(
  () =>
    tierList.value.find(
      (champion) => champion.championId === selectedChampionId.value,
    ) ?? fallbackSelectedChampion.value,
);
const fallbackSelectedChampion = computed<OpggChampionTierEntryDto | null>(
  () => {
    if (
      !leagueStore.opggChampionBuildResult?.ok ||
      leagueStore.opggChampionBuildResult.data.summary.championId !==
        selectedChampionId.value
    ) {
      return null;
    }

    const summary = leagueStore.opggChampionBuildResult.data.summary;
    return {
      championId: summary.championId,
      name: summary.name,
      iconUrl: summary.iconUrl,
      rank: summary.rank ?? 0,
      tier: summary.tier ?? 0,
      position: summary.position,
      winRate: summary.winRate,
      pickRate: summary.pickRate,
      banRate: summary.banRate,
      counters: leagueStore.opggChampionBuildResult.data.counters.weakAgainst,
    };
  },
);
const championBuild = computed(() => {
  if (!leagueStore.opggChampionBuildResult?.ok || !selectedChampion.value) {
    return null;
  }

  return leagueStore.opggChampionBuildResult.data.summary.championId ===
    selectedChampion.value.championId
    ? leagueStore.opggChampionBuildResult.data
    : null;
});
const buildError = computed(() =>
  leagueStore.opggChampionBuildResult && !leagueStore.opggChampionBuildResult.ok
    ? leagueStore.opggChampionBuildResult.error.message
    : '',
);
const buildErrorCopy = computed(() => {
  const error = buildError.value.toLocaleLowerCase();
  if (error.includes('timeout') || error.includes('timed out')) {
    return 'OP.GG 英雄详情接口响应超时，可以稍等几秒再试一次。';
  }

  return 'OP.GG 暂时没有返回这个英雄的详情数据。';
});
const detailSummary = computed(
  () => championBuild.value?.summary ?? selectedChampion.value,
);
const visibleRunes = computed(
  () => championBuild.value?.runes.slice(0, 3) ?? [],
);
const selectedRuneChoice = computed(
  () =>
    visibleRunes.value[selectedRuneIndex.value] ??
    visibleRunes.value[0] ??
    null,
);
const strongCounters = computed(
  () => championBuild.value?.counters.strongAgainst.slice(0, 10) ?? [],
);
const weakCounters = computed(() =>
  (championBuild.value?.counters.weakAgainst.length
    ? championBuild.value.counters.weakAgainst
    : (selectedChampion.value?.counters ?? [])
  ).slice(0, 10),
);
const itemRoutes = computed(() =>
  championBuild.value?.items.routes?.length
    ? championBuild.value.items.routes.slice(0, 5)
    : (championBuild.value?.items.core.slice(0, 5) ?? []),
);
const viewModeSwitchLabel = computed(() =>
  viewMode.value === 'list' ? '切换到详情' : '切换到列表',
);
const viewModeSwitchTitle = computed(() =>
  viewMode.value === 'list' ? '显示当前英雄详情' : '返回梯队列表',
);
const viewModeSwitchIconClass = computed(() =>
  viewMode.value === 'list'
    ? 'opgg-view-switch__detail-icon'
    : 'opgg-view-switch__list-icon',
);
const selectedModeLabel = computed(
  () =>
    modes.find((mode) => mode.value === selectedMode.value)?.label ?? 'OP.GG',
);
const isHextechAramMode = computed(() => selectedMode.value === 'hextech_aram');
const positionLabel = computed(() => {
  if (!showPositionFilter.value) {
    return selectedModeLabel.value;
  }

  return (
    positions.find((position) => position.value === selectedPosition.value)
      ?.label ?? '全部位置'
  );
});

watch(
  [selectedMode, selectedRegion, selectedTier, selectedPosition],
  async () => {
    if (!isLeagueClientConnected.value) {
      return;
    }

    await loadTierList();
  },
);

watch(filteredChampions, (champions) => {
  if (!isLeagueClientConnected.value) {
    return;
  }

  if (!champions.length) {
    if (!selectedChampionId.value) {
      selectedChampionId.value = null;
    }
    return;
  }

  let shouldLoadDefaultBuild = false;
  if (!selectedChampionId.value) {
    selectedChampionId.value = champions[0].championId;
    shouldLoadDefaultBuild = true;
  }

  if (
    !shouldLoadDefaultBuild &&
    selectedChampion.value &&
    (!leagueStore.opggChampionBuildResult?.ok ||
      leagueStore.opggChampionBuildResult.data.summary.championId !==
        selectedChampion.value.championId)
  ) {
    shouldLoadDefaultBuild = true;
  }

  if (shouldLoadDefaultBuild) {
    void loadSelectedChampionBuild();
  }
});

watch(
  () => route.query,
  async () => {
    await applyRouteSelection();
  },
);

watch(
  () => currentChampionSelection.value?.selectedPosition,
  (position) => {
    // Champion-select events carry the player's assigned role before a pick is
    // locked, so keep OP.GG's ranked query aligned with the live client state.
    if (position && selectedMode.value === 'ranked') {
      selectedPosition.value = resolveOpggPosition(position) as OpggPosition;
    }
  },
  { immediate: true },
);

watch(
  visibleRunes,
  (runes) => {
    if (runes.length === 0) {
      selectedRuneIndex.value = 0;
      return;
    }

    if (
      selectedRuneIndex.value < 0 ||
      selectedRuneIndex.value >= runes.length
    ) {
      selectedRuneIndex.value = 0;
    }
  },
  { immediate: true },
);

watch(
  [
    viewMode,
    selectedChampionId,
    selectedMode,
    selectedRegion,
    selectedTier,
    selectedPosition,
  ],
  async () => {
    if (isLeagueClientConnected.value && viewMode.value === 'detail') {
      await loadSelectedChampionBuild();
    }
  },
);

watch(isLeagueClientConnected, async (connected) => {
  if (!connected) {
    tierListRequestId += 1;
    championBuildRequestId += 1;
    isLoadingTierList.value = false;
    isLoadingBuild.value = false;
    return;
  }

  await applyRouteSelection();
  await loadTierList();
});

async function loadTierList() {
  if (!isLeagueClientConnected.value) {
    isLoadingTierList.value = false;
    return;
  }

  const requestId = ++tierListRequestId;
  isLoadingTierList.value = true;

  try {
    await leagueStore.loadOpggTierList(
      selectedRegion.value,
      selectedMode.value,
      requestTier.value,
      requestPosition.value,
    );
  } finally {
    if (requestId === tierListRequestId) {
      isLoadingTierList.value = false;
    }
  }
}

async function applyRouteSelection() {
  const nextChampionId = parsePositiveNumberQuery(route.query.championId);
  const nextMode = parseOptionQuery<OpggMode>(route.query.mode, modes);
  const nextPosition = parseOptionQuery<OpggPosition>(
    route.query.position,
    positions,
  );

  if (nextMode) {
    selectedMode.value = nextMode;
  }

  if (nextPosition) {
    selectedPosition.value = nextPosition;
  }

  if (nextChampionId) {
    selectedChampionId.value = nextChampionId;
  }

  if (route.query.view === 'detail' || nextChampionId) {
    viewMode.value = 'detail';
    await loadSelectedChampionBuild();
  }
}

function selectChampion(champion: OpggChampionTierEntryDto) {
  if (!isLeagueClientConnected.value) {
    return;
  }

  selectedChampionId.value = champion.championId;
  void showChampionDetail();
}

function selectRuneChoice(index: number) {
  selectedRuneIndex.value = index;
  clearRuneApplyMessage();
}

async function toggleViewMode() {
  if (isOpggWaitingForClient.value || viewMode.value === 'list') {
    return;
  }

  viewMode.value = 'list';
}

async function openCurrentChampionDetail() {
  if (!isLeagueClientConnected.value || isOpeningCurrentChampion.value) {
    return;
  }

  isOpeningCurrentChampion.value = true;
  try {
    await leagueStore.loadLiveGameInfo();

    const selection = currentChampionSelection.value;
    if (!selection) {
      return;
    }

    selectedChampionId.value = selection.championId;
    if (selection.selectedPosition && selectedMode.value === 'ranked') {
      selectedPosition.value = resolveOpggPosition(
        selection.selectedPosition,
      ) as OpggPosition;
    }
    viewMode.value = 'detail';
    await loadSelectedChampionBuild();
  } finally {
    isOpeningCurrentChampion.value = false;
  }
}

function showChampionDetail() {
  if (!isLeagueClientConnected.value) {
    return;
  }

  if (!selectedChampionId.value && filteredChampions.value[0]) {
    selectedChampionId.value = filteredChampions.value[0].championId;
  }

  viewMode.value = 'detail';
}

async function loadSelectedChampionBuild() {
  const championId = selectedChampionId.value;
  if (!isLeagueClientConnected.value || !championId) {
    isLoadingBuild.value = false;
    return;
  }

  const requestId = ++championBuildRequestId;
  isLoadingBuild.value = true;

  try {
    await leagueStore.loadOpggChampionBuild(
      selectedRegion.value,
      selectedMode.value,
      requestTier.value,
      selectedChampion.value?.position ?? requestPosition.value,
      championId,
    );
  } finally {
    if (requestId === championBuildRequestId) {
      isLoadingBuild.value = false;
    }
  }
}

function parsePositiveNumberQuery(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseOptionQuery<T extends string>(
  value: unknown,
  options: Array<SelectOption<T>>,
) {
  if (typeof value !== 'string') {
    return null;
  }

  return options.some((option) => option.value === value) ? (value as T) : null;
}

function getChoiceIcons(
  choice: OpggChampionBuildChoiceDto,
): OpggBuildIconDto[] {
  if (choice.iconDetails?.length > 0) {
    return choice.iconDetails;
  }

  return choice.iconUrls.map((iconUrl, index) => ({
    id: choice.ids[index] ?? index,
    iconUrl,
  }));
}

function formatIconTitle(icon: OpggBuildIconDto) {
  return [formatKnownRuneName(icon), icon.description]
    .filter(Boolean)
    .join('\n');
}

function formatKnownRuneName(icon: OpggBuildIconDto) {
  return runeNameOverrides[icon.id] ?? icon.name ?? '未知符文';
}

function formatRuneStyleTitle(prefix: '主系' | '副系', styleName?: string) {
  return [prefix, styleName].filter(Boolean).join('：');
}

function getRuneTreeSlots(tree: OpggChampionRuneChoiceDto['primaryTree']) {
  return tree?.slots ?? [];
}

function getSecondaryRuneSlots(choice: OpggChampionRuneChoiceDto) {
  const slots = getRuneTreeSlots(choice.secondaryTree).map((slot) =>
    slot.slice(0, 3),
  );
  if (slots.length >= 3) {
    return slots.slice(0, 3);
  }

  const knownIcons = new Map(
    slots.flatMap((slot) => slot.map((icon) => [icon.id, icon])),
  );
  const completeSlots =
    secondaryRuneSlotIdsByStyleId[choice.secondaryTree?.id ?? 0];
  if (completeSlots) {
    return completeSlots.map((slot) =>
      slot.map(
        (runeId) => knownIcons.get(runeId) ?? createFallbackRuneIcon(runeId),
      ),
    );
  }

  return slots;
}

function createFallbackRuneIcon(runeId: number): OpggBuildIconDto {
  const metadata = secondaryRuneFallbacks[runeId];
  return {
    id: runeId,
    iconUrl: metadata?.iconUrl ?? `${runeAssetPrefix}/styles/${runeId}.png`,
    name: metadata?.name,
  };
}

function isRuneSelected(runeId: number, selectedIds: number[]) {
  return selectedIds.includes(runeId);
}

function isShardSelected(
  runeId: number,
  slotIndex: number,
  selectedIds: number[],
) {
  return selectedIds[slotIndex] === runeId;
}

function formatCounterGames(counter: OpggChampionCounterDto) {
  return counter.games ? `${counter.games} 局游戏` : '--';
}

function formatCounterRate(counter: OpggChampionCounterDto) {
  return typeof counter.winRate === 'number' && counter.winRate > 0
    ? formatPercent(counter.winRate)
    : '--';
}

async function applySelectedRunePage() {
  const choice = selectedRuneChoice.value;
  const champion = championBuild.value?.summary;
  clearRuneApplyMessage();
  if (
    !isLeagueClientConnected.value ||
    !choice?.primaryTree?.id ||
    !choice.secondaryTree?.id ||
    choice.ids.length === 0
  ) {
    return;
  }

  isApplyingRunePage.value = true;
  try {
    const result = await leagueStore.applyRunePage({
      name: formatLeagueDemaciaRunePageName(champion?.name),
      primaryStyleId: Number(choice.primaryTree.id),
      subStyleId: Number(choice.secondaryTree.id),
      selectedPerkIds: choice.ids.map((id) => Number(id)),
    });

    if (result.ok) {
      showRuneApplyMessage(
        '应用成功',
        '符文已应用到客户端，当前符文页已更新。',
        'success',
      );
      return;
    }

    showRuneApplyMessage(
      '应用失败',
      formatRuneApplyError(result.error),
      'error',
    );
  } finally {
    isApplyingRunePage.value = false;
  }
}

function showRuneApplyMessage(
  title: string,
  message: string,
  tone: 'success' | 'error',
) {
  runeApplyTitle.value = title;
  runeApplyMessage.value = message;
  runeApplyTone.value = tone;

  if (runeApplyMessageTimer) {
    window.clearTimeout(runeApplyMessageTimer);
  }

  runeApplyMessageTimer = window.setTimeout(() => {
    clearRuneApplyMessage();
  }, 4000);
}

function clearRuneApplyMessage() {
  runeApplyTitle.value = '';
  runeApplyMessage.value = '';
  if (runeApplyMessageTimer) {
    window.clearTimeout(runeApplyMessageTimer);
    runeApplyMessageTimer = null;
  }
}

function normalizeTier(tier?: number) {
  if (!tier || tier < 1) {
    return 5;
  }

  return Math.min(tier, 5);
}

function formatPercent(value: number, placeholder = false) {
  if (placeholder) {
    return '--';
  }

  return `${(value * 100).toFixed(2)}%`;
}

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement;
  target.style.opacity = '0.35';
  target.style.filter = 'grayscale(1)';
}

onMounted(async () => {
  await applyRouteSelection();
  await loadTierList();
});

onUnmounted(() => {
  clearRuneApplyMessage();
});
</script>
