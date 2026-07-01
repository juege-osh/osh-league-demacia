import type { LeagueClientState } from '@league-demacia/shared';

export function isLeagueClientReady(state: LeagueClientState) {
  return state === 'auth-ready';
}

export function shouldShowLeagueClientWaitingState(state: LeagueClientState) {
  return !isLeagueClientReady(state);
}
