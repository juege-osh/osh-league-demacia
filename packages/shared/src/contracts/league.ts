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
  summonerId: number;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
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
  queueType: string;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  win: boolean;
  gameCreation: number;
  gameDuration: number;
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
