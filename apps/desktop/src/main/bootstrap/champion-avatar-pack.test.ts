import { access, mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createChampionAvatarPack,
  getLeagueAvatarProtocolChampionId,
} from './champion-avatar-pack';

describe('createChampionAvatarPack', () => {
  const cacheRoots: string[] = [];

  afterEach(async () => {
    await Promise.all(
      cacheRoots
        .splice(0)
        .map((cacheRoot) => rm(cacheRoot, { force: true, recursive: true })),
    );
  });

  it('downloads an entire versioned avatar pack before publishing it locally', async () => {
    const cacheRoot = await mkdtemp(join(tmpdir(), 'champion-avatar-pack-'));
    cacheRoots.push(cacheRoot);
    const staleDirectory = join(cacheRoot, '.interrupted-download');
    await mkdir(staleDirectory);
    const request = vi.fn(async (url: URL) => {
      if (url.pathname === '/api/versions.json') {
        return Buffer.from('["16.15.1", "16.14.1"]');
      }

      if (url.pathname.endsWith('/data/zh_CN/champion.json')) {
        return Buffer.from(
          JSON.stringify({
            data: {
              Annie: { id: 'Annie', key: '1' },
              Olaf: { id: 'Olaf', key: '2' },
            },
          }),
        );
      }

      return Buffer.from(url.pathname);
    });
    const pack = createChampionAvatarPack({
      cacheRoot,
      downloadConcurrency: 2,
      getClientVersion: async () => '16.14.7945912',
      request,
    });

    pack.start();
    const anniePath = await pack.getAvatarFilePath(1);
    const olafPath = await pack.getAvatarFilePath(2);

    expect(anniePath).toBe(join(cacheRoot, '16.14.1', '1.png'));
    expect(olafPath).toBe(join(cacheRoot, '16.14.1', '2.png'));
    await expect(readFile(anniePath!)).resolves.toEqual(
      Buffer.from('/cdn/16.14.1/img/champion/Annie.png'),
    );
    await expect(access(staleDirectory)).rejects.toThrow();
    expect(request).toHaveBeenCalledTimes(4);
  });
});

describe('getLeagueAvatarProtocolChampionId', () => {
  it('only accepts local champion avatar URLs', () => {
    expect(
      getLeagueAvatarProtocolChampionId('league-avatar://local/103.png'),
    ).toBe(103);
    expect(
      getLeagueAvatarProtocolChampionId('league-avatar://lcu/103.png'),
    ).toBeNull();
    expect(
      getLeagueAvatarProtocolChampionId('league-avatar://local/-1.png'),
    ).toBeNull();
  });
});
