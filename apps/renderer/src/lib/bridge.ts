import type {
  AppInfoDto,
  AppSettings,
  LeagueClientStatusDto,
  LeagueDashboardSnapshotDto,
  Result,
} from '@league-demacia/shared';

export interface LeagueDemaciaBridge {
  getAppInfo(): Promise<Result<AppInfoDto>>;
  getSettings(): Promise<Result<AppSettings>>;
  setSettings(settings: AppSettings): Promise<Result<AppSettings>>;
  getLeagueClientStatus(): Promise<Result<LeagueClientStatusDto>>;
  getLeagueDashboardSnapshot(): Promise<Result<LeagueDashboardSnapshotDto>>;
}

declare global {
  interface Window {
    leagueDemacia: LeagueDemaciaBridge;
  }
}

export function getBridge(): LeagueDemaciaBridge {
  return window.leagueDemacia;
}
