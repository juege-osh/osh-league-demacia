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
  }),
  actions: {
    async hydrate() {
      const result = await getBridge().getSettings();

      if (result.ok) {
        this.settings = result.data;
      }
    },
    async save(settings: AppSettings) {
      const result = await getBridge().setSettings(settings);

      if (result.ok) {
        this.settings = result.data;
      }
    },
  },
});
