import type { AppSettings } from '@league-demacia/shared';

const defaultSettings: AppSettings = {
  autoLaunchEnabled: false,
  preferredRegion: 'GLOBAL',
  compactMode: false,
};

export interface ConfigStore {
  get(): Promise<AppSettings>;
  set(settings: AppSettings): Promise<AppSettings>;
}

export function createInMemoryConfigStore(
  initial: AppSettings = defaultSettings,
): ConfigStore {
  let current = initial;

  return {
    async get() {
      return current;
    },
    async set(settings) {
      current = settings;
      return current;
    },
  };
}
