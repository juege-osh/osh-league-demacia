import { request as httpsRequest } from 'node:https';
import {
  type AcceptReadyCheckResultDto,
  createAppError,
  err,
  ok,
  type MatchHistoryDto,
  type MatchHistoryEntryDto,
  type ReadyCheckStateDto,
  type RiotIdSummonerDto,
} from '@league-demacia/shared';
import type {
  LeagueLockfileInfo,
  LeagueLockfileReader,
} from '@league-demacia/platform';
import type { LeagueClientProvider } from './league-client-provider';

interface CurrentSummonerPayload {
  displayName: string;
  summonerId: number;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
}

interface ReadyCheckPayload {
  state: string;
  playerResponse: string;
  timer: number;
}

interface MatchHistoryPayload {
  games?: MatchHistoryEntryPayload[];
}

interface MatchHistoryEntryPayload {
  gameId: string | number;
  queueId?: number;
  queueType?: string;
  championName?: string;
  championId?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  win?: boolean;
  gameCreation?: number;
  gameDuration?: number;
}

export interface LcuRequest {
  <T>(
    lockfile: LeagueLockfileInfo,
    path: string,
    method?: 'GET' | 'POST',
  ): Promise<T>;
}

export interface RiotAccountRequest {
  (gameName: string, tagLine: string, region: string): Promise<RiotIdSummonerDto>;
}

export function createLcuLeagueClientProvider(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest = requestLcu,
  requestRiotAccount: RiotAccountRequest = requestRiotAccountApi,
): LeagueClientProvider {
  return {
    async getClientStatus() {
      const lockfile = await lockfileReader.read();

      if (!lockfile.ok) {
        if (lockfile.error.code === 'LEAGUE_LOCKFILE_NOT_FOUND') {
          return {
            state: 'offline',
            message: 'League Client lockfile not found.',
          };
        }

        return {
          state: 'error',
          message: lockfile.error.message,
        };
      }

      try {
        await request(lockfile.data, '/lol-summoner/v1/current-summoner');

        return {
          state: 'auth-ready',
          message: 'League Client is connected.',
        };
      } catch (error) {
        return {
          state: 'error',
          message: getErrorMessage(error, 'Failed to reach League Client API.'),
        };
      }
    },

    async getCurrentSummoner() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<CurrentSummonerPayload | null>(
          lockfile.data,
          '/lol-summoner/v1/current-summoner',
        );

        if (payload === null) {
          return ok(null);
        }

        if (!isCurrentSummonerPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_CURRENT_SUMMONER_INVALID',
              'Current summoner payload is invalid.',
              payload,
            ),
          );
        }

        return ok({
          displayName: payload.displayName,
          summonerId: payload.summonerId,
          puuid: payload.puuid,
          profileIconId: payload.profileIconId,
          summonerLevel: payload.summonerLevel,
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_CURRENT_SUMMONER_REQUEST_FAILED',
            'Failed to fetch current summoner from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async getGameflowPhase() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          '/lol-gameflow/v1/gameflow-phase',
        );

        if (typeof payload !== 'string') {
          return err(
            createAppError(
              'LEAGUE_GAMEFLOW_PHASE_INVALID',
              'Gameflow phase payload is invalid.',
              payload,
            ),
          );
        }

        return ok({ phase: payload });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_GAMEFLOW_PHASE_REQUEST_FAILED',
            'Failed to fetch gameflow phase from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async getReadyCheckState() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          '/lol-matchmaking/v1/ready-check',
        );

        if (!isReadyCheckPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_READY_CHECK_INVALID',
              'Ready check payload is invalid.',
              payload,
            ),
          );
        }

        const result: ReadyCheckStateDto = {
          state: payload.state,
          playerResponse: payload.playerResponse,
          timer: payload.timer,
        };

        return ok(result);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_READY_CHECK_REQUEST_FAILED',
            'Failed to fetch ready check state from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async acceptReadyCheck() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        await request<unknown>(
          lockfile.data,
          '/lol-matchmaking/v1/ready-check/accept',
          'POST',
        );

        const result: AcceptReadyCheckResultDto = { accepted: true };
        return ok(result);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_READY_CHECK_ACCEPT_FAILED',
            'Failed to accept ready check from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async getMatchHistoryByPuuid(puuid: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          `/lol-match-history/v1/products/lol/${puuid}/matches`,
        );

        if (!isMatchHistoryPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_MATCH_HISTORY_INVALID',
              'Match history payload is invalid.',
              payload,
            ),
          );
        }

        const entries: MatchHistoryEntryDto[] = payload.games?.map((game) => ({
          matchId: String(game.gameId),
          queueType:
            game.queueType ??
            (typeof game.queueId === 'number'
              ? `QUEUE_${game.queueId}`
              : 'UNKNOWN'),
          championName:
            game.championName ??
            (typeof game.championId === 'number'
              ? `CHAMPION_${game.championId}`
              : 'UNKNOWN'),
          kills: game.kills ?? 0,
          deaths: game.deaths ?? 0,
          assists: game.assists ?? 0,
          win: game.win ?? false,
          gameCreation: game.gameCreation ?? 0,
          gameDuration: game.gameDuration ?? 0,
        })) ?? [];

        const result: MatchHistoryDto = { entries };
        return ok(result);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_MATCH_HISTORY_REQUEST_FAILED',
            'Failed to fetch match history from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async resolveSummonerByRiotId(
      gameName: string,
      tagLine: string,
      region: string,
    ) {
      try {
        const result = await requestRiotAccount(gameName, tagLine, region);
        return ok(result);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_SUMMONER_LOOKUP_FAILED',
            'Failed to resolve summoner by Riot ID.',
            toErrorDetails(error),
          ),
        );
      }
    },
  };
}

