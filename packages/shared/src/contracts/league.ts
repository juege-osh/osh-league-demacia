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

export interface ReadyCheckStateDto {
  state: string;
  playerResponse: string;
  timer: number;
}

export interface AcceptReadyCheckResultDto {
  accepted: boolean;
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

export interface LeagueAssetImageDto {
  url: string;
}

export interface MatchHistoryDto {
  entries: MatchHistoryEntryDto[];
}

export interface NamedSummonerLookupDto {
  displayName: string;
  gameName?: string;
  tagLine?: string;
  puuid: string;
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
