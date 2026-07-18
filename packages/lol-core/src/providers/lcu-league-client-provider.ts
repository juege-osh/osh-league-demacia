import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { access, chmod, stat } from 'node:fs/promises';
import { request as httpsRequest } from 'node:https';
import { dirname, join } from 'node:path';
import { connect as connectTls } from 'node:tls';
import {
  createAppError,
  type ClientToolActionResultDto,
  err,
  type ChampionSelectAutomationResultDto,
  type ChampionSelectBanPreferences,
  type ChampionSelectHoverPreferences,
  type ChampionSelectPosition,
  type LeagueClientEventDto,
  type GameSettingsLockStatusDto,
  type LeagueChampionOptionDto,
  type LiveGameInfoDto,
  type LeagueProfileCustomizationDto,
  type LeagueProfileCustomizationPatchDto,
  type LiveGamePlayerDto,
  type MatchHistoryDetailPlayerDto,
  type MatchHistoryDetailTeamDto,
  type MatchHistoryEntryDto,
  type MatchHistoryPageRequestDto,
  type ApplyRunePageRequestDto,
  type AramMayhemAugmentDto,
  type OpggBuildIconDto,
  type OpggChampionBuildChoiceDto,
  type OpggChampionAugmentDto,
  type OpggChampionBuildDto,
  type OpggChampionCounterDto,
  type OpggChampionTierEntryDto,
  ok,
  type RankedQueueStatsDto,
  type RankedStatsDto,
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

interface ChatUserPayload {
  availability?: string;
  statusMessage?: string;
  lol?: Record<string, unknown>;
  [key: string]: unknown;
}

interface SummonerProfilePayload {
  backgroundSkinId?: number;
  [key: string]: unknown;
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

interface MatchHistoryDetailPayload {
  json?: MatchHistoryDetailPayload;
  gameId: string | number;
  queueId?: number;
  mapId?: number;
  gameCreation?: number;
  gameDuration?: number;
  participants?: MatchHistoryDetailParticipantPayload[];
  participantIdentities?: MatchHistoryDetailParticipantIdentityPayload[];
  teams?: MatchHistoryDetailTeamPayload[];
}

interface MatchHistoryDetailParticipantPayload {
  participantId?: number;
  puuid?: string;
  teamId?: number;
  player?: {
    puuid?: string;
    gameName?: string;
    tagLine?: string;
    summonerName?: string;
  };
  championId?: number;
  championName?: string;
  summonerName?: string;
  spell1Id?: number;
  spell2Id?: number;
  lane?: string;
  role?: string;
  stats?: MatchParticipantStatsPayload;
  perks?: {
    styles?: Array<{
      selections?: Array<{
        perk?: number;
      }>;
    }>;
  };
  champLevel?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  win?: boolean;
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
  perk0?: number;
}

interface MatchHistoryDetailParticipantIdentityPayload {
  participantId: number;
  player?: {
    puuid?: string;
    gameName?: string;
    tagLine?: string;
    summonerName?: string;
  };
}

interface MatchHistoryDetailTeamPayload {
  teamId: number;
  win?: string | boolean;
  bans?: Array<{
    championId?: number;
  }>;
  baronKills?: number;
  dragonKills?: number;
  riftHeraldKills?: number;
  hordeKills?: number;
  towerKills?: number;
  inhibitorKills?: number;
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
  name?: string;
  description?: string;
  shortDesc?: string;
  longDesc?: string;
  tooltip?: string;
}

interface ChampionSummaryEntryPayload {
  id: number;
  name?: string;
  alias?: string;
  squarePortraitPath?: string;
}

interface GameflowSessionPayload {
  phase?: string;
  gameData?: {
    queue?: {
      id?: number;
    };
    map?: {
      id?: number;
    };
    teamOne?: LiveGameParticipantPayload[];
    teamTwo?: LiveGameParticipantPayload[];
  };
}

interface ChampSelectSessionPayload {
  actions?: ChampSelectActionPayload[][];
  localPlayerCellId?: number;
  myTeam?: LiveGameParticipantPayload[];
  positionSwaps?: ChampSelectTradePayload[];
  timer?: ChampSelectTimerPayload;
  trades?: ChampSelectTradePayload[];
}

interface ChampSelectTimerPayload {
  adjustedTimeLeftInPhase?: number;
}

interface ChampSelectActionPayload {
  actorCellId?: number;
  championId?: number;
  completed?: boolean;
  id?: number;
  isInProgress?: boolean;
  type?: string;
}

interface ChampSelectTradePayload {
  id?: number;
  state?: string;
}

interface LiveGameParticipantPayload {
  summonerId?: number;
  puuid?: string;
  championId?: number;
  championLocked?: boolean;
  selectedPosition?: string;
  cellId?: number;
  teamParticipantId?: number;
  summonerName?: string;
  gameName?: string;
  tagLine?: string;
}

interface AssetCatalog {
  items: Map<number, string>;
  spells: Map<number, string>;
  runes: Map<number, OpggAssetMetadata>;
  runeStyles: Map<number, OpggRuneStyleMetadata>;
  runeStyleByRuneId: Map<number, OpggRuneStyleMetadata>;
  champions: Map<number, ChampionSummaryEntryPayload>;
}

interface RunePagePayload {
  id?: number;
  current?: boolean;
  isDeletable?: boolean;
  isEditable?: boolean;
}

interface OpggAssetMetadata {
  iconUrl: string;
  name?: string;
  description?: string;
}

interface OpggRuneStyleMetadata {
  id: number;
  iconUrl: string;
  name?: string;
  slots: number[][];
}

interface OpggAssetCatalog {
  items: Map<number, OpggAssetMetadata>;
  spells: Map<number, OpggAssetMetadata>;
  runes: Map<number, OpggAssetMetadata>;
}

interface AramAugmentLocaleEntry {
  id?: number;
  augmentNameId?: string;
  nameTRA?: string;
  augmentSmallIconPath?: string;
  rarity?: string;
}

interface CommunityDragonStringTablePayload {
  entries?: Record<string, string>;
}

interface AramAugmentLocalization {
  names: Map<number, string>;
  strings: Record<string, string>;
}

const dataDragonVersion = '15.12.1';
const communityDragonBase =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default';
const communityDragonZhCnBase =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/zh_cn';
const communityDragonZhCnStringTableUrl =
  'https://raw.communitydragon.org/latest/game/zh_cn/data/menu/en_us/lol.stringtable.json';
const leagueAssetProtocolBase = 'league-asset://lcu';
const leagueAvatarProtocolBase = 'league-avatar://local';
const opggApiBase = 'https://lol-api-champion.op.gg';
const opggWebsiteBase = 'https://op.gg';
const opggCounterHydrationLimit = 40;
const opggCounterHydrationConcurrency = 4;
const opggCounterRequestTimeoutMs = 2500;
const opggFallbackVersion = 'OP.GG 兜底数据';
const defaultMatchHistoryPageSize = 20;
const statModSlotIds = [
  [5005, 5008, 5007],
  [5008, 5002, 5003],
  [5011, 5001, 5002],
];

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

const assetCatalogPromiseByRequest = new WeakMap<
  LcuRequest,
  Promise<AssetCatalog>
>();
let aramAugmentLocalizationPromise: Promise<AramAugmentLocalization> | null =
  null;
let aramMayhemAugmentCatalogPromise: Promise<AramMayhemAugmentDto[]> | null =
  null;
let remoteOpggAssetCatalogPromise: Promise<OpggAssetCatalog> | null = null;
const assetDataUrlCache = new Map<string, Promise<string>>();
const opggCounterCache = new Map<string, Promise<OpggChampionCounterDto[]>>();

export interface LcuRequest {
  <T>(
    lockfile: LeagueLockfileInfo,
    path: string,
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    params?: Record<string, string>,
    body?: unknown,
  ): Promise<T>;
}

interface LcuWebSocketConnection {
  close(): void;
  onMessage(handler: (message: string) => void): void;
  send(message: unknown): void;
}

interface LcuWebSocketConnectOptions {
  password: string;
  port: number;
}

interface LcuLeagueClientProviderOptions {
  connectWebSocket?: (
    options: LcuWebSocketConnectOptions,
  ) => Promise<LcuWebSocketConnection>;
}

export function createLcuLeagueClientProvider(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest = requestLcu,
  options: LcuLeagueClientProviderOptions = {},
): LeagueClientProvider {
  const connectWebSocket = options.connectWebSocket ?? connectLcuWebSocket;
  const banActionSeenAt = new Map<number, number>();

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

    async getProfileCustomization() {
      return getProfileCustomization(lockfileReader, request);
    },

    async updateProfileCustomization(patch) {
      return updateProfileCustomization(lockfileReader, request, patch);
    },

    async clearProfileChallengeTokens() {
      return runLcuClientAction(
        lockfileReader,
        request,
        '/lol-challenges/v1/update-player-preferences',
        'LEAGUE_PROFILE_CHALLENGE_CLEAR_FAILED',
        { challengeIds: [] },
      );
    },

    async clearProfileBorder() {
      return runLcuClientAction(
        lockfileReader,
        request,
        '/lol-banners/v1/current-summoner/flags/equipped',
        'LEAGUE_PROFILE_BORDER_CLEAR_FAILED',
        [],
        'PUT',
      );
    },

    async getSummonerByPuuid(puuid: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = await request<unknown>(
          lockfile.data,
          `/lol-summoner/v2/summoners/puuid/${puuid}`,
        );

        if (!isCurrentSummonerPayload(payload)) {
          return err(
            createAppError(
              'LEAGUE_SUMMONER_BY_PUUID_INVALID',
              'Summoner payload by puuid is invalid.',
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
            'LEAGUE_SUMMONER_BY_PUUID_REQUEST_FAILED',
            'Failed to fetch summoner by puuid from League Client.',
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
          soloDuo: mapRankedQueue(
            payload.queueMap?.RANKED_SOLO_5x5,
            'RANKED_SOLO_5x5',
          ),
          flex: mapRankedQueue(
            payload.queueMap?.RANKED_FLEX_SR,
            'RANKED_FLEX_SR',
          ),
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

    async reconnectGame() {
      return runLcuClientAction(
        lockfileReader,
        request,
        '/lol-gameflow/v1/reconnect',
        'LEAGUE_RECONNECT_FAILED',
      );
    },

    async createPracticeLobby(lobbyName, password) {
      const name = lobbyName.trim();
      if (!name) {
        return err(
          createAppError(
            'LEAGUE_PRACTICE_LOBBY_NAME_INVALID',
            '练习房名称不能为空。',
          ),
        );
      }

      return runLcuClientAction(
        lockfileReader,
        request,
        '/lol-lobby/v2/lobby',
        'LEAGUE_PRACTICE_LOBBY_CREATE_FAILED',
        {
          customGameLobby: {
            configuration: {
              gameMode: 'PRACTICETOOL',
              gameMutator: '',
              gameServerRegion: '',
              mapId: 11,
              mutators: { id: 1 },
              spectatorPolicy: 'AllAllowed',
              teamSize: 5,
            },
            lobbyName: name,
            lobbyPassword: password?.trim() ?? '',
          },
          isCustom: true,
        },
      );
    },

    async spectateSummoner(name) {
      const summonerName = name.trim();
      if (!summonerName) {
        return err(
          createAppError(
            'LEAGUE_SPECTATE_SUMMONER_INVALID',
            '请输入要观战的召唤师名称。',
          ),
        );
      }

      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const candidates = await request<unknown[]>(
          lockfile.data,
          '/lol-summoner/v1/summoners',
          'GET',
          { name: summonerName },
        );
        const puuid = Array.isArray(candidates)
          ? (candidates[0] as Record<string, unknown> | undefined)?.puuid
          : undefined;
        if (typeof puuid !== 'string') {
          return err(
            createAppError(
              'LEAGUE_SPECTATE_SUMMONER_NOT_FOUND',
              '未找到该召唤师，请确认名称和当前大区。',
              { summonerName },
            ),
          );
        }

        await request<unknown>(
          lockfile.data,
          '/lol-spectator/v1/spectate/launch',
          'POST',
          undefined,
          {
            allowObserveMode: 'ALL',
            dropInSpectateGameId: summonerName,
            gameQueueType: '',
            puuid,
          },
        );
        return ok({ completed: true } satisfies ClientToolActionResultDto);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_SPECTATE_LAUNCH_FAILED',
            '无法发起观战。目标可能不在游戏中或不允许观战。',
            toErrorDetails(error),
          ),
        );
      }
    },

    async restartLeagueClient() {
      return runLcuClientAction(
        lockfileReader,
        request,
        '/riotclient/kill-and-restart-ux',
        'LEAGUE_CLIENT_RESTART_FAILED',
      );
    },

    async getGameSettingsLockStatus() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      return ok(await getGameSettingsLockStatus(lockfile.data));
    },

    async setGameSettingsLocked(locked) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const settingsPath = await resolvePersistedSettingsPath(lockfile.data);
        if (!settingsPath) {
          return ok({ available: false, locked: false });
        }

        await chmod(settingsPath, locked ? 0o444 : 0o666);
        return ok(await getGameSettingsLockStatus(lockfile.data));
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_GAME_SETTINGS_LOCK_FAILED',
            '无法修改游戏设置文件权限。请确认游戏目录可访问。',
            toErrorDetails(error),
          ),
        );
      }
    },

    async repairLeagueClientWindow() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const zoom = await request<unknown>(
          lockfile.data,
          '/riotclient/zoom-scale',
        );
        const normalizedZoom = typeof zoom === 'number' && zoom > 0 ? zoom : 1;
        await repairLeagueClientWindow(normalizedZoom);
        return ok({ completed: true } satisfies ClientToolActionResultDto);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_CLIENT_WINDOW_REPAIR_FAILED',
            '无法修复客户端窗口。请尝试以管理员身份运行应用。',
            toErrorDetails(error),
          ),
        );
      }
    },

    async getLiveGameInfo() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const [phasePayload, currentSummoner, assetCatalog] = await Promise.all(
          [
            request<unknown>(lockfile.data, '/lol-gameflow/v1/gameflow-phase'),
            request<CurrentSummonerPayload | null>(
              lockfile.data,
              '/lol-summoner/v1/current-summoner',
            ),
            loadAssetCatalogSafely(lockfile.data, request),
          ],
        );

        const phase = typeof phasePayload === 'string' ? phasePayload : 'None';
        const currentSummonerId = currentSummoner?.summonerId;
        const currentPuuid = currentSummoner?.puuid;

        if (phase === 'ChampSelect') {
          const [champSelect, gameflow] = await Promise.all([
            request<ChampSelectSessionPayload>(
              lockfile.data,
              '/lol-champ-select/v1/session',
            ),
            request<GameflowSessionPayload>(
              lockfile.data,
              '/lol-gameflow/v1/session',
            ).catch(() => null),
          ]);
          const queueId = gameflow?.gameData?.queue?.id;
          const mapId = gameflow?.gameData?.map?.id;
          const lockedPickCellIds = getCompletedPickCellIds(champSelect);
          const allyPlayers = await mapLiveGamePlayers(
            applyChampionLockState(champSelect.myTeam ?? [], lockedPickCellIds),
            lockfile.data,
            assetCatalog,
            queueId,
            request === requestLcu,
            request,
          );

          return ok({
            phase,
            queueId,
            queueLabel: getQueueLabel(queueId),
            mapName: getMapName(mapId, queueId),
            teams: [
              {
                side: 'ally',
                label: '己方',
                available: allyPlayers.length > 0,
                players: allyPlayers,
              },
              {
                side: 'enemy',
                label: '敌方',
                available: false,
                players: [],
              },
            ],
          } satisfies LiveGameInfoDto);
        }

        if (
          ['GameStart', 'InProgress', 'Reconnect', 'WaitingForStats'].includes(
            phase,
          )
        ) {
          const gameflow = await request<GameflowSessionPayload>(
            lockfile.data,
            '/lol-gameflow/v1/session',
          );
          const queueId = gameflow.gameData?.queue?.id;
          const mapId = gameflow.gameData?.map?.id;
          const teamOne = gameflow.gameData?.teamOne ?? [];
          const teamTwo = gameflow.gameData?.teamTwo ?? [];
          const isCurrentInTeamTwo = teamTwo.some(
            (player) =>
              player.summonerId === currentSummonerId ||
              (currentPuuid && player.puuid === currentPuuid),
          );
          const allyRaw = isCurrentInTeamTwo ? teamTwo : teamOne;
          const enemyRaw = isCurrentInTeamTwo ? teamOne : teamTwo;
          const [allyPlayers, enemyPlayers] = await Promise.all([
            mapLiveGamePlayers(
              sortLiveParticipants(allyRaw, queueId),
              lockfile.data,
              assetCatalog,
              queueId,
              request === requestLcu,
              request,
            ),
            mapLiveGamePlayers(
              sortLiveParticipants(enemyRaw, queueId),
              lockfile.data,
              assetCatalog,
              queueId,
              request === requestLcu,
              request,
            ),
          ]);

          return ok({
            phase,
            queueId,
            queueLabel: getQueueLabel(queueId),
            mapName: getMapName(mapId, queueId),
            teams: [
              {
                side: 'ally',
                label: '己方',
                available: allyPlayers.length > 0,
                players: allyPlayers,
              },
              {
                side: 'enemy',
                label: '敌方',
                available: enemyPlayers.length > 0,
                players: enemyPlayers,
              },
            ],
          } satisfies LiveGameInfoDto);
        }

        return ok({
          phase,
          teams: [
            {
              side: 'ally',
              label: '己方',
              available: false,
              players: [],
            },
            {
              side: 'enemy',
              label: '敌方',
              available: false,
              players: [],
            },
          ],
        } satisfies LiveGameInfoDto);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_LIVE_GAME_INFO_REQUEST_FAILED',
            'Failed to fetch live game info from League Client.',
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

    async getChampionCatalog() {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const catalog = await loadAssetCatalog(lockfile.data, request);
        const champions: LeagueChampionOptionDto[] = [
          ...catalog.champions.entries(),
        ]
          .filter(([championId]) => championId > 0)
          .map(([championId, champion]) => ({
            championId,
            name: champion.name ?? champion.alias ?? `Champion ${championId}`,
            iconUrl: champion.squarePortraitPath,
          }))
          .sort((left, right) => left.name.localeCompare(right.name, 'zh-CN'));
        return ok(champions);
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_CHAMPION_CATALOG_REQUEST_FAILED',
            'Failed to load the champion catalog from League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    /**
     * Uses CommunityDragon only. The LCU lockfile and client connection are not
     * touched, so the catalog remains available while League is closed.
     */
    async getAramMayhemAugmentCatalog() {
      try {
        return ok(await loadAramMayhemAugmentCatalog());
      } catch (error) {
        return err(
          createAppError(
            'ARAM_MAYHEM_AUGMENT_CATALOG_REQUEST_FAILED',
            'Failed to load the ARAM: Mayhem augment catalog.',
            toErrorDetails(error),
            true,
          ),
        );
      }
    },

    async acceptChampionSelectTradeRequests(options) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const session = await request<ChampSelectSessionPayload>(
          lockfile.data,
          '/lol-champ-select/v1/session',
        );
        const pendingTrades = options.acceptChampionTrades
          ? getPendingChampSelectTrades(session.trades)
          : [];
        const pendingPositionSwaps = options.acceptPositionSwaps
          ? getPendingChampSelectTrades(session.positionSwaps)
          : [];
        let completed = 0;

        // LCU separates champion trades and position swaps, so each toggle can
        // opt into only the request type the player explicitly allows.
        for (const trade of pendingTrades) {
          await request<unknown>(
            lockfile.data,
            `/lol-champ-select/v1/session/trades/${trade.id}/accept`,
            'POST',
          );
          completed += 1;
        }

        for (const swap of pendingPositionSwaps) {
          await request<unknown>(
            lockfile.data,
            `/lol-champ-select/v1/session/position-swaps/${swap.id}/accept`,
            'POST',
          );
          completed += 1;
        }

        return ok({
          attempted: pendingTrades.length + pendingPositionSwaps.length,
          completed,
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_CHAMP_SELECT_TRADE_ACCEPT_FAILED',
            'Failed to accept champion select trade requests.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async hoverChampion(championId: number) {
      return setChampionSelectAction(
        lockfileReader,
        request,
        championId,
        'pick',
        false,
      );
    },

    async hoverPreferredChampion(preferences, lockAtTimerEnd) {
      return hoverPreferredChampion(
        lockfileReader,
        request,
        preferences,
        lockAtTimerEnd,
      );
    },

    async banPreferredChampion(
      preferences,
      delaySeconds,
      skipWhenTeammatePreselected,
    ) {
      return banPreferredChampion(
        lockfileReader,
        request,
        preferences,
        delaySeconds,
        skipWhenTeammatePreselected,
        banActionSeenAt,
      );
    },

    async banChampion(championId: number) {
      return setChampionSelectAction(
        lockfileReader,
        request,
        championId,
        'ban',
        true,
      );
    },

    async getMatchHistoryByPuuid(
      puuid: string,
      page?: MatchHistoryPageRequestDto,
    ) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const assetCatalog = await loadAssetCatalogSafely(
          lockfile.data,
          request,
        );
        const pageWindow = resolveMatchHistoryPageWindow(page);
        const payload = await request<unknown>(
          lockfile.data,
          `/lol-match-history/v1/products/lol/${puuid}/matches`,
          'GET',
          {
            begIndex: String(pageWindow.startIndex),
            endIndex: String(pageWindow.endIndex),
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
              // 历史列表翻页只需要稳定的数据结果，图片交给渲染层按 URL 加载，避免资源内联拖住下一页请求。
              false,
            ),
          ),
        );
        return ok({
          entries,
          hasMore: games.length > 0,
          nextStartIndex: pageWindow.startIndex + games.length,
        });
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

    async getMatchHistoryDetailById(matchId: string, puuid?: string) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const assetCatalog = await loadAssetCatalogSafely(
          lockfile.data,
          request,
        );
        const responsePayload = await request<MatchHistoryDetailPayload>(
          lockfile.data,
          `/lol-match-history/v1/games/${matchId}`,
        );
        const payload = responsePayload.json ?? responsePayload;

        const participants = mergeDetailParticipants(
          payload.participants ?? [],
          payload.participantIdentities ?? [],
        );
        const teams = (payload.teams ?? []).map((team) =>
          mapMatchHistoryDetailTeam(
            team,
            participants,
            lockfile.data,
            assetCatalog,
            request === requestLcu,
            request,
          ),
        );

        const resolvedTeams = await Promise.all(teams);

        return ok({
          matchId: String(payload.gameId),
          queueLabel: getQueueLabel(payload.queueId),
          mapName: getMapName(payload.mapId, payload.queueId),
          gameCreation: payload.gameCreation ?? 0,
          gameDuration: payload.gameDuration ?? 0,
          teams: sortTeamsByPerspective(resolvedTeams, puuid),
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_MATCH_HISTORY_DETAIL_REQUEST_FAILED',
            'Failed to fetch match history detail from League Client.',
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
            typeof first.gameName === 'string'
              ? first.gameName
              : first.displayName,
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

    async getOpggChampionTierList(region, mode, tier, position) {
      try {
        const lockfile = await lockfileReader.read();
        const assetCatalog = lockfile.ok
          ? await loadAssetCatalogSafely(lockfile.data, request)
          : null;
        const apiMode = normalizeOpggMode(mode);
        const apiPosition = normalizeOpggPosition(position);
        const url = new URL(
          `${opggApiBase}/api/${region}/champions/${apiMode}`,
        );
        url.searchParams.set('tier', tier);
        url.searchParams.set('position', apiPosition);
        const payload = await requestExternalJsonWithRetry<unknown>(url, 2);
        const entries = await mapOpggTierListPayload(
          payload,
          region,
          apiMode,
          tier,
          apiPosition,
          assetCatalog,
        );

        return ok({
          version:
            getNestedString(payload, ['meta', 'version']) ?? dataDragonVersion,
          entries,
        });
      } catch (error) {
        const lockfile = await lockfileReader.read();
        const assetCatalog =
          lockfile && lockfile.ok
            ? await loadAssetCatalogSafely(lockfile.data, request)
            : null;
        const fallbackEntries = await loadCommunityDragonChampionTierFallback(
          position,
          assetCatalog,
        ).catch(() => []);
        if (fallbackEntries.length > 0) {
          return ok({
            version: opggFallbackVersion,
            entries: fallbackEntries,
          });
        }

        return err(
          createAppError(
            'OPGG_TIER_LIST_REQUEST_FAILED',
            'Failed to fetch OP.GG champion tier list.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async getOpggChampionBuild(region, mode, tier, position, championId) {
      try {
        const lockfile = await lockfileReader.read();
        const assetCatalog = lockfile.ok
          ? await loadAssetCatalogSafely(lockfile.data, request)
          : null;
        if (mode === 'hextech_aram') {
          return ok(
            await loadAramMayhemChampionBuild(championId, assetCatalog),
          );
        }
        const apiMode = normalizeOpggMode(mode);
        const apiPosition = normalizeOpggPosition(position);
        const path =
          apiMode === 'arena'
            ? `${opggApiBase}/api/${region}/champions/${apiMode}/${championId}`
            : `${opggApiBase}/api/${region}/champions/${apiMode}/${championId}/${apiPosition}`;
        const url = new URL(path);
        url.searchParams.set('tier', tier);
        const payload = await requestExternalJson<unknown>(url);

        return ok(
          await mapOpggBuildPayload(
            payload,
            apiMode,
            apiPosition,
            championId,
            assetCatalog,
          ),
        );
      } catch (error) {
        return err(
          createAppError(
            'OPGG_CHAMPION_BUILD_REQUEST_FAILED',
            'Failed to fetch OP.GG champion build data.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async applyRunePage(runePage) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const payload = toLcuRunePagePayload(runePage);
        const currentPage = await request<RunePagePayload>(
          lockfile.data,
          '/lol-perks/v1/currentpage',
        ).catch(() => null);

        if (currentPage?.id && currentPage.isEditable !== false) {
          await request<unknown>(
            lockfile.data,
            `/lol-perks/v1/pages/${currentPage.id}`,
            'PUT',
            undefined,
            toLcuRunePageUpdatePayload(payload, currentPage.id),
          );
          return ok({ applied: true });
        }

        await request<unknown>(
          lockfile.data,
          '/lol-perks/v1/pages',
          'POST',
          undefined,
          toLcuRunePageCreatePayload(payload),
        );

        return ok({ applied: true });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_RUNE_PAGE_APPLY_FAILED',
            'Failed to apply rune page to League Client.',
            toErrorDetails(error),
          ),
        );
      }
    },

    async subscribeToEvents(handler) {
      const lockfile = await lockfileReader.read();
      if (!lockfile.ok) {
        return err(lockfile.error);
      }

      try {
        const connection = await connectWebSocket({
          password: lockfile.data.password,
          port: lockfile.data.port,
        });

        connection.send([5, 'OnJsonApiEvent_lol-gameflow_v1_gameflow-phase']);
        connection.send([5, 'OnJsonApiEvent_lol-champ-select_v1_session']);
        connection.onMessage((message) => {
          void mapLcuWebSocketMessageToEvent(
            message,
            lockfile.data,
            request,
          ).then((event) => {
            if (event) {
              handler(event);
            }
          });
        });

        return ok({
          unsubscribe() {
            connection.close();
          },
        });
      } catch (error) {
        return err(
          createAppError(
            'LEAGUE_EVENT_SUBSCRIPTION_FAILED',
            'Failed to subscribe to League Client events.',
            toErrorDetails(error),
          ),
        );
      }
    },
  };
}

async function connectLcuWebSocket(
  options: LcuWebSocketConnectOptions,
): Promise<LcuWebSocketConnection> {
  return new Promise((resolve, reject) => {
    const socket = connectTls({
      host: '127.0.0.1',
      port: options.port,
      rejectUnauthorized: false,
    });
    const key = randomBytes(16).toString('base64');
    const auth = Buffer.from(`riot:${options.password}`).toString('base64');
    let buffer: Buffer<ArrayBufferLike> = Buffer.alloc(0);
    let handshakeDone = false;
    const messageHandlers = new Set<(message: string) => void>();

    socket.once('error', reject);
    socket.once('secureConnect', () => {
      socket.write(
        [
          'GET / HTTP/1.1',
          'Host: 127.0.0.1',
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          `Authorization: Basic ${auth}`,
          '\r\n',
        ].join('\r\n'),
      );
    });

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);

      if (!handshakeDone) {
        const separatorIndex = buffer.indexOf('\r\n\r\n');
        if (separatorIndex < 0) {
          return;
        }

        const headerText = buffer.subarray(0, separatorIndex).toString('utf8');
        if (!headerText.includes(' 101 ')) {
          reject(
            new Error(
              `LCU WebSocket handshake failed: ${headerText.split('\r\n')[0]}`,
            ),
          );
          socket.destroy();
          return;
        }

        handshakeDone = true;
        socket.off('error', reject);
        buffer = buffer.subarray(separatorIndex + 4);
        resolve({
          close() {
            socket.end();
          },
          onMessage(handler) {
            messageHandlers.add(handler);
          },
          send(message) {
            socket.write(encodeWebSocketTextFrame(JSON.stringify(message)));
          },
        });
      }

      const parsed = decodeAvailableWebSocketTextFrames(buffer);
      buffer = parsed.remaining;
      for (const message of parsed.messages) {
        for (const handler of messageHandlers) {
          handler(message);
        }
      }
    });
  });
}

function encodeWebSocketTextFrame(payload: string): Buffer {
  const payloadBuffer = Buffer.from(payload, 'utf8');
  const mask = randomBytes(4);
  const header: number[] = [0x81];

  if (payloadBuffer.length < 126) {
    header.push(0x80 | payloadBuffer.length);
  } else if (payloadBuffer.length <= 0xffff) {
    header.push(
      0x80 | 126,
      (payloadBuffer.length >> 8) & 0xff,
      payloadBuffer.length & 0xff,
    );
  } else {
    header.push(0x80 | 127, 0, 0, 0, 0);
    const lengthBuffer = Buffer.alloc(4);
    lengthBuffer.writeUInt32BE(payloadBuffer.length, 0);
    header.push(...lengthBuffer);
  }

  const masked = Buffer.alloc(payloadBuffer.length);
  for (let index = 0; index < payloadBuffer.length; index += 1) {
    masked[index] = payloadBuffer[index] ^ mask[index % 4];
  }

  return Buffer.concat([Buffer.from(header), mask, masked]);
}

function decodeAvailableWebSocketTextFrames(buffer: Buffer): {
  messages: string[];
  remaining: Buffer;
} {
  const messages: string[] = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const firstByte = buffer[offset];
    const secondByte = buffer[offset + 1];
    let length = secondByte & 0x7f;
    let headerLength = 2;

    if (length === 126) {
      if (offset + 4 > buffer.length) {
        break;
      }
      length = buffer.readUInt16BE(offset + 2);
      headerLength = 4;
    } else if (length === 127) {
      if (offset + 10 > buffer.length) {
        break;
      }
      const high = buffer.readUInt32BE(offset + 2);
      const low = buffer.readUInt32BE(offset + 6);
      length = high * 2 ** 32 + low;
      headerLength = 10;
    }

    const masked = (secondByte & 0x80) !== 0;
    const maskLength = masked ? 4 : 0;
    const frameEnd = offset + headerLength + maskLength + length;
    if (frameEnd > buffer.length) {
      break;
    }

    let payload = buffer.subarray(offset + headerLength + maskLength, frameEnd);
    if (masked) {
      const mask = buffer.subarray(
        offset + headerLength,
        offset + headerLength + maskLength,
      );
      payload = Buffer.from(
        payload.map((value, index) => value ^ mask[index % 4]),
      );
    }

    const opcode = firstByte & 0x0f;
    if (opcode === 0x1) {
      messages.push(payload.toString('utf8'));
    }
    offset = frameEnd;
  }

  return {
    messages,
    remaining: buffer.subarray(offset),
  };
}

