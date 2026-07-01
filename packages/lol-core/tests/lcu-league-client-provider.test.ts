import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ok, type OpggBuildIconDto, type OpggChampionRuneChoiceDto, type Result } from '@league-demacia/shared';
import { createLcuLeagueClientProvider } from '../src/providers/lcu-league-client-provider';

const httpsMockState = vi.hoisted(() => {
  class MockEmitter {
    private handlers = new Map<string, Array<(...args: unknown[]) => void>>();

    on(event: string, handler: (...args: unknown[]) => void) {
      const handlers = this.handlers.get(event) ?? [];
      handlers.push(handler);
      this.handlers.set(event, handlers);
      return this;
    }

    emit(event: string, ...args: unknown[]) {
      for (const handler of this.handlers.get(event) ?? []) {
        handler(...args);
      }
    }
  }

  const responses: Array<{
    body: unknown;
    headers?: Record<string, string>;
    statusCode?: number;
  }> = [];

  return {
    responses,
    request: vi.fn((_options: unknown, callback: (response: MockEmitter) => void) => {
      const request = new MockEmitter() as MockEmitter & {
        destroy: () => void;
        end: () => void;
      };
      request.destroy = vi.fn();
      request.end = vi.fn(() => {
        const nextResponse = responses.shift();
        if (!nextResponse) {
          request.emit('error', new Error('Missing mocked HTTPS response.'));
          return;
        }

        const response = new MockEmitter() as MockEmitter & {
          headers: Record<string, string>;
          resume: () => void;
          statusCode: number;
        };
        response.headers = nextResponse.headers ?? { 'content-type': 'application/json' };
        response.resume = vi.fn();
        response.statusCode = nextResponse.statusCode ?? 200;

        callback(response);
        response.emit('data', Buffer.from(JSON.stringify(nextResponse.body), 'utf8'));
        response.emit('end');
      });

      return request;
    }),
  };
});

const childProcessMockState = vi.hoisted(() => {
  const responses: Array<{
    error?: Error | null;
    stderr?: string;
    stdout: string;
  }> = [];

  return {
    responses,
    execFile: vi.fn((_file: string, _args: string[], optionsOrCallback, maybeCallback) => {
      const callback =
        typeof optionsOrCallback === 'function' ? optionsOrCallback : maybeCallback;
      const response = responses.shift() ?? { stdout: '' };

      callback?.(response.error ?? null, response.stdout, response.stderr ?? '');

      return {
        on: vi.fn(),
        pid: 1,
      };
    }),
  };
});

vi.mock('node:https', () => ({
  request: httpsMockState.request,
}));

vi.mock('node:child_process', () => ({
  execFile: childProcessMockState.execFile,
}));

function queueExternalJsonResponse(body: unknown, statusCode = 200) {
  httpsMockState.responses.push({ body, statusCode });
}

function queueExecFileResponse(stdout: string, error: Error | null = null) {
  childProcessMockState.responses.push({ error, stdout });
}

beforeEach(() => {
  httpsMockState.responses.length = 0;
  httpsMockState.request.mockClear();
  childProcessMockState.responses.length = 0;
  childProcessMockState.execFile.mockClear();
});

async function waitForCondition(assertion: () => void) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      assertion();
      return;
    } catch (error) {
      if (attempt === 19) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
}

