import type { LeagueClientProvider } from './league-client-provider';

export function createMockLeagueClientProvider(): LeagueClientProvider {
  return {
    async getClientStatus() {
      return {
        state: 'mock',
        message: 'LCU integration not enabled yet',
      };
    },
  };
}