async function mapLcuWebSocketMessageToEvent(
  message: string,
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<LeagueClientEventDto | null> {
  const parsed = JSON.parse(message) as unknown;
  if (!Array.isArray(parsed) || parsed.length < 3) {
    return null;
  }

  const payload = toRecord(parsed[2]);
  const uri = typeof payload.uri === 'string' ? payload.uri : '';
  const eventType =
    typeof payload.eventType === 'string' ? payload.eventType : '';
  if (eventType && eventType !== 'Update') {
    return null;
  }

  if (uri === '/lol-gameflow/v1/gameflow-phase') {
    return {
      phase: typeof payload.data === 'string' ? payload.data : undefined,
      receivedAt: new Date().toISOString(),
      type: 'gameflow-phase',
    };
  }

  if (uri === '/lol-champ-select/v1/session') {
    const liveGameInfo = await loadChampSelectLiveGameInfo(lockfile, request);
    return {
      liveGameInfo,
      phase: liveGameInfo.phase,
      receivedAt: new Date().toISOString(),
      type: 'champ-select-session',
    };
  }

  return null;
}

async function loadChampSelectLiveGameInfo(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<LiveGameInfoDto> {
  const [champSelect, gameflow, assetCatalog] = await Promise.all([
    request<ChampSelectSessionPayload>(
      lockfile,
      '/lol-champ-select/v1/session',
    ),
    request<GameflowSessionPayload>(lockfile, '/lol-gameflow/v1/session').catch(
      () => null,
    ),
    loadAssetCatalogSafely(lockfile, request),
  ]);
  const queueId = gameflow?.gameData?.queue?.id;
  const mapId = gameflow?.gameData?.map?.id;
  const lockedPickCellIds = getCompletedPickCellIds(champSelect);
  const allyPlayers = await mapLiveGamePlayers(
    applyChampionLockState(champSelect.myTeam ?? [], lockedPickCellIds),
    lockfile,
    assetCatalog,
    queueId,
    request === requestLcu,
    request,
  );

  return {
    phase: 'ChampSelect',
    mapName: getMapName(mapId, queueId),
    queueId,
    queueLabel: getQueueLabel(queueId),
    teams: [
      {
        available: allyPlayers.length > 0,
        label: '己方',
        players: allyPlayers,
        side: 'ally',
      },
      {
        available: false,
        label: '敌方',
        players: [],
        side: 'enemy',
      },
    ],
  };
}

async function requestLcu<T>(
  lockfile: LeagueLockfileInfo,
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  params?: Record<string, string>,
  body?: unknown,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const search = params ? `?${new URLSearchParams(params).toString()}` : '';
    const requestBody = body === undefined ? undefined : JSON.stringify(body);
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
          ...(requestBody
            ? {
                'Content-Length': Buffer.byteLength(requestBody).toString(),
                'Content-Type': 'application/json',
              }
            : {}),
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
            ? (response.headers['content-type'][0] ?? '')
            : (response.headers['content-type'] ?? '');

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

    req.end(requestBody);
  });
}

