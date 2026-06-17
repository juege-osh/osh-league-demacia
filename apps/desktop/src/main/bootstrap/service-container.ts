import {
  createDashboardService,
  createLcuLeagueClientProvider,
  createMatchHistoryService,
} from '@league-demacia/lol-core';
import {
  createAppInfo,
  createConsoleLogger,
  createInMemoryConfigStore,
  createWindowsLeagueLockfileReader,
  type LeagueLockfileInfo,
} from '@league-demacia/platform';
import { request as httpsRequest } from 'node:https';

import { createAutoAcceptLoop } from './auto-accept-loop';
import { createAutomationState } from './automation-state';

async function requestLcu<T>(
  lockfile: LeagueLockfileInfo,
  path: string,
  method: 'GET' | 'POST' = 'GET',
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const req = httpsRequest(
      {
        protocol: `${lockfile.protocol}:`,
        hostname: '127.0.0.1',
        port: lockfile.port,
        path,
        method,
        rejectUnauthorized: false,
        headers: {
          Authorization: `Basic ${Buffer.from(`riot:${lockfile.password}`).toString('base64')}`,
        },
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        response.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          const contentType = Array.isArray(response.headers['content-type'])
            ? response.headers['content-type'][0] ?? ''
            : response.headers['content-type'] ?? '';

          if (contentType.includes('application/json') && body) {
            resolve(JSON.parse(body) as T);
            return;
          }

          resolve((body ? body : null) as T);
        });
      },
    );

    req.on('error', reject);
    req.end();
  });
}

export function createServiceContainer(appVersion: string) {
  const logger = createConsoleLogger();
  const configStore = createInMemoryConfigStore();
  const lockfileReader = createWindowsLeagueLockfileReader();
  const leagueClientProvider = createLcuLeagueClientProvider(
    lockfileReader,
    requestLcu,
  );
  const dashboardService = createDashboardService(leagueClientProvider);
  const matchHistoryService = createMatchHistoryService(leagueClientProvider);
  const automationState = createAutomationState();
  const autoAcceptLoop = createAutoAcceptLoop(
    leagueClientProvider,
    automationState,
  );
  const appInfo = createAppInfo(appVersion);

  return {
    logger,
    configStore,
    lockfileReader,
    leagueClientProvider,
    dashboardService,
    matchHistoryService,
    automationState,
    autoAcceptLoop,
    appInfo,
  };
}
