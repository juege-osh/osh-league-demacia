import { readFile } from 'node:fs/promises';

import {
  createAppError,
  err,
  ok,
  type Result,
} from '../../../shared/src/index';

export interface LeagueLockfileInfo {
  path: string;
  processName: string;
  port: number;
  password: string;
  protocol: 'https';
}

export interface LeagueLockfileReader {
  read(): Promise<Result<LeagueLockfileInfo>>;
}

const defaultLockfilePath = 'C:/Riot Games/League of Legends/lockfile';

export function parseLeagueLockfile(
  contents: string,
  path: string,
): LeagueLockfileInfo {
  const [processName, _pid, port, password, protocol] = contents.trim().split(':');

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
  };
}

export function createWindowsLeagueLockfileReader(
  path: string = defaultLockfilePath,
): LeagueLockfileReader {
  return {
    async read() {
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
            error,
          ),
        );
      }
    },
  };
}
