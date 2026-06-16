import type { AppInfoDto } from '@league-demacia/shared';

export function createAppInfo(version: string): AppInfoDto {
  return {
    name: 'League Demacia',
    version,
    environment:
      process.env.NODE_ENV === 'production' ? 'production' : 'development',
  };
}
