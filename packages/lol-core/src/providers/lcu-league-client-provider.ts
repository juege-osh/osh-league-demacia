import { request as httpsRequest } from 'node:https';
import {
  type AcceptReadyCheckResultDto,
  createAppError,
  err,
  type MatchHistoryDto,
  type MatchHistoryEntryDto,
  type NamedSummonerLookupDto,
  ok,
  type RankedQueueStatsDto,
  type RankedStatsDto,
  type ReadyCheckStateDto,
} from '@league-demacia/shared';
import type {
  LeagueLockfileInfo,
  LeagueLockfileReader,
} from '@league-demacia/platform';
import type { LeagueClientProvider } from './league-client-provider';

interface CurrentSummonerPayload {
  displayName: string;
  gameName?: string;
  tagLine?: string;
  summonerId: number;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
  xpSinceLastLevel?: number;
  xpUntilNextLevel?: number;
}

interface ReadyCheckPayload {
  state: string;
  playerResponse: string;
  timer: number;
}

interface MatchHistoryEnvelopePayload {
  games?: MatchHistoryCollectionPayload | MatchHistoryEntryPayload[];
}

interface MatchHistoryCollectionPayload {
  games?: MatchHistoryEntryPayload[];
}

interface MatchHistoryEntryPayload {
  gameId: string | number;
  queueId?: number;
  queueType?: string;
  mapId?: number;
  gameCreation?: number;
  gameDuration?: number;
  participants?: MatchParticipantPayload[];
}

interface MatchParticipantPayload {
  puuid?: string;
  championId?: number;
  championName?: string;
  spell1Id?: number;
  spell2Id?: number;
  lane?: string;
  role?: string;
  stats?: MatchParticipantStatsPayload;
  timeline?: {
    lane?: string;
    role?: string;
  };
}

interface MatchParticipantStatsPayload {
  champLevel?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  win?: boolean;
  perk0?: number;
  item0?: number;
  item1?: number;
  item2?: number;
  item3?: number;
  item4?: number;
  item5?: number;
  item6?: number;
  totalMinionsKilled?: number;
  neutralMinionsKilled?: number;
  goldEarned?: number;
}

interface RankedStatsPayload {
  queueMap?: Record<string, RankedQueuePayload>;
}

interface RankedQueuePayload {
  tier?: string;
  division?: string;
  leaguePoints?: number;
  wins?: number;
  losses?: number;
}

interface RiotIdSummonerPayload {
  puuid: string;
  gameName?: string;
  tagLine?: string;
  displayName?: string;
}

interface AssetEntryPayload {
  id: number;
  iconPath: string;
}

interface AssetCatalog {
  items: Map<number, string>;
  spells: Map<number, string>;
  runes: Map<number, string>;
}

const dataDragonVersion = '15.12.1';
const communityDragonBase =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default';

const championIdMap: Record<number, string> = {
  22: 'Ashe',
  31: 'ChoGath',
  36: 'Dr. Mundo',
  41: 'Gangplank',
  62: 'Wukong',
  86: 'Garen',
  91: 'Talon',
  107: 'Rengar',
  122: 'Darius',
  157: 'Yasuo',
  238: 'Zed',
};

let assetCatalogPromise: Promise<AssetCatalog> | null = null;
const assetDataUrlCache = new Map<string, Promise<string>>();

export interface LcuRequest {
  <T>(
    lockfile: LeagueLockfileInfo,
    path: string,
    method?: 'GET' | 'POST',
    params?: Record<string, string>,
  ): Promise<T>;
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
          displayName: getSummonerDisplayName(payload),
          gameName: payload.gameName,
          tagLine: payload.tagLine,
          summonerId: payload.summonerId,
          puuid: payload.puuid,
          profileIconId: payload.profileIconId,
          profileIconUrl: getProfileIconUrl(payload.profileIconId),
          summonerLevel: payload.summonerLevel,
          xpSinceLastLevel: payload.xpSinceLastLevel ?? 0,
          xpUntilNextLevel: payload.xpUntilNextLevel ?? 0,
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

