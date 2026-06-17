export const ipcChannels = {
  appGetInfo: 'app:getInfo',
  configGet: 'config:get',
  configSet: 'config:set',
  leagueGetClientStatus: 'league:getClientStatus',
  leagueGetDashboardSnapshot: 'league:getDashboardSnapshot',
  leagueGetReadyCheckState: 'league:getReadyCheckState',
  leagueAcceptReadyCheck: 'league:acceptReadyCheck',
  leagueGetAutomationStatus: 'league:getAutomationStatus',
  leagueSetAutoAcceptEnabled: 'league:setAutoAcceptEnabled',
  leagueGetCurrentSummonerMatchHistory:
    'league:getCurrentSummonerMatchHistory',
} as const;