describe('createLcuLeagueClientProvider', () => {
  it('emits gameflow and champ select events from LCU websocket messages', async () => {
    type WebSocketMessageHandler = (message: string) => void;
    let messageHandler: WebSocketMessageHandler | null = null;
    const sentMessages: unknown[] = [];
    const close = vi.fn();
    const connectWebSocket = vi.fn().mockResolvedValue({
      close,
      onMessage: (handler: WebSocketMessageHandler) => {
        messageHandler = handler;
      },
      send: (message: unknown) => {
        sentMessages.push(message);
      },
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
    const request = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-summoner/v2/summoners/puuid/self-puuid') {
        return {
          displayName: 'Spys#12270',
          gameName: 'Spys',
          profileIconId: 1,
          puuid: 'self-puuid',
          summonerId: 488,
          summonerLevel: 488,
          tagLine: '12270',
        };
      }

      if (path === '/lol-gameflow/v1/session') {
        return {
          phase: 'ChampSelect',
          gameData: {
            queue: { id: 420 },
            map: { id: 11 },
          },
        };
      }

      if (path === '/lol-champ-select/v1/session') {
        return {
          localPlayerCellId: 1,
          actions: [
            [
              {
                actorCellId: 1,
                championId: 103,
                completed: true,
                type: 'pick',
              },
            ],
          ],
          myTeam: [
            {
              cellId: 1,
              summonerId: 488,
              puuid: 'self-puuid',
              championId: 103,
              selectedPosition: 'MIDDLE',
              gameName: 'Spys',
              tagLine: '12270',
            },
          ],
        };
      }

      return [];
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request, {
      connectWebSocket,
    });
    const events: unknown[] = [];
    const subscriptionResult = await provider.subscribeToEvents?.((event) => {
      events.push(event);
    });

    expect(subscriptionResult?.ok).toBe(true);
    expect(connectWebSocket).toHaveBeenCalledWith({
      password: 'secret',
      port: 2999,
    });
    expect(sentMessages).toEqual([
      [5, 'OnJsonApiEvent_lol-gameflow_v1_gameflow-phase'],
      [5, 'OnJsonApiEvent_lol-champ-select_v1_session'],
    ]);

    messageHandler?.(
      JSON.stringify([
        8,
        'OnJsonApiEvent_lol-gameflow_v1_gameflow-phase',
        {
          data: 'ChampSelect',
          eventType: 'Update',
          uri: '/lol-gameflow/v1/gameflow-phase',
        },
      ]),
    );
    messageHandler?.(
      JSON.stringify([
        8,
        'OnJsonApiEvent_lol-champ-select_v1_session',
        {
          data: {},
          eventType: 'Update',
          uri: '/lol-champ-select/v1/session',
        },
      ]),
    );

    await waitForCondition(() => {
      expect(events).toHaveLength(2);
    });

    expect(events[0]).toMatchObject({
      phase: 'ChampSelect',
      type: 'gameflow-phase',
    });
    expect(events[1]).toMatchObject({
      liveGameInfo: {
        phase: 'ChampSelect',
        queueId: 420,
      },
      type: 'champ-select-session',
    });
    expect(events[1]).toMatchObject({
      liveGameInfo: {
        teams: expect.arrayContaining([
          expect.objectContaining({
            players: expect.arrayContaining([
              expect.objectContaining({
                championId: 103,
                championLocked: true,
                displayName: 'Spys#12270',
                selectedPosition: '中路',
              }),
            ]),
          }),
        ]),
      },
    });

    if (subscriptionResult?.ok) {
      subscriptionResult.data.unsubscribe();
    }
    expect(close).toHaveBeenCalledTimes(1);
  });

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
      expect(result.data.entries[0]?.queueLabel).toBe('单排/双排');
      expect(result.data.entries[0]?.mapName).toBe('召唤师峡谷');
      expect(result.data.entries[0]?.position).toBe('中路');
    }
  });

  it('requests match history with the requested pagination window', async () => {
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
        games: [],
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryByPuuid('puuid', {
      startIndex: 20,
      count: 10,
    });

    expect(result.ok).toBe(true);
    expect(request).toHaveBeenCalledWith(
      expect.anything(),
      '/lol-match-history/v1/products/lol/puuid/matches',
      'GET',
      {
        begIndex: '20',
        endIndex: '29',
      },
    );
  });

  it('keeps pagination available when the League payload returns a full page', async () => {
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
        gameIndexBegin: 20,
        gameIndexEnd: 29,
        games: Array.from({ length: 10 }, (_, index) => ({
          gameId: `GAME-${20 + index}`,
          queueId: 420,
          queueType: 'RANKED_SOLO_5x5',
          participants: [
            {
              puuid: 'puuid',
              championId: 103,
              stats: {
                assists: 4,
                deaths: 2,
                kills: 8,
                win: true,
              },
            },
          ],
        })),
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryByPuuid('puuid', {
      startIndex: 20,
      count: 10,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.entries).toHaveLength(10);
      expect(result.data.hasMore).toBe(true);
      expect(result.data.nextStartIndex).toBe(30);
    }
  });

  it('stops pagination when the League payload returns an empty page', async () => {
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
        gameIndexBegin: 20,
        gameIndexEnd: 19,
        games: [],
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryByPuuid('puuid', {
      startIndex: 20,
      count: 10,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.entries).toHaveLength(0);
      expect(result.data.hasMore).toBe(false);
      expect(result.data.nextStartIndex).toBe(20);
    }
  });

  it('maps match detail names from participant identities', async () => {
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
      json: {
        gameId: 'detail-1',
        queueId: 450,
        mapId: 12,
        gameCreation: 1710000000000,
        gameDuration: 1320,
        participantIdentities: [
          {
            participantId: 1,
            player: {
              puuid: 'puuid',
              gameName: 'Spys',
              tagLine: '12270',
              summonerName: 'Spys',
            },
          },
        ],
        participants: [
          {
            participantId: 1,
            teamId: 100,
            championId: 238,
            spell1Id: 4,
            spell2Id: 14,
            stats: {
              champLevel: 18,
              kills: 23,
              deaths: 15,
              assists: 28,
              win: true,
              item0: 6692,
              item1: 3158,
              totalMinionsKilled: 33,
              neutralMinionsKilled: 0,
              goldEarned: 16530,
            },
          },
        ],
        teams: [{ teamId: 100, win: 'Win' }],
      },
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryDetailById('detail-1', 'puuid');

    expect(result.ok).toBe(true);
    if (result.ok) {
      const player = result.data.teams[0]?.players[0];
      expect(result.data.queueLabel).toBe('极地大乱斗');
      expect(result.data.mapName).toBe('嚎哭深渊');
      expect(player?.summonerName).toBe('Spys');
      expect(player?.gameName).toBe('Spys');
      expect(player?.tagLine).toBe('12270');
      expect(player?.championName).toBe('Zed');
      expect(player?.kills).toBe(23);
      expect(player?.itemIconUrls).toHaveLength(2);
      expect(player?.matchHistoryHidden).toBe(false);
    }
  });

  it('marks match detail player history as hidden when the player history request is blocked', async () => {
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

    const request = vi.fn(async (_lockfile, path: string, method?: string, params?: Record<string, string>) => {
      if (path === '/lol-match-history/v1/games/detail-hidden') {
        return {
          json: {
            gameId: 'detail-hidden',
            queueId: 450,
            mapId: 12,
            gameCreation: 1710000000000,
            gameDuration: 1320,
            participantIdentities: [
              {
                participantId: 1,
                player: {
                  puuid: 'hidden-puuid',
                  gameName: 'Hidden',
                  tagLine: 'CN1',
                  summonerName: 'Hidden',
                },
              },
            ],
            participants: [
              {
                participantId: 1,
                teamId: 100,
                championId: 238,
                spell1Id: 4,
                spell2Id: 14,
                stats: {
                  champLevel: 18,
                  kills: 3,
                  deaths: 4,
                  assists: 5,
                  win: true,
                  item0: 6692,
                  totalMinionsKilled: 33,
                  neutralMinionsKilled: 0,
                  goldEarned: 8000,
                },
              },
            ],
            teams: [{ teamId: 100, win: 'Win' }],
          },
        };
      }

      if (
        path === '/lol-match-history/v1/products/lol/hidden-puuid/matches' &&
        method === 'GET' &&
        params?.begIndex === '0' &&
        params?.endIndex === '0'
      ) {
        throw {
          code: 'LEAGUE_LCU_REQUEST_FAILED',
          details: {
            status: 403,
            body: '{"message":"privacy hidden"}',
          },
        };
      }

      return [];
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getMatchHistoryDetailById('detail-hidden', 'hidden-puuid');

    expect(result.ok).toBe(true);
    if (result.ok) {
      const player = result.data.teams[0]?.players[0];
      expect(player?.matchHistoryHidden).toBe(true);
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

  it('marks live game player history as hidden when recent matches are unavailable', async () => {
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

    const request = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-gameflow/v1/gameflow-phase') {
        return 'InProgress';
      }

      if (path === '/lol-gameflow/v1/session') {
        return {
          gameData: {
            queue: { id: 420, map: { name: '召唤师峡谷' } },
            teamOne: [
              {
                puuid: 'puuid-1',
                summonerId: 1,
                championId: 103,
                selectedPosition: 'middle',
                team: 'ORDER',
              },
            ],
            teamTwo: [],
          },
        };
      }

      if (path === '/lol-summoner/v1/current-summoner') {
        return {
          displayName: 'Self',
          gameName: 'Self',
          tagLine: 'CN1',
          summonerId: 999,
          puuid: 'self-puuid',
          profileIconId: 1,
          summonerLevel: 100,
        };
      }

      if (path === '/lol-summoner/v2/summoners/puuid/puuid-1') {
        return {
          displayName: 'Tester',
          gameName: 'Tester',
          tagLine: 'KR1',
          summonerId: 1,
          puuid: 'puuid-1',
          profileIconId: 1,
          summonerLevel: 100,
        };
      }

      if (path === '/lol-ranked/v1/ranked-stats/puuid-1') {
        return {
          queueMap: {
            RANKED_SOLO_5x5: {
              tier: 'GOLD',
              division: 'I',
              leaguePoints: 50,
              wins: 10,
              losses: 8,
            },
          },
        };
      }

      if (path === '/lol-match-history/v1/products/lol/puuid-1/matches') {
        throw {
          code: 'LEAGUE_LCU_REQUEST_FAILED',
          details: {
            status: 403,
            body: '{"message":"privacy hidden"}',
          },
        };
      }

      return [];
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getLiveGameInfo();

    expect(result.ok).toBe(true);
    if (result.ok) {
      const player = result.data.teams[0]?.players[0];
      expect(player?.matchHistoryHidden).toBe(true);
      expect(player?.recentMatches).toEqual([]);
    }
  });

  it('maps current OP.GG champion build payloads', async () => {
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
    queueExternalJsonResponse({
      data: {
        summary: {
          id: 1,
          positions: [
            {
              name: 'MID',
              stats: {
                play: 1459,
                win_rate: 0.477724,
                pick_rate: 0.0243177,
                ban_rate: 0.00458373,
                tier_data: {
                  tier: 3,
                  rank: 38,
                },
              },
              counters: [{ champion_id: 55, play: 108, win_rate: 0.4907 }],
            },
          ],
        },
        summoner_spells: [{ ids: [4, 14], win: 114, play: 240, pick_rate: 0.5955 }],
        rune_pages: [
          {
            primary_rune_ids: [8112, 8126, 8140, 8105],
            secondary_rune_ids: [8224, 8233],
            stat_mod_ids: [5008, 5008, 5001],
            play: 121,
            win: 54,
            pick_rate: 0.4618,
          },
        ],
        skill_masteries: [
          {
            ids: ['Q', 'W', 'E'],
            play: 132,
            win: 82,
            pick_rate: 0.6346,
            builds: [
              {
                order: ['Q', 'W', 'E', 'Q', 'Q', 'R'],
                play: 53,
                win: 29,
                pick_rate: 0.4015,
              },
            ],
          },
        ],
        starter_items: [{ ids: [1056, 2003, 2003], play: 368, win: 180, pick_rate: 0.9787 }],
        boots: [{ ids: [3020], play: 207, win: 102, pick_rate: 0.5734 }],
        core_items: [{ ids: [3118, 3152, 4645], play: 46, win: 20, pick_rate: 0.2323 }],
        last_items: [
          { ids: [3118], play: 334, win: 161, pick_rate: 0.9076 },
          { ids: [3152], play: 223, win: 113, pick_rate: 0.606 },
        ],
        counters: [
          { champion_id: 55, play: 134, win_rate: 0.5448 },
          { champion_id: 22, play: 36, win_rate: 0.3611 },
        ],
      },
      meta: {
        version: '16.13',
      },
    });
    queueExternalJsonResponse([
      {
        id: 4,
        name: 'Flash',
        description: 'Teleports you a short distance toward your cursor.',
        iconPath: '/lol-game-data/assets/DATA/Spells/Icons2D/Summoner_flash.png',
      },
      {
        id: 14,
        name: 'Ignite',
        description: 'Ignites target enemy champion.',
        iconPath: '/lol-game-data/assets/DATA/Spells/Icons2D/SummonerIgnite.png',
      },
    ]);
    queueExternalJsonResponse([
      {
        id: 8112,
        name: 'Electrocute',
        shortDesc: 'Hitting a champion with 3 attacks or abilities deals adaptive damage.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/Electrocute/Electrocute.png',
      },
      {
        id: 8126,
        name: 'Cheap Shot',
        shortDesc: 'Deal bonus true damage to impaired champions.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/CheapShot/CheapShot.png',
      },
      {
        id: 8140,
        name: 'Grisly Mementos',
        shortDesc: 'Gain trinket haste from takedowns.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/GrislyMementos/GrislyMementos.png',
      },
      {
        id: 8105,
        name: 'Relentless Hunter',
        shortDesc: 'Gain out of combat Move Speed.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/RelentlessHunter/RelentlessHunter.png',
      },
      {
        id: 8224,
        name: 'Axiom Arcanist',
        shortDesc: 'Your ultimate has increased damage, healing, or shielding.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Sorcery/AxiomArcanist/AxiomArcanist.png',
      },
      {
        id: 8233,
        name: 'Scorch',
        shortDesc: 'Your next ability hit sets champions on fire.',
        iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Sorcery/Scorch/Scorch.png',
      },
    ]);
    queueExternalJsonResponse([
      {
        id: 3118,
        name: 'Malignance',
        description: '<mainText>Ultimate haste item.</mainText>',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/3118_Mage_T4_Malignance.png',
      },
      {
        id: 3152,
        name: 'Hextech Rocketbelt',
        description: '<mainText>Dash forward.</mainText>',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/3152_Mage_T3_RocketBelt.png',
      },
      {
        id: 4645,
        name: 'Shadowflame',
        description: '<mainText>Magic damage crits low health targets.</mainText>',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/4645_Mage_T3_Shadowflame.png',
      },
      {
        id: 1056,
        name: 'Doran\'s Ring',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/1056_Mage_T1_DoransRing.png',
      },
      {
        id: 2003,
        name: 'Health Potion',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/2003_Class_T1_HealthPotion.png',
      },
      {
        id: 3020,
        name: 'Sorcerer\'s Shoes',
        iconPath: '/lol-game-data/assets/ASSETS/Items/Icons2D/3020_Mage_T2_SorcerersShoes.png',
      },
    ]);
    queueExternalJsonResponse([
      { id: -1, name: 'None', alias: 'None' },
      { id: 1, name: 'Annie', alias: 'Annie' },
      { id: 22, name: '艾希', alias: 'Ashe' },
      { id: 55, name: 'Katarina', alias: 'Katarina' },
    ]);

    const request = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-game-data/assets/v1/champion-summary.json') {
        return [
          { id: -1, name: 'None', alias: 'None' },
          { id: 1, name: '安妮', alias: 'Annie' },
          { id: 22, name: '艾希', alias: 'Ashe' },
          { id: 55, name: '卡特琳娜', alias: 'Katarina' },
        ];
      }

      if (path === '/lol-game-data/assets/v1/items.json') {
        return [];
      }

      if (path === '/lol-game-data/assets/v1/summoner-spells.json') {
        return [];
      }

      if (path === '/lol-game-data/assets/v1/perks.json') {
        return [
          {
            id: 8112,
            name: '电刑',
            shortDesc: '用 3 次独立的攻击或技能命中一名英雄时造成额外自适应伤害。',
            iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/Electrocute/Electrocute.png',
          },
        ];
      }

      if (path === '/lol-game-data/assets/v1/perkstyles.json') {
        return [
          {
            id: 8100,
            name: 'Domination',
            iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Domination/Domination.png',
            slots: [
              {
                perks: [8112, 8124, 8128],
              },
              {
                perks: [8126, 8139, 8143],
              },
              {
                perks: [8140, 8138, 8136],
              },
              {
                perks: [8105, 8134, 8106],
              },
              {
                perks: [5005, 5008, 5007],
              },
            ],
          },
          {
            id: 8200,
            name: 'Sorcery',
            iconPath: '/lol-game-data/assets/v1/perk-images/Styles/Sorcery/Sorcery.png',
            slots: [
              {
                perks: [8214, 8229, 8230],
              },
              {
                perks: [8224, 8226, 8275],
              },
              {
                perks: [8210, 8234, 8233],
              },
              {
                perks: [8237, 8232, 8236],
              },
              {
                perks: [5008, 5002, 5003],
              },
            ],
          },
        ];
      }

      return [];
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getOpggChampionBuild('kr', 'ranked', 'emerald_plus', 'mid', 1);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.version).toBe('16.13');
      expect(result.data.summary.name).toBe('安妮');
      expect(result.data.summary.position).toBe('MID');
      expect(result.data.summonerSpells[0]?.iconDetails[0]).toMatchObject({
        id: 4,
        name: 'Flash',
        iconUrl:
          'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/data/spells/icons2d/summoner_flash.png',
      });
      expect(result.data.runes[0]?.ids).toEqual([8112, 8126, 8140, 8105, 8224, 8233, 5008, 5008, 5001]);
      expect(result.data.runes[0]?.iconDetails[0]).toMatchObject({
        id: 8112,
        name: '电刑',
        description: '用 3 次独立的攻击或技能命中一名英雄时造成额外自适应伤害。',
      });
      const runeChoice = result.data.runes[0] as OpggChampionRuneChoiceDto;
      expect(runeChoice.primaryIds).toEqual([8112, 8126, 8140, 8105]);
      expect(runeChoice.secondaryIds).toEqual([8224, 8233]);
      expect(runeChoice.statModIds).toEqual([5008, 5008, 5001]);
      expect(runeChoice.primaryTree?.slots.map((slot: OpggBuildIconDto[]) => slot.map((icon) => icon.id))).toEqual([
        [8112, 8124, 8128],
        [8126, 8139, 8143],
        [8140, 8138, 8136],
        [8105, 8134, 8106],
      ]);
      expect(runeChoice.secondaryTree?.slots.map((slot: OpggBuildIconDto[]) => slot.map((icon) => icon.id))).toEqual([
        [8224, 8226, 8275],
        [8210, 8234, 8233],
        [8237, 8232, 8236],
      ]);
      expect(runeChoice.statModSlots.map((slot: OpggBuildIconDto[]) => slot.map((icon) => icon.id))).toEqual([
        [5005, 5008, 5007],
        [5008, 5002, 5003],
        [5011, 5001, 5002],
      ]);
      expect(result.data.runes[0]?.primaryStyleName).toBe('Domination');
      expect(result.data.runes[0]?.secondaryStyleName).toBe('Sorcery');
      expect(result.data.runes[0]?.primaryStyleIconUrl).toBe(
        'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/styles/domination/domination.png',
      );
      expect(result.data.runes[0]?.secondaryStyleIconUrl).toBe(
        'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/styles/sorcery/sorcery.png',
      );
      expect(result.data.skills?.masteries).toEqual(['Q', 'W', 'E']);
      expect(result.data.skills?.order).toEqual(['Q', 'W', 'E', 'Q', 'Q', 'R']);
      expect(result.data.items.last).toHaveLength(2);
      expect(result.data.items.routes[0]?.iconDetails.map((icon) => icon.name)).toEqual([
        'Malignance',
        'Hextech Rocketbelt',
        'Shadowflame',
      ]);
      expect(result.data.counters.weakAgainst[0]).toMatchObject({
        name: '卡特琳娜',
        games: 134,
        winRate: 0.5448,
      });
      expect(result.data.counters.strongAgainst[0]).toMatchObject({
        name: '艾希',
        games: 36,
        winRate: 0.3611,
      });
    }
  });

  it('applies rune pages through the current LCU rune page when editable', async () => {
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
    const calls: Array<{ body?: unknown; method?: string; path: string }> = [];
    const request = vi.fn(async (_lockfile, path: string, method?: string, _params?: unknown, body?: unknown) => {
      calls.push({ body, method, path });
      if (path === '/lol-perks/v1/currentpage') {
        return {
          id: 7,
          current: true,
          isEditable: true,
          isDeletable: true,
          name: '旧符文页',
        };
      }

      return {};
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.applyRunePage({
      name: '不祥之刃 OP.GG',
      primaryStyleId: 8100,
      subStyleId: 8200,
      selectedPerkIds: [8112, 8126, 8140, 8105, 8224, 8233, 5008, 5008, 5001],
    });

    expect(result).toEqual(ok({ applied: true }));
    expect(calls).toEqual([
      {
        body: undefined,
        method: undefined,
        path: '/lol-perks/v1/currentpage',
      },
      {
        body: {
          current: true,
          id: 7,
          isRecommendationOverride: false,
          isTemporary: false,
          name: '不祥之刃 OP.GG',
          primaryStyleId: 8100,
          selectedPerkIds: [8112, 8126, 8140, 8105, 8224, 8233, 5008, 5008, 5001],
          subStyleId: 8200,
        },
        method: 'PUT',
        path: '/lol-perks/v1/pages/7',
      },
    ]);
  });

  it('creates a fresh current rune page before applying selected runes', async () => {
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
    const calls: Array<{ body?: unknown; method?: string; path: string }> = [];
    const request = vi.fn(async (_lockfile, path: string, method?: string, _params?: unknown, body?: unknown) => {
      calls.push({ body, method, path });
      if (path === '/lol-perks/v1/pages' && method === 'POST') {
        return {
          id: 9,
          isEditable: true,
        };
      }

      return {};
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.applyRunePage({
      name: 'OP.GG',
      primaryStyleId: 8100,
      subStyleId: 8200,
      selectedPerkIds: [8112, 8126, 8140, 8105, 8224, 8233, 5008, 5008, 5001],
    });

    expect(result).toEqual(ok({ applied: true }));
    expect(calls).toEqual([
      {
        body: undefined,
        method: undefined,
        path: '/lol-perks/v1/currentpage',
      },
      {
        body: {
          current: true,
          name: 'OP.GG',
          primaryStyleId: 8100,
          isRecommendationOverride: false,
          isTemporary: false,
          selectedPerkIds: [8112, 8126, 8140, 8105, 8224, 8233, 5008, 5008, 5001],
          subStyleId: 8200,
        },
        method: 'POST',
        path: '/lol-perks/v1/pages',
      },
    ]);
  });

  it('accepts champion select trade and position swap requests', async () => {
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
    const calls: Array<{ method?: string; path: string }> = [];
    const request = vi.fn(async (_lockfile, path: string, method?: string) => {
      calls.push({ method, path });
      if (path === '/lol-champ-select/v1/session') {
        return {
          positionSwaps: [
            { id: 21, state: 'AVAILABLE' },
            { id: 22, state: 'INVALID' },
          ],
          trades: [
            { id: 11, state: 'RECEIVED' },
            { id: 12, state: 'BUSY' },
          ],
        };
      }

      return {};
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.acceptChampionSelectTradeRequests();

    expect(result).toEqual(ok({ attempted: 2, completed: 2 }));
    expect(calls).toEqual([
      { method: undefined, path: '/lol-champ-select/v1/session' },
      { method: 'POST', path: '/lol-champ-select/v1/session/trades/11/accept' },
      { method: 'POST', path: '/lol-champ-select/v1/session/position-swaps/21/accept' },
    ]);
  });

  it('hovers the configured champion for the local pick action', async () => {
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
    const calls: Array<{ body?: unknown; method?: string; path: string }> = [];
    const request = vi.fn(async (_lockfile, path: string, method?: string, _params?: unknown, body?: unknown) => {
      calls.push({ body, method, path });
      if (path === '/lol-champ-select/v1/session') {
        return {
          actions: [
            [
              {
                actorCellId: 3,
                completed: false,
                id: 101,
                isInProgress: true,
                type: 'pick',
              },
            ],
          ],
          localPlayerCellId: 3,
        };
      }

      return {};
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.hoverChampion(103);

    expect(result).toEqual(ok({ actionId: 101, attempted: 1, completed: 1 }));
    expect(calls).toEqual([
      {
        body: undefined,
        method: undefined,
        path: '/lol-champ-select/v1/session',
      },
      {
        body: { championId: 103 },
        method: 'PATCH',
        path: '/lol-champ-select/v1/session/actions/101',
      },
    ]);
  });

  it('bans the configured champion for the local ban action', async () => {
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
    const calls: Array<{ body?: unknown; method?: string; path: string }> = [];
    const request = vi.fn(async (_lockfile, path: string, method?: string, _params?: unknown, body?: unknown) => {
      calls.push({ body, method, path });
      if (path === '/lol-champ-select/v1/session') {
        return {
          actions: [
            [
              {
                actorCellId: 4,
                completed: false,
                id: 201,
                isInProgress: true,
                type: 'ban',
              },
            ],
          ],
          localPlayerCellId: 4,
        };
      }

      return {};
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.banChampion(157);

    expect(result).toEqual(ok({ actionId: 201, attempted: 1, completed: 1 }));
    expect(calls).toEqual([
      {
        body: undefined,
        method: undefined,
        path: '/lol-champ-select/v1/session',
      },
      {
        body: { championId: 157, completed: true },
        method: 'PATCH',
        path: '/lol-champ-select/v1/session/actions/201',
      },
    ]);
  });

  it('loads OP.GG tier data through the system web request fallback when node HTTPS cannot connect', async () => {
    const timeoutError = new Error('External request timed out: https://lol-api-champion.op.gg');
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
    const tierPayload = {
      data: [
        {
          id: 1,
          positions: [
            {
              name: 'MID',
              stats: {
                win_rate: 0.53,
                pick_rate: 0.12,
                ban_rate: 0.03,
                tier_data: {
                  tier: 1,
                  rank: 4,
                },
              },
              counters: [{ champion_id: 55 }],
            },
          ],
        },
      ],
      meta: {
        version: '16.13',
      },
    };
    queueExecFileResponse(JSON.stringify(tierPayload));

    const createTimeoutRequest = (_options: unknown, callback: (response: unknown) => void) => {
      const request = {
        destroy: vi.fn(() => {
          request.onError?.(timeoutError);
        }),
        end: vi.fn(),
        on: vi.fn((event: string, handler: (error: Error) => void) => {
          if (event === 'timeout') {
            request.onTimeout = handler;
          }
          if (event === 'error') {
            request.onError = handler;
          }
          return request;
        }),
        onError: undefined as ((error: Error) => void) | undefined,
        onTimeout: undefined as (() => void) | undefined,
      };

      void callback;
      queueMicrotask(() => request.onTimeout?.());
      return request;
    };
    httpsMockState.request
      .mockImplementationOnce(createTimeoutRequest)
      .mockImplementationOnce(createTimeoutRequest);

    const request = vi.fn(async (_lockfile, path: string) => {
      if (path === '/lol-game-data/assets/v1/champion-summary.json') {
        return [
          { id: -1, name: 'None', alias: 'None' },
          { id: 1, name: '安妮', alias: 'Annie' },
          { id: 55, name: '卡特琳娜', alias: 'Katarina' },
        ];
      }

      if (path === '/lol-game-data/assets/v1/items.json') {
        return [];
      }

      if (path === '/lol-game-data/assets/v1/summoner-spells.json') {
        return [];
      }

      if (path === '/lol-game-data/assets/v1/perks.json') {
        return [];
      }

      return [];
    });

    const provider = createLcuLeagueClientProvider(lockfileReader, request);
    const result = await provider.getOpggChampionTierList('kr', 'ranked', 'emerald_plus', 'mid');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.version).toBe('16.13');
      expect(result.data.entries[0]).toMatchObject({
        championId: 1,
        winRate: 0.53,
        pickRate: 0.12,
        banRate: 0.03,
      });
    }
    expect(childProcessMockState.execFile).toHaveBeenCalledWith(
      'powershell.exe',
      expect.arrayContaining(['-NoProfile', '-NonInteractive', '-Command']),
      expect.any(Object),
      expect.any(Function),
    );
  });
});
