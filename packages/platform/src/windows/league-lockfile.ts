import { readdir, readFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import {
  createAppError,
  err,
  ok,
  type Result,
} from '@league-demacia/shared';

const execFileAsync = promisify(execFile);
const riotClientInstallsPath = 'C:/ProgramData/Riot Games/RiotClientInstalls.json';

export interface LeagueLockfileInfo {
  path: string;
  processName: string;
  processId?: number;
  port: number;
  password: string;
  protocol: 'https';
  source?: 'lockfile' | 'league-client-ux-log' | 'process-command-line';
}

export interface LeagueLockfileReader {
  read(): Promise<Result<LeagueLockfileInfo>>;
}

const defaultLockfilePath = 'C:/Riot Games/League of Legends/lockfile';

export function parseLeagueLockfile(
  contents: string,
  path: string,
): LeagueLockfileInfo {
  const [processName, , port, password, protocol] = contents.trim().split(':');

  if (
    !processName ||
    !port ||
    !password ||
    !protocol ||
    protocol !== 'https' ||
    Number.isNaN(Number(port))
  ) {
    throw new Error('Invalid League lockfile format.');
  }

  return {
    processName,
    path,
    port: Number(port),
    password,
    protocol: 'https',
    source: 'lockfile',
  };
}

export function createWindowsLeagueLockfileReader(
  path: string = defaultLockfilePath,
): LeagueLockfileReader {
  return {
    async read() {
      const processResult = await tryReadLeagueClientUxProcessCredentials();
      if (processResult.ok) {
        return processResult;
      }

      const logResult = await tryReadTencentLeagueClientLogLockfile();
      if (logResult.ok) {
        return logResult;
      }

      const candidatePaths = await getCandidateLockfilePaths(path);
      const invalidResults: unknown[] = [];

      for (const candidatePath of candidatePaths) {
        const result = await tryReadLockfile(candidatePath);
        if (result.ok) {
          return result;
        }

        invalidResults.push(result.error);
        if (
          result.error.code !== 'LEAGUE_LOCKFILE_NOT_FOUND' &&
          result.error.code !== 'LEAGUE_LOCKFILE_INVALID'
        ) {
          return result;
        }
      }

      return err(
        createAppError(
          'LEAGUE_LOCKFILE_NOT_FOUND',
          'League Client lockfile not found.',
          {
            candidates: candidatePaths,
            invalidResults,
            processFallbackError: processResult.error,
            logFallbackError: logResult.error,
          },
        ),
      );
    },
  };
}

async function tryReadLeagueClientUxProcessCredentials(): Promise<Result<LeagueLockfileInfo>> {
  try {
    const processes = await getLeagueClientUxProcesses();

    for (const process of processes) {
      const parsed = parseLeagueClientUxCommandLine(process);
      if (parsed) {
        return ok(parsed);
      }
    }

    return err(
      createAppError(
        'LEAGUE_LOCKFILE_NOT_FOUND',
        'LeagueClientUx process command line with LCU credentials not found.',
        { processCount: processes.length },
      ),
    );
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_LOCKFILE_READ_FAILED',
        'Failed to read LeagueClientUx process command line.',
        error,
      ),
    );
  }
}

interface LeagueClientUxProcess {
  ProcessId?: number;
  ExecutablePath?: string;
  CommandLine?: string;
}

