import type { AppSettings } from '@league-demacia/shared';
import { defineStore } from 'pinia';

import { getBridge } from '@/lib/bridge';

const fallbackSettings: AppSettings = {
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
};

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    settings: fallbackSettings as AppSettings,
    autoAcceptEnabled: false,
  }),
  actions: {
    async hydrate() {
      const [settingsResult, automationResult] = await Promise.all([
        getBridge().getSettings(),
        getBridge().getAutomationStatus(),
      ]);

      if (settingsResult.ok) {
        this.settings = settingsResult.data;
      }

      if (automationResult.ok) {
        this.autoAcceptEnabled = automationResult.data.autoAcceptEnabled;
      }
    },
    async save(settings: AppSettings) {
      const result = await getBridge().setSettings(settings);

      if (result.ok) {
        this.settings = result.data;
      }
    },
    async setAutoAcceptEnabled(enabled: boolean) {
      const result = await getBridge().setAutoAcceptEnabled(enabled);

      if (result.ok) {
        this.autoAcceptEnabled = result.data.autoAcceptEnabled;
      }
    },
  },
});
