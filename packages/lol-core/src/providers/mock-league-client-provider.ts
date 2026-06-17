import { ok } from '@league-demacia/shared';
import type { LeagueClientProvider } from './league-client-provider';

export function createMockLeagueClientProvider(): LeagueClientProvider {
  return {
    async getClientStatus() {
      return {
        state: 'mock',
        message: 'LCU integration not enabled yet',
      };
    },
    async getCurrentSummoner() {
      return ok(null);
    },
    async getGameflowPhase() {
      return ok({ phase: 'None' });
    },
    async getReadyCheckState() {
      return ok({
        state: 'None',
        playerResponse: 'None',
        timer: 0,
      });
    },
    async acceptReadyCheck() {
      return ok({ accepted: true });
    },
    async getMatchHistoryByPuuid() {
      return ok({
        entries: [],
      });
    },
    async resolveSummonerByRiotId(
      gameName: string,
      tagLine: string,
      region: string,
    ) {
      void region;
      return ok({
        gameName,
        tagLine,
        puuid: 'mock-puuid',
      });
    },
  };
}