function toLcuRunePagePayload(request: ApplyRunePageRequestDto) {
  return {
    current: true,
    name: request.name,
    primaryStyleId: request.primaryStyleId,
    selectedPerkIds: request.selectedPerkIds,
    subStyleId: request.subStyleId,
  };
}

function toLcuRunePageCreatePayload(
  payload: ReturnType<typeof toLcuRunePagePayload>,
) {
  return {
    ...payload,
    isRecommendationOverride: false,
    isTemporary: false,
  };
}

function toLcuRunePageUpdatePayload(
  payload: ReturnType<typeof toLcuRunePagePayload>,
  pageId: number,
) {
  return {
    ...payload,
    id: pageId,
    isRecommendationOverride: false,
    isTemporary: false,
  };
}

function isCurrentSummonerPayload(
  value: unknown,
): value is CurrentSummonerPayload {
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

function isMatchHistoryPayload(
  value: unknown,
): value is MatchHistoryEnvelopePayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;
  return 'games' in payload;
}

function resolveMatchHistoryPageWindow(page?: MatchHistoryPageRequestDto) {
  const startIndex =
    typeof page?.startIndex === 'number' && Number.isFinite(page.startIndex)
      ? Math.max(0, Math.floor(page.startIndex))
      : 0;
  const count =
    typeof page?.count === 'number' && Number.isFinite(page.count)
      ? Math.max(1, Math.floor(page.count))
      : defaultMatchHistoryPageSize;

  return {
    startIndex,
    count,
    endIndex: startIndex + count - 1,
  };
}

