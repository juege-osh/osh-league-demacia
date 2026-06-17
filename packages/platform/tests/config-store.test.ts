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

  it('does not expose mutable internal state', async () => {
    const initialSettings = {
      autoLaunchEnabled: false,
      preferredRegion: 'GLOBAL',
      compactMode: false,
    };
    const store = createInMemoryConfigStore(initialSettings);

    initialSettings.preferredRegion = 'CN';

    await expect(store.get()).resolves.toEqual({
      autoLaunchEnabled: false,
      preferredRegion: 'GLOBAL',
      compactMode: false,
    });

    const storedSettings = await store.get();
    storedSettings.compactMode = true;

    await expect(store.get()).resolves.toEqual({
      autoLaunchEnabled: false,
      preferredRegion: 'GLOBAL',
      compactMode: false,
    });
  });
});
