import { createAppError, err, type MatchHistoryDto, type Result } from '@league-demacia/shared';

import type { LeagueClientProvider } from '../providers/league-client-provider';

export interface MatchHistoryService {
  getCurrentSummonerMatchHistory(): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByPuuid(puuid: string): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByRiotId(
    gameName: string,
    tagLine: string,
    region: string,
  ): Promise<Result<MatchHistoryDto>>;
}

export function createMatchHistoryService(
  provider: LeagueClientProvider,
): MatchHistoryService {
  return {
    async getCurrentSummonerMatchHistory() {
      const summonerResult = await provider.getCurrentSummoner();
      if (!summonerResult.ok) {
        return err(summonerResult.error);
      }

      if (!summonerResult.data) {
        return err(
          createAppError(
            'LEAGUE_CURRENT_SUMMONER_NOT_AVAILABLE',
            'Current summoner is not available.',
          ),
        );
      }

      return provider.getMatchHistoryByPuuid(summonerResult.data.puuid);
    },

    async getSummonerMatchHistoryByPuuid(puuid: string) {
      return provider.getMatchHistoryByPuuid(puuid);
    },

    async getSummonerMatchHistoryByRiotId(
      gameName: string,
      tagLine: string,
      region: string,
    ) {
      const summonerResult = await provider.resolveSummonerByRiotId(
        gameName,
        tagLine,
        region,
      );

      if (!summonerResult.ok) {
        return err(summonerResult.error);
      }

      return provider.getMatchHistoryByPuuid(summonerResult.data.puuid);
    },
  };
}
