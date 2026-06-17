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
      const result = await getBridge().getAppInfo();

      if (result.ok) {
        this.name = result.data.name;
        this.version = result.data.version;
        this.environment = result.data.environment;
      }
    },
  },
});
