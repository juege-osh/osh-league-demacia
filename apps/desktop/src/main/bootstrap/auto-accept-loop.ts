import type { LeagueClientProvider } from '@league-demacia/lol-core';

import type { AutomationState } from './automation-state';

export interface AutoAcceptLoop {
  start(): void;
  stop(): void;
}

export function createAutoAcceptLoop(
  provider: LeagueClientProvider,
  automationState: AutomationState,
  intervalMs: number = 3000,
): AutoAcceptLoop {
  let timer: NodeJS.Timeout | null = null;
  let lastAcceptSignature: string | null = null;
  let readyCheckSeenAt: number | null = null;
  let lastBanActionId: number | null = null;
  let lastHoverActionSignature: string | null = null;

  async function tick() {
    const status = automationState.getStatus();

    if (status.autoAcceptEnabled) {
      await runReadyCheckAutomation(status);
    } else {
      readyCheckSeenAt = null;
    }

    if (status.autoAcceptTradeRequestsEnabled) {
      await runTradeAutomation();
    }

    if (status.autoHoverChampionEnabled && status.hoverChampionId) {
      await runHoverAutomation(status.hoverChampionId);
    }

    if (status.autoBanChampionEnabled && status.banChampionId) {
      await runBanAutomation(status.banChampionId);
    }
  }

  async function runReadyCheckAutomation(status: ReturnType<AutomationState['getStatus']>) {
    const readyCheck = await provider.getReadyCheckState();
    if (!readyCheck.ok) {
      automationState.setLastError(readyCheck.error.message);
      return;
    }

    const signature = `${readyCheck.data.state}:${readyCheck.data.timer}:${readyCheck.data.playerResponse}`;
    const canAccept =
      readyCheck.data.state === 'InProgress' &&
      readyCheck.data.playerResponse === 'None';

    if (!canAccept) {
      readyCheckSeenAt = null;
      return;
    }

    if (readyCheckSeenAt === null) {
      readyCheckSeenAt = Date.now();
    }

    const delayMs = Math.max(0, status.autoAcceptReadyCheckDelaySeconds) * 1000;
    if (Date.now() - readyCheckSeenAt < delayMs || signature === lastAcceptSignature) {
      return;
    }

    const result = await provider.acceptReadyCheck();
    if (result.ok && result.data.accepted) {
      lastAcceptSignature = signature;
      automationState.setLastAction(
        `Accepted ready check at ${new Date().toISOString()}`,
      );
      automationState.setLastError(null);
      return;
    }

    if (!result.ok) {
      automationState.setLastError(result.error.message);
    }
  }

  async function runTradeAutomation() {
    const result = await provider.acceptChampionSelectTradeRequests();
    if (!result.ok) {
      automationState.setLastError(result.error.message);
      return;
    }

    if (result.data.completed > 0) {
      automationState.setLastAction(
        `Accepted ${result.data.completed} champion select exchange request(s) at ${new Date().toISOString()}`,
      );
      automationState.setLastError(null);
    }
  }

  async function runHoverAutomation(championId: number) {
    const result = await provider.hoverChampion(championId);
    if (!result.ok) {
      automationState.setLastError(result.error.message);
      return;
    }

    if (result.data.completed > 0) {
      const signature = `${result.data.actionId ?? 0}:${championId}`;
      if (signature !== lastHoverActionSignature) {
        lastHoverActionSignature = signature;
        automationState.setLastAction(
          `Hovered champion ${championId} at ${new Date().toISOString()}`,
        );
      }
      automationState.setLastError(null);
    }
  }

  async function runBanAutomation(championId: number) {
    const result = await provider.banChampion(championId);
    if (!result.ok) {
      automationState.setLastError(result.error.message);
      return;
    }

    if (result.data.completed > 0 && result.data.actionId !== lastBanActionId) {
      lastBanActionId = result.data.actionId ?? null;
      automationState.setLastAction(
        `Banned champion ${championId} at ${new Date().toISOString()}`,
      );
      automationState.setLastError(null);
    }
  }

  return {
    start() {
      if (timer) {
        return;
      }

      timer = setInterval(() => {
        void tick();
      }, intervalMs);
    },
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