async function requestLcu<T>(
  lockfile: LeagueLockfileInfo,
  path: string,
  method: 'GET' | 'POST' = 'GET',
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: `${lockfile.protocol}:`,
        hostname: '127.0.0.1',
        port: lockfile.port,
        path,
        method,
        rejectUnauthorized: false,
        headers: {
          Authorization: `Basic ${Buffer.from(`riot:${lockfile.password}`).toString('base64')}`,
        },
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        response.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          const status = response.statusCode ?? 500;

          if (status < 200 || status >= 300) {
            reject(
              createAppError(
                'LEAGUE_LCU_REQUEST_FAILED',
                `League Client request failed with status ${status}.`,
                {
                  path,
                  status,
                  statusText: response.statusMessage,
                  body,
                },
                status >= 500,
              ),
            );
            return;
          }

          const contentType = Array.isArray(response.headers['content-type'])
            ? response.headers['content-type'][0] ?? ''
            : response.headers['content-type'] ?? '';

          try {
            if (contentType.includes('application/json')) {
              resolve(JSON.parse(body) as T);
              return;
            }

            resolve(body as T);
          } catch (error) {
            reject(
              createAppError(
                'LEAGUE_LCU_RESPONSE_INVALID',
                'League Client response body is invalid.',
                toErrorDetails(error),
              ),
            );
          }
        });
      },
    );

    req.on('error', (error) => {
      reject(
        createAppError(
          'LEAGUE_LCU_REQUEST_FAILED',
          'Failed to reach League Client API.',
          toErrorDetails(error),
        ),
      );
    });

    req.end();
  });
}

function isCurrentSummonerPayload(value: unknown): value is CurrentSummonerPayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.displayName === 'string' &&
    typeof payload.summonerId === 'number' &&
    typeof payload.puuid === 'string' &&
    typeof payload.profileIconId === 'number' &&
    typeof payload.summonerLevel === 'number'
  );
}

function isReadyCheckPayload(value: unknown): value is ReadyCheckPayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.state === 'string' &&
    typeof payload.playerResponse === 'string' &&
    typeof payload.timer === 'number'
  );
}

function isMatchHistoryPayload(value: unknown): value is MatchHistoryPayload {
  return Boolean(value && typeof value === 'object');
}

async function requestRiotAccountApi(
  gameName: string,
  tagLine: string,
  region: string,
): Promise<RiotIdSummonerDto> {
  const apiKey = process.env.RIOT_API_KEY;

  if (!apiKey) {
    throw createAppError(
      'RIOT_API_KEY_MISSING',
      'RIOT_API_KEY is required to resolve Riot ID lookups.',
    );
  }

  const routing = toRegionalRouting(region);
  if (!routing) {
    throw createAppError(
      'LEAGUE_RIOT_REGION_UNSUPPORTED',
      `Unsupported region for Riot ID lookup: ${region}`,
    );
  }

  const response = await fetch(
    `https://${routing}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
    {
      headers: {
        'X-Riot-Token': apiKey,
      },
    },
  );

  if (!response.ok) {
    throw createAppError(
      response.status === 404
        ? 'LEAGUE_SUMMONER_NOT_FOUND'
        : 'LEAGUE_SUMMONER_LOOKUP_FAILED',
      `Riot ID lookup failed with status ${response.status}.`,
      {
        gameName,
        tagLine,
        region,
        status: response.status,
      },
    );
  }

  const payload = (await response.json()) as {
    gameName?: string;
    tagLine?: string;
    puuid?: string;
  };

  if (
    typeof payload.gameName !== 'string' ||
    typeof payload.tagLine !== 'string' ||
    typeof payload.puuid !== 'string'
  ) {
    throw createAppError(
      'LEAGUE_SUMMONER_LOOKUP_INVALID',
      'Riot ID lookup payload is invalid.',
      payload,
    );
  }

  return {
    gameName: payload.gameName,
    tagLine: payload.tagLine,
    puuid: payload.puuid,
  };
}

function toRegionalRouting(
  region: string,
): 'americas' | 'europe' | 'asia' | 'sea' | null {
  const normalized = region.trim().toUpperCase();

  if (
    ['NA', 'NA1', 'BR', 'BR1', 'LAN', 'LA1', 'LAS', 'LA2'].includes(normalized)
  ) {
    return 'americas';
  }

  if (
    ['EUW', 'EUW1', 'EUNE', 'EUN1', 'TR', 'TR1', 'RU'].includes(normalized)
  ) {
    return 'europe';
  }

  if (['KR', 'JP', 'JP1'].includes(normalized)) {
    return 'asia';
  }

  if (
    ['OCE', 'OC1', 'PH', 'PH2', 'SG', 'SG2', 'TH', 'TH2', 'TW', 'TW2', 'VN', 'VN2'].includes(normalized)
  ) {
    return 'sea';
  }

  return null;
}

function getErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isAppLikeError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
}

function toErrorDetails(error: unknown): unknown {
  if (isAppLikeError(error)) {
    return error;
  }

  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return error;
}

function isAppLikeError(error: unknown): error is { message: string } {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof (error as { message: unknown }).message === 'string',
  );
}
