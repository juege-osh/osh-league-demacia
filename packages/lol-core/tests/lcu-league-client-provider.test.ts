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
      xpSinceLastLevel: 50,
      xpUntilNextLevel: 150,
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getCurrentSummoner();

    expect(result.ok).toBe(true);
    if (result.ok && result.data) {
      expect(result.data.profileIconUrl).toContain('/22.png');
      expect(result.data.xpSinceLastLevel).toBe(50);
    }
  });

  it('maps ranked queues including tft', async () => {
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
      queueMap: {
        RANKED_SOLO_5x5: {
          tier: 'EMERALD',
          division: 'IV',
          leaguePoints: 72,
          wins: 31,
          losses: 33,
        },
        RANKED_FLEX_SR: {
          tier: 'UNRANKED',
          division: '',
          leaguePoints: 0,
          wins: 0,
          losses: 0,
        },
        RANKED_TFT: {
          tier: 'GOLD',
          division: 'II',
          leaguePoints: 44,
          wins: 15,
          losses: 10,
        },
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getRankedStatsByPuuid('puuid');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.soloDuo?.leaguePoints).toBe(72);
      expect(result.data.tft?.tier).toBe('GOLD');
    }
  });

  it('maps recent match data from participant stats', async () => {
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
      games: {
        games: [
          {
            gameId: '1',
            queueId: 420,
            mapId: 11,
            gameCreation: 1710000000000,
            gameDuration: 1800,
            participants: [
              {
                puuid: 'puuid',
                championId: 238,
                championName: 'Zed',
                spell1Id: 4,
                spell2Id: 14,
                timeline: {
                  lane: 'MIDDLE',
                  role: 'SOLO',
                },
                stats: {
                  champLevel: 18,
                  kills: 9,
                  deaths: 3,
                  assists: 11,
                  win: true,
                  perk0: 8112,
                  item0: 6692,
                  item1: 3158,
                  item2: 6694,
                  totalMinionsKilled: 180,
                  neutralMinionsKilled: 12,
                  goldEarned: 14321,
                },
              },
            ],
          },
        ],
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryByPuuid('puuid');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.entries).toHaveLength(1);
      expect(result.data.entries[0]?.kills).toBe(9);
      expect(result.data.entries[0]?.deaths).toBe(3);
      expect(result.data.entries[0]?.assists).toBe(11);
      expect(result.data.entries[0]?.cs).toBe(192);
      expect(result.data.entries[0]?.goldEarned).toBe(14321);
      expect(result.data.entries[0]?.championName).toBe('Zed');
      expect(result.data.entries[0]?.championIconUrl).toContain('/champion-icons/238.png');
      expect(result.data.entries[0]?.spellIconUrls).toHaveLength(2);
      expect(result.data.entries[0]?.runeIconUrl).toBeTruthy();
      expect(result.data.entries[0]?.championLevel).toBe(18);
      expect(result.data.entries[0]?.itemIconUrls).toHaveLength(3);
      expect(result.data.entries[0]?.queueLabel).toBe('排位赛 单双排');
      expect(result.data.entries[0]?.mapName).toBe('召唤师峡谷');
      expect(result.data.entries[0]?.position).toBe('中路');
    }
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

  it('falls back to riot id when current summoner displayName is empty', async () => {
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
      displayName: '',
      gameName: 'Summoner',
      tagLine: '74501',
      summonerId: 101,
      puuid: 'puuid',
      profileIconId: 22,
      summonerLevel: 88,
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getCurrentSummoner();

    expect(result.ok).toBe(true);
    if (result.ok && result.data) {
      expect(result.data.displayName).toBe('Summoner#74501');
    }
  });

  it('resolves summoner by riot id', async () => {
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
      displayName: 'Tester#KR1',
      gameName: 'Tester',
      tagLine: 'KR1',
      puuid: 'puuid-3',
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.resolveSummonerByRiotId('Tester', 'KR1');

    expect(result.ok).toBe(true);
    expect(request).toHaveBeenCalledWith(
      expect.anything(),
      '/lol-summoner/v1/summoners/riot-id',
      'GET',
      {
        gameName: 'Tester',
        tagLine: 'KR1',
      },
    );
  });
});
