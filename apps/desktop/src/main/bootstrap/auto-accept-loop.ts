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

  async function tick() {
    const status = automationState.getStatus();

    if (status.autoAcceptEnabled) {
      await runReadyCheckAutomation(status);
    } else {
      readyCheckSeenAt = null;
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
