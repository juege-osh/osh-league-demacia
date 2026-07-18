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
  let reconnectTimer: NodeJS.Timeout | null = null;
  let isTickRunning = false;
  let lastAcceptSignature: string | null = null;
  let reconnectInFlight = false;
  let readyCheckSeenAt: number | null = null;

  async function tick() {
    if (isTickRunning) {
      return;
    }

    isTickRunning = true;
    try {
      const status = automationState.getStatus();

      if (status.autoAcceptEnabled) {
        await runReadyCheckAutomation(status);
      } else {
        readyCheckSeenAt = null;
      }

      await runChampionSelectAutomation(status);
    } finally {
      isTickRunning = false;
    }
  }

  async function runAutoReconnect() {
    if (
      reconnectInFlight ||
      !automationState.getStatus().autoReconnectEnabled
    ) {
      return;
    }

    reconnectInFlight = true;
    try {
      const phase = await provider.getGameflowPhase();
      if (!phase.ok || phase.data.phase !== 'Reconnect') {
        return;
      }

      const result = await provider.reconnectGame();
      if (result.ok && result.data.completed) {
        automationState.setLastAction('已尝试重新连接对局');
        automationState.setLastError(null);
      } else if (!result.ok) {
        automationState.setLastError(result.error.message);
      }
    } finally {
      reconnectInFlight = false;
    }
  }

  async function runChampionSelectAutomation(
    status: ReturnType<AutomationState['getStatus']>,
  ) {
    const acceptsChampionTrades = status.autoAcceptChampionTradeRequestsEnabled;
    const acceptsPositionSwaps = status.autoAcceptPositionSwapRequestsEnabled;
    if (acceptsChampionTrades || acceptsPositionSwaps) {
      const result = await provider.acceptChampionSelectTradeRequests({
        acceptChampionTrades: acceptsChampionTrades,
        acceptPositionSwaps: acceptsPositionSwaps,
      });
      if (!result.ok) {
        automationState.setLastError(result.error.message);
      } else if (result.data.completed > 0) {
        automationState.setLastAction(
          `已接受 ${result.data.completed} 个选人交换请求`,
        );
        automationState.setLastError(null);
      }
    }

    if (status.autoHoverChampionEnabled) {
      const result = await provider.hoverPreferredChampion(
        status.hoverPreferences,
        status.lockHoverChampionAtTimerEnd,
      );
      if (!result.ok) {
        automationState.setLastError(result.error.message);
      } else if (result.data.completed > 0) {
        automationState.setLastAction('已亮起配置的候选英雄');
        automationState.setLastError(null);
      }
    }

    if (status.autoBanChampionEnabled) {
      const result = await provider.banPreferredChampion(
        status.banPreferences,
        status.autoBanChampionDelaySeconds,
        status.skipAutoBanWhenTeammatePreselected,
      );
      if (!result.ok) {
        automationState.setLastError(result.error.message);
      } else if (result.data.completed > 0) {
        automationState.setLastAction('已禁用配置的英雄');
        automationState.setLastError(null);
      }
    }
  }

  async function runReadyCheckAutomation(
    status: ReturnType<AutomationState['getStatus']>,
  ) {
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
    if (
      Date.now() - readyCheckSeenAt < delayMs ||
      signature === lastAcceptSignature
    ) {
      return;
    }

    const result = await provider.acceptReadyCheck();
    if (result.ok && result.data.accepted) {
      lastAcceptSignature = signature;
      automationState.setLastAction(
        `已接受匹配确认（${new Date().toLocaleTimeString('zh-CN')}）`,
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
      reconnectTimer = setInterval(() => {
        void runAutoReconnect();
      }, 300);
    },
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (reconnectTimer) {
        clearInterval(reconnectTimer);
        reconnectTimer = null;
      }
    },
  };
}
