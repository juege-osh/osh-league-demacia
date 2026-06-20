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
    async getRankedStatsByPuuid() {
      return ok({
        soloDuo: null,
        flex: null,
        tft: null,
      });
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
    async resolveSummonerByName(name: string) {
      return ok({
        displayName: name,
        gameName: name,
        tagLine: '',
        puuid: 'mock-puuid',
      });
    },
    async resolveSummonerByRiotId(gameName: string, tagLine: string) {
      return ok({
        displayName: `${gameName}#${tagLine}`,
        gameName,
        tagLine,
        puuid: 'mock-puuid',
      });
    },
  };
}
