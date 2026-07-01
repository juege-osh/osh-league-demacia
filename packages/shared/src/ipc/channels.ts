export const ipcChannels = {
  appGetInfo: 'app:getInfo',
  configGet: 'config:get',
  configSet: 'config:set',
  leagueGetClientStatus: 'league:getClientStatus',
  leagueGetDashboardSnapshot: 'league:getDashboardSnapshot',
  leagueGetCurrentSummoner: 'league:getCurrentSummoner',
  leagueGetSummonerByPuuid: 'league:getSummonerByPuuid',
  leagueGetCurrentSummonerRankedStats: 'league:getCurrentSummonerRankedStats',
  leagueGetRankedStatsByPuuid: 'league:getRankedStatsByPuuid',
  leagueGetGameflowPhase: 'league:getGameflowPhase',
  leagueGetLiveGameInfo: 'league:getLiveGameInfo',
  leagueGetReadyCheckState: 'league:getReadyCheckState',
  leagueAcceptReadyCheck: 'league:acceptReadyCheck',
  leagueGetAutomationStatus: 'league:getAutomationStatus',
  leagueSetAutoAcceptEnabled: 'league:setAutoAcceptEnabled',
  leagueUpdateChampionSelectAutomation:
    'league:updateChampionSelectAutomation',
  leagueGetCurrentSummonerMatchHistory:
    'league:getCurrentSummonerMatchHistory',
  leagueGetSummonerMatchHistoryByPuuid:
    'league:getSummonerMatchHistoryByPuuid',
  leagueGetMatchHistoryDetailById:
    'league:getMatchHistoryDetailById',
  leagueGetSummonerMatchHistoryByRiotId:
    'league:getSummonerMatchHistoryByRiotId',
  leagueGetOpggChampionTierList: 'league:getOpggChampionTierList',
  leagueGetOpggChampionBuild: 'league:getOpggChampionBuild',
  leagueApplyRunePage: 'league:applyRunePage',
  leagueGetConnectionDiagnostics: 'league:getConnectionDiagnostics',
  leagueSubscribeEvents: 'league:subscribeEvents',
  leagueUnsubscribeEvents: 'league:unsubscribeEvents',
  leagueEvent: 'league:event',
  leagueSubscribeClientProcessEvents:
    'league:subscribeClientProcessEvents',
  leagueUnsubscribeClientProcessEvents:
    'league:unsubscribeClientProcessEvents',
  leagueClientProcessEvent: 'league:clientProcessEvent',
} as const;
