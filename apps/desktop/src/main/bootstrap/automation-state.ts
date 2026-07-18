import type {
  ChampionSelectHoverPreferences,
  ChampionSelectBanPreferences,
  ChampionSelectPosition,
} from '@league-demacia/shared';

export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  autoAcceptReadyCheckDelaySeconds: number;
  autoReconnectEnabled: boolean;
  autoAcceptChampionTradeRequestsEnabled: boolean;
  autoAcceptPositionSwapRequestsEnabled: boolean;
  autoBanChampionEnabled: boolean;
  autoBanChampionDelaySeconds: number;
  skipAutoBanWhenTeammatePreselected: boolean;
  autoHoverChampionEnabled: boolean;
  lockHoverChampionAtTimerEnd: boolean;
  banChampionId: number | null;
  banPreferences: ChampionSelectBanPreferences;
  hoverPreferences: ChampionSelectHoverPreferences;
  lastAction: string | null;
  lastError: string | null;
}

export interface ChampionSelectAutomationPatch {
  autoAcceptReadyCheckDelaySeconds?: number;
  autoReconnectEnabled?: boolean;
  autoAcceptChampionTradeRequestsEnabled?: boolean;
  autoAcceptPositionSwapRequestsEnabled?: boolean;
  autoBanChampionEnabled?: boolean;
  autoBanChampionDelaySeconds?: number;
  skipAutoBanWhenTeammatePreselected?: boolean;
  autoHoverChampionEnabled?: boolean;
  lockHoverChampionAtTimerEnd?: boolean;
  banChampionId?: number | null;
  banPreferences?: Partial<ChampionSelectBanPreferences>;
  hoverPreferences?: Partial<ChampionSelectHoverPreferences>;
}

export interface AutomationState {
  getStatus(): AutomationStatus;
  setAutoAcceptEnabled(enabled: boolean): AutomationStatus;
  updateChampionSelectAutomation(
    patch: ChampionSelectAutomationPatch,
  ): AutomationStatus;
  setLastAction(action: string | null): AutomationStatus;
  setLastError(error: string | null): AutomationStatus;
}

export function createAutomationState(): AutomationState {
  const status: AutomationStatus = {
    autoAcceptEnabled: false,
    autoAcceptReadyCheckDelaySeconds: 0,
    autoReconnectEnabled: false,
    autoAcceptChampionTradeRequestsEnabled: false,
    autoAcceptPositionSwapRequestsEnabled: false,
    autoBanChampionEnabled: false,
    autoBanChampionDelaySeconds: 0,
    skipAutoBanWhenTeammatePreselected: false,
    autoHoverChampionEnabled: false,
    lockHoverChampionAtTimerEnd: false,
    banChampionId: null,
    banPreferences: createEmptyBanPreferences(),
    hoverPreferences: createEmptyHoverPreferences(),
    lastAction: null,
    lastError: null,
  };

  return {
    getStatus() {
      return cloneAutomationStatus(status);
    },
    setAutoAcceptEnabled(enabled) {
      status.autoAcceptEnabled = enabled;
      return cloneAutomationStatus(status);
    },
    updateChampionSelectAutomation(patch) {
      if (typeof patch.autoAcceptReadyCheckDelaySeconds === 'number') {
        status.autoAcceptReadyCheckDelaySeconds = normalizeDelaySeconds(
          patch.autoAcceptReadyCheckDelaySeconds,
        );
      }

      if (typeof patch.autoReconnectEnabled === 'boolean') {
        status.autoReconnectEnabled = patch.autoReconnectEnabled;
      }

      if (typeof patch.autoAcceptChampionTradeRequestsEnabled === 'boolean') {
        status.autoAcceptChampionTradeRequestsEnabled =
          patch.autoAcceptChampionTradeRequestsEnabled;
      }

      if (typeof patch.autoAcceptPositionSwapRequestsEnabled === 'boolean') {
        status.autoAcceptPositionSwapRequestsEnabled =
          patch.autoAcceptPositionSwapRequestsEnabled;
      }

      if (typeof patch.autoBanChampionEnabled === 'boolean') {
        status.autoBanChampionEnabled = patch.autoBanChampionEnabled;
      }

      if (typeof patch.autoBanChampionDelaySeconds === 'number') {
        status.autoBanChampionDelaySeconds = normalizeDelaySeconds(
          patch.autoBanChampionDelaySeconds,
        );
      }

      if (typeof patch.skipAutoBanWhenTeammatePreselected === 'boolean') {
        status.skipAutoBanWhenTeammatePreselected =
          patch.skipAutoBanWhenTeammatePreselected;
      }

      if (typeof patch.autoHoverChampionEnabled === 'boolean') {
        status.autoHoverChampionEnabled = patch.autoHoverChampionEnabled;
      }

      if (typeof patch.lockHoverChampionAtTimerEnd === 'boolean') {
        status.lockHoverChampionAtTimerEnd = patch.lockHoverChampionAtTimerEnd;
      }

      if ('banChampionId' in patch) {
        status.banChampionId = normalizeChampionId(patch.banChampionId);
        status.banPreferences.defaultChampionId = status.banChampionId;
      }

      if (patch.banPreferences) {
        status.banPreferences = normalizeBanPreferences(patch.banPreferences);
        status.banChampionId = status.banPreferences.defaultChampionId;
      }

      if (patch.hoverPreferences) {
        status.hoverPreferences = normalizeHoverPreferences(
          patch.hoverPreferences,
        );
      }

      return cloneAutomationStatus(status);
    },
    setLastAction(action) {
      status.lastAction = action;
      return cloneAutomationStatus(status);
    },
    setLastError(error) {
      status.lastError = error;
      return cloneAutomationStatus(status);
    },
  };
}

