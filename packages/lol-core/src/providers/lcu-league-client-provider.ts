import { request as httpsRequest } from 'node:https';
import {
  createAppError,
  err,
  ok,
  type CurrentSummonerDto,
  type GameflowPhaseDto,
  type Result,
} from '../../../shared/src/index';
import type {
  LeagueLockfileInfo,
  LeagueLockfileReader,
} from '../../../platform/src/windows/league-lockfile';
import type { LeagueClientProvider } from './league-client-provider';

interface CurrentSummonerPayload {
  displayName: string;
  summonerId: number;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
}

export interface LcuRequest {
  <T>(lockfile: LeagueLockfileInfo, path: string): Promise<T>;
}

export function createLcuLeagueClientProvider(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest = requestLcu,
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
  };
}

async function requestLcu<T>(
  lockfile: LeagueLockfileInfo,
  path: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: `${lockfile.protocol}:`,
        hostname: '127.0.0.1',
        port: lockfile.port,
        path,
        method: 'GET',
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
