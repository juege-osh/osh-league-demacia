import type { Result } from '../result/result';

export type LeagueClientState =
  | 'offline'
  | 'mock'
  | 'unavailable'
  | 'auth-ready'
  | 'error';

export interface LeagueClientStatusDto {
  state: LeagueClientState;
  message: string;
}

export type LeagueClientProcessEventType =
  | 'started'
  | 'changed'
  | 'ended';

export interface LeagueClientProcessEventDto {
  type: LeagueClientProcessEventType;
  processId?: number;
  previousProcessId?: number;
  receivedAt: string;
}

export interface LeagueDashboardSnapshotDto {
  clientStatus: LeagueClientStatusDto;
  lastUpdatedAt: string;
}

export interface CurrentSummonerDto {
  displayName: string;
  gameName?: string;
  tagLine?: string;
  summonerId: number;
  puuid: string;
  profileIconId: number;
  profileIconUrl?: string;
  summonerLevel: number;
  xpSinceLastLevel?: number;
  xpUntilNextLevel?: number;
}

export interface RankedQueueStatsDto {
  queueType: string;
  tier: string;
  division: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface RankedStatsDto {
  soloDuo: RankedQueueStatsDto | null;
  flex: RankedQueueStatsDto | null;
  tft: RankedQueueStatsDto | null;
}

export interface GameflowPhaseDto {
  phase: string;
}

export type LiveGameTeamSide = 'ally' | 'enemy';

export interface LiveGameRecentSummaryDto {
  games: number;
  wins: number;
  losses: number;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
}

export interface LiveGamePlayerDto {
  summonerId?: number;
  puuid?: string;
  displayName: string;
  gameName?: string;
  tagLine?: string;
  championId?: number;
  championLocked?: boolean;
  championName: string;
  championIconUrl?: string;
  selectedPosition?: string;
  rankLabel?: string;
  matchHistoryHidden?: boolean;
  recentSummary: LiveGameRecentSummaryDto;
  recentMatches: MatchHistoryEntryDto[];
}

export interface LiveGameTeamDto {
  side: LiveGameTeamSide;
  label: string;
  available: boolean;
  players: LiveGamePlayerDto[];
}

export interface LiveGameInfoDto {
  phase: string;
  queueId?: number;
  queueLabel?: string;
  mapName?: string;
  teams: LiveGameTeamDto[];
}

export type LeagueClientEventType = 'gameflow-phase' | 'champ-select-session';

export interface LeagueClientEventDto {
  type: LeagueClientEventType;
  phase?: string;
  liveGameInfo?: LiveGameInfoDto;
  receivedAt: string;
}

export interface ReadyCheckStateDto {
  state: string;
  playerResponse: string;
  timer: number;
}

export interface AcceptReadyCheckResultDto {
  accepted: boolean;
}

export interface ChampionSelectAutomationResultDto {
  attempted: number;
  completed: number;
  actionId?: number;
}

export interface MatchHistoryEntryDto {
  matchId: string;
  queueId?: number;
  queueType: string;
  queueLabel?: string;
  mapName?: string;
  position?: string;
  championName: string;
  championId?: number;
  championIconUrl?: string;
  championLevel?: number;
  spellIconUrls?: string[];
  runeIconUrl?: string;
  kills: number;
  deaths: number;
  assists: number;
  win: boolean;
  gameCreation: number;
  gameDuration: number;
  cs?: number;
  goldEarned?: number;
  itemIds?: number[];
  itemIconUrls?: string[];
}

export interface MatchHistoryDetailPlayerDto {
  puuid?: string;
  summonerName: string;
  gameName?: string;
  tagLine?: string;
  matchHistoryHidden?: boolean;
  championName: string;
  championIconUrl?: string;
  championLevel?: number;
  spellIconUrls?: string[];
  runeIconUrl?: string;
  itemIconUrls?: string[];
  kills: number;
  deaths: number;
  assists: number;
  cs?: number;
  goldEarned?: number;
  win?: boolean;
  teamId?: number;
}

export interface MatchHistoryDetailTeamDto {
  teamId: number;
  win: boolean;
  players: MatchHistoryDetailPlayerDto[];
  baronKills?: number;
  dragonKills?: number;
  riftHeraldKills?: number;
  hordeKills?: number;
  towerKills?: number;
  inhibitorKills?: number;
  banChampionIconUrls?: string[];
}

export interface MatchHistoryDetailDto {
  matchId: string;
  queueLabel: string;
  mapName: string;
  gameCreation: number;
  gameDuration: number;
  teams: MatchHistoryDetailTeamDto[];
}

export interface LeagueAssetImageDto {
  url: string;
}

export interface MatchHistoryDto {
  entries: MatchHistoryEntryDto[];
  hasMore?: boolean;
  nextStartIndex?: number;
}

export interface MatchHistoryPageRequestDto {
  startIndex?: number;
  count?: number;
}

export interface NamedSummonerLookupDto {
  displayName: string;
  gameName?: string;
  tagLine?: string;
  puuid: string;
}

export interface OpggChampionCounterDto {
  championId: number;
  name: string;
  iconUrl: string;
  games?: number;
  winRate?: number;
}

export interface OpggChampionTierEntryDto {
  championId: number;
  name: string;
  iconUrl: string;
  rank: number;
  tier: number;
  position?: string;
  winRate: number;
  pickRate: number;
  banRate?: number;
  counters: OpggChampionCounterDto[];
}

export interface OpggBuildIconDto {
  id: number;
  iconUrl: string;
  name?: string;
  description?: string;
}

export interface OpggChampionBuildChoiceDto {
  ids: number[];
  iconUrls: string[];
  iconDetails: OpggBuildIconDto[];
  winRate: number;
  pickRate: number;
  games: number;
}

export interface OpggChampionRuneChoiceDto extends OpggChampionBuildChoiceDto {
  primaryIds: number[];
  secondaryIds: number[];
  statModIds: number[];
  primaryIconUrl?: string;
  secondaryIconUrl?: string;
  primaryStyleIconUrl?: string;
  secondaryStyleIconUrl?: string;
  primaryStyleName?: string;
  secondaryStyleName?: string;
  primaryTree?: {
    id: number;
    name?: string;
    iconUrl?: string;
    slots: OpggBuildIconDto[][];
  };
  secondaryTree?: {
    id: number;
    name?: string;
    iconUrl?: string;
    slots: OpggBuildIconDto[][];
  };
  statModSlots: OpggBuildIconDto[][];
}

export interface ApplyRunePageRequestDto {
  name: string;
  primaryStyleId: number;
  subStyleId: number;
  selectedPerkIds: number[];
}

export interface ApplyRunePageResultDto {
  applied: boolean;
}

export interface OpggChampionSkillDto {
  masteries: string[];
  order: string[];
  winRate: number;
  pickRate: number;
  games: number;
}

export interface OpggChampionBuildDto {
  version: string;
  mode: string;
  summary: {
    championId: number;
    name: string;
    iconUrl: string;
    position?: string;
    winRate: number;
    pickRate: number;
    banRate?: number;
    tier?: number;
    rank?: number;
  };
  summonerSpells: OpggChampionBuildChoiceDto[];
  runes: OpggChampionRuneChoiceDto[];
  skills: OpggChampionSkillDto | null;
  items: {
    starter: OpggChampionBuildChoiceDto[];
    boots: OpggChampionBuildChoiceDto[];
    core: OpggChampionBuildChoiceDto[];
    last: string[];
    routes: OpggChampionBuildChoiceDto[];
  };
  counters: {
    strongAgainst: OpggChampionCounterDto[];
    weakAgainst: OpggChampionCounterDto[];
  };
}

export interface LeagueConnectionDiagnosticsDto {
  lockfileResult: Result<LeagueLockfileDiagnosticsDto>;
  authenticatedProbe?: LeaguePortProbeDto;
  probedPorts: LeaguePortProbeDto[];
}

export interface LeagueLockfileDiagnosticsDto {
  path: string;
  processName: string;
  processId?: number;
  port: number;
  protocol: 'https';
  source?: 'lockfile' | 'league-client-ux-log' | 'process-command-line';
}

export interface LeaguePortProbeDto {
  port: number;
  owningProcess?: number;
  status: 'reachable' | 'unauthorized' | 'not-lcu' | 'unreachable';
  httpStatus?: number;
  message: string;
}
