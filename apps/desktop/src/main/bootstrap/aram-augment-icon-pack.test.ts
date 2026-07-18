import { access, mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createAramAugmentIconPack,
  getLeagueAugmentProtocolAugmentId,
} from './aram-augment-icon-pack';

describe('createAramAugmentIconPack', () => {
  const cacheRoots: string[] = [];

  afterEach(async () => {
    await Promise.all(
      cacheRoots
        .splice(0)
        .map((cacheRoot) => rm(cacheRoot, { force: true, recursive: true })),
    );
  });

  it('downloads the full augment icon catalog before publishing it locally', async () => {
    const cacheRoot = await mkdtemp(join(tmpdir(), 'aram-augment-icon-pack-'));
    cacheRoots.push(cacheRoot);
    const staleDirectory = join(cacheRoot, '.interrupted-download');
    await mkdir(staleDirectory);
    const request = vi.fn(async (url: URL) => Buffer.from(url.pathname));
    const pack = createAramAugmentIconPack({
      cacheRoot,
      downloadConcurrency: 2,
      getCatalog: async () => [
        {
          id: 1001,
          key: 'ARAM_ArcaneSurge',
          name: '奥术激增',
          iconUrl: 'https://raw.communitydragon.org/latest/icons/arcane.png',
          rarity: 'prismatic',
        },
        {
          id: 1002,
          key: 'ARAM_BackToBasics',
          name: '回归基本功',
          iconUrl: 'https://raw.communitydragon.org/latest/icons/back-to-basics.png',
          rarity: 'gold',
        },
      ],
      request,
    });

    pack.start();
    const firstPath = await pack.getIconFilePath(1001);
    const secondPath = await pack.getIconFilePath(1002);

    expect(firstPath).not.toBeNull();
    expect(secondPath).not.toBeNull();
    expect(basename(firstPath!)).toBe('1001.png');
    expect(basename(secondPath!)).toBe('1002.png');
    expect(basename(dirname(firstPath!))).toMatch(/^[0-9a-f]{12}$/);
    expect(basename(dirname(secondPath!))).toMatch(/^[0-9a-f]{12}$/);
    await expect(readFile(firstPath!)).resolves.toEqual(
      Buffer.from('/latest/icons/arcane.png'),
    );
    await expect(access(staleDirectory)).rejects.toThrow();
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe('getLeagueAugmentProtocolAugmentId', () => {
  it('only accepts local augment icon URLs', () => {
    expect(
      getLeagueAugmentProtocolAugmentId('league-augment://local/1001.png'),
    ).toBe(1001);
    expect(
      getLeagueAugmentProtocolAugmentId('league-augment://remote/1001.png'),
    ).toBeNull();
    expect(
      getLeagueAugmentProtocolAugmentId('league-augment://local/-1.png'),
    ).toBeNull();
  });
});
