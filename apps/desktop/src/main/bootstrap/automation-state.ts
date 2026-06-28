export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  autoAcceptReadyCheckDelaySeconds: number;
  autoAcceptTradeRequestsEnabled: boolean;
  autoBanChampionEnabled: boolean;
  autoHoverChampionEnabled: boolean;
  banChampionId: number | null;
  hoverChampionId: number | null;
  lastAction: string | null;
  lastError: string | null;
}

export interface ChampionSelectAutomationPatch {
  autoAcceptReadyCheckDelaySeconds?: number;
  autoAcceptTradeRequestsEnabled?: boolean;
  autoBanChampionEnabled?: boolean;
  autoHoverChampionEnabled?: boolean;
  banChampionId?: number | null;
  hoverChampionId?: number | null;
}

export interface AutomationState {
  getStatus(): AutomationStatus;
  setAutoAcceptEnabled(enabled: boolean): AutomationStatus;
  updateChampionSelectAutomation(patch: ChampionSelectAutomationPatch): AutomationStatus;
  setLastAction(action: string | null): AutomationStatus;
  setLastError(error: string | null): AutomationStatus;
}

export function createAutomationState(): AutomationState {
  const status: AutomationStatus = {
    autoAcceptEnabled: false,
    autoAcceptReadyCheckDelaySeconds: 0,
    autoAcceptTradeRequestsEnabled: false,
    autoBanChampionEnabled: false,
    autoHoverChampionEnabled: false,
    banChampionId: null,
    hoverChampionId: null,
    lastAction: null,
    lastError: null,
  };

  return {
    getStatus() {
      return { ...status };
    },
    setAutoAcceptEnabled(enabled) {
      status.autoAcceptEnabled = enabled;
      return { ...status };
    },
    updateChampionSelectAutomation(patch) {
      if (typeof patch.autoAcceptReadyCheckDelaySeconds === 'number') {
        status.autoAcceptReadyCheckDelaySeconds = normalizeDelaySeconds(
          patch.autoAcceptReadyCheckDelaySeconds,
        );
      }

      if (typeof patch.autoAcceptTradeRequestsEnabled === 'boolean') {
        status.autoAcceptTradeRequestsEnabled = patch.autoAcceptTradeRequestsEnabled;
      }

      if (typeof patch.autoBanChampionEnabled === 'boolean') {
        status.autoBanChampionEnabled = patch.autoBanChampionEnabled;
      }

      if (typeof patch.autoHoverChampionEnabled === 'boolean') {
        status.autoHoverChampionEnabled = patch.autoHoverChampionEnabled;
      }

      if ('banChampionId' in patch) {
        status.banChampionId = normalizeChampionId(patch.banChampionId);
      }

      if ('hoverChampionId' in patch) {
        status.hoverChampionId = normalizeChampionId(patch.hoverChampionId);
      }

      return { ...status };
    },
    setLastAction(action) {
      status.lastAction = action;
      return { ...status };
    },
    setLastError(error) {
      status.lastError = error;
      return { ...status };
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
