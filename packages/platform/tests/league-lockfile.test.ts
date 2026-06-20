import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('node:fs/promises', () => ({
  readdir: vi.fn(),
  readFile: vi.fn(),
  stat: vi.fn(),
}));

vi.mock('node:child_process', () => ({
  execFile: vi.fn(),
}));

import { execFile } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';

import {
  createWindowsLeagueLockfileReader,
  parseLeagueLockfile,
  type LeagueLockfileInfo,
} from '../src/windows/league-lockfile';

const readFileMock = vi.mocked(readFile);
const readdirMock = vi.mocked(readdir);
const statMock = vi.mocked(stat);
const execFileMock = vi.mocked(execFile);

describe('parseLeagueLockfile', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('parses a valid lockfile string', () => {
    expect(
      parseLeagueLockfile(
        'LeagueClientUx:12345:52341:secret-password:https',
        'C:/Riot Games/League of Legends/lockfile',
      ),
    ).toEqual({
      processName: 'LeagueClientUx',
      path: 'C:/Riot Games/League of Legends/lockfile',
      port: 52341,
      password: 'secret-password',
      protocol: 'https',
      source: 'lockfile',
    } satisfies LeagueLockfileInfo);
  });

  it('throws on invalid lockfile format', () => {
    expect(() => parseLeagueLockfile('bad-data', 'C:/lockfile')).toThrow();
  });

  it('falls back to LeagueClientUx process path when default lockfile path does not exist', async () => {
    execFileMock.mockImplementation((_file, args, _options, callback) => {
      const lastArg = Array.isArray(args) ? args[args.length - 1] : '';
      if (String(lastArg).includes('ConvertTo-Json')) {
        callback?.(null, {
          stdout: '',
          stderr: '',
        });
        return {} as never;
      }

      callback?.(null, {
        stdout: 'D:\\Games\\League of Legends\\LeagueClientUx.exe\r\n',
        stderr: '',
      });
      return {} as never;
    });

    readFileMock.mockImplementation(async (path) => {
      if (path === 'C:/ProgramData/Riot Games/RiotClientInstalls.json') {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }

      if (path === 'C:/Riot Games/League of Legends/lockfile') {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }

      expect(path).toBe('D:/Games/League of Legends/lockfile');
      return 'LeagueClientUx:12345:52341:secret-password:https';
    });

    const reader = createWindowsLeagueLockfileReader();
    const result = await reader.read();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.path).toBe('D:/Games/League of Legends/lockfile');
      expect(result.data.port).toBe(52341);
    }
  });

  it('reads active LeagueClientUx command line credentials first', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback?.(null, {
        stdout: JSON.stringify({
          ProcessId: 25820,
          ExecutablePath:
            'E:\\WeGameApps\\League of Legends\\LeagueClient\\LeagueClientUx.exe',
          CommandLine:
            '"E:\\WeGameApps\\League of Legends\\LeagueClient\\LeagueClientUx.exe" --app-port=9771 --remoting-auth-token=secret-token',
        }),
        stderr: '',
      });
      return {} as never;
    });

    const reader = createWindowsLeagueLockfileReader();
    const result = await reader.read();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({
        path: 'E:/WeGameApps/League of Legends/LeagueClient/LeagueClientUx.exe',
        processName: 'LeagueClientUx',
        processId: 25820,
        port: 9771,
        password: 'secret-token',
        protocol: 'https',
        source: 'process-command-line',
      } satisfies LeagueLockfileInfo);
    }
    expect(readFileMock).not.toHaveBeenCalled();
  });

  it('reads LeagueClient lockfile path from RiotClientInstalls.json first', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback?.(null, {
        stdout: '',
        stderr: '',
      });
      return {} as never;
    });

    readFileMock.mockImplementation(async (path) => {
      if (path === 'C:/ProgramData/Riot Games/RiotClientInstalls.json') {
        return JSON.stringify({
          associated_client: {
            'E:/WeGameApps/League/LeagueClient/':
              'E:/WeGameApps/League/riot client/riotclientservices.exe',
          },
        });
      }

      if (path === 'C:/Riot Games/League of Legends/lockfile') {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }

      expect(path).toBe('E:/WeGameApps/League/LeagueClient/lockfile');
      return 'LeagueClientUx:12345:52341:secret-password:https';
    });

    const reader = createWindowsLeagueLockfileReader();
    const result = await reader.read();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.path).toBe('E:/WeGameApps/League/LeagueClient/lockfile');
    }
  });

  it('continues to Riot Client Data lockfile when LeagueClient lockfile is invalid', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback?.(null, {
        stdout: '',
        stderr: '',
      });
      return {} as never;
    });

    readFileMock.mockImplementation(async (path) => {
      if (path === 'C:/ProgramData/Riot Games/RiotClientInstalls.json') {
        return JSON.stringify({
          associated_client: {
            'E:/WeGameApps/League/LeagueClient/':
              'E:/WeGameApps/League/riot client/riotclientservices.exe',
          },
        });
      }

      if (path === 'C:/Riot Games/League of Legends/lockfile') {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }

      if (path === 'E:/WeGameApps/League/LeagueClient/lockfile') {
        throw new Error('Invalid League lockfile format.');
      }

      expect(path).toBe('E:/WeGameApps/League/Riot Client Data/User Data/Config/lockfile');
      return 'LeagueClientUx:12345:52341:secret-password:https';
    });

    const reader = createWindowsLeagueLockfileReader();
    const result = await reader.read();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.path).toBe(
        'E:/WeGameApps/League/Riot Client Data/User Data/Config/lockfile',
      );
    }
  });

  it('falls back to latest LeagueClientUx log credentials for Tencent client', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback?.(null, {
        stdout: '',
        stderr: '',
      });
      return {} as never;
    });

    readdirMock.mockResolvedValue([
      '2026-06-18T19-39-02_24348_LeagueClientUx.log',
    ] as never);
    statMock.mockResolvedValue({ mtimeMs: 100 } as never);

    readFileMock.mockImplementation(async (path) => {
      if (path === 'C:/ProgramData/Riot Games/RiotClientInstalls.json') {
        return JSON.stringify({
          associated_client: {
            'E:/WeGameApps/League/LeagueClient/':
              'E:/WeGameApps/League/riot client/riotclientservices.exe',
          },
        });
      }

      if (
        path === 'C:/Riot Games/League of Legends/lockfile' ||
        path === 'E:/WeGameApps/League/LeagueClient/lockfile' ||
        path === 'E:/WeGameApps/League/Riot Client Data/User Data/Config/lockfile'
      ) {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }

      expect(path).toBe(
        'E:/WeGameApps/League/LeagueClient/2026-06-18T19-39-02_24348_LeagueClientUx.log',
      );
      return 'Command line arguments: --remoting-auth-token=secret-token --app-port=9771 --app-pid=24348';
    });

    const reader = createWindowsLeagueLockfileReader();
    const result = await reader.read();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        processName: 'LeagueClientUx',
        processId: 24348,
        port: 9771,
        password: 'secret-token',
        source: 'league-client-ux-log',
      });
    }
  });
});
