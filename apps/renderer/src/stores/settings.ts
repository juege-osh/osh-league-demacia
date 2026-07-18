import type { AppSettings } from '@league-demacia/shared';
import { defineStore } from 'pinia';

import {
  getBridge,
  type AutomationStatus,
  type ChampionSelectAutomationPatch,
} from '@/lib/bridge';

const fallbackSettings: AppSettings = {
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
};

const fallbackAutomationStatus: AutomationStatus = {
  autoAcceptEnabled: false,
  autoAcceptReadyCheckDelaySeconds: 0,
  autoReconnectEnabled: false,
  autoAcceptChampionTradeRequestsEnabled: false,
  autoAcceptPositionSwapRequestsEnabled: false,
  autoBanChampionEnabled: false,
  autoBanChampionDelaySeconds: 0,
  skipAutoBanWhenTeammatePreselected: false,
  autoHoverChampionEnabled: false,
  lockHoverChampionAtTimerEnd: false,
  banChampionId: null,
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
  lastAction: null,
  lastError: null,
};

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    settings: fallbackSettings as AppSettings,
    automationStatus: fallbackAutomationStatus as AutomationStatus,
    autoAcceptEnabled: false,
  }),
  actions: {
    async hydrate() {
      const [settingsResult, automationResult] = await Promise.all([
        safeBridgeCall(() => getBridge().getSettings()),
        safeBridgeCall(() => getBridge().getAutomationStatus()),
      ]);

      if (settingsResult.ok) {
        this.settings = settingsResult.data;
      }

      if (automationResult.ok) {
        this.automationStatus = automationResult.data;
        this.autoAcceptEnabled = automationResult.data.autoAcceptEnabled;
      }
    },
    async save(settings: AppSettings) {
      const result = await safeBridgeCall(() =>
        getBridge().setSettings(settings),
      );

      if (result.ok) {
        this.settings = result.data;
      }
    },
    async setAutoAcceptEnabled(enabled: boolean) {
      const result = await safeBridgeCall(() =>
        getBridge().setAutoAcceptEnabled(enabled),
      );

      if (result.ok) {
        this.automationStatus = result.data;
        this.autoAcceptEnabled = result.data.autoAcceptEnabled;
      }
    },
    async updateChampionSelectAutomation(patch: ChampionSelectAutomationPatch) {
      const result = await safeBridgeCall(() =>
        getBridge().updateChampionSelectAutomation(patch),
      );

      if (result.ok) {
        this.automationStatus = result.data;
        this.autoAcceptEnabled = result.data.autoAcceptEnabled;
      }

      return result;
    },
  },
});

async function safeBridgeCall<T>(
  operation: () => Promise<
    { ok: true; data: T } | { ok: false; error: unknown }
  >,
): Promise<{ ok: true; data: T } | { ok: false; error: unknown }> {
  try {
    return await operation();
  } catch (error) {
    return {
      ok: false,
      error,
    };
  }
}
