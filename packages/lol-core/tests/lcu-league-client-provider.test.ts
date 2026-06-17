import { describe, expect, it, vi } from 'vitest';
import { ok, type Result } from '@league-demacia/shared';
import { createLcuLeagueClientProvider } from '../src/providers/lcu-league-client-provider';

describe('createLcuLeagueClientProvider', () => {
  it('returns offline status when lockfile is unavailable', async () => {
    const lockfileReader = {
      read: vi.fn().mockResolvedValue({
        ok: false,
        error: { code: 'LEAGUE_LOCKFILE_NOT_FOUND', message: 'missing' },
      } as Result<never>),
    };

    const provider = createLcuLeagueClientProvider(lockfileReader, vi.fn());
    await expect(provider.getClientStatus()).resolves.toEqual({
      state: 'offline',
      message: 'League Client lockfile not found.',
    });
  });

  it('maps current summoner payloads', async () => {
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

    const request = vi.fn().mockResolvedValue({
      displayName: 'Tester',
      summonerId: 101,
      puuid: 'puuid',
      profileIconId: 22,
      summonerLevel: 88,
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getCurrentSummoner();

    expect(result.ok).toBe(true);
  });

  it('maps ready check payloads', async () => {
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

    const request = vi.fn().mockResolvedValue({
      state: 'InProgress',
      playerResponse: 'None',
      timer: 7,
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getReadyCheckState();

    expect(result.ok).toBe(true);
  });

  it('accepts a ready check', async () => {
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

    const request = vi.fn().mockResolvedValue(null);
    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.acceptReadyCheck();

    expect(result.ok).toBe(true);
  });
});