    async getRankedStatsByPuuid(puuid: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          `/lol-ranked/v1/ranked-stats/${puuid}`,
        );

        if (!isRankedStatsPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_RANKED_STATS_INVALID',
              'Ranked stats payload is invalid.',
              payload,
            ),
          );
        }

        return ok({
          soloDuo: mapRankedQueue(payload.queueMap?.RANKED_SOLO_5x5, 'RANKED_SOLO_5x5'),
          flex: mapRankedQueue(payload.queueMap?.RANKED_FLEX_SR, 'RANKED_FLEX_SR'),
          tft: mapRankedQueue(payload.queueMap?.RANKED_TFT, 'RANKED_TFT'),
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_RANKED_STATS_REQUEST_FAILED',
            'Failed to fetch ranked stats from League Client.',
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

        return ok({
          state: payload.state,
          playerResponse: payload.playerResponse,
          timer: payload.timer,
        });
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

        return ok({ accepted: true });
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
        const assetCatalog = await loadAssetCatalogSafely(lockfile.data, request);
        const payload = await request<unknown>(
          lockfile.data,
          `/lol-match-history/v1/products/lol/${puuid}/matches`,
          'GET',
          {
            begIndex: '0',
            endIndex: '19',
          },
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

        const games = extractGames(payload);
        const entries = await Promise.all(
          games.map((game) =>
            mapMatchHistoryEntry(
              game,
              puuid,
              lockfile.data,
              assetCatalog,
              request === requestLcu,
            ),
          ),
        );
        return ok({ entries });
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

    async resolveSummonerByName(name: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown[]>(
          lockfile.data,
          '/lol-summoner/v1/summoners',
          'GET',
          { name },
        );

        if (!Array.isArray(payload) || payload.length === 0) {
          return err(
            createAppError(
              'LEAGUE_SUMMONER_NOT_FOUND',
              '未找到该召唤师，请确认大区和名称是否正确。',
              { name },
            ),
          );
        }

        const first = payload[0] as Record<string, unknown>;
        if (
          typeof first.puuid !== 'string' ||
          typeof first.displayName !== 'string'
        ) {
          return err(
            createAppError(
              'LEAGUE_SUMMONER_LOOKUP_INVALID',
              '召唤师搜索结果无效。',
              first,
            ),
          );
        }

        return ok({
          displayName: first.displayName,
          gameName:
            typeof first.gameName === 'string' ? first.gameName : first.displayName,
          tagLine: typeof first.tagLine === 'string' ? first.tagLine : '',
          puuid: first.puuid,
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_SUMMONER_LOOKUP_FAILED',
            'Failed to resolve summoner by name from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async resolveSummonerByRiotId(gameName: string, tagLine: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          '/lol-summoner/v1/summoners/riot-id',
          'GET',
          {
            gameName,
            tagLine,
          },
        );

        if (!isRiotIdSummonerPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_SUMMONER_LOOKUP_INVALID',
              'Summoner Riot ID lookup result is invalid.',
              payload,
            ),
          );
        }

        return ok({
          displayName:
            typeof payload.displayName === 'string'
              ? payload.displayName
              : `${gameName}#${tagLine}`,
          gameName:
            typeof payload.gameName === 'string' ? payload.gameName : gameName,
          tagLine:
            typeof payload.tagLine === 'string' ? payload.tagLine : tagLine,
          puuid: payload.puuid,
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_SUMMONER_LOOKUP_FAILED',
            'Failed to resolve summoner by Riot ID from League Client.',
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
  params?: Record<string, string>,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const search = params
      ? `?${new URLSearchParams(params).toString()}`
      : '';
    const req = httpsRequest(
      {
        protocol: `${lockfile.protocol}:`,
        hostname: '127.0.0.1',
        port: lockfile.port,
        path: `${path}${search}`,
        method,
        rejectUnauthorized: false,
        timeout: 3000,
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

    req.on('timeout', () => {
      req.destroy();
      reject(
        createAppError(
          'LEAGUE_LCU_REQUEST_TIMEOUT',
          'League Client request timed out.',
          {
            path,
            port: lockfile.port,
          },
          true,
        ),
      );
    });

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

function isMatchHistoryPayload(value: unknown): value is MatchHistoryEnvelopePayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;
  return 'games' in payload;
}

function isRankedStatsPayload(value: unknown): value is RankedStatsPayload {
  return Boolean(value && typeof value === 'object');
}

function isRiotIdSummonerPayload(value: unknown): value is RiotIdSummonerPayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;
  return typeof payload.puuid === 'string';
}

function extractGames(payload: MatchHistoryEnvelopePayload): MatchHistoryEntryPayload[] {
  if (Array.isArray(payload.games)) {
    return payload.games;
  }

  if (payload.games && Array.isArray(payload.games.games)) {
    return payload.games.games;
  }

  return [];
}

function getSummonerDisplayName(payload: CurrentSummonerPayload): string {
  if (payload.displayName) {
    return payload.displayName;
  }

  if (payload.gameName && payload.tagLine) {
    return `${payload.gameName}#${payload.tagLine}`;
  }

  return payload.gameName ?? payload.displayName;
}

function getProfileIconUrl(profileIconId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/${dataDragonVersion}/img/profileicon/${profileIconId}.png`;
}

function getChampionIconUrl(championId?: number): string | undefined {
  if (championId === undefined) {
    return undefined;
  }

  return `${communityDragonBase}/v1/champion-icons/${championId}.png`;
}

function getItemFallbackUrl(itemId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/${dataDragonVersion}/img/item/${itemId}.png`;
}

function getSpellFallbackUrl(spellId: number): string {
  return `${communityDragonBase}/v1/summoner-spells/${spellId}.png`;
}

function getRuneFallbackUrl(runeId: number): string {
  return `${communityDragonBase}/v1/perk-images/styles/${runeId}.png`;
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

function mapRankedQueue(
  payload: RankedQueuePayload | undefined,
  queueType: string,
): RankedQueueStatsDto | null {
  if (!payload) {
    return null;
  }

  const wins = payload.wins ?? 0;
  const losses = payload.losses ?? 0;
  const totalGames = wins + losses;

  return {
    queueType,
    tier: payload.tier ?? 'UNRANKED',
    division: payload.division ?? '',
    leaguePoints: payload.leaguePoints ?? 0,
    wins,
    losses,
    winRate: totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0,
  };
}

async function mapMatchHistoryEntry(
  game: MatchHistoryEntryPayload,
  puuid: string,
  lockfile: LeagueLockfileInfo,
  assetCatalog: AssetCatalog | null,
  shouldInlineAssets: boolean,
): Promise<MatchHistoryEntryDto> {
  const participant =
    game.participants?.find((entry) => entry.puuid === puuid) ??
    game.participants?.find((entry) => Boolean(entry.stats)) ??
    game.participants?.[0];
  const stats = participant?.stats;
  const lane = participant?.timeline?.lane ?? participant?.lane;
  const role = participant?.timeline?.role ?? participant?.role;
  const cs = (stats?.totalMinionsKilled ?? 0) + (stats?.neutralMinionsKilled ?? 0);
  const itemIds = [
    stats?.item0 ?? 0,
    stats?.item1 ?? 0,
    stats?.item2 ?? 0,
    stats?.item3 ?? 0,
    stats?.item4 ?? 0,
    stats?.item5 ?? 0,
    stats?.item6 ?? 0,
  ].filter((itemId) => itemId > 0);
  const championId = participant?.championId;
  const championName =
    participant?.championName ??
    championIdMap[championId ?? -1] ??
    '未知英雄';
  const queueId = game.queueId;
  const spellIds = [participant?.spell1Id ?? 0, participant?.spell2Id ?? 0].filter(
    (spellId) => spellId > 0,
  );

  const championIconUrl = championId
    ? await resolveRenderableAssetUrl(getChampionIconUrl(championId), shouldInlineAssets, lockfile)
    : undefined;
  const spellIconUrls = await Promise.all(
    spellIds.map((spellId) =>
      resolveRenderableAssetUrl(
        assetCatalog?.spells.get(spellId) ?? getSpellFallbackUrl(spellId),
        shouldInlineAssets,
        lockfile,
      ),
    ),
  );
  const runeIconUrl = stats?.perk0
    ? await resolveRenderableAssetUrl(
        assetCatalog?.runes.get(stats.perk0) ?? getRuneFallbackUrl(stats.perk0),
        shouldInlineAssets,
        lockfile,
      )
    : undefined;
  const itemIconUrls = await Promise.all(
    itemIds.map((itemId) =>
      resolveRenderableAssetUrl(
        assetCatalog?.items.get(itemId) ?? getItemFallbackUrl(itemId),
        shouldInlineAssets,
        lockfile,
      ),
    ),
  );

  return {
    matchId: String(game.gameId),
    queueId,
    queueType:
      typeof queueId === 'number' ? `QUEUE_${queueId}` : game.queueType ?? 'UNKNOWN',
    queueLabel: getQueueLabel(queueId, game.queueType),
    mapName: getMapName(game.mapId, queueId),
    position: getPositionLabel(queueId, lane, role),
    championName,
    championId,
    championIconUrl,
    championLevel: stats?.champLevel,
    spellIconUrls: spellIconUrls.filter(Boolean),
    runeIconUrl,
    kills: stats?.kills ?? 0,
    deaths: stats?.deaths ?? 0,
    assists: stats?.assists ?? 0,
    win: stats?.win ?? false,
    gameCreation: game.gameCreation ?? 0,
    gameDuration: game.gameDuration ?? 0,
    cs,
    goldEarned: stats?.goldEarned ?? 0,
    itemIds,
    itemIconUrls: itemIconUrls.filter(Boolean),
  };
}

async function loadAssetCatalog(lockfile: LeagueLockfileInfo): Promise<AssetCatalog> {
  if (!assetCatalogPromise) {
    assetCatalogPromise = Promise.all([
      requestLcu<AssetEntryPayload[]>(lockfile, '/lol-game-data/assets/v1/items.json'),
      requestLcu<AssetEntryPayload[]>(lockfile, '/lol-game-data/assets/v1/summoner-spells.json'),
      requestLcu<AssetEntryPayload[]>(lockfile, '/lol-game-data/assets/v1/perks.json'),
    ]).then(([items, spells, runes]) => ({
      items: new Map(items.map((entry) => [entry.id, normalizeAssetPath(entry.iconPath)])),
      spells: new Map(spells.map((entry) => [entry.id, normalizeAssetPath(entry.iconPath)])),
      runes: new Map(runes.map((entry) => [entry.id, normalizeAssetPath(entry.iconPath)])),
    }));
  }

  return assetCatalogPromise;
}

async function loadAssetCatalogSafely(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<AssetCatalog | null> {
  if (request !== requestLcu) {
    return null;
  }

  try {
    return await loadAssetCatalog(lockfile);
  } catch {
    return null;
  }
}

function normalizeAssetPath(iconPath: string): string {
  const normalized = iconPath.replace(/\\/g, '/');

  if (normalized.startsWith('/')) {
    return normalized;
  }

  if (normalized.startsWith('lol-game-data/assets/')) {
    return `/${normalized}`;
  }

  return `/lol-game-data/assets/${normalized.replace(/^\/+/, '')}`;
}

async function resolveRenderableAssetUrl(
  url: string | undefined,
  shouldInline: boolean,
  lockfile?: LeagueLockfileInfo,
): Promise<string> {
  if (!url) {
    return '';
  }

  if (!shouldInline) {
    return url;
  }

  try {
    return await getStableAssetUrl(url, lockfile);
  } catch {
    return url;
  }
}

async function getStableAssetUrl(
  url: string,
  lockfile?: LeagueLockfileInfo,
): Promise<string> {
  const cacheKey = lockfile ? `${lockfile.port}:${url}` : url;
  const cached = assetDataUrlCache.get(cacheKey);
  if (cached) {
    return await cached;
  }

  const promise = fetchAssetAsDataUrl(url, lockfile);
  assetDataUrlCache.set(cacheKey, promise);
  return await promise;
}

async function fetchAssetAsDataUrl(
  url: string,
  lockfile?: LeagueLockfileInfo,
): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const requestOptions = lockfile
      ? {
          protocol: `${lockfile.protocol}:`,
          hostname: '127.0.0.1',
          port: lockfile.port,
          path: url,
          method: 'GET' as const,
          rejectUnauthorized: false,
          timeout: 3000,
          headers: {
            Authorization: `Basic ${Buffer.from(`riot:${lockfile.password}`).toString('base64')}`,
          },
        }
      : {
          ...new URL(url),
          rejectUnauthorized: false,
          timeout: 3000,
        };

    const req = httpsRequest(
      requestOptions,
      (response) => {
        const status = response.statusCode ?? 500;
        if (status < 200 || status >= 300) {
          response.resume();
          reject(new Error(`Asset request failed with status ${status}`));
          return;
        }

        const chunks: Buffer[] = [];
        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        response.on('end', () => {
          const body = Buffer.concat(chunks);
          const contentType = Array.isArray(response.headers['content-type'])
            ? response.headers['content-type'][0] ?? 'image/png'
            : response.headers['content-type'] ?? 'image/png';
          resolve(`data:${contentType};base64,${body.toString('base64')}`);
        });
      },
    );

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Asset request timed out: ${url}`));
    });

    req.on('error', reject);
    req.end();
  });
}

function getQueueLabel(queueId?: number, queueType?: string): string {
  const queueMap: Record<number, string> = {
    420: '排位赛 单双排',
    440: '排位赛 灵活排位',
    450: '极地大乱斗',
    1700: '斗魂竞技场',
    1090: '云顶之弈 排位',
    1100: '云顶之弈 匹配',
  };

  if (typeof queueId === 'number' && queueMap[queueId]) {
    return queueMap[queueId];
  }

  if (queueType === 'RANKED_SOLO_5x5') {
    return '排位赛 单双排';
  }

  if (queueType === 'RANKED_FLEX_SR') {
    return '排位赛 灵活排位';
  }

  if (queueType === 'ARAM_UNRANKED_5x5') {
    return '极地大乱斗';
  }

  return queueType ?? '未知模式';
}

function getMapName(mapId?: number, queueId?: number): string {
  const mapMap: Record<number, string> = {
    11: '召唤师峡谷',
    12: '嚎哭深渊',
    21: '竞技场',
    30: '云顶之弈',
  };

  if (typeof mapId === 'number' && mapMap[mapId]) {
    return mapMap[mapId];
  }

  if (queueId === 450) {
    return '嚎哭深渊';
  }

  if (queueId === 420 || queueId === 440) {
    return '召唤师峡谷';
  }

  return '未知地图';
}

function getPositionLabel(
  queueId: number | undefined,
  lane?: string,
  role?: string,
): string | undefined {
  if (queueId !== 420 && queueId !== 440) {
    return undefined;
  }

  if (lane === 'TOP') {
    return '上路';
  }

  if (lane === 'JUNGLE') {
    return '打野';
  }

  if (lane === 'MIDDLE') {
    return '中路';
  }

  if (lane === 'BOTTOM' && role === 'CARRY') {
    return '下路';
  }

  if (role === 'SUPPORT') {
    return '辅助';
  }

  return undefined;
}
