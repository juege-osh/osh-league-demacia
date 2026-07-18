import type {
  AcceptReadyCheckResultDto,
  ApplyRunePageRequestDto,
  ApplyRunePageResultDto,
  AramMayhemAugmentDto,
  ChampionSelectAutomationResultDto,
  ChampionSelectBanPreferences,
  ChampionSelectHoverPreferences,
  CurrentSummonerDto,
  LeagueProfileCustomizationDto,
  LeagueProfileCustomizationPatchDto,
  LeagueChampionOptionDto,
  GameflowPhaseDto,
  GameSettingsLockStatusDto,
  ClientToolActionResultDto,
  LeagueClientStatusDto,
  LeagueClientEventDto,
  LiveGameInfoDto,
  MatchHistoryDetailDto,
  MatchHistoryDto,
  MatchHistoryPageRequestDto,
  NamedSummonerLookupDto,
  OpggChampionBuildDto,
  OpggChampionTierEntryDto,
  RankedStatsDto,
  ReadyCheckStateDto,
  Result,
} from '@league-demacia/shared';

export type LeagueClientEventHandler = (event: LeagueClientEventDto) => void;

export interface LeagueClientEventSubscription {
  unsubscribe(): void;
}

export interface LeagueClientProvider {
  getClientStatus(): Promise<LeagueClientStatusDto>;
  getCurrentSummoner(): Promise<Result<CurrentSummonerDto | null>>;
  getProfileCustomization(): Promise<Result<LeagueProfileCustomizationDto>>;
  updateProfileCustomization(
    patch: LeagueProfileCustomizationPatchDto,
  ): Promise<Result<LeagueProfileCustomizationDto>>;
  clearProfileChallengeTokens(): Promise<Result<ClientToolActionResultDto>>;
  clearProfileBorder(): Promise<Result<ClientToolActionResultDto>>;
  getChampionCatalog(): Promise<Result<LeagueChampionOptionDto[]>>;
  getAramMayhemAugmentCatalog(): Promise<Result<AramMayhemAugmentDto[]>>;
  getSummonerByPuuid(puuid: string): Promise<Result<CurrentSummonerDto>>;
  getRankedStatsByPuuid(puuid: string): Promise<Result<RankedStatsDto>>;
  getGameflowPhase(): Promise<Result<GameflowPhaseDto>>;
  reconnectGame(): Promise<Result<ClientToolActionResultDto>>;
  createPracticeLobby(
    lobbyName: string,
    password?: string,
  ): Promise<Result<ClientToolActionResultDto>>;
  spectateSummoner(name: string): Promise<Result<ClientToolActionResultDto>>;
  restartLeagueClient(): Promise<Result<ClientToolActionResultDto>>;
  getGameSettingsLockStatus(): Promise<Result<GameSettingsLockStatusDto>>;
  setGameSettingsLocked(
    locked: boolean,
  ): Promise<Result<GameSettingsLockStatusDto>>;
  repairLeagueClientWindow(): Promise<Result<ClientToolActionResultDto>>;
  getLiveGameInfo(): Promise<Result<LiveGameInfoDto>>;
  getReadyCheckState(): Promise<Result<ReadyCheckStateDto>>;
  acceptReadyCheck(): Promise<Result<AcceptReadyCheckResultDto>>;
  acceptChampionSelectTradeRequests(options: {
    acceptChampionTrades: boolean;
    acceptPositionSwaps: boolean;
  }): Promise<Result<ChampionSelectAutomationResultDto>>;
  hoverPreferredChampion(
    preferences: ChampionSelectHoverPreferences,
    lockAtTimerEnd: boolean,
  ): Promise<Result<ChampionSelectAutomationResultDto>>;
  banPreferredChampion(
    preferences: ChampionSelectBanPreferences,
    delaySeconds: number,
    skipWhenTeammatePreselected: boolean,
  ): Promise<Result<ChampionSelectAutomationResultDto>>;
  hoverChampion(
    championId: number,
  ): Promise<Result<ChampionSelectAutomationResultDto>>;
  banChampion(
    championId: number,
  ): Promise<Result<ChampionSelectAutomationResultDto>>;
  getMatchHistoryByPuuid(
    puuid: string,
    page?: MatchHistoryPageRequestDto,
  ): Promise<Result<MatchHistoryDto>>;
  getMatchHistoryDetailById(
    matchId: string,
    puuid?: string,
  ): Promise<Result<MatchHistoryDetailDto>>;
  resolveSummonerByName(name: string): Promise<Result<NamedSummonerLookupDto>>;
  resolveSummonerByRiotId(
    gameName: string,
    tagLine: string,
  ): Promise<Result<NamedSummonerLookupDto>>;
  getOpggChampionTierList(
    region: string,
    mode: string,
    tier: string,
    position: string,
  ): Promise<Result<{ version: string; entries: OpggChampionTierEntryDto[] }>>;
  getOpggChampionBuild(
    region: string,
    mode: string,
    tier: string,
    position: string,
    championId: number,
  ): Promise<Result<OpggChampionBuildDto>>;
  applyRunePage(
    request: ApplyRunePageRequestDto,
  ): Promise<Result<ApplyRunePageResultDto>>;
  subscribeToEvents?(
    handler: LeagueClientEventHandler,
  ): Promise<Result<LeagueClientEventSubscription>>;
}
