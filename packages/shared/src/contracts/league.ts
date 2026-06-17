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
