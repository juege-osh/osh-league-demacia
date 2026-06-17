import type { LeagueClientStatusDto } from '@league-demacia/shared';

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
}