async function setChampionSelectAction(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
  championId: number,
  actionType: 'pick' | 'ban',
  completed: boolean,
) {
  if (!Number.isFinite(championId) || championId <= 0) {
    return err(
      createAppError(
        'LEAGUE_CHAMP_SELECT_CHAMPION_INVALID',
        'Champion ID must be a positive number.',
        { championId },
      ),
    );
  }

  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    const session = await request<ChampSelectSessionPayload>(
      lockfile.data,
      '/lol-champ-select/v1/session',
    );
    const action = findLocalChampionSelectAction(session, actionType);

    if (!action?.id) {
      return ok({
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    // The client emits frequent champ-select session updates. Do not PATCH the
    // same in-progress pick repeatedly once the configured champion is hovered.
    if (!completed && action.championId === championId) {
      return ok({
        actionId: action.id,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    await request<unknown>(
      lockfile.data,
      `/lol-champ-select/v1/session/actions/${action.id}`,
      'PATCH',
      undefined,
      completed ? { championId, completed: true } : { championId },
    );

    return ok({
      actionId: action.id,
      attempted: 1,
      completed: 1,
    } satisfies ChampionSelectAutomationResultDto);
  } catch (error) {
    return err(
      createAppError(
        actionType === 'ban'
          ? 'LEAGUE_CHAMP_SELECT_BAN_FAILED'
          : 'LEAGUE_CHAMP_SELECT_HOVER_FAILED',
        actionType === 'ban'
          ? 'Failed to ban champion in champion select.'
          : 'Failed to hover champion in champion select.',
        toErrorDetails(error),
      ),
    );
  }
}

async function banPreferredChampion(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
  preferences: ChampionSelectBanPreferences,
  delaySeconds: number,
  skipWhenTeammatePreselected: boolean,
  actionSeenAt: Map<number, number>,
) {
  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    const session = await request<ChampSelectSessionPayload>(
      lockfile.data,
      '/lol-champ-select/v1/session',
    );
    const action = findLocalChampionSelectAction(session, 'ban');
    if (!action?.id) {
      actionSeenAt.clear();
      return ok({
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    const championId = getPreferredBanChampionId(
      preferences,
      getLocalChampionSelectPosition(session),
    );
    const bannedChampionIds = new Set(
      (session.actions ?? [])
        .flat()
        .filter((entry) => entry.type === 'ban' && entry.completed === true)
        .map((entry) => entry.championId)
        .filter(
          (candidate): candidate is number => typeof candidate === 'number',
        ),
    );
    if (
      !championId ||
      bannedChampionIds.has(championId) ||
      action.championId === championId
    ) {
      return ok({
        actionId: action.id,
        championId: action.championId,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    // Leave the ban action untouched when the target is already reserved by a teammate.
    const teammateHasPreselectedChampion = (session.myTeam ?? []).some(
      (player) =>
        player.cellId !== session.localPlayerCellId &&
        player.championId === championId,
    );
    if (skipWhenTeammatePreselected && teammateHasPreselectedChampion) {
      return ok({
        actionId: action.id,
        championId,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    const firstSeenAt = actionSeenAt.get(action.id) ?? Date.now();
    actionSeenAt.set(action.id, firstSeenAt);
    const delayMs = Math.max(0, Math.floor(delaySeconds)) * 1000;
    if (Date.now() - firstSeenAt < delayMs) {
      return ok({
        actionId: action.id,
        championId,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    await request<unknown>(
      lockfile.data,
      `/lol-champ-select/v1/session/actions/${action.id}`,
      'PATCH',
      undefined,
      { championId, completed: true },
    );
    actionSeenAt.delete(action.id);

    return ok({
      actionId: action.id,
      championId,
      attempted: 1,
      completed: 1,
    } satisfies ChampionSelectAutomationResultDto);
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_CHAMP_SELECT_BAN_FAILED',
        'Failed to ban a preferred champion in champion select.',
        toErrorDetails(error),
      ),
    );
  }
}

function getPreferredBanChampionId(
  preferences: ChampionSelectBanPreferences,
  position: ChampionSelectPosition | null,
) {
  const byPosition = position
    ? preferences.championIdByPosition[position]
    : null;
  const championId = byPosition ?? preferences.defaultChampionId;
  return typeof championId === 'number' &&
    Number.isInteger(championId) &&
    championId > 0
    ? championId
    : null;
}

async function hoverPreferredChampion(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
  preferences: ChampionSelectHoverPreferences,
  lockAtTimerEnd: boolean,
) {
  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    const session = await request<ChampSelectSessionPayload>(
      lockfile.data,
      '/lol-champ-select/v1/session',
    );
    const action = findLocalChampionSelectAction(session, 'pick');
    if (!action?.id) {
      return ok({
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    const position = getLocalChampionSelectPosition(session);
    const candidates = getPreferredChampionIds(preferences, position);
    if (candidates.length === 0) {
      return ok({
        actionId: action.id,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    const pickableChampionIds = new Set(
      await request<number[]>(
        lockfile.data,
        '/lol-champ-select/v1/pickable-champion-ids',
      ),
    );
    const bannedChampionIds = new Set(
      (session.actions ?? [])
        .flat()
        .filter((entry) => entry.type === 'ban' && entry.completed === true)
        .map((entry) => entry.championId)
        .filter(
          (championId): championId is number => typeof championId === 'number',
        ),
    );
    const championId = candidates.find(
      (candidate) =>
        pickableChampionIds.has(candidate) && !bannedChampionIds.has(candidate),
    );

    if (!championId) {
      return ok({
        actionId: action.id,
        championId: action.championId,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    const shouldLock =
      lockAtTimerEnd && isChampionSelectTimerEnding(session.timer);
    if (action.championId === championId && !shouldLock) {
      return ok({
        actionId: action.id,
        championId: action.championId,
        attempted: 0,
        completed: 0,
      } satisfies ChampionSelectAutomationResultDto);
    }

    await request<unknown>(
      lockfile.data,
      `/lol-champ-select/v1/session/actions/${action.id}`,
      'PATCH',
      undefined,
      shouldLock ? { championId, completed: true } : { championId },
    );

    return ok({
      actionId: action.id,
      championId,
      attempted: 1,
      completed: 1,
    } satisfies ChampionSelectAutomationResultDto);
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_CHAMP_SELECT_HOVER_FAILED',
        'Failed to hover a preferred champion in champion select.',
        toErrorDetails(error),
      ),
    );
  }
}

function isChampionSelectTimerEnding(
  timer: ChampSelectTimerPayload | undefined,
) {
  const timeLeft = timer?.adjustedTimeLeftInPhase;
  return typeof timeLeft === 'number' && timeLeft >= 0 && timeLeft <= 2000;
}

function getPreferredChampionIds(
  preferences: ChampionSelectHoverPreferences,
  position: ChampionSelectPosition | null,
): number[] {
  const byPosition = position
    ? preferences.championIdsByPosition[position]
    : undefined;
  const source =
    byPosition && byPosition.length > 0
      ? byPosition
      : preferences.defaultChampionIds;

  return [
    ...new Set(
      source.filter(
        (championId) => Number.isInteger(championId) && championId > 0,
      ),
    ),
  ];
}

function getLocalChampionSelectPosition(
  session: ChampSelectSessionPayload,
): ChampionSelectPosition | null {
  const localPlayer = session.myTeam?.find(
    (player) => player.cellId === session.localPlayerCellId,
  );
  const selectedPosition = localPlayer?.selectedPosition?.toUpperCase();

  switch (selectedPosition) {
    case 'TOP':
      return 'TOP';
    case 'JUNGLE':
      return 'JUNGLE';
    case 'MIDDLE':
    case 'MID':
      return 'MIDDLE';
    case 'BOTTOM':
    case 'BOT':
      return 'BOTTOM';
    case 'UTILITY':
    case 'SUPPORT':
      return 'UTILITY';
    default:
      return null;
  }
}

async function runLcuClientAction(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
  path: string,
  errorCode: string,
  body?: unknown,
  method: 'POST' | 'PUT' = 'POST',
) {
  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    await request<unknown>(lockfile.data, path, method, undefined, body);
    return ok({ completed: true } satisfies ClientToolActionResultDto);
  } catch (error) {
    return err(
      createAppError(
        errorCode,
        'League Client action failed.',
        toErrorDetails(error),
      ),
    );
  }
}

async function getProfileCustomization(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
) {
  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    const [chatUser, summonerProfile] = await Promise.all([
      request<ChatUserPayload>(lockfile.data, '/lol-chat/v1/me'),
      request<SummonerProfilePayload>(
        lockfile.data,
        '/lol-summoner/v1/current-summoner/summoner-profile',
      ),
    ]);
    return ok(toProfileCustomizationDto(chatUser, summonerProfile));
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_PROFILE_LOAD_FAILED',
        'Failed to load profile customization settings.',
        toErrorDetails(error),
      ),
    );
  }
}

async function updateProfileCustomization(
  lockfileReader: LeagueLockfileReader,
  request: LcuRequest,
  patch: LeagueProfileCustomizationPatchDto,
) {
  const lockfile = await lockfileReader.read();
  if (!lockfile.ok) {
    return err(lockfile.error);
  }

  try {
    const [chatUser, summonerProfile] = await Promise.all([
      request<ChatUserPayload>(lockfile.data, '/lol-chat/v1/me'),
      request<SummonerProfilePayload>(
        lockfile.data,
        '/lol-summoner/v1/current-summoner/summoner-profile',
      ),
    ]);
    const hasChatUpdate =
      patch.signature !== undefined ||
      patch.availability !== undefined ||
      patch.rankedLeagueTier !== undefined ||
      patch.rankedLeagueDivision !== undefined;
    const nextChatUser: ChatUserPayload = {
      ...chatUser,
      availability: patch.availability ?? chatUser.availability ?? 'online',
      statusMessage: patch.signature ?? chatUser.statusMessage ?? '',
      lol: {
        ...(chatUser.lol ?? {}),
        ...(patch.rankedLeagueTier !== undefined
          ? { rankedLeagueTier: patch.rankedLeagueTier ?? '' }
          : {}),
        ...(patch.rankedLeagueDivision !== undefined
          ? { rankedLeagueDivision: patch.rankedLeagueDivision ?? '' }
          : {}),
      },
    };

    if (hasChatUpdate) {
      await request<unknown>(
        lockfile.data,
        '/lol-chat/v1/me',
        'PUT',
        undefined,
        nextChatUser,
      );
    }

    if (patch.backgroundSkinId !== undefined) {
      await request<unknown>(
        lockfile.data,
        '/lol-summoner/v1/current-summoner/summoner-profile',
        'POST',
        undefined,
        {
          key: 'backgroundSkinId',
          value: patch.backgroundSkinId ?? 0,
        },
      );
    }

    return ok(
      toProfileCustomizationDto(nextChatUser, {
        ...summonerProfile,
        ...(patch.backgroundSkinId !== undefined
          ? { backgroundSkinId: patch.backgroundSkinId ?? 0 }
          : {}),
      }),
    );
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_PROFILE_UPDATE_FAILED',
        'Failed to update profile customization settings.',
        toErrorDetails(error),
      ),
    );
  }
}

function toProfileCustomizationDto(
  chatUser: ChatUserPayload,
  summonerProfile: SummonerProfilePayload,
): LeagueProfileCustomizationDto {
  const lol = chatUser.lol ?? {};
  return {
    signature:
      typeof chatUser.statusMessage === 'string' ? chatUser.statusMessage : '',
    availability:
      typeof chatUser.availability === 'string'
        ? chatUser.availability
        : 'online',
    backgroundSkinId:
      typeof summonerProfile.backgroundSkinId === 'number'
        ? summonerProfile.backgroundSkinId
        : null,
    rankedLeagueTier:
      typeof lol.rankedLeagueTier === 'string' && lol.rankedLeagueTier
        ? lol.rankedLeagueTier
        : null,
    rankedLeagueDivision:
      typeof lol.rankedLeagueDivision === 'string' && lol.rankedLeagueDivision
        ? lol.rankedLeagueDivision
        : null,
  };
}

async function getGameSettingsLockStatus(
  lockfile: LeagueLockfileInfo,
): Promise<GameSettingsLockStatusDto> {
  const settingsPath = await resolvePersistedSettingsPath(lockfile);
  if (!settingsPath) {
    return { available: false, locked: false };
  }

  const metadata = await stat(settingsPath);
  return {
    available: true,
    locked: (metadata.mode & 0o222) === 0,
    path: settingsPath,
  };
}

async function resolvePersistedSettingsPath(
  lockfile: LeagueLockfileInfo,
): Promise<string | null> {
  const lockfileDirectory = dirname(lockfile.path);
  const candidateRoots = [
    lockfileDirectory,
    dirname(lockfileDirectory),
    'C:/Riot Games/League of Legends',
  ];

  for (const root of candidateRoots) {
    const candidate = join(root, 'Game', 'Config', 'PersistedSettings.json');
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Continue through known League installation layouts.
    }
  }

  return null;
}

async function repairLeagueClientWindow(zoom: number): Promise<void> {
  const script = `$source = @'
using System;
using System.Runtime.InteropServices;
public static class LeagueWindowNative {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string className, string windowName);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr window, IntPtr insertAfter, int x, int y, int width, int height, uint flags);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int index);
}
'@
Add-Type -TypeDefinition $source
$window = [LeagueWindowNative]::FindWindow('RCLIENT', 'League of Legends')
if ($window -eq [IntPtr]::Zero) { throw 'League client window not found.' }
$zoom = ${zoom}
$width = [int](1280 * $zoom)
$height = [int](720 * $zoom)
$screenWidth = [LeagueWindowNative]::GetSystemMetrics(0)
$screenHeight = [LeagueWindowNative]::GetSystemMetrics(1)
[LeagueWindowNative]::SetWindowPos($window, [IntPtr]::Zero, [int](($screenWidth - $width) / 2), [int](($screenHeight - $height) / 2), $width, $height, 0x0040) | Out-Null`;

  await new Promise<void>((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: 5000, windowsHide: true },
      (error) => (error ? reject(error) : resolve()),
    );
  });
}

function getPendingChampSelectTrades(
  trades: ChampSelectTradePayload[] | undefined,
): Array<{ id: number }> {
  return (trades ?? [])
    .filter(
      (trade) =>
        typeof trade.id === 'number' &&
        Number.isFinite(trade.id) &&
        String(trade.state ?? '').toUpperCase() === 'RECEIVED',
    )
    .map((trade) => ({ id: trade.id as number }));
}

function findLocalChampionSelectAction(
  session: ChampSelectSessionPayload,
  actionType: 'pick' | 'ban',
): ChampSelectActionPayload | null {
  const localPlayerCellId = session.localPlayerCellId;
  if (typeof localPlayerCellId !== 'number') {
    return null;
  }

  return (
    session.actions
      ?.flat()
      .find(
        (action) =>
          action.actorCellId === localPlayerCellId &&
          action.type === actionType &&
          action.completed !== true &&
          action.isInProgress === true &&
          typeof action.id === 'number' &&
          Number.isFinite(action.id),
      ) ?? null
  );
}

function isRankedStatsPayload(value: unknown): value is RankedStatsPayload {
  return Boolean(value && typeof value === 'object');
}

function isRiotIdSummonerPayload(
  value: unknown,
): value is RiotIdSummonerPayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;
  return typeof payload.puuid === 'string';
}

function extractGames(
  payload: MatchHistoryEnvelopePayload,
): MatchHistoryEntryPayload[] {
  if (Array.isArray(payload.games)) {
    return payload.games;
  }

  if (payload.games && Array.isArray(payload.games.games)) {
    return payload.games.games;
  }

  return [];
}

function sortLiveParticipants(
  participants: LiveGameParticipantPayload[],
  queueId?: number,
): LiveGameParticipantPayload[] {
  const positionOrder = [
    'top',
    'jungle',
    'middle',
    'bottom',
    'utility',
    'support',
  ];

  if (queueId !== 420 && queueId !== 440) {
    return [...participants].sort(
      (left, right) => (left.cellId ?? 0) - (right.cellId ?? 0),
    );
  }

  return [...participants].sort((left, right) => {
    const leftIndex = positionOrder.indexOf(left.selectedPosition ?? '');
    const rightIndex = positionOrder.indexOf(right.selectedPosition ?? '');
    return (
      (leftIndex === -1 ? 99 : leftIndex) -
      (rightIndex === -1 ? 99 : rightIndex)
    );
  });
}

function getCompletedPickCellIds(
  session: ChampSelectSessionPayload,
): ReadonlySet<number> {
  return new Set(
    (session.actions ?? [])
      .flat()
      .filter(
        (action) =>
          action.type === 'pick' &&
          action.completed === true &&
          typeof action.actorCellId === 'number',
      )
      .map((action) => action.actorCellId as number),
  );
}

function applyChampionLockState(
  participants: LiveGameParticipantPayload[],
  lockedPickCellIds: ReadonlySet<number>,
): LiveGameParticipantPayload[] {
  if (lockedPickCellIds.size === 0) {
    return participants;
  }

  return participants.map((participant) => ({
    ...participant,
    championLocked:
      typeof participant.cellId === 'number' &&
      lockedPickCellIds.has(participant.cellId),
  }));
}

async function mapLiveGamePlayers(
  participants: LiveGameParticipantPayload[],
  lockfile: LeagueLockfileInfo,
  assetCatalog: AssetCatalog | null,
  queueId: number | undefined,
  shouldInlineAssets: boolean,
  request: LcuRequest,
): Promise<LiveGamePlayerDto[]> {
  const players = await Promise.all(
    participants.map((participant) =>
      mapLiveGamePlayer(
        participant,
        lockfile,
        assetCatalog,
        queueId,
        shouldInlineAssets,
        request,
      ).catch(() => null),
    ),
  );

  return players.filter((player): player is LiveGamePlayerDto =>
    Boolean(player),
  );
}

async function mapLiveGamePlayer(
  participant: LiveGameParticipantPayload,
  lockfile: LeagueLockfileInfo,
  assetCatalog: AssetCatalog | null,
  queueId: number | undefined,
  shouldInlineAssets: boolean,
  request: LcuRequest,
): Promise<LiveGamePlayerDto> {
  const summoner = await resolveLiveSummoner(participant, lockfile, request);
  const puuid = summoner?.puuid ?? participant.puuid;
  const displayName =
    summoner && summoner.gameName && summoner.tagLine
      ? `${summoner.gameName}#${summoner.tagLine}`
      : (summoner?.displayName ??
        participant.gameName ??
        participant.summonerName ??
        '未知召唤师');
  const championId =
    participant.championId && participant.championId > 0
      ? participant.championId
      : undefined;
  const champion = championId
    ? assetCatalog?.champions.get(championId)
    : undefined;
  const championName = getChampionName(
    championId,
    champion?.name,
    assetCatalog,
  );
  const [rankedStats, recentMatches] = await Promise.all([
    puuid
      ? loadRankedStatsSafely(lockfile, request, puuid)
      : Promise.resolve(null),
    puuid
      ? loadRecentMatchesSafely(
          lockfile,
          request,
          puuid,
          assetCatalog,
          shouldInlineAssets,
        )
      : Promise.resolve({ matches: [], hidden: false }),
  ]);

  return {
    summonerId: summoner?.summonerId ?? participant.summonerId,
    puuid,
    displayName,
    gameName: summoner?.gameName ?? participant.gameName,
    tagLine: summoner?.tagLine ?? participant.tagLine,
    championId,
    championLocked: participant.championLocked,
    championName,
    championIconUrl: championId
      ? await resolveRenderableAssetUrl(
          getChampionIconUrl(championId) ?? champion?.squarePortraitPath,
          shouldInlineAssets,
          lockfile,
        )
      : undefined,
    selectedPosition: formatLivePosition(participant.selectedPosition, queueId),
    rankLabel: formatLiveRankLabel(rankedStats, queueId),
    matchHistoryHidden: recentMatches.hidden,
    recentSummary: summarizeLiveRecentMatches(recentMatches.matches),
    recentMatches: recentMatches.matches,
  };
}

async function resolveLiveSummoner(
  participant: LiveGameParticipantPayload,
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<CurrentSummonerPayload | null> {
  if (participant.puuid) {
    const byPuuid = await request<unknown>(
      lockfile,
      `/lol-summoner/v2/summoners/puuid/${participant.puuid}`,
    ).catch(() => null);

    if (isCurrentSummonerPayload(byPuuid)) {
      return byPuuid;
    }
  }

  if (participant.summonerId) {
    const byId = await request<unknown>(
      lockfile,
      `/lol-summoner/v1/summoners/${participant.summonerId}`,
    ).catch(() => null);

    if (isCurrentSummonerPayload(byId)) {
      return byId;
    }
  }

  return null;
}

async function loadRankedStatsSafely(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
  puuid: string,
): Promise<RankedStatsDto | null> {
  const payload = await request<unknown>(
    lockfile,
    `/lol-ranked/v1/ranked-stats/${puuid}`,
  ).catch(() => null);

  if (!isRankedStatsPayload(payload)) {
    return null;
  }

  return {
    soloDuo: mapRankedQueue(
      payload.queueMap?.RANKED_SOLO_5x5,
      'RANKED_SOLO_5x5',
    ),
    flex: mapRankedQueue(payload.queueMap?.RANKED_FLEX_SR, 'RANKED_FLEX_SR'),
    tft: mapRankedQueue(payload.queueMap?.RANKED_TFT, 'RANKED_TFT'),
  };
}

async function loadRecentMatchesSafely(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
  puuid: string,
  assetCatalog: AssetCatalog | null,
  shouldInlineAssets: boolean,
): Promise<{ matches: MatchHistoryEntryDto[]; hidden: boolean }> {
  try {
    const payload = await request<unknown>(
      lockfile,
      `/lol-match-history/v1/products/lol/${puuid}/matches`,
      'GET',
      {
        begIndex: '0',
        endIndex: '9',
      },
    );

    if (!isMatchHistoryPayload(payload)) {
      return { matches: [], hidden: false };
    }

    const matches = await Promise.all(
      extractGames(payload).map((game) =>
        mapMatchHistoryEntry(
          game,
          puuid,
          lockfile,
          assetCatalog,
          shouldInlineAssets,
        ),
      ),
    );

    return {
      matches,
      hidden: false,
    };
  } catch (error) {
    return {
      matches: [],
      hidden: isMatchHistoryHiddenError(error),
    };
  }
}

function isMatchHistoryHiddenError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const appError = error as {
    code?: string;
    details?: {
      status?: number;
      body?: string;
    };
  };

  if (appError.code !== 'LEAGUE_LCU_REQUEST_FAILED') {
    return false;
  }

  const status = appError.details?.status;
  if (status === 403 || status === 404) {
    return true;
  }

  const body =
    typeof appError.details?.body === 'string'
      ? appError.details.body.toLowerCase()
      : '';

  return (
    body.includes('privacy') ||
    body.includes('private') ||
    body.includes('hidden') ||
    body.includes('not found')
  );
}

function summarizeLiveRecentMatches(
  matches: MatchHistoryEntryDto[],
): LiveGamePlayerDto['recentSummary'] {
  const wins = matches.filter((match) => match.win).length;
  const kills = matches.reduce((sum, match) => sum + match.kills, 0);
  const deaths = matches.reduce((sum, match) => sum + match.deaths, 0);
  const assists = matches.reduce((sum, match) => sum + match.assists, 0);

  return {
    games: matches.length,
    wins,
    losses: matches.length - wins,
    kills,
    deaths,
    assists,
    kda:
      deaths > 0
        ? Number(((kills + assists) / deaths).toFixed(2))
        : kills + assists,
  };
}

function formatLivePosition(
  selectedPosition: string | undefined,
  queueId?: number,
): string | undefined {
  if (!selectedPosition || (queueId !== 420 && queueId !== 440)) {
    return undefined;
  }

  const positions: Record<string, string> = {
    top: '上路',
    jungle: '打野',
    middle: '中路',
    bottom: '下路',
    utility: '辅助',
    support: '辅助',
  };

  return positions[selectedPosition.toLowerCase()] ?? selectedPosition;
}

function formatLiveRankLabel(
  rankedStats: RankedStatsDto | null,
  queueId?: number,
): string | undefined {
  const queue =
    queueId === 440
      ? rankedStats?.flex
      : (rankedStats?.soloDuo ?? rankedStats?.flex);

  if (!queue || queue.tier === 'UNRANKED') {
    return '未定级';
  }

  return `${formatTierName(queue.tier)}${queue.division ? ` ${queue.division}` : ''} ${queue.leaguePoints} LP`;
}

function formatTierName(tier: string): string {
  const tierMap: Record<string, string> = {
    IRON: '黑铁',
    BRONZE: '青铜',
    SILVER: '白银',
    GOLD: '黄金',
    PLATINUM: '铂金',
    EMERALD: '翡翠',
    DIAMOND: '钻石',
    MASTER: '大师',
    GRANDMASTER: '宗师',
    CHALLENGER: '王者',
  };

  return tierMap[tier] ?? tier;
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
  return toLeagueAssetUrl(
    `/lol-game-data/assets/v1/profile-icons/${profileIconId}.jpg`,
  );
}

function getChampionIconUrl(championId?: number): string | undefined {
  if (championId === undefined) {
    return undefined;
  }

  return `${leagueAvatarProtocolBase}/${championId}.png`;
}

function getChampionName(
  championId: number | undefined,
  championName: string | undefined,
  assetCatalog: AssetCatalog | null,
): string {
  if (championName) {
    return championName;
  }

  if (championId !== undefined) {
    const champion = assetCatalog?.champions.get(championId);
    if (champion?.name) {
      return champion.name;
    }

    if (champion?.alias) {
      return champion.alias;
    }

    if (championIdMap[championId]) {
      return championIdMap[championId];
    }
  }

  return '未知英雄';
}

function getItemFallbackUrl(itemId: number): string {
  return toLeagueAssetUrl(`/lol-game-data/assets/v1/items/${itemId}.png`);
}

function getSpellFallbackUrl(spellId: number): string {
  return toLeagueAssetUrl(
    `/lol-game-data/assets/v1/summoner-spells/${spellId}.png`,
  );
}

function getRuneFallbackUrl(runeId: number): string {
  return toLeagueAssetUrl(
    `/lol-game-data/assets/v1/perk-images/styles/${runeId}.png`,
  );
}

function getStatModFallback(runeId: number): OpggAssetMetadata | undefined {
  const statModMap: Record<number, OpggAssetMetadata> = {
    5001: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodshealthscalingicon.png',
      ),
      name: '成长生命值',
      description: '随等级提升获得额外生命值。',
    },
    5002: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodsarmoricon.png',
      ),
      name: '护甲',
      description: '获得额外护甲。',
    },
    5003: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodsmagicresicon.png',
      ),
      name: '魔法抗性',
      description: '获得额外魔法抗性。',
    },
    5005: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodsattackspeedicon.png',
      ),
      name: '攻击速度',
      description: '获得额外攻击速度。',
    },
    5007: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodscdrscalingicon.png',
      ),
      name: '技能急速',
      description: '获得额外技能急速。',
    },
    5008: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodsadaptiveforceicon.png',
      ),
      name: '适应之力',
      description: '获得额外适应之力。',
    },
    5011: {
      iconUrl: toLeagueAssetUrl(
        '/lol-game-data/assets/v1/perk-images/statmods/statmodshealthplusicon.png',
      ),
      name: '生命值',
      description: '获得额外生命值。',
    },
  };

  return statModMap[runeId];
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
  const cs =
    (stats?.totalMinionsKilled ?? 0) + (stats?.neutralMinionsKilled ?? 0);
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
    assetCatalog?.champions.get(championId ?? -1)?.name ??
    assetCatalog?.champions.get(championId ?? -1)?.alias ??
    championIdMap[championId ?? -1] ??
    '未知英雄';
  const queueId = game.queueId;
  const spellIds = [
    participant?.spell1Id ?? 0,
    participant?.spell2Id ?? 0,
  ].filter((spellId) => spellId > 0);

  const championIconUrl = championId
    ? await resolveRenderableAssetUrl(
        getChampionIconUrl(championId) ??
          assetCatalog?.champions.get(championId)?.squarePortraitPath,
        shouldInlineAssets,
        lockfile,
      )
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
        assetCatalog?.runes.get(stats.perk0)?.iconUrl ??
          getRuneFallbackUrl(stats.perk0),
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
      typeof queueId === 'number'
        ? `QUEUE_${queueId}`
        : (game.queueType ?? 'UNKNOWN'),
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

