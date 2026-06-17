import { describe, expect, it } from 'vitest';

import {
  parseLeagueLockfile,
  type LeagueLockfileInfo,
} from '../src/windows/league-lockfile';

describe('parseLeagueLockfile', () => {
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
    } satisfies LeagueLockfileInfo);
  });

  it('throws on invalid lockfile format', () => {
    expect(() => parseLeagueLockfile('bad-data', 'C:/lockfile')).toThrow();
  });
});
