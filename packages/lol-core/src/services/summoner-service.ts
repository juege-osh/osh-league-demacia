export interface SummonerService {
  getCurrentSummoner(): Promise<null>;
}

export function createSummonerService(): SummonerService {
  return {
    async getCurrentSummoner() {
      return null;
    },
  };
}