async function mapMatchHistoryDetailTeam(
  team: MatchHistoryDetailTeamPayload,
  participants: MatchHistoryDetailParticipantPayload[],
  lockfile: LeagueLockfileInfo,
  assetCatalog: AssetCatalog | null,
  shouldInlineAssets: boolean,
  request: LcuRequest,
): Promise<MatchHistoryDetailTeamDto> {
  const players = await Promise.all(
    participants
      .filter((participant) => participant.teamId === team.teamId)
      .map((participant) =>
        mapMatchHistoryDetailPlayer(
          participant,
          lockfile,
          assetCatalog,
          shouldInlineAssets,
          request,
        ),
      ),
  );

  return {
    teamId: team.teamId,
    win: team.win === true || team.win === 'Win',
    players,
    baronKills: team.baronKills ?? 0,
    dragonKills: team.dragonKills ?? 0,
    riftHeraldKills: team.riftHeraldKills ?? 0,
    hordeKills: team.hordeKills ?? 0,
    towerKills: team.towerKills ?? 0,
    inhibitorKills: team.inhibitorKills ?? 0,
    banChampionIconUrls: await Promise.all(
      (team.bans ?? [])
        .map((ban) => ban.championId)
        .filter((championId): championId is number =>
          Number.isFinite(championId),
        )
        .map((championId) =>
          resolveRenderableAssetUrl(
            getChampionIconUrl(championId) ??
              assetCatalog?.champions.get(championId)?.squarePortraitPath,
            shouldInlineAssets,
            lockfile,
          ),
        ),
    ),
  };
}

function mergeDetailParticipants(
  participants: MatchHistoryDetailParticipantPayload[],
  identities: MatchHistoryDetailParticipantIdentityPayload[],
): MatchHistoryDetailParticipantPayload[] {
  const identityByParticipantId = new Map(
    identities.map((identity) => [identity.participantId, identity]),
  );

  return participants.map((participant) => {
    const identity = participant.participantId
      ? identityByParticipantId.get(participant.participantId)
      : undefined;

    if (!identity) {
      return participant;
    }

    return {
      ...participant,
      puuid: participant.puuid ?? identity.player?.puuid,
      player: {
        ...identity.player,
        ...participant.player,
      },
      summonerName:
        participant.summonerName ??
        identity.player?.gameName ??
        identity.player?.summonerName,
    };
  });
}

async function mapMatchHistoryDetailPlayer(
  participant: MatchHistoryDetailParticipantPayload,
  lockfile: LeagueLockfileInfo,
  assetCatalog: AssetCatalog | null,
  shouldInlineAssets: boolean,
  request: LcuRequest,
): Promise<MatchHistoryDetailPlayerDto> {
  const stats = participant.stats;
  const detailSource = stats ?? participant;
  const itemIds = [
    detailSource.item0 ?? 0,
    detailSource.item1 ?? 0,
    detailSource.item2 ?? 0,
    detailSource.item3 ?? 0,
    detailSource.item4 ?? 0,
    detailSource.item5 ?? 0,
    detailSource.item6 ?? 0,
  ].filter((itemId) => itemId > 0);
  const spellIds = [
    participant.spell1Id ?? 0,
    participant.spell2Id ?? 0,
  ].filter((spellId) => spellId > 0);
  const championId = participant.championId;
  const gameName =
    participant.player?.gameName ??
    participant.player?.summonerName ??
    participant.summonerName;
  const tagLine = participant.player?.tagLine;
  const matchHistoryVisibility = participant.puuid
    ? await loadMatchHistoryVisibility(lockfile, request, participant.puuid)
    : { hidden: false };
  const runeId =
    detailSource.perk0 ?? participant.perks?.styles?.[0]?.selections?.[0]?.perk;
  const resolvedChampionName = getChampionName(
    championId,
    participant.championName,
    assetCatalog,
  );
  const resolvedSummonerName =
    participant.player?.gameName ??
    participant.player?.summonerName ??
    participant.summonerName ??
    '未知召唤师';

  return {
    puuid: participant.puuid,
    summonerName: resolvedSummonerName,
    gameName,
    tagLine,
    matchHistoryHidden: matchHistoryVisibility.hidden,
    championName: resolvedChampionName,
    championIconUrl: championId
      ? await resolveRenderableAssetUrl(
          getChampionIconUrl(championId) ??
            assetCatalog?.champions.get(championId)?.squarePortraitPath,
          shouldInlineAssets,
          lockfile,
        )
      : undefined,
    championLevel: detailSource.champLevel,
    spellIconUrls: await Promise.all(
      spellIds.map((spellId) =>
        resolveRenderableAssetUrl(
          assetCatalog?.spells.get(spellId) ?? getSpellFallbackUrl(spellId),
          shouldInlineAssets,
          lockfile,
        ),
      ),
    ),
    runeIconUrl: runeId
      ? await resolveRenderableAssetUrl(
          assetCatalog?.runes.get(runeId)?.iconUrl ??
            getRuneFallbackUrl(runeId),
          shouldInlineAssets,
          lockfile,
        )
      : undefined,
    itemIconUrls: await Promise.all(
      itemIds.map((itemId) =>
        resolveRenderableAssetUrl(
          assetCatalog?.items.get(itemId) ?? getItemFallbackUrl(itemId),
          shouldInlineAssets,
          lockfile,
        ),
      ),
    ),
    kills: detailSource.kills ?? 0,
    deaths: detailSource.deaths ?? 0,
    assists: detailSource.assists ?? 0,
    cs:
      (detailSource.totalMinionsKilled ?? 0) +
      (detailSource.neutralMinionsKilled ?? 0),
    goldEarned: detailSource.goldEarned ?? 0,
    win: detailSource.win,
    teamId: participant.teamId,
  };
}

async function loadMatchHistoryVisibility(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
  puuid: string,
): Promise<{ hidden: boolean }> {
  try {
    await request<unknown>(
      lockfile,
      `/lol-match-history/v1/products/lol/${puuid}/matches`,
      'GET',
      {
        begIndex: '0',
        endIndex: '0',
      },
    );

    return { hidden: false };
  } catch (error) {
    return { hidden: isMatchHistoryHiddenError(error) };
  }
}

function sortTeamsByPerspective(
  teams: MatchHistoryDetailTeamDto[],
  puuid?: string,
): MatchHistoryDetailTeamDto[] {
  if (!puuid) {
    return teams;
  }

  const myTeamIndex = teams.findIndex((team) =>
    team.players.some((player) => player.puuid === puuid),
  );

  if (myTeamIndex <= 0) {
    return teams;
  }

  return [
    teams[myTeamIndex],
    ...teams.filter((_, index) => index !== myTeamIndex),
  ];
}

async function loadAssetCatalog(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<AssetCatalog> {
  let requestScopedPromise = assetCatalogPromiseByRequest.get(request);
  if (!requestScopedPromise) {
    requestScopedPromise = Promise.all([
      request<AssetEntryPayload[]>(
        lockfile,
        '/lol-game-data/assets/v1/items.json',
      ),
      request<AssetEntryPayload[]>(
        lockfile,
        '/lol-game-data/assets/v1/summoner-spells.json',
      ),
      request<AssetEntryPayload[]>(
        lockfile,
        '/lol-game-data/assets/v1/perks.json',
      ),
      request<unknown>(lockfile, '/lol-game-data/assets/v1/perkstyles.json'),
      request<ChampionSummaryEntryPayload[]>(
        lockfile,
        '/lol-game-data/assets/v1/champion-summary.json',
      ),
    ]).then(([items, spells, runes, perkStyles, champions]) => {
      const perkStyleEntries = getNestedArray(perkStyles, ['styles']);
      const runeStyles = mapOpggRuneStyles(
        perkStyleEntries.length > 0
          ? perkStyleEntries
          : Array.isArray(perkStyles)
            ? perkStyles
            : [],
      );

      return {
        items: new Map(
          items.map((entry) => [
            entry.id,
            toCommunityDragonAssetUrl(entry.iconPath),
          ]),
        ),
        spells: new Map(
          spells.map((entry) => [
            entry.id,
            toCommunityDragonAssetUrl(entry.iconPath),
          ]),
        ),
        runes: mapLocalRuneAssetEntries(runes),
        runeStyles: runeStyles.styles,
        runeStyleByRuneId: runeStyles.byRuneId,
        champions: new Map(
          champions.map((entry) => [
            entry.id,
            {
              ...entry,
              squarePortraitPath: entry.squarePortraitPath
                ? toCommunityDragonAssetUrl(entry.squarePortraitPath)
                : undefined,
            },
          ]),
        ),
      };
    });
    assetCatalogPromiseByRequest.set(request, requestScopedPromise);
  }

  return requestScopedPromise;
}

async function loadAssetCatalogSafely(
  lockfile: LeagueLockfileInfo,
  request: LcuRequest,
): Promise<AssetCatalog | null> {
  try {
    return await loadAssetCatalog(lockfile, request);
  } catch {
    return null;
  }
}

async function loadRemoteOpggAssetCatalog(): Promise<OpggAssetCatalog> {
  if (!remoteOpggAssetCatalogPromise) {
    remoteOpggAssetCatalogPromise = Promise.all([
      requestExternalJson<unknown>(
        new URL(`${communityDragonBase}/v1/summoner-spells.json`),
      ),
      requestExternalJson<unknown>(
        new URL(`${communityDragonZhCnBase}/v1/perks.json`),
      ),
      requestExternalJson<unknown>(
        new URL(`${communityDragonBase}/v1/items.json`),
      ),
    ]).then(([spells, runes, items]) => ({
      items: mapOpggAssetEntries(getNestedArray(items, [])),
      spells: mapOpggAssetEntries(getNestedArray(spells, [])),
      runes: mapOpggAssetEntries(getNestedArray(runes, [])),
    }));
  }

  return await remoteOpggAssetCatalogPromise;
}

function mapOpggAssetEntries(
  entries: unknown[],
): Map<number, OpggAssetMetadata> {
  const mapped = new Map<number, OpggAssetMetadata>();

  for (const entry of entries) {
    const record = toRecord(entry);
    const id = toNumber(record.id);
    const iconPath = typeof record.iconPath === 'string' ? record.iconPath : '';

    if (!id || !iconPath) {
      continue;
    }

    mapped.set(id, {
      iconUrl: toCommunityDragonAssetUrl(iconPath),
      name: typeof record.name === 'string' ? record.name : undefined,
      description: normalizeAssetDescription(
        record.description ??
          record.shortDesc ??
          record.longDesc ??
          record.tooltip,
      ),
    });
  }

  return mapped;
}

function mapLocalRuneAssetEntries(
  entries: AssetEntryPayload[],
): Map<number, OpggAssetMetadata> {
  return new Map(
    entries.map((entry) => [
      entry.id,
      {
        iconUrl: toCommunityDragonAssetUrl(entry.iconPath),
        name: entry.name,
        description: normalizeAssetDescription(
          entry.description ??
            entry.shortDesc ??
            entry.longDesc ??
            entry.tooltip,
        ),
      },
    ]),
  );
}

function normalizeAssetDescription(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return normalized || undefined;
}

function toCommunityDragonAssetUrl(iconPath: string): string {
  const normalized = iconPath.replace(/\\/g, '/').trim();

  if (!normalized) {
    return '';
  }

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:')
  ) {
    return normalized;
  }

  if (normalized.startsWith('/lol-game-data/assets/')) {
    return toLeagueAssetUrl(normalized);
  }

  const assetPath = normalized.startsWith('/lol-game-data/assets/')
    ? normalized.replace('/lol-game-data/assets', '')
    : normalized.startsWith('/')
      ? normalized
      : `/${normalized}`;

  return `${communityDragonBase}${assetPath.toLowerCase()}`;
}

function toStyleIconUrl(iconPath: string): string {
  const normalized = iconPath.replace(/\\/g, '/').trim();

  if (!normalized) {
    return getRuneFallbackUrl(0);
  }

  if (normalized.startsWith('/lol-game-data/assets/')) {
    return toLeagueAssetUrl(normalized);
  }

  const assetPath = normalized.startsWith('/lol-game-data/assets/')
    ? normalized.replace('/lol-game-data/assets', '')
    : normalized.startsWith('/')
      ? normalized
      : `/${normalized}`;

  return `${communityDragonBase}${assetPath.toLowerCase()}`;
}

function toLeagueAssetUrl(assetPath: string): string {
  const normalized = assetPath.replace(/\\/g, '/').trim();
  return `${leagueAssetProtocolBase}${encodeURI(normalized)}`;
}

