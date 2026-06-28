import {
  createAppError,
  err,
  type MatchHistoryDto,
  type MatchHistoryPageRequestDto,
  type Result,
} from '@league-demacia/shared';

import type { LeagueClientProvider } from '../providers/league-client-provider';

export interface MatchHistoryService {
  getCurrentSummonerMatchHistory(page?: MatchHistoryPageRequestDto): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByPuuid(
    puuid: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByName(
    name: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getSummonerMatchHistoryByRiotId(
    gameName: string,
    tagLine: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
}

export function createMatchHistoryService(
  provider: LeagueClientProvider,
): MatchHistoryService {
  return {
    async getCurrentSummonerMatchHistory(page?: MatchHistoryPageRequestDto) {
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

      return provider.getMatchHistoryByPuuid(summonerResult.data.puuid, page);
    },

    async getSummonerMatchHistoryByPuuid(puuid: string, page?: MatchHistoryPageRequestDto) {
      return provider.getMatchHistoryByPuuid(puuid, page);
    },

    async getSummonerMatchHistoryByName(name: string, page?: MatchHistoryPageRequestDto) {
      const summonerResult = await provider.resolveSummonerByName(name);

      if (!summonerResult.ok) {
        return err(summonerResult.error);
      }

      return provider.getMatchHistoryByPuuid(summonerResult.data.puuid, page);
    },

    async getSummonerMatchHistoryByRiotId(
      gameName: string,
      tagLine: string,
      page?: MatchHistoryPageRequestDto,
    ) {
      const summonerResult = await provider.resolveSummonerByRiotId(
        gameName,
        tagLine,
      );

      if (!summonerResult.ok) {
        return err(summonerResult.error);
      }

      return provider.getMatchHistoryByPuuid(summonerResult.data.puuid, page);
    },
  };
}
