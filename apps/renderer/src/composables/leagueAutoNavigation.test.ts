import { describe, expect, it } from 'vitest';
import type {
  CurrentSummonerDto,
  LeagueClientStatusDto,
  LiveGameInfoDto,
} from '@league-demacia/shared';

import {
  createChampionSelectionKey,
  resolveCareerNavigation,
  resolveCurrentChampionSelection,
  resolveOpggNavigation,
  resolveOpggPosition,
} from './leagueAutoNavigation';

const connectedStatus: LeagueClientStatusDto = {
  state: 'auth-ready',
  message: 'connected',
};

const currentSummoner: CurrentSummonerDto = {
  displayName: 'Spys#12270',
  gameName: 'Spys',
  tagLine: '12270',
  summonerId: 488,
  puuid: 'self-puuid',
  profileIconId: 1,
  summonerLevel: 488,
};

describe('league auto navigation rules', () => {
  it('requests a career navigation once the current account is connected', () => {
    expect(
      resolveCareerNavigation(connectedStatus, currentSummoner, new Set()),
    ).toEqual({
      puuid: 'self-puuid',
      riotId: 'Spys#12270',
    });

    expect(
      resolveCareerNavigation(
        connectedStatus,
        currentSummoner,
        new Set(['self-puuid']),
      ),
    ).toBeNull();
  });

  it('requests an OPGG detail navigation after self has locked a champion in champ select', () => {
    const liveInfo: LiveGameInfoDto = {
      phase: 'ChampSelect',
      queueId: 420,
      queueLabel: '召唤师峡谷',
      teams: [
        {
          side: 'ally',
          label: '己方',
          available: true,
          players: [
            {
              displayName: 'Spys#12270',
              puuid: 'self-puuid',
              summonerId: 488,
              championId: 103,
              championLocked: true,
              championName: '阿狸',
              selectedPosition: '中路',
              recentSummary: {
                games: 0,
                wins: 0,
                losses: 0,
                kills: 0,
                deaths: 0,
                assists: 0,
                kda: 0,
              },
              recentMatches: [],
            },
          ],
        },
      ],
    };

    expect(resolveOpggNavigation(liveInfo, currentSummoner, new Set())).toEqual(
      {
        championId: 103,
        selectionKey: 'ChampSelect:103:中路',
        mode: 'ranked',
        position: 'mid',
      },
    );

    expect(
      resolveOpggNavigation(
        liveInfo,
        currentSummoner,
        new Set([createChampionSelectionKey('ChampSelect', 103, '中路')]),
      ),
    ).toBeNull();
  });

  it('does not request OPGG navigation before a champion is selected', () => {
    const liveInfo: LiveGameInfoDto = {
      phase: 'ChampSelect',
      teams: [
        {
          side: 'ally',
          label: '己方',
          available: true,
          players: [
            {
              displayName: 'Spys#12270',
              puuid: 'self-puuid',
              summonerId: 488,
              championName: '未选择',
              recentSummary: {
                games: 0,
                wins: 0,
                losses: 0,
                kills: 0,
                deaths: 0,
                assists: 0,
                kda: 0,
              },
              recentMatches: [],
            },
          ],
        },
      ],
    };

    expect(
      resolveOpggNavigation(liveInfo, currentSummoner, new Set()),
    ).toBeNull();
  });

  it('does not request OPGG detail navigation before self pick action is completed', () => {
    const liveInfo: LiveGameInfoDto = {
      phase: 'ChampSelect',
      queueId: 420,
      teams: [
        {
          side: 'ally',
          label: 'ally',
          available: true,
          players: [
            {
              displayName: 'Spys#12270',
              puuid: 'self-puuid',
              summonerId: 488,
              championId: 103,
              championLocked: false,
              championName: 'Ahri',
              selectedPosition: 'middle',
              recentSummary: {
                games: 0,
                wins: 0,
                losses: 0,
                kills: 0,
                deaths: 0,
                assists: 0,
                kda: 0,
              },
              recentMatches: [],
            },
          ],
        },
      ],
    };

    expect(
      resolveOpggNavigation(liveInfo, currentSummoner, new Set()),
    ).toBeNull();
  });

  it('maps the current client position to the OP.GG position value', () => {
    expect(resolveOpggPosition('打野')).toBe('jungle');
    expect(resolveOpggPosition('middle')).toBe('mid');
    expect(resolveOpggPosition('辅助')).toBe('support');
  });

  it('resolves the current selected champion without visited navigation state', () => {
    const liveInfo: LiveGameInfoDto = {
      phase: 'ChampSelect',
      teams: [
        {
          side: 'ally',
          label: '己方',
          available: true,
          players: [
            {
              displayName: 'Spys#12270',
              puuid: 'self-puuid',
              summonerId: 488,
              championId: 157,
              championName: '疾风剑豪',
              selectedPosition: '中路',
              recentSummary: {
                games: 0,
                wins: 0,
                losses: 0,
                kills: 0,
                deaths: 0,
                assists: 0,
                kda: 0,
              },
              recentMatches: [],
            },
          ],
        },
      ],
    };

    expect(resolveCurrentChampionSelection(liveInfo, currentSummoner)).toEqual({
      championId: 157,
      selectedPosition: '中路',
    });
    expect(resolveCurrentChampionSelection(liveInfo, null)).toBeNull();
  });
});
