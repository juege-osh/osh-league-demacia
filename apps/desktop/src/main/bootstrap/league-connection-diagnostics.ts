import { execFile } from 'node:child_process';
import { request as httpsRequest } from 'node:https';
import { promisify } from 'node:util';

import type {
  LeagueConnectionDiagnosticsDto,
  LeaguePortProbeDto,
} from '@league-demacia/shared';
import type { LeagueLockfileReader } from '@league-demacia/platform';

const execFileAsync = promisify(execFile);

export interface LeagueConnectionDiagnosticsService {
  getDiagnostics(): Promise<LeagueConnectionDiagnosticsDto>;
}

export function createLeagueConnectionDiagnosticsService(
  lockfileReader: LeagueLockfileReader,
): LeagueConnectionDiagnosticsService {
  return {
    async getDiagnostics() {
      const lockfileResult = await lockfileReader.read();
      const probedPorts = await safeProbeLeagueClientPorts();
      const authenticatedProbe = lockfileResult.ok
        ? await probeAuthenticatedSummoner(
            lockfileResult.data.port,
            lockfileResult.data.password,
          )
        : undefined;

      return {
        lockfileResult: lockfileResult.ok
          ? {
              ok: true,
              data: {
                path: lockfileResult.data.path,
                processName: lockfileResult.data.processName,
                processId: lockfileResult.data.processId,
                port: lockfileResult.data.port,
                protocol: lockfileResult.data.protocol,
                source: lockfileResult.data.source,
              },
            }
          : lockfileResult,
        authenticatedProbe,
        probedPorts,
      };
    },
  };
}

async function safeProbeLeagueClientPorts(): Promise<LeaguePortProbeDto[]> {
  try {
    return await probeLeagueClientPorts();
  } catch (error) {
    return [
      {
        port: 0,
        status: 'unreachable',
        message: `Failed to enumerate LeagueClient ports: ${getErrorMessage(error)}`,
      },
    ];
  }
}

async function probeAuthenticatedSummoner(
  port: number,
  password: string,
): Promise<LeaguePortProbeDto> {
  return new Promise((resolve) => {
    const req = httpsRequest(
      {
        hostname: '127.0.0.1',
        port,
        path: '/lol-summoner/v1/current-summoner',
        method: 'GET',
        rejectUnauthorized: false,
        timeout: 2500,
        headers: {
          Authorization: `Basic ${Buffer.from(`riot:${password}`).toString('base64')}`,
        },
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        response.on('end', () => {
          const status = response.statusCode ?? 0;
          const body = Buffer.concat(chunks).toString('utf8').slice(0, 300);
          resolve({
            port,
            status: status >= 200 && status < 300 ? 'reachable' : 'unauthorized',
            httpStatus: status,
            message: body || response.statusMessage || 'Authenticated probe completed.',
          });
        });
      },
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({
        port,
        status: 'unreachable',
        message: 'Timed out while probing authenticated summoner endpoint.',
      });
    });

    req.on('error', (error) => {
      resolve({
        port,
        status: 'unreachable',
        message: error.message,
      });
    });

    req.end();
  });
}

async function probeLeagueClientPorts(): Promise<LeaguePortProbeDto[]> {
  const ports = await getLeagueClientListeningPorts();

  return Promise.all(
    ports.map(async ({ port, owningProcess }) => ({
      owningProcess,
      ...(await probePort(port)),
    })),
  );
}

async function getLeagueClientListeningPorts(): Promise<
  Array<{ port: number; owningProcess?: number }>
> {
  const command = [
    '$leaguePids = (Get-Process | Where-Object { $_.ProcessName -eq "LeagueClient" -or $_.ProcessName -eq "LeagueClientUx" } | Select-Object -ExpandProperty Id);',
    'Get-NetTCPConnection -State Listen |',
    'Where-Object { $leaguePids -contains $_.OwningProcess -and $_.LocalAddress -eq "127.0.0.1" } |',
    'Select-Object LocalPort,OwningProcess | ConvertTo-Json -Compress',
  ].join(' ');

  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', command],
    {
      timeout: 3000,
      windowsHide: true,
    },
  );

  if (!stdout.trim()) {
    return [];
  }

  const parsed = JSON.parse(stdout) as
    | { LocalPort: number; OwningProcess: number }
    | Array<{ LocalPort: number; OwningProcess: number }>;

  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.map((row) => ({
    port: row.LocalPort,
    owningProcess: row.OwningProcess,
  }));
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

async function probePort(port: number): Promise<LeaguePortProbeDto> {
  return new Promise((resolve) => {
    const req = httpsRequest(
      {
        hostname: '127.0.0.1',
        port,
        path: '/help',
        method: 'GET',
        rejectUnauthorized: false,
        timeout: 1500,
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        response.on('end', () => {
          const status = response.statusCode ?? 0;
          const body = Buffer.concat(chunks).toString('utf8').slice(0, 300);

          if (status === 401) {
            resolve({
              port,
              status: 'unauthorized',
              httpStatus: status,
              message: body || 'LCU endpoint is reachable but requires credentials.',
            });
            return;
          }

          if (status >= 200 && status < 500) {
            resolve({
              port,
              status: 'reachable',
              httpStatus: status,
              message: body || response.statusMessage || 'LCU endpoint responded.',
            });
            return;
          }

          resolve({
            port,
            status: 'not-lcu',
            httpStatus: status,
            message: body || response.statusMessage || 'Port did not look like LCU.',
          });
        });
      },
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({
        port,
        status: 'unreachable',
        message: 'Timed out while probing HTTPS endpoint.',
      });
    });

    req.on('error', (error) => {
      resolve({
        port,
        status: 'unreachable',
        message: error.message,
      });
    });

    req.end();
  });
}
