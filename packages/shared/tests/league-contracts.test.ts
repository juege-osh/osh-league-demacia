import { describe, expect, it } from 'vitest';

import type {
  AcceptReadyCheckResultDto,
  CurrentSummonerDto,
  GameflowPhaseDto,
  LeagueDashboardSnapshotDto,
  MatchHistoryEntryDto,
  NamedSummonerLookupDto,
  ReadyCheckStateDto,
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

  it('accepts a minimal ready check shape', () => {
    const dto: ReadyCheckStateDto = {
      state: 'InProgress',
      playerResponse: 'None',
      timer: 10,
    };

    expect(dto.timer).toBe(10);
  });

  it('accepts a minimal accept result shape', () => {
    const dto: AcceptReadyCheckResultDto = {
      accepted: true,
    };

    expect(dto.accepted).toBe(true);
  });

  it('accepts a minimal match history entry', () => {
    const dto: MatchHistoryEntryDto = {
      matchId: 'GAME-1',
      queueType: 'RANKED_SOLO_5x5',
      championName: 'Ahri',
      kills: 10,
      deaths: 2,
      assists: 8,
      win: true,
      gameCreation: 1710000000000,
      gameDuration: 1800,
    };

    expect(dto.championName).toBe('Ahri');
  });

  it('accepts a named summoner lookup shape', () => {
    const dto: NamedSummonerLookupDto = {
      displayName: 'Summoner',
      gameName: 'Summoner',
      tagLine: 'KR1',
      puuid: 'puuid',
    };

    expect(dto.displayName).toBe('Summoner');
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
