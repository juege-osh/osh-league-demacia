export interface AutomationStatus {
  autoAcceptEnabled: boolean;
  lastAction: string | null;
  lastError: string | null;
}

export interface AutomationState {
  getStatus(): AutomationStatus;
  setAutoAcceptEnabled(enabled: boolean): AutomationStatus;
  setLastAction(action: string | null): AutomationStatus;
  setLastError(error: string | null): AutomationStatus;
}

export function createAutomationState(): AutomationState {
  const status: AutomationStatus = {
    autoAcceptEnabled: false,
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
