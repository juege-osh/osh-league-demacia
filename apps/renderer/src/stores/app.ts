import { defineStore } from 'pinia';

import { getBridge } from '@/lib/bridge';

export const useAppStore = defineStore('app', {
  state: () => ({
    name: '',
    version: '',
    environment: '',
  }),
  actions: {
    async hydrate() {
      const result = await safeBridgeCall(
        () => getBridge().getAppInfo(),
      );

      if (result.ok) {
        this.name = result.data.name;
        this.version = result.data.version;
        this.environment = result.data.environment;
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
