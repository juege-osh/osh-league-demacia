import type { LeagueClientState } from '@league-demacia/shared';
import { describe, expect, it } from 'vitest';

import {
  isLeagueClientReady,
  shouldShowLeagueClientWaitingState,
} from './leagueClientConnection';

describe('leagueClientConnection', () => {
  it('treats auth-ready as the only LCU-ready state', () => {
    expect(isLeagueClientReady('auth-ready')).toBe(true);
    expect(shouldShowLeagueClientWaitingState('auth-ready')).toBe(false);
  });

  it.each<LeagueClientState>(['offline', 'mock', 'unavailable', 'error'])(
    'requires waiting UI while client state is %s',
    (state) => {
      expect(isLeagueClientReady(state)).toBe(false);
      expect(shouldShowLeagueClientWaitingState(state)).toBe(true);
    },
  );
});
