import type {
  CurrentSummonerDto,
  LeagueClientStatusDto,
  LiveGameInfoDto,
  LiveGamePlayerDto,
} from '@league-demacia/shared';

export interface CareerNavigationDecision {
  puuid: string;
  riotId: string;
}

export interface OpggNavigationDecision {
  championId: number;
  selectionKey: string;
  mode: string;
  position: string;
}

export interface CurrentChampionSelection {
  championId: number;
  selectedPosition?: string;
}

export function resolveCareerNavigation(
  status: LeagueClientStatusDto,
  currentSummoner: CurrentSummonerDto | null,
  visitedPuuids: ReadonlySet<string>,
): CareerNavigationDecision | null {
  if (status.state !== 'auth-ready' || !currentSummoner?.puuid) {
    return null;
  }

  if (visitedPuuids.has(currentSummoner.puuid)) {
    return null;
  }

  return {
    puuid: currentSummoner.puuid,
    riotId: formatRiotId(currentSummoner),
  };
}

export function resolveOpggNavigation(
  liveInfo: LiveGameInfoDto | null,
  currentSummoner: CurrentSummonerDto | null,
  visitedChampionKeys: ReadonlySet<string>,
): OpggNavigationDecision | null {
  if (liveInfo?.phase !== 'ChampSelect' || !currentSummoner) {
    return null;
  }

  const player = findSelfPlayer(liveInfo, currentSummoner);
  if (!player?.championLocked) {
    return null;
  }

  const selection = resolveChampionSelection(player);
  if (!selection) {
    return null;
  }

  const key = createChampionSelectionKey(
    liveInfo.phase,
    selection.championId,
    selection.selectedPosition,
  );
  if (visitedChampionKeys.has(key)) {
    return null;
  }

  return {
    championId: selection.championId,
    selectionKey: key,
    mode: resolveOpggMode(liveInfo.queueId, liveInfo.queueLabel),
    position: resolveOpggPosition(selection.selectedPosition),
  };
}

export function resolveCurrentChampionSelection(
  liveInfo: LiveGameInfoDto | null,
  currentSummoner: CurrentSummonerDto | null,
): CurrentChampionSelection | null {
  if (!liveInfo || !currentSummoner) {
    return null;
  }

  return resolveChampionSelection(findSelfPlayer(liveInfo, currentSummoner));
}

export function createChampionSelectionKey(
  phase: string,
  championId: number,
  selectedPosition?: string,
) {
  return `${phase}:${championId}:${selectedPosition ?? 'none'}`;
}

function findSelfPlayer(
  liveInfo: LiveGameInfoDto,
  currentSummoner: CurrentSummonerDto,
) {
  const players = liveInfo.teams.flatMap((team) => team.players);
  return players.find((player) => isSelfPlayer(player, currentSummoner));
}

function resolveChampionSelection(
  player: LiveGamePlayerDto | undefined,
): CurrentChampionSelection | null {
  if (!player?.championId || player.championId <= 0) {
    return null;
  }

  return {
    championId: player.championId,
    selectedPosition: player.selectedPosition,
  };
}

function isSelfPlayer(
  player: LiveGamePlayerDto,
  currentSummoner: CurrentSummonerDto,
) {
  if (player.puuid && player.puuid === currentSummoner.puuid) {
    return true;
  }

  if (player.summonerId && player.summonerId === currentSummoner.summonerId) {
    return true;
  }

  const riotId = formatRiotId(currentSummoner);
  return (
    player.displayName === riotId ||
    player.displayName === currentSummoner.displayName
  );
}

function formatRiotId(summoner: CurrentSummonerDto) {
  return summoner.gameName && summoner.tagLine
    ? `${summoner.gameName}#${summoner.tagLine}`
    : summoner.displayName;
}

function resolveOpggMode(queueId?: number, queueLabel?: string) {
  if (queueId === 450 || queueLabel?.includes('大乱斗')) {
    return 'aram';
  }

  if (queueId === 1700 || queueLabel?.includes('竞技场')) {
    return 'arena';
  }

  return 'ranked';
}

export function resolveOpggPosition(selectedPosition?: string) {
  const normalized = selectedPosition?.toLowerCase();
  if (!normalized) {
    return 'mid';
  }

  const positionMap: Record<string, string> = {
    上路: 'top',
    打野: 'jungle',
    中路: 'mid',
    下路: 'adc',
    辅助: 'support',
    top: 'top',
    jungle: 'jungle',
    middle: 'mid',
    mid: 'mid',
    bottom: 'adc',
    bot: 'adc',
    adc: 'adc',
    utility: 'support',
    support: 'support',
  };

  return positionMap[normalized] ?? 'mid';
}