function normalizeDelaySeconds(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(30, Math.max(0, Math.floor(value)));
}

function normalizeChampionId(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  return Math.floor(value);
}

function createEmptyHoverPreferences(): ChampionSelectHoverPreferences {
  return {
    defaultChampionIds: [],
    championIdsByPosition: {
      TOP: [],
      JUNGLE: [],
      MIDDLE: [],
      BOTTOM: [],
      UTILITY: [],
    },
  };
}

function createEmptyBanPreferences(): ChampionSelectBanPreferences {
  return {
    defaultChampionId: null,
    championIdByPosition: {
      TOP: null,
      JUNGLE: null,
      MIDDLE: null,
      BOTTOM: null,
      UTILITY: null,
    },
  };
}

function cloneAutomationStatus(status: AutomationStatus): AutomationStatus {
  return {
    ...status,
    banPreferences: normalizeBanPreferences(status.banPreferences),
    hoverPreferences: normalizeHoverPreferences(status.hoverPreferences),
  };
}

function normalizeBanPreferences(
  preferences: Partial<ChampionSelectBanPreferences>,
): ChampionSelectBanPreferences {
  const current = createEmptyBanPreferences();
  const sourceByPosition: Partial<
    Record<ChampionSelectPosition, number | null>
  > = preferences.championIdByPosition ?? {};

  for (const position of Object.keys(
    current.championIdByPosition,
  ) as ChampionSelectPosition[]) {
    current.championIdByPosition[position] = normalizeChampionId(
      sourceByPosition[position],
    );
  }

  current.defaultChampionId = normalizeChampionId(
    preferences.defaultChampionId,
  );
  return current;
}

function normalizeHoverPreferences(
  preferences: Partial<ChampionSelectHoverPreferences>,
): ChampionSelectHoverPreferences {
  const current = createEmptyHoverPreferences();
  const sourceByPosition: Partial<Record<ChampionSelectPosition, number[]>> =
    preferences.championIdsByPosition ?? {};

  for (const position of Object.keys(
    current.championIdsByPosition,
  ) as ChampionSelectPosition[]) {
    current.championIdsByPosition[position] = normalizeChampionIds(
      sourceByPosition[position],
    );
  }

  current.defaultChampionIds = normalizeChampionIds(
    preferences.defaultChampionIds,
  );
  return current;
}

function normalizeChampionIds(championIds: number[] | undefined): number[] {
  return [
    ...new Set(
      (championIds ?? []).filter(
        (championId) => Number.isInteger(championId) && championId > 0,
      ),
    ),
  ].slice(0, 10);
}