async function getLeagueClientUxProcesses(): Promise<LeagueClientUxProcess[]> {
  const command = [
    'Get-CimInstance Win32_Process -Filter "name = \'LeagueClientUx.exe\'" |',
    'Select-Object ProcessId,ExecutablePath,CommandLine |',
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

  const parsed = JSON.parse(trimmed) as LeagueClientUxProcess | LeagueClientUxProcess[];
  return Array.isArray(parsed) ? parsed : [parsed];
}

function parseLeagueClientUxCommandLine(
  process: LeagueClientUxProcess,
): LeagueLockfileInfo | null {
  const commandLine = process.CommandLine ?? '';
  const port = /--app-port=(\d+)/.exec(commandLine)?.[1];
  const password = /--remoting-auth-token=([^\s"]+)/.exec(commandLine)?.[1];

  if (!port || !password || Number.isNaN(Number(port))) {
    return null;
  }

  return {
    path: process.ExecutablePath
      ? normalizeWindowsPath(process.ExecutablePath)
      : 'LeagueClientUx.exe',
    processName: 'LeagueClientUx',
    processId: process.ProcessId,
    port: Number(port),
    password,
    protocol: 'https',
    source: 'process-command-line',
  };
}

async function getCandidateLockfilePaths(defaultPath: string): Promise<string[]> {
  const candidates = new Set<string>([normalizeWindowsPath(defaultPath)]);

  try {
    const installLockfilePaths = await discoverLockfilePathsFromInstalls();
    for (const candidate of installLockfilePaths) {
      candidates.add(normalizeWindowsPath(candidate));
    }
  } catch {
    // Fall through to process discovery.
  }

  try {
    const processLockfilePaths = await discoverLockfilePathsFromProcess();
    for (const candidate of processLockfilePaths) {
      candidates.add(normalizeWindowsPath(candidate));
    }
  } catch {
    // Fallback to the default path when process discovery is unavailable.
  }

  return [...candidates];
}

async function discoverLockfilePathsFromInstalls(): Promise<string[]> {
  const contents = await readFile(riotClientInstallsPath, 'utf8');
  const parsed = JSON.parse(contents) as {
    associated_client?: Record<string, string>;
  };

  const associatedClients = parsed.associated_client ?? {};

  return Object.keys(associatedClients)
    .map((clientPath) => normalizeWindowsPath(clientPath))
    .map((clientPath) => clientPath.replace(/\/+$/, ''))
    .flatMap((clientPath) => {
      const paths = [`${clientPath}/lockfile`];
      const leagueClientRoot = '/LeagueClient';
      if (clientPath.endsWith(leagueClientRoot)) {
        const installRoot = clientPath.slice(0, -leagueClientRoot.length);
        paths.push(`${installRoot}/Riot Client Data/User Data/Config/lockfile`);
      }

      return paths;
    });
}

async function tryReadTencentLeagueClientLogLockfile(): Promise<Result<LeagueLockfileInfo>> {
  try {
    const installRoots = await discoverTencentLeagueClientRoots();

    for (const installRoot of installRoots) {
      const result = await tryReadLeagueClientUxLog(installRoot);
      if (result.ok) {
        return result;
      }
    }

    return err(
      createAppError(
        'LEAGUE_LOCKFILE_NOT_FOUND',
        'League Client UX log with LCU credentials not found.',
        { installRoots },
      ),
    );
  } catch (error) {
    return err(
      createAppError(
        'LEAGUE_LOCKFILE_READ_FAILED',
        'Failed to discover League Client UX log credentials.',
        error,
      ),
    );
  }
}

async function discoverTencentLeagueClientRoots(): Promise<string[]> {
  const roots = new Set<string>();

  const contents = await readFile(riotClientInstallsPath, 'utf8');
  const parsed = JSON.parse(contents) as {
    associated_client?: Record<string, string>;
  };

  Object.keys(parsed.associated_client ?? {})
    .map((clientPath) => normalizeWindowsPath(clientPath))
    .map((clientPath) => clientPath.replace(/\/+$/, ''))
    .filter((clientPath) => clientPath.endsWith('/LeagueClient'))
    .forEach((clientPath) => {
      roots.add(clientPath);
    });

  const weGameRoots = await discoverWeGameLeagueClientRoots();
  for (const root of weGameRoots) {
    roots.add(root);
  }

  return [...roots];
}

async function discoverWeGameLeagueClientRoots(): Promise<string[]> {
  try {
    const appRoots = await readdir('E:/WeGameApps', { withFileTypes: true });
    const roots: string[] = [];

    for (const appRoot of appRoots) {
      if (!appRoot.isDirectory()) {
        continue;
      }

      const candidate = normalizeWindowsPath(`E:/WeGameApps/${appRoot.name}/LeagueClient`);
      try {
        await stat(candidate);
        roots.push(candidate);
      } catch {
        // Ignore unrelated WeGame apps.
      }
    }

    return roots;
  } catch {
    return [];
  }
}

async function tryReadLeagueClientUxLog(
  installRoot: string,
): Promise<Result<LeagueLockfileInfo>> {
  const entries = await readdir(installRoot);
  const logPaths = entries
    .filter((entry) => /^\d{4}-\d{2}-\d{2}T.*_LeagueClientUx\.log$/.test(entry))
    .map((entry) => `${installRoot}/${entry}`);

  const logs = await Promise.all(
    logPaths.map(async (logPath) => ({
      path: logPath,
      modifiedAt: (await stat(logPath)).mtimeMs,
    })),
  );

  logs.sort((a, b) => b.modifiedAt - a.modifiedAt);

  for (const log of logs) {
    const contents = await readFile(log.path, 'utf8');
    const parsed = parseLeagueClientUxLog(contents, log.path);
    if (parsed) {
      return ok(parsed);
    }
  }

  return err(
    createAppError(
      'LEAGUE_LOCKFILE_NOT_FOUND',
      'League Client UX log did not contain LCU credentials.',
      { installRoot, logs: logs.map((log) => log.path) },
    ),
  );
}

function parseLeagueClientUxLog(
  contents: string,
  path: string,
): LeagueLockfileInfo | null {
  const port = /--app-port=(\d+)/.exec(contents)?.[1];
  const processId = /--app-pid=(\d+)/.exec(contents)?.[1];
  const password = /--remoting-auth-token=([^\s"]+)/.exec(contents)?.[1];

  if (!port || !password || Number.isNaN(Number(port))) {
    return null;
  }

  return {
    path,
    processName: 'LeagueClientUx',
    processId: processId ? Number(processId) : undefined,
    port: Number(port),
    password,
    protocol: 'https',
    source: 'league-client-ux-log',
  };
}

async function discoverLockfilePathsFromProcess(): Promise<string[]> {
  const { stdout } = await execFileAsync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      "(Get-CimInstance Win32_Process -Filter \"name = 'LeagueClientUx.exe'\").ExecutablePath",
    ],
    {
      windowsHide: true,
    },
  );

  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((executablePath) => {
      const normalized = normalizeWindowsPath(executablePath);
      const parts = normalized.split('/');
      parts.pop();
      return `${parts.join('/')}/lockfile`;
    });
}

async function tryReadLockfile(path: string): Promise<Result<LeagueLockfileInfo>> {
  try {
    const contents = await readFile(path, 'utf8');
    return ok(parseLeagueLockfile(contents, path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return err(
        createAppError(
          'LEAGUE_LOCKFILE_NOT_FOUND',
          'League Client lockfile not found.',
          { path },
        ),
      );
    }

    if (error instanceof Error && error.message === 'Invalid League lockfile format.') {
      return err(
        createAppError(
          'LEAGUE_LOCKFILE_INVALID',
          'League Client lockfile is invalid.',
          { path },
        ),
      );
    }

    return err(
      createAppError(
        'LEAGUE_LOCKFILE_READ_FAILED',
        'Failed to read League Client lockfile.',
        {
          path,
          error,
        },
      ),
    );
  }
}

function normalizeWindowsPath(path: string): string {
  return path.replace(/\\/g, '/');
}
