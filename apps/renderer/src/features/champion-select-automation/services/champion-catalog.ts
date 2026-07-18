import type { LeagueChampionOptionDto, Result } from '@league-demacia/shared';

import { getBridge } from '@/lib/bridge';

let championCatalogPromise: Promise<Result<LeagueChampionOptionDto[]>> | null =
  null;

export function loadChampionCatalog(): Promise<
  Result<LeagueChampionOptionDto[]>
> {
  if (!championCatalogPromise) {
    championCatalogPromise = getBridge()
      .getChampionCatalog()
      .then((result) => {
        if (!result.ok) {
          return result;
        }

        return {
          ...result,
          data: result.data.map((champion) => ({
            ...champion,
            iconUrl: `league-avatar://local/${champion.championId}.png`,
          })),
        };
      });
  }

  return championCatalogPromise;
}
