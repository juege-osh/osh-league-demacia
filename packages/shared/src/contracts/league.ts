export type LeagueClientState = 'offline' | 'mock' | 'unavailable';

export interface LeagueClientStatusDto {
  state: LeagueClientState;
  message: string;
}

export interface LeagueDashboardSnapshotDto {
  clientStatus: LeagueClientStatusDto;
  lastUpdatedAt: string;
}
