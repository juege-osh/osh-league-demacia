export const ipcChannels = {
  appGetInfo: 'app:getInfo',
  configGet: 'config:get',
  configSet: 'config:set',
  leagueGetClientStatus: 'league:getClientStatus',
  leagueGetDashboardSnapshot: 'league:getDashboardSnapshot',
  leagueGetCurrentSummoner: 'league:getCurrentSummoner',
  leagueGetCurrentSummonerRankedStats: 'league:getCurrentSummonerRankedStats',
  leagueGetGameflowPhase: 'league:getGameflowPhase',
  leagueGetReadyCheckState: 'league:getReadyCheckState',
  leagueAcceptReadyCheck: 'league:acceptReadyCheck',
  leagueGetAutomationStatus: 'league:getAutomationStatus',
  leagueSetAutoAcceptEnabled: 'league:setAutoAcceptEnabled',
  leagueGetCurrentSummonerMatchHistory:
    'league:getCurrentSummonerMatchHistory',
  leagueGetSummonerMatchHistoryByRiotId:
    'league:getSummonerMatchHistoryByRiotId',
  leagueGetConnectionDiagnostics: 'league:getConnectionDiagnostics',
} as const;
