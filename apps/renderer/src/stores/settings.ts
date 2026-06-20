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
        safeBridgeCall(() => getBridge().getSettings()),
        safeBridgeCall(() => getBridge().getAutomationStatus()),
      ]);

      if (settingsResult.ok) {
        this.settings = settingsResult.data;
      }

      if (automationResult.ok) {
        this.autoAcceptEnabled = automationResult.data.autoAcceptEnabled;
      }
    },
    async save(settings: AppSettings) {
      const result = await safeBridgeCall(() => getBridge().setSettings(settings));

      if (result.ok) {
        this.settings = result.data;
      }
    },
    async setAutoAcceptEnabled(enabled: boolean) {
      const result = await safeBridgeCall(() =>
        getBridge().setAutoAcceptEnabled(enabled),
      );

      if (result.ok) {
        this.autoAcceptEnabled = result.data.autoAcceptEnabled;
      }
    },
  },
});

async function safeBridgeCall<T>(
  operation: () => Promise<{ ok: true; data: T } | { ok: false; error: unknown }>,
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
