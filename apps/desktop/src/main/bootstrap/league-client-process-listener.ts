import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import type { LeagueClientProcessEventDto } from '@league-demacia/shared';

const execFileAsync = promisify(execFile);
const defaultPollIntervalMs = 1500;

type LeagueClientProcessEventHandler = (
  event: LeagueClientProcessEventDto,
) => void;

interface LeagueClientProcessListenerOptions {
  getClientProcessIds?: () => Promise<number[]>;
  isGameProcessRunning?: () => Promise<boolean>;
  now?: () => string;
  onError?: (error: unknown) => void;
  pollIntervalMs?: number;
}

export interface LeagueClientProcessListener {
  onEvent(handler: LeagueClientProcessEventHandler): { unsubscribe: () => void };
  pollOnce(): Promise<void>;
  start(): void;
  stop(): void;
}

export function createLeagueClientProcessListener(
  options: LeagueClientProcessListenerOptions = {},
): LeagueClientProcessListener {
  const getClientProcessIds =
    options.getClientProcessIds ?? getWindowsLeagueClientUxProcessIds;
  const isGameProcessRunning =
    options.isGameProcessRunning ?? isWindowsLeagueGameProcessRunning;
  const now = options.now ?? (() => new Date().toISOString());
  const pollIntervalMs = options.pollIntervalMs ?? defaultPollIntervalMs;
  const handlers = new Set<LeagueClientProcessEventHandler>();

  let activeProcessId = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let isPolling = false;

  function emit(event: LeagueClientProcessEventDto) {
    for (const handler of handlers) {
      handler(event);
    }
  }

  async function pollOnce() {
    if (isPolling) {
      return;
    }

    isPolling = true;
    try {
      const processIds = await getClientProcessIds();

      if (processIds.length > 0) {
        const nextProcessId = processIds[0];
        if (activeProcessId === 0) {
          activeProcessId = nextProcessId;
          emit({
            processId: nextProcessId,
            receivedAt: now(),
            type: 'started',
          });
          return;
        }

        if (!processIds.includes(activeProcessId)) {
          const previousProcessId = activeProcessId;
          activeProcessId = nextProcessId;
          emit({
            previousProcessId,
            processId: nextProcessId,
            receivedAt: now(),
            type: 'changed',
          });
        }
        return;
      }

      if (activeProcessId === 0) {
        return;
      }

      const gameProcessRunning = await isGameProcessRunning();
      if (gameProcessRunning) {
        return;
      }

      const previousProcessId = activeProcessId;
      activeProcessId = 0;
      emit({
        previousProcessId,
        receivedAt: now(),
        type: 'ended',
      });
    } catch (error) {
      options.onError?.(error);
    } finally {
      isPolling = false;
    }
  }

  return {
    onEvent(handler) {
      handlers.add(handler);
      return {
        unsubscribe() {
          handlers.delete(handler);
        },
      };
    },
    pollOnce,
    start() {
      if (timer) {
        return;
      }

      void pollOnce();
      timer = setInterval(() => {
        void pollOnce();
      }, pollIntervalMs);
    },
    stop() {
      if (!timer) {
        return;
      }

      clearInterval(timer);
      timer = undefined;
    },
  };
}

async function getWindowsLeagueClientUxProcessIds(): Promise<number[]> {
  return getWindowsProcessIdsByName('LeagueClientUx');
}

async function isWindowsLeagueGameProcessRunning(): Promise<boolean> {
  const processIds = await getWindowsProcessIdsByName('League of Legends');
  return processIds.length > 0;
}

async function getWindowsProcessIdsByName(processName: string): Promise<number[]> {
  const command = [
    `Get-Process -Name '${escapePowerShellSingleQuotedString(processName)}' -ErrorAction SilentlyContinue |`,
    'Select-Object -ExpandProperty Id |',
    'ConvertTo-Json -Compress',
  ].join(' ');
  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', command],
    {
      timeout: 3000,
      windowsHide: true,
    },
  );
  const trimmed = stdout.trim();

  if (!trimmed) {
    return [];
  }

  const parsed = JSON.parse(trimmed) as number | number[];
  return Array.isArray(parsed) ? parsed : [parsed];
}

function escapePowerShellSingleQuotedString(value: string) {
  return value.replace(/'/g, "''");
}
