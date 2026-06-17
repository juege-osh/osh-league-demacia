import { describe, expect, it } from 'vitest';

import type {
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueDashboardSnapshotDto,
} from '../src';

describe('league shared contracts', () => {
  it('accepts a minimal current summoner shape', () => {
    const dto: CurrentSummonerDto = {
      displayName: 'Summoner',
      summonerId: 123,
      puuid: 'puuid',
      profileIconId: 12,
      summonerLevel: 30,
    };

    expect(dto.displayName).toBe('Summoner');
  });

  it('accepts a minimal gameflow shape', () => {
    const dto: GameflowPhaseDto = {
      phase: 'Lobby',
    };

    expect(dto.phase).toBe('Lobby');
  });

  it('extends dashboard snapshot cleanly', () => {
    const snapshot: LeagueDashboardSnapshotDto = {
      clientStatus: {
        state: 'mock',
        message: 'ready',
      },
      lastUpdatedAt: '2026-06-17T00:00:00.000Z',
    };

    expect(snapshot.clientStatus.state).toBe('mock');
  });
});
