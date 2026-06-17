import type { AppSettings } from '@league-demacia/shared';

const defaultSettings: AppSettings = {
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
};

function cloneSettings(settings: AppSettings): AppSettings {
  return { ...settings };
}

export interface ConfigStore {
  get(): Promise<AppSettings>;
  set(settings: AppSettings): Promise<AppSettings>;
}

export function createInMemoryConfigStore(
  initial: AppSettings = defaultSettings,
): ConfigStore {
  let current = cloneSettings(initial);

  return {
    async get() {
      return cloneSettings(current);
    },
    async set(settings) {
      current = cloneSettings(settings);
      return cloneSettings(current);
    },
  };
}
