import { describe, expect, it } from 'vitest';
import { createInMemoryConfigStore } from '../src/config/config-store';

describe('config store', () => {
  it('persists settings values in memory', async () => {
    const store = createInMemoryConfigStore();

    await store.set({
      autoLaunchEnabled: true,
      preferredRegion: 'CN',
      compactMode: false,
    });

    await expect(store.get()).resolves.toEqual({
      autoLaunchEnabled: true,
      preferredRegion: 'CN',
      compactMode: false,
    });
  });
});
