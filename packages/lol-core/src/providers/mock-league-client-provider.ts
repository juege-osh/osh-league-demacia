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
    async getProfileCustomization() {
      return ok({
        signature: '',
        availability: 'online',
        backgroundSkinId: null,
        rankedLeagueTier: null,
        rankedLeagueDivision: null,
      });
    },
    async updateProfileCustomization(patch) {
      return ok({
        signature: patch.signature ?? '',
        availability: patch.availability ?? 'online',
        backgroundSkinId: patch.backgroundSkinId ?? null,
        rankedLeagueTier: patch.rankedLeagueTier ?? null,
        rankedLeagueDivision: patch.rankedLeagueDivision ?? null,
      });
    },
    async clearProfileChallengeTokens() {
      return ok({ completed: true });
    },
    async clearProfileBorder() {
      return ok({ completed: true });
    },
    async getChampionCatalog() {
      return ok([]);
    },
    async getAramMayhemAugmentCatalog() {
      return ok([]);
    },
    async getSummonerByPuuid(puuid: string) {
      return ok({
        displayName: 'Mock#0000',
        gameName: 'Mock',
        tagLine: '0000',
        summonerId: 0,
        puuid,
        profileIconId: 29,
        profileIconUrl: '',
        summonerLevel: 0,
        xpSinceLastLevel: 0,
        xpUntilNextLevel: 0,
      });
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
    async reconnectGame() {
      return ok({ completed: true });
    },
    async createPracticeLobby() {
      return ok({ completed: true });
    },
    async spectateSummoner() {
      return ok({ completed: true });
    },
    async restartLeagueClient() {
      return ok({ completed: true });
    },
    async getGameSettingsLockStatus() {
      return ok({ available: false, locked: false });
    },
    async setGameSettingsLocked() {
      return ok({ available: false, locked: false });
    },
    async repairLeagueClientWindow() {
      return ok({ completed: true });
    },
    async getLiveGameInfo() {
      return ok({
        phase: 'None',
        teams: [
          {
            side: 'ally',
            label: '己方',
            available: false,
            players: [],
          },
          {
            side: 'enemy',
            label: '敌方',
            available: false,
            players: [],
          },
        ],
      });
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
    async acceptChampionSelectTradeRequests() {
      return ok({ attempted: 0, completed: 0 });
    },
    async hoverPreferredChampion() {
      return ok({ attempted: 0, completed: 0 });
    },
    async banPreferredChampion() {
      return ok({ attempted: 0, completed: 0 });
    },
    async hoverChampion() {
      return ok({ attempted: 0, completed: 0 });
    },
    async banChampion() {
      return ok({ attempted: 0, completed: 0 });
    },
    async getMatchHistoryByPuuid(
      _puuid?: string,
      page?: { startIndex?: number; count?: number },
    ) {
      return ok({
        entries: [],
        hasMore: false,
        nextStartIndex: page?.startIndex ?? 0,
      });
    },
    async getMatchHistoryDetailById(matchId: string) {
      return ok({
        matchId,
        queueLabel: '自定义',
        mapName: '未知地图',
        gameCreation: 0,
        gameDuration: 0,
        teams: [],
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
    async getOpggChampionTierList() {
      return ok({
        version: '16.12',
        entries: [],
      });
    },
    async getOpggChampionBuild() {
      return ok({
        version: '16.12',
        mode: 'ranked',
        summary: {
          championId: 86,
          name: '盖伦',
          iconUrl: '',
          winRate: 0,
          pickRate: 0,
        },
        summonerSpells: [],
        runes: [],
        augments: [],
        skills: null,
        items: {
          starter: [],
          boots: [],
          core: [],
          last: [],
          routes: [],
        },
        counters: {
          strongAgainst: [],
          weakAgainst: [],
        },
      });
    },
    async applyRunePage() {
      return ok({ applied: true });
    },
  };
}
