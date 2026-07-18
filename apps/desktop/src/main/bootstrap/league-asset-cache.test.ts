import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { ok } from '@league-demacia/shared';

import {
  createLeagueAssetCache,
  getLeagueAssetContentType,
  getLeagueAssetProtocolPath,
} from './league-asset-cache';

describe('createLeagueAssetCache', () => {
  const cacheRoots: string[] = [];

  afterEach(async () => {
    await Promise.all(
      cacheRoots.splice(0).map((cacheRoot) =>
        rm(cacheRoot, {
          recursive: true,
          force: true,
        }),
      ),
    );
  });

  it('stores LCU assets in a game-version cache and reuses the disk entry', async () => {
    const cacheRoot = await mkdtemp(join(tmpdir(), 'league-asset-cache-'));
    cacheRoots.push(cacheRoot);
    const requestBinary = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-patch/v1/game-version') {
        return Buffer.from('"16.14.1"');
      }

      return Buffer.from('champion-icon');
    });
    const lockfileReader = {
      read: vi.fn().mockResolvedValue(
        ok({
          processName: 'LeagueClientUx',
          path: 'C:/lockfile',
          port: 2999,
          password: 'secret',
          protocol: 'https',
        }),
      ),
    };
    const assetPath = '/lol-game-data/assets/v1/champion-icons/103.png';
    const cache = createLeagueAssetCache({
      cacheRoot,
      lockfileReader,
      requestBinary,
    });

    await expect(cache.getAsset(assetPath)).resolves.toEqual(
      Buffer.from('champion-icon'),
    );
    await expect(cache.getAsset(assetPath)).resolves.toEqual(
      Buffer.from('champion-icon'),
    );

    expect(requestBinary).toHaveBeenCalledTimes(2);
    expect(requestBinary).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      '/lol-patch/v1/game-version',
    );
    expect(requestBinary).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      assetPath,
    );
  });

  it('limits concurrent LCU downloads for distinct uncached assets', async () => {
    const cacheRoot = await mkdtemp(join(tmpdir(), 'league-asset-cache-'));
    cacheRoots.push(cacheRoot);
    let activeAssetRequests = 0;
    let maximumObservedRequests = 0;
    const requestBinary = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-patch/v1/game-version') {
        return Buffer.from('"16.14.1"');
      }

      activeAssetRequests += 1;
      maximumObservedRequests = Math.max(
        maximumObservedRequests,
        activeAssetRequests,
      );
      await new Promise((resolve) => setTimeout(resolve, 10));
      activeAssetRequests -= 1;
      return Buffer.from(path);
    });
    const lockfileReader = {
      read: vi.fn().mockResolvedValue(
        ok({
          processName: 'LeagueClientUx',
          path: 'C:/lockfile',
          port: 2999,
          password: 'secret',
          protocol: 'https',
        }),
      ),
    };
    const cache = createLeagueAssetCache({
      cacheRoot,
      lockfileReader,
      maximumConcurrentRequests: 2,
      requestBinary,
    });

    await Promise.all(
      [1, 2, 3, 4].map((championId) =>
        cache.getAsset(
          `/lol-game-data/assets/v1/champion-icons/${championId}.png`,
        ),
      ),
    );

    expect(maximumObservedRequests).toBe(2);
  });

});

describe('league asset protocol helpers', () => {
  it('only accepts LCU asset URLs and detects image content types', () => {
    expect(
      getLeagueAssetProtocolPath(
        'league-asset://lcu/lol-game-data/assets/v1/champion-icons/103.png',
      ),
    ).toBe('/lol-game-data/assets/v1/champion-icons/103.png');
    expect(
      getLeagueAssetProtocolPath('league-asset://lcu/../../Windows/win.ini'),
    ).toBeNull();
    expect(
      getLeagueAssetProtocolPath('https://example.com/image.png'),
    ).toBeNull();
    expect(
      getLeagueAssetContentType('/lol-game-data/assets/v1/profile-icons/1.jpg'),
    ).toBe('image/jpeg');
  });
});