async function resolveRenderableAssetUrl(
  url: string | undefined,
  shouldInline: boolean,
  lockfile?: LeagueLockfileInfo,
): Promise<string> {
  if (!url) {
    return '';
  }

  if (url.startsWith(`${leagueAvatarProtocolBase}/`)) {
    return url;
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

    const req = httpsRequest(requestOptions, (response) => {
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
          ? (response.headers['content-type'][0] ?? 'image/png')
          : (response.headers['content-type'] ?? 'image/png');
        resolve(`data:${contentType};base64,${body.toString('base64')}`);
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Asset request timed out: ${url}`));
    });

    req.on('error', reject);
    req.end();
  });
}

async function requestExternalJson<T>(url: URL, timeout = 8000): Promise<T> {
  try {
    return await requestExternalJsonDirect<T>(url, timeout);
  } catch (error) {
    if (!shouldUseSystemWebRequestFallback(url)) {
      throw error;
    }

    return await requestExternalJsonWithSystemWebRequest<T>(url, timeout);
  }
}

async function requestExternalJsonDirect<T>(
  url: URL,
  timeout = 8000,
): Promise<T> {
  return await new Promise<T>((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        timeout,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'League-Demacia/1.0',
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
                'EXTERNAL_JSON_REQUEST_FAILED',
                `External request failed with status ${status}.`,
                {
                  url: url.toString(),
                  body,
                },
                status >= 500,
              ),
            );
            return;
          }

          try {
            resolve(JSON.parse(body) as T);
          } catch (error) {
            reject(
              createAppError(
                'EXTERNAL_JSON_RESPONSE_INVALID',
                'External response body is invalid.',
                toErrorDetails(error),
              ),
            );
          }
        });
      },
    );

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`External request timed out: ${url.toString()}`));
    });
    req.on('error', reject);
    req.end();
  });
}

function shouldUseSystemWebRequestFallback(url: URL): boolean {
  return (
    process.platform === 'win32' && url.hostname === 'lol-api-champion.op.gg'
  );
}

async function requestExternalJsonWithSystemWebRequest<T>(
  url: URL,
  timeout = 8000,
): Promise<T> {
  const timeoutSeconds = Math.max(1, Math.ceil(timeout / 1000));
  const script = `
$ProgressPreference = 'SilentlyContinue'
$headers = @{
  Accept = 'application/json'
  'User-Agent' = 'League-Demacia/1.0'
}
$response = Invoke-WebRequest -Uri $args[0] -UseBasicParsing -TimeoutSec $args[1] -Headers $headers
$response.Content
`;

  const stdout = await new Promise<string>((resolve, reject) => {
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        script,
        url.toString(),
        String(timeoutSeconds),
      ],
      {
        maxBuffer: 12 * 1024 * 1024,
        timeout: timeout + 3000,
        windowsHide: true,
      },
      (error, output, stderr) => {
        if (error) {
          reject(
            createAppError(
              'EXTERNAL_JSON_SYSTEM_REQUEST_FAILED',
              'System web request failed.',
              {
                url: url.toString(),
                stderr,
                message: error.message,
              },
              true,
            ),
          );
          return;
        }

        resolve(output);
      },
    );
  });

  try {
    return JSON.parse(stdout) as T;
  } catch (error) {
    throw createAppError(
      'EXTERNAL_JSON_SYSTEM_RESPONSE_INVALID',
      'System web request response body is invalid.',
      {
        url: url.toString(),
        body: stdout.slice(0, 500),
        error: toErrorDetails(error),
      },
    );
  }
}

async function requestExternalJsonWithRetry<T>(
  url: URL,
  attempts = 2,
  timeout = 8000,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await requestExternalJson<T>(url, timeout);
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) {
        await wait(350 * (attempt + 1));
      }
    }
  }

  throw lastError;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function normalizeOpggMode(mode: string): string {
  const modeMap: Record<string, string> = {
    classic: 'ranked',
    ranked: 'ranked',
    aram: 'aram',
    hextech_aram: 'aram',
    arena: 'arena',
    urf: 'urf',
    nexusBlitz: 'nexus_blitz',
    nexus_blitz: 'nexus_blitz',
  };

  return modeMap[mode] ?? mode;
}

async function mapOpggTierListPayload(
  payload: unknown,
  region: string,
  mode: string,
  tier: string,
  position: string,
  assetCatalog: AssetCatalog | null,
): Promise<OpggChampionTierEntryDto[]> {
  const data = getNestedArray(payload, ['data']);
  const entries: OpggChampionTierEntryDto[] = [];

  for (const champion of data) {
    const championRecord = toRecord(champion);
    const championId = toNumber(championRecord.id);
    if (!championId) {
      continue;
    }

    const positionStats = getOpggPositionStats(
      championRecord,
      position,
      mode === 'ranked',
    );
    const stats =
      mode === 'ranked'
        ? positionStats.stats
        : toRecord(championRecord.average_stats);

    if (!stats) {
      continue;
    }

    const tierData = toRecord(stats.tier_data);
    const winRate = getOpggWinRate(stats);
    const pickRate = toRatio(stats.pick_rate ?? stats.pickRate);
    const banRate = toRatio(stats.ban_rate ?? stats.banRate);
    const counters = await mapOpggCounters(
      positionStats.counters.slice(0, 3),
      assetCatalog,
    );
    entries.push({
      championId,
      name: await getChampionNameById(championId, assetCatalog),
      iconUrl: getChampionIconUrl(championId) ?? '',
      rank: toNumber(stats.rank ?? tierData.rank) ?? entries.length + 1,
      tier: toNumber(stats.tier ?? tierData.tier ?? championRecord.tier) ?? 0,
      position: positionStats.position ?? position,
      winRate,
      pickRate,
      banRate,
      counters,
    });
  }

  const sortedEntries = entries.sort((left, right) => left.rank - right.rank);
  await hydrateMissingOpggCounters(sortedEntries, region, mode, tier, position);

  return sortedEntries;
}

async function loadCommunityDragonChampionTierFallback(
  position: string,
  assetCatalog: AssetCatalog | null = null,
): Promise<OpggChampionTierEntryDto[]> {
  const catalog = await loadRemoteChampionCatalog();
  const normalizedPosition = normalizeOpggPosition(position);

  return [...catalog.entries()]
    .filter(([championId]) => championId > 0)
    .sort((left, right) => left[0] - right[0])
    .map(([championId, champion], index) => ({
      championId,
      name: getChampionDisplayName(championId, champion.name, assetCatalog),
      iconUrl: getChampionIconUrl(championId) ?? '',
      rank: index + 1,
      tier: 0,
      position: normalizedPosition,
      winRate: 0,
      pickRate: 0,
      banRate: 0,
      counters: [],
    }));
}

async function mapOpggBuildPayload(
  payload: unknown,
  mode: string,
  position: string,
  championId: number,
  assetCatalog: AssetCatalog | null,
): Promise<OpggChampionBuildDto> {
  const data = toRecord(getNestedValue(payload, ['data']));
  const summary = toRecord(data.summary);
  const statsSource =
    getNestedArray(data, ['positions']).length > 0 ? data : summary;
  const positionStats =
    mode === 'ranked'
      ? getOpggPositionStats(statsSource, position)
      : {
          position,
          stats: toRecord(data.average_stats ?? summary.average_stats),
          counters: [],
        };
  const stats = positionStats.stats ?? {};
  const tierData = toRecord(stats.tier_data);
  const winRate = getOpggWinRate(stats);
  const version =
    getNestedString(payload, ['meta', 'version']) ?? dataDragonVersion;
  const runeChoices = getNestedArray(data, ['runes']);
  const explicitStrongCounterChoices = getNestedArray(data, ['strong_against']);
  const explicitWeakCounterChoices = getNestedArray(data, ['weak_against']);
  const genericCounterChoices = getNestedArray(data, ['counters']);
  const opggAssetCatalog = await loadRemoteOpggAssetCatalog().catch(() => null);
  const coreItems = getNestedArray(data, ['core_items']);
  const genericCounters = await mapOpggCounters(
    genericCounterChoices,
    assetCatalog,
  );
  const strongCounters =
    explicitStrongCounterChoices.length > 0
      ? await mapOpggCounters(
          explicitStrongCounterChoices.slice(0, 10),
          assetCatalog,
        )
      : genericCounters
          .filter(
            (counter) =>
              counter.winRate !== undefined &&
              counter.winRate > 0 &&
              counter.winRate < 0.5,
          )
          .sort((left, right) => (left.winRate ?? 1) - (right.winRate ?? 1))
          .slice(0, 10);
  const weakCounters =
    explicitWeakCounterChoices.length > 0
      ? await mapOpggCounters(
          explicitWeakCounterChoices.slice(0, 10),
          assetCatalog,
        )
      : genericCounters
          .filter(
            (counter) =>
              counter.winRate !== undefined && counter.winRate >= 0.5,
          )
          .sort((left, right) => (right.winRate ?? 0) - (left.winRate ?? 0))
          .slice(0, 10);

  return {
    version,
    mode,
    summary: {
      championId,
      name: await getChampionNameById(championId, assetCatalog),
      iconUrl: getChampionIconUrl(championId) ?? '',
      position: positionStats.position ?? position,
      winRate,
      pickRate: toRatio(stats.pick_rate ?? stats.pickRate),
      banRate: toRatio(stats.ban_rate ?? stats.banRate),
      tier: toNumber(stats.tier ?? tierData.tier ?? summary.tier),
      rank: toNumber(stats.rank ?? tierData.rank ?? summary.rank),
    },
    summonerSpells: mapOpggBuildChoices(
      getNestedArray(data, ['summoner_spells']),
      (spellId) =>
        getOpggAssetIcon(
          spellId,
          opggAssetCatalog?.spells,
          getSpellFallbackUrl,
        ),
    ),
    runes: mapOpggRunes(
      runeChoices.length > 0
        ? runeChoices
        : getNestedArray(data, ['rune_pages']),
      assetCatalog,
      opggAssetCatalog,
    ),
    augments: mapOpggAugments(getNestedArray(data, ['augment_group'])),
    skills: mapOpggSkills(data),
    items: {
      starter: mapOpggBuildChoices(
        getNestedArray(data, ['starter_items']),
        (itemId) =>
          getOpggAssetIcon(itemId, opggAssetCatalog?.items, getItemFallbackUrl),
      ),
      boots: mapOpggBuildChoices(getNestedArray(data, ['boots']), (itemId) =>
        getOpggAssetIcon(itemId, opggAssetCatalog?.items, getItemFallbackUrl),
      ),
      core: mapOpggBuildChoices(coreItems, (itemId) =>
        getOpggAssetIcon(itemId, opggAssetCatalog?.items, getItemFallbackUrl),
      ),
      last: mapOpggLastItems(
        getNestedArray(data, ['last_items']),
        opggAssetCatalog,
      ),
      routes: mapOpggBuildChoices(coreItems, (itemId) =>
        getOpggAssetIcon(itemId, opggAssetCatalog?.items, getItemFallbackUrl),
      ),
    },
    counters: {
      strongAgainst: strongCounters,
      weakAgainst: weakCounters,
    },
  };
}

async function requestExternalText(url: URL, timeout = 8000): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        timeout,
        headers: {
          Accept: 'text/html',
          'User-Agent': 'League-Demacia/2.0',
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
              new Error(`External text request failed with status ${status}.`),
            );
            return;
          }
          resolve(body);
        });
      },
    );

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`External request timed out: ${url.toString()}`));
    });
    req.on('error', reject);
    req.end();
  });
}

async function loadAramMayhemChampionBuild(
  championId: number,
  assetCatalog: AssetCatalog | null,
): Promise<OpggChampionBuildDto> {
  const champion = assetCatalog?.champions.get(championId);
  const slug = toOpggChampionSlug(
    champion?.alias ?? champion?.name ?? championIdMap[championId],
  );
  if (!slug) {
    throw new Error(`Unable to resolve OP.GG champion slug for ${championId}.`);
  }

  const augmentUrl = new URL(
    `/lol/modes/aram-mayhem/${slug}/augments`,
    opggWebsiteBase,
  );
  const buildUrl = new URL(
    `/lol/modes/aram-mayhem/${slug}/build`,
    opggWebsiteBase,
  );
  const [augmentHtml, buildHtml] = await Promise.all([
    requestExternalText(augmentUrl, 12000),
    requestExternalText(buildUrl, 12000),
  ]);
  const augments = await localizeAramMayhemAugments(
    parseAramMayhemAugments(augmentHtml),
  );
  const items = parseAramMayhemItems(buildHtml);

  return {
    version: extractOpggWebsiteVersion(augmentHtml) ?? dataDragonVersion,
    mode: 'hextech_aram',
    summary: {
      championId,
      name: champion?.name ?? slug,
      iconUrl:
        getChampionIconUrl(championId) ??
        (champion?.squarePortraitPath
          ? toCommunityDragonAssetUrl(champion.squarePortraitPath)
          : ''),
      position: 'none',
      winRate: 0,
      pickRate: 0,
      banRate: 0,
    },
    summonerSpells: [],
    runes: [],
    augments,
    skills: null,
    items,
    counters: {
      strongAgainst: [],
      weakAgainst: [],
    },
  };
}

function toOpggChampionSlug(value?: string): string | null {
  if (!value) {
    return null;
  }

  const slug = value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return slug || null;
}

function extractOpggWebsiteVersion(html: string): string | null {
  return /meta\/images\/lol\/([^/]+)\/champion\//.exec(html)?.[1] ?? null;
}

/** Extracts the serialized ARAM: Mayhem augment list embedded in OP.GG's RSC response. */
export function parseAramMayhemAugments(
  html: string,
): OpggChampionAugmentDto[] {
  const records = new Map<number, OpggChampionAugmentDto>();
  for (const chunk of extractNextFlightChunks(html)) {
    for (const list of extractSerializedDataLists(chunk)) {
      for (const entry of list) {
        const record = toRecord(entry);
        const id = toNumber(record.id);
        const name = getNestedString(record, ['name']);
        const rarity = toNumber(record.rarity);
        if (!id || !name || rarity === undefined) {
          continue;
        }

        records.set(id, {
          id,
          name,
          key: getNestedString(record, ['key']),
          iconUrl:
            getNestedString(record, ['smallIcon']) ??
            getNestedString(record, ['largeIcon']) ??
            '',
          description: getNestedString(record, ['desc']),
          rarity: getOpggAugmentRarity(rarity),
          performance: toNumber(record.performance),
          popularity: toNumber(record.popular),
        });
      }
    }
  }

  return [...records.values()].sort(
    (left, right) => (right.performance ?? 0) - (left.performance ?? 0),
  );
}

async function loadAramMayhemAugmentCatalog(): Promise<AramMayhemAugmentDto[]> {
  if (!aramMayhemAugmentCatalogPromise) {
    const zhCnCatalogUrl = new URL(
      `${communityDragonZhCnBase}/v1/cherry-augments.json`,
    );
    const defaultCatalogUrl = new URL(
      `${communityDragonBase}/v1/cherry-augments.json`,
    );
    const request = Promise.all([
      requestExternalJson<unknown>(zhCnCatalogUrl, 30000),
      requestExternalJson<unknown>(defaultCatalogUrl, 30000),
      requestExternalJson<CommunityDragonStringTablePayload>(
        new URL(communityDragonZhCnStringTableUrl),
        30000,
      ),
    ]).then(([zhCnCatalogPayload, defaultCatalogPayload, stringTable]) =>
      parseAramMayhemAugmentCatalog(
        zhCnCatalogPayload,
        stringTable.entries ?? {},
        buildAramMayhemAugmentNameFallbacks(defaultCatalogPayload),
      ),
    );

    // A transient network failure must not poison the process cache forever.
    aramMayhemAugmentCatalogPromise = request.catch((error) => {
      aramMayhemAugmentCatalogPromise = null;
      throw error;
    });
  }

  return await aramMayhemAugmentCatalogPromise;
}

export function parseAramMayhemAugmentCatalog(
  payload: unknown,
  strings: Record<string, string>,
  fallbackNames = new Map<number, string>(),
): AramMayhemAugmentDto[] {
  const entries = new Map<number, AramMayhemAugmentDto>();

  for (const item of getNestedArray(payload, [])) {
    const augment = toRecord(item) as AramAugmentLocaleEntry;
    const id = toNumber(augment.id);
    const key = augment.augmentNameId;
    const rarity = mapAramMayhemAugmentRarity(augment.rarity);
    if (
      !id ||
      id < 0 ||
      !key?.startsWith('ARAM_') ||
      !augment.nameTRA ||
      !rarity
    ) {
      continue;
    }

    const resolvedName = normalizeAramMayhemAugmentName(
      augment.nameTRA,
      key,
      fallbackNames.get(id),
    );
    if (!resolvedName || isPlaceholderAramMayhemAugmentName(resolvedName)) {
      continue;
    }

    entries.set(id, {
      id,
      key,
      name: resolvedName,
      // 海克斯强化目录不依赖本地客户端，图标统一走 CommunityDragon 公网资源。
      iconUrl: toStandaloneCommunityDragonAssetUrl(
        augment.augmentSmallIconPath ?? '',
      ),
      description: getLocalizedAugmentDescription(key, strings),
      rarity,
    });
  }

  return [...entries.values()].sort((left, right) =>
    left.name.localeCompare(right.name, 'zh-CN'),
  );
}

function buildAramMayhemAugmentNameFallbacks(payload: unknown) {
  return new Map(
    getNestedArray(payload, [])
      .map((item) => toRecord(item) as AramAugmentLocaleEntry)
      .flatMap((entry) => {
        const id = toNumber(entry.id);
        const name = typeof entry.nameTRA === 'string' ? entry.nameTRA.trim() : '';

        return id && id > 0 && name ? [[id, name] as const] : [];
      }),
  );
}

function normalizeAramMayhemAugmentName(
  name: string,
  key: string,
  fallbackName?: string,
): string {
  if (!isPlaceholderAramMayhemAugmentName(name)) {
    return name;
  }

  if (fallbackName && !isPlaceholderAramMayhemAugmentName(fallbackName)) {
    return fallbackName;
  }

  return '';
}

function isPlaceholderAramMayhemAugmentName(name: string) {
  return /^[?？\s]+$/u.test(name.trim());
}

function toStandaloneCommunityDragonAssetUrl(iconPath: string): string {
  const normalized = iconPath.replace(/\\/g, '/').trim();

  if (!normalized) {
    return '';
  }

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:')
  ) {
    return normalized;
  }

  const assetPath = normalized.startsWith('/lol-game-data/assets/')
    ? normalized.replace('/lol-game-data/assets', '')
    : normalized.startsWith('/')
      ? normalized
      : `/${normalized}`;

  return `${communityDragonBase}${assetPath.toLowerCase()}`;
}

function mapAramMayhemAugmentRarity(
  value: string | undefined,
): OpggChampionAugmentDto['rarity'] | undefined {
  switch (value) {
    case 'kSilver':
      return 'silver';
    case 'kGold':
      return 'gold';
    case 'kPrismatic':
      return 'prismatic';
    default:
      return undefined;
  }
}

async function localizeAramMayhemAugments(
  augments: OpggChampionAugmentDto[],
): Promise<OpggChampionAugmentDto[]> {
  if (augments.length === 0) {
    return augments;
  }

  try {
    return applyAramMayhemAugmentLocalization(
      augments,
      await loadAramAugmentLocalization(),
    );
  } catch {
    // OP.GG's original English data remains usable while the locale source is unavailable.
    return augments;
  }
}

async function loadAramAugmentLocalization(): Promise<AramAugmentLocalization> {
  if (!aramAugmentLocalizationPromise) {
    const namesUrl = new URL(
      `${communityDragonZhCnBase}/v1/cherry-augments.json`,
    );
    aramAugmentLocalizationPromise = Promise.all([
      requestExternalJson<unknown>(namesUrl),
      requestExternalJson<CommunityDragonStringTablePayload>(
        new URL(communityDragonZhCnStringTableUrl),
        30000,
      ),
    ]).then(([namesPayload, stringTable]) => ({
      names: new Map(
        getNestedArray(namesPayload, [])
          .map((entry) => toRecord(entry) as AramAugmentLocaleEntry)
          .flatMap((entry) =>
            typeof entry.id === 'number' && typeof entry.nameTRA === 'string'
              ? [[entry.id, entry.nameTRA] as const]
              : [],
          ),
      ),
      strings: stringTable.entries ?? {},
    }));
  }

  return aramAugmentLocalizationPromise;
}

export function applyAramMayhemAugmentLocalization(
  augments: OpggChampionAugmentDto[],
  localization: AramAugmentLocalization,
): OpggChampionAugmentDto[] {
  return augments.map((augment) => ({
    ...augment,
    name: localization.names.get(augment.id) ?? augment.name,
    description:
      getLocalizedAugmentDescription(augment.key, localization.strings) ??
      augment.description,
  }));
}

function getLocalizedAugmentDescription(
  key: string | undefined,
  strings: Record<string, string>,
): string | undefined {
  const normalizedKey = key
    ?.replace(/^ARAM_/i, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  if (!normalizedKey) {
    return undefined;
  }

  return [
    `kiwi_${normalizedKey}_tooltip`,
    `cherry_${normalizedKey}_tooltip`,
    `kiwi_${normalizedKey}_summary`,
    `cherry_${normalizedKey}_summary`,
  ]
    .map((candidate) => strings[candidate])
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .map((value) => normalizeAugmentDescription(value))
    .find((value) => value.length > 0);
}

function normalizeAugmentDescription(value: string): string {
  return value
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]+}}/g, '')
    // CommunityDragon occasionally leaves formula tokens like %i:scaleHealShield%.
    .replace(/%[^%\s]+%/g, '')
    .replace(/@[^@]+@/g, '?')
    .replace(/\?(?=%)/g, '')
    .replace(/(?<!\d)%(?=\s*[A-Za-z\u4e00-\u9fa5])/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]+([，。！？,.!?:;])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseAramMayhemItems(
  html: string,
): OpggChampionBuildDto['items'] {
  const rowsBySection: Record<
    'starter' | 'boots' | 'core',
    OpggChampionBuildChoiceDto[]
  > = {
    starter: [],
    boots: [],
    core: [],
  };
  const sectionMap: Record<string, keyof typeof rowsBySection> = {
    starter_items: 'starter',
    boots: 'boots',
    core_items: 'core',
  };

  for (const chunk of extractNextFlightChunks(html)) {
    const rowPattern =
      /"(starter_items|boots|core_items)_\d+"([\s\S]*?)(?="(?:starter_items|boots|core_items)_\d+"|$)/g;
    let rowMatch: RegExpExecArray | null;
    while ((rowMatch = rowPattern.exec(chunk))) {
      const section = sectionMap[rowMatch[1] ?? ''];
      if (!section) {
        continue;
      }

      const icons = extractOpggItemIcons(rowMatch[2] ?? '');
      if (icons.length === 0) {
        continue;
      }

      rowsBySection[section].push({
        ids: icons.map((icon) => icon.id),
        iconUrls: icons.map((icon) => icon.iconUrl),
        iconDetails: icons,
        winRate: 0,
        pickRate: 0,
        games: 0,
      });
    }
  }

  return {
    starter: rowsBySection.starter.slice(0, 3),
    boots: rowsBySection.boots.slice(0, 3),
    core: rowsBySection.core.slice(0, 5),
    last: [],
    routes: rowsBySection.core.slice(0, 5),
  };
}

function extractNextFlightChunks(html: string): string[] {
  const chunks: string[] = [];
  const scriptPattern = /<script>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g;
  let scriptMatch: RegExpExecArray | null;

  while ((scriptMatch = scriptPattern.exec(html))) {
    try {
      const flightChunk: unknown = JSON.parse(scriptMatch[1] ?? '');
      if (Array.isArray(flightChunk) && typeof flightChunk[1] === 'string') {
        chunks.push(flightChunk[1]);
      }
    } catch {
      // A malformed RSC fragment must not block the other server-rendered chunks.
    }
  }

  return chunks;
}

function extractSerializedDataLists(chunk: string): unknown[][] {
  const lists: unknown[][] = [];
  const marker = '"data":';
  let markerIndex = chunk.indexOf(marker);

  while (markerIndex >= 0) {
    const start = chunk.indexOf('[', markerIndex + marker.length);
    const serializedList =
      start >= 0 ? readBalancedJsonValue(chunk, start) : null;
    if (serializedList) {
      try {
        const parsed = JSON.parse(serializedList);
        if (Array.isArray(parsed)) {
          lists.push(parsed);
        }
      } catch {
        // OP.GG may change an individual RSC chunk; later chunks remain usable.
      }
    }

    markerIndex = chunk.indexOf(marker, markerIndex + marker.length);
  }

  return lists;
}

function extractOpggItemIcons(row: string): OpggBuildIconDto[] {
  const icons: OpggBuildIconDto[] = [];
  const itemPattern =
    /"metaId":(\d+)[\s\S]*?"src":"([^"]+)"[\s\S]*?"alt":"([^"]+)"/g;
  let itemMatch: RegExpExecArray | null;

  while ((itemMatch = itemPattern.exec(row))) {
    const id = Number(itemMatch[1]);
    const iconUrl = itemMatch[2];
    const name = itemMatch[3];
    if (!Number.isInteger(id) || !iconUrl || !name) {
      continue;
    }
    icons.push({ id, iconUrl, name });
  }

  return icons;
}

function readBalancedJsonValue(value: string, start: number): string | null {
  let depth = 0;
  let quoted = false;
  let escaped = false;

  for (let index = start; index < value.length; index += 1) {
    const character = value[index];
    if (quoted) {
      if (escaped) {
        escaped = false;
      } else if (character === '\\') {
        escaped = true;
      } else if (character === '"') {
        quoted = false;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === '[' || character === '{') {
      depth += 1;
    } else if (character === ']' || character === '}') {
      depth -= 1;
      if (depth === 0) {
        return value.slice(start, index + 1);
      }
    }
  }

  return null;
}

function mapOpggAugments(groups: unknown[]): OpggChampionAugmentDto[] {
  const augmentById = new Map<number, OpggChampionAugmentDto>();

  for (const group of groups) {
    const entries = getNestedArray(group, ['augments']);
    for (const entry of entries) {
      const record = toRecord(entry);
      const id = toNumber(record.id);
      const name = getNestedString(record, ['name']);
      if (!id || !name) {
        continue;
      }

      augmentById.set(id, {
        id,
        name,
        key: getNestedString(record, ['key']),
        iconUrl:
          getNestedString(record, ['icon']) ??
          getNestedString(record, ['small_icon']) ??
          '',
        description: getNestedString(record, ['description']),
        rarity: getOpggAugmentRarity(toNumber(record.rarity)),
        performance: toNumber(record.performance),
        popularity: toNumber(record.popular),
      });
    }
  }

  return [...augmentById.values()].sort(
    (left, right) => (right.performance ?? 0) - (left.performance ?? 0),
  );
}

function getOpggAugmentRarity(
  rarity: number | undefined,
): OpggChampionAugmentDto['rarity'] {
  if (rarity === 8) {
    return 'prismatic';
  }

  if (rarity === 4) {
    return 'gold';
  }

  return 'silver';
}

async function hydrateMissingOpggCounters(
  entries: OpggChampionTierEntryDto[],
  region: string,
  mode: string,
  tier: string,
  position: string,
): Promise<void> {
  const candidates = entries
    .filter((entry) => entry.counters.length < 3)
    .slice(0, opggCounterHydrationLimit);

  await runWithConcurrency(
    candidates,
    opggCounterHydrationConcurrency,
    async (entry) => {
      const fallbackCounters = await loadOpggChampionCounters(
        region,
        mode,
        tier,
        entry.position ?? position,
        entry.championId,
      );
      const counters = mergeOpggCounters(entry.counters, fallbackCounters);

      if (counters.length > entry.counters.length) {
        entry.counters = counters;
      }
    },
  );
}

async function loadOpggChampionCounters(
  region: string,
  mode: string,
  tier: string,
  position: string,
  championId: number,
): Promise<OpggChampionCounterDto[]> {
  const fallbackQueries = getOpggCounterFallbackQueries(region, tier);
  const counters: OpggChampionCounterDto[] = [];

  for (const query of fallbackQueries) {
    if (counters.length >= 3) {
      break;
    }

    const fallbackCounters = await loadOpggChampionCountersForQuery(
      query.region,
      mode,
      query.tier,
      position,
      championId,
    );
    counters.push(...fallbackCounters);
  }

  return mergeOpggCounters(counters);
}

function getOpggCounterFallbackQueries(
  region: string,
  tier: string,
): Array<{ region: string; tier: string }> {
  return [
    { region, tier },
    { region, tier: 'all' },
    { region: 'global', tier },
    { region: 'global', tier: 'all' },
  ].filter(
    (query, index, queries) =>
      queries.findIndex(
        (candidate) =>
          candidate.region === query.region && candidate.tier === query.tier,
      ) === index,
  );
}

async function loadOpggChampionCountersForQuery(
  region: string,
  mode: string,
  tier: string,
  position: string,
  championId: number,
): Promise<OpggChampionCounterDto[]> {
  const cacheKey = `${region}:${mode}:${tier}:${position}:${championId}`;
  const cached = opggCounterCache.get(cacheKey);
  if (cached) {
    return await cached;
  }

  const promise = requestOpggChampionCounters(
    region,
    mode,
    tier,
    position,
    championId,
  );
  opggCounterCache.set(cacheKey, promise);
  return await promise;
}

async function requestOpggChampionCounters(
  region: string,
  mode: string,
  tier: string,
  position: string,
  championId: number,
): Promise<OpggChampionCounterDto[]> {
  try {
    const path =
      mode === 'arena'
        ? `${opggApiBase}/api/${region}/champions/${mode}/${championId}`
        : `${opggApiBase}/api/${region}/champions/${mode}/${championId}/${position}`;
    const url = new URL(path);
    url.searchParams.set('tier', tier);
    const payload = await requestExternalJson<unknown>(
      url,
      opggCounterRequestTimeoutMs,
    );
    return await mapOpggCounters(
      getNestedArray(payload, ['data', 'counters']).slice(0, 3),
    );
  } catch {
    return [];
  }
}

function mergeOpggCounters(
  ...counterGroups: OpggChampionCounterDto[][]
): OpggChampionCounterDto[] {
  const merged = new Map<number, OpggChampionCounterDto>();

  for (const counter of counterGroups.flat()) {
    if (counter.championId <= 0) {
      continue;
    }

    const existing = merged.get(counter.championId);
    if (!existing) {
      merged.set(counter.championId, counter);
      continue;
    }

    if (!existing.games && counter.games) {
      merged.set(counter.championId, {
        ...existing,
        games: counter.games,
        winRate: counter.winRate ?? existing.winRate,
      });
    }
  }

  return [...merged.values()].slice(0, 3);
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  const workers = Array.from(
    { length: Math.min(concurrency, queue.length) },
    async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) {
          return;
        }

        await worker(item);
      }
    },
  );

  await Promise.all(workers);
}

function getOpggPositionStats(
  champion: Record<string, unknown>,
  selectedPosition: string,
  exact = false,
): {
  position?: string;
  stats: Record<string, unknown> | null;
  counters: unknown[];
} {
  const positions = getNestedArray(champion, ['positions']);
  const normalizedPosition = normalizeOpggPosition(selectedPosition);
  const matched =
    positions
      .map(toRecord)
      .find(
        (entry) =>
          normalizeOpggPosition(String(entry.name ?? '')) ===
          normalizedPosition,
      ) ?? (exact ? undefined : positions.map(toRecord)[0]);

  if (!matched) {
    return {
      position: selectedPosition,
      stats: null,
      counters: [],
    };
  }

  return {
    position:
      typeof matched.name === 'string' ? matched.name : normalizedPosition,
    stats: toRecord(matched.stats ?? matched.average_stats),
    counters: getNestedArray(matched, ['counters']),
  };
}

function normalizeOpggPosition(position: string): string {
  const positionMap: Record<string, string> = {
    top: 'TOP',
    jungle: 'JUNGLE',
    mid: 'MID',
    middle: 'MID',
    adc: 'ADC',
    bottom: 'ADC',
    bot: 'ADC',
    support: 'SUPPORT',
    utility: 'SUPPORT',
    none: 'NONE',
  };

  return positionMap[position.toLowerCase()] ?? position.toUpperCase();
}

function getOpggWinRate(stats: Record<string, unknown>): number {
  const directRate = toRatio(stats.win_rate ?? stats.winRate);
  if (directRate > 0) {
    return directRate;
  }

  const play = toNumber(stats.play);
  const win = toNumber(stats.win);
  if (!play || !win) {
    return 0;
  }

  return win / play;
}

async function mapOpggCounters(
  counters: unknown[],
  assetCatalog: AssetCatalog | null = null,
): Promise<OpggChampionCounterDto[]> {
  const mapped = await Promise.all(
    counters
      .map((counter) => toRecord(counter))
      .map(async (counter) => {
        const championId = toNumber(counter.champion_id ?? counter.id) ?? 0;
        const games = toNumber(counter.play ?? counter.games ?? counter.count);
        return {
          championId,
          name: await getChampionNameById(championId, assetCatalog),
          iconUrl: getChampionIconUrl(championId) ?? '',
          games,
          winRate: getOpggWinRate(counter),
        };
      }),
  );

  return mapped.filter((counter) => counter.championId > 0);
}

function mapOpggBuildChoices(
  choices: unknown[],
  iconResolver: (id: number) => OpggBuildIconDto,
): OpggChampionBuildDto['summonerSpells'] {
  return choices.slice(0, 6).map((choice) => {
    const record = toRecord(choice);
    const ids = extractNumericIds(
      record.ids ?? record.spell_ids ?? record.item_ids ?? record,
    );
    const play = Math.max(toNumber(record.play) ?? 0, 1);
    const win = toNumber(record.win) ?? 0;
    const iconDetails = ids.map(iconResolver);

    return {
      ids,
      iconUrls: iconDetails.map((icon) => icon.iconUrl),
      iconDetails,
      winRate: win / play,
      pickRate: toRatio(record.pick_rate ?? record.pickRate),
      games: toNumber(record.play) ?? 0,
    };
  });
}

function mapOpggRunes(
  choices: unknown[],
  assetCatalog: AssetCatalog | null,
  opggAssetCatalog: OpggAssetCatalog | null,
): OpggChampionBuildDto['runes'] {
  return choices.slice(0, 4).map((choice) => {
    const record = toRecord(choice);
    const primary =
      extractNumericIds(record.primary_rune_ids).length > 0
        ? extractNumericIds(record.primary_rune_ids)
        : extractNumericIds(getNestedValue(record, ['primary_rune_ids']));
    const secondary =
      extractNumericIds(record.secondary_rune_ids).length > 0
        ? extractNumericIds(record.secondary_rune_ids)
        : extractNumericIds(getNestedValue(record, ['secondary_rune_ids']));
    const statMods =
      extractNumericIds(record.stat_mod_ids).length > 0
        ? extractNumericIds(record.stat_mod_ids)
        : extractNumericIds(getNestedValue(record, ['stat_mod_ids']));
    const ids = [...primary, ...secondary, ...statMods];
    const play = Math.max(toNumber(record.play) ?? 0, 1);
    const win = toNumber(record.win) ?? 0;
    const iconDetails = ids.map((runeId) =>
      getOpggRuneIcon(runeId, assetCatalog, opggAssetCatalog),
    );
    const primaryStyleId = getRuneStyleId(primary[0], assetCatalog);
    const secondaryStyleId = getRuneStyleId(secondary[0], assetCatalog);
    const primaryStyle = primaryStyleId
      ? assetCatalog?.runeStyles.get(primaryStyleId)
      : undefined;
    const secondaryStyle = secondaryStyleId
      ? assetCatalog?.runeStyles.get(secondaryStyleId)
      : undefined;

    return {
      ids,
      primaryIds: primary,
      secondaryIds: secondary,
      statModIds: statMods,
      iconUrls: iconDetails.map((icon) => icon.iconUrl),
      iconDetails,
      primaryIconUrl: primary[0]
        ? getOpggRuneIcon(primary[0], assetCatalog, opggAssetCatalog).iconUrl
        : undefined,
      secondaryIconUrl: secondary[0]
        ? getOpggRuneIcon(secondary[0], assetCatalog, opggAssetCatalog).iconUrl
        : undefined,
      primaryStyleIconUrl: primaryStyle?.iconUrl,
      secondaryStyleIconUrl: secondaryStyle?.iconUrl,
      primaryStyleName: primaryStyle?.name,
      secondaryStyleName: secondaryStyle?.name,
      primaryTree: mapOpggRuneTree(
        primaryStyle,
        assetCatalog,
        opggAssetCatalog,
        0,
        4,
      ),
      secondaryTree: mapOpggRuneTree(
        secondaryStyle,
        assetCatalog,
        opggAssetCatalog,
        1,
        4,
      ),
      statModSlots: statModSlotIds.map((slot) =>
        slot.map((runeId) =>
          getOpggRuneIcon(runeId, assetCatalog, opggAssetCatalog),
        ),
      ),
      winRate: win / play,
      pickRate: toRatio(record.pick_rate ?? record.pickRate),
      games: toNumber(record.play) ?? 0,
    };
  });
}

function mapOpggRuneTree(
  style: OpggRuneStyleMetadata | undefined,
  assetCatalog: AssetCatalog | null,
  opggAssetCatalog: OpggAssetCatalog | null,
  skipSlots = 0,
  sourceSlotLimit = Number.POSITIVE_INFINITY,
): OpggChampionBuildDto['runes'][number]['primaryTree'] | undefined {
  if (!style) {
    return undefined;
  }

  return {
    id: style.id,
    name: style.name,
    iconUrl: style.iconUrl,
    slots: style.slots
      .slice(0, sourceSlotLimit)
      .slice(skipSlots)
      .map((slot) =>
        slot.map((runeId) =>
          getOpggRuneIcon(runeId, assetCatalog, opggAssetCatalog),
        ),
      ),
  };
}

function getRuneStyleId(
  runeId: number | undefined,
  assetCatalog: AssetCatalog | null,
): number | undefined {
  if (!runeId || !assetCatalog) {
    return undefined;
  }

  return assetCatalog.runeStyleByRuneId.get(runeId)?.id;
}

function mapOpggSkills(
  data: Record<string, unknown>,
): OpggChampionBuildDto['skills'] {
  const mastery = toRecord(getNestedArray(data, ['skill_masteries'])[0]);
  const skillOrder = toRecord(
    getNestedArray(data, ['skills'])[0] ??
      getNestedArray(mastery, ['builds'])[0],
  );
  const play = Math.max(toNumber(mastery.play ?? skillOrder.play) ?? 0, 1);
  const win = toNumber(mastery.win ?? skillOrder.win) ?? 0;
  const masteries = extractSkillOrder(mastery.ids ?? mastery.masteries);
  const order = extractSkillOrder(skillOrder.order ?? skillOrder.ids);

  if (masteries.length === 0 && order.length === 0) {
    return null;
  }

  return {
    masteries,
    order,
    winRate: win / play,
    pickRate: toRatio(mastery.pick_rate ?? skillOrder.pick_rate),
    games: toNumber(mastery.play ?? skillOrder.play) ?? 0,
  };
}

function mapOpggLastItems(
  items: unknown[],
  assetCatalog: OpggAssetCatalog | null,
): string[] {
  return items
    .slice(0, 18)
    .flatMap((item) =>
      extractNumericIds(toRecord(item).ids ?? item).slice(0, 1),
    )
    .map(
      (itemId) =>
        getOpggAssetIcon(itemId, assetCatalog?.items, getItemFallbackUrl)
          .iconUrl,
    );
}

function getOpggRuneIcon(
  runeId: number,
  assetCatalog: AssetCatalog | null,
  opggAssetCatalog: OpggAssetCatalog | null,
): OpggBuildIconDto {
  const metadata =
    assetCatalog?.runes.get(runeId) ??
    opggAssetCatalog?.runes.get(runeId) ??
    getStatModFallback(runeId);

  return {
    id: runeId,
    iconUrl: metadata?.iconUrl ?? getRuneFallbackUrl(runeId),
    name: metadata?.name,
    description: metadata?.description,
  };
}

function getOpggAssetIcon(
  id: number,
  assets: Map<number, OpggAssetMetadata> | undefined,
  fallbackUrlResolver: (id: number) => string,
): OpggBuildIconDto {
  const metadata = assets?.get(id);

  return {
    id,
    iconUrl: metadata?.iconUrl ?? fallbackUrlResolver(id),
    name: metadata?.name,
    description: metadata?.description,
  };
}

function mapOpggRuneStyles(entries: unknown[]): {
  styles: Map<number, OpggRuneStyleMetadata>;
  byRuneId: Map<number, OpggRuneStyleMetadata>;
} {
  const styles = new Map<number, OpggRuneStyleMetadata>();
  const byRuneId = new Map<number, OpggRuneStyleMetadata>();

  for (const entry of entries) {
    const record = toRecord(entry);
    const id = toNumber(record.id);
    if (!id) {
      continue;
    }

    const styleIconPath =
      typeof record.iconPath === 'string' && record.iconPath
        ? record.iconPath
        : typeof record.svg_icon_16 === 'string' && record.svg_icon_16
          ? record.svg_icon_16
          : typeof record.svg_icon === 'string' && record.svg_icon
            ? record.svg_icon
            : '';

    const style: OpggRuneStyleMetadata = {
      id,
      iconUrl: styleIconPath
        ? toStyleIconUrl(styleIconPath)
        : getRuneFallbackUrl(id),
      name: typeof record.name === 'string' ? record.name : undefined,
      slots: [],
    };

    styles.set(id, style);

    for (const slot of getNestedArray(record, ['slots'])) {
      const slotRecord = toRecord(slot);
      const runeIds = extractNumericIds(
        slotRecord.perks ?? slotRecord.runes ?? slotRecord.selections,
      );
      if (runeIds.length > 0) {
        style.slots.push(runeIds);
      }

      for (const runeId of runeIds) {
        byRuneId.set(runeId, style);
      }
    }
  }

  return { styles, byRuneId };
}

function extractNumericIds(value: unknown): number[] {
  if (Array.isArray(value)) {
    return value.map(toNumber).filter((id): id is number => Boolean(id));
  }

  if (typeof value === 'number') {
    return [value];
  }

  if (value && typeof value === 'object') {
    return Object.values(value)
      .map(toNumber)
      .filter((id): id is number => Boolean(id));
  }

  return [];
}

function extractSkillOrder(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).toUpperCase()).filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split('')
      .map((entry) => entry.toUpperCase())
      .filter(Boolean);
  }

  return [];
}

function getNestedArray(value: unknown, path: string[]): unknown[] {
  const nested = getNestedValue(value, path);
  return Array.isArray(nested) ? nested : [];
}

function getNestedString(value: unknown, path: string[]): string | undefined {
  const nested = getNestedValue(value, path);
  return typeof nested === 'string' ? nested : undefined;
}

function getNestedValue(value: unknown, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') {
      return undefined;
    }

    return (current as Record<string, unknown>)[key];
  }, value);
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function toRatio(value: unknown): number {
  const number = toNumber(value);
  if (!number) {
    return 0;
  }

  return number > 1 ? number / 100 : number;
}

async function getChampionNameById(
  championId: number,
  assetCatalog: AssetCatalog | null = null,
): Promise<string> {
  const localChampion = assetCatalog?.champions.get(championId);
  if (localChampion && !isLikelyMojibake(localChampion.name)) {
    return getChampionDisplayName(championId, localChampion.name, assetCatalog);
  }

  const catalog = await loadRemoteChampionCatalog().catch(() => null);
  return getChampionDisplayName(
    championId,
    catalog?.get(championId)?.name ??
      championIdMap[championId] ??
      `英雄 ${championId}`,
    assetCatalog,
  );
}

function getChampionDisplayName(
  championId: number,
  championName: string | undefined,
  assetCatalog: AssetCatalog | null,
): string {
  if (championName && !isLikelyMojibake(championName)) {
    return championName;
  }

  const localChampion = assetCatalog?.champions.get(championId);
  if (localChampion?.name && !isLikelyMojibake(localChampion.name)) {
    return localChampion.name;
  }

  if (localChampion?.alias) {
    return localChampion.alias;
  }

  return `英雄 ${championId}`;
}

function isLikelyMojibake(value: string | undefined): boolean {
  const mojibakeMarkers = [
    '\uFFFD',
    '\u951F',
    '\u9422',
    '\u975B',
    '\u579C',
    '\u7039',
    '\u590A',
    '\u039E',
    '\u9357',
    '\uFF04',
    '\u58D2',
  ];
  return Boolean(
    value && mojibakeMarkers.some((marker) => value.includes(marker)),
  );
}

let remoteChampionCatalogPromise: Promise<
  Map<number, { alias: string; name: string }>
> | null = null;

async function loadRemoteChampionCatalog(): Promise<
  Map<number, { alias: string; name: string }>
> {
  if (!remoteChampionCatalogPromise) {
    const url = new URL(`${communityDragonZhCnBase}/v1/champion-summary.json`);
    remoteChampionCatalogPromise = requestExternalJson<unknown>(url).then(
      (payload) => {
        const entries = getNestedArray(payload, []);
        return new Map(
          entries
            .map((entry) => {
              const record = toRecord(entry);
              const key = toNumber(record.id);
              const alias =
                typeof record.alias === 'string' ? record.alias : '';
              const rawName =
                typeof record.name === 'string' ? record.name : alias;
              const name = rawName === 'None' ? '' : rawName;
              return key ? ([key, { alias, name }] as const) : null;
            })
            .filter(
              (
                entry,
              ): entry is readonly [number, { alias: string; name: string }] =>
                Boolean(entry),
            ),
        );
      },
    );
  }

  return await remoteChampionCatalogPromise;
}

function getQueueLabel(queueId?: number, queueType?: string): string {
  if (
    queueType?.includes('HEXTECH') ||
    (queueType?.includes('HX') && queueType.includes('ARAM'))
  ) {
    return '海克斯科技大乱斗';
  }

  if (queueId === 420 || queueType === 'RANKED_SOLO_5x5') {
    return '单排/双排';
  }

  if (queueId === 440 || queueType === 'RANKED_FLEX_SR') {
    return '灵活排位';
  }

  if (queueId === 450 || queueType === 'ARAM_UNRANKED_5x5') {
    return '极地大乱斗';
  }

  if (queueId === 1700) {
    return '斗魂竞技场';
  }

  if (queueId === 1090) {
    return '云顶之弈 排位';
  }

  if (queueId === 1100) {
    return '云顶之弈 匹配';
  }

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
  if (mapId === 11 || queueId === 420 || queueId === 440) {
    return '召唤师峡谷';
  }

  if (mapId === 12 || queueId === 450) {
    return '嚎哭深渊';
  }

  if (mapId === 21 || queueId === 1700) {
    return '竞技场';
  }

  if (mapId === 30 || queueId === 1090 || queueId === 1100) {
    return '云顶之弈';
  }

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
