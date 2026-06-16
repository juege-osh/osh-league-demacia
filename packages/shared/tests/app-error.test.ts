import { describe, expect, it } from 'vitest';
import { createAppError } from '../src/errors/app-error';

describe('createAppError', () => {
  it('builds a stable error shape', () => {
    expect(createAppError('LEAGUE_UNSUPPORTED', 'Not ready')).toEqual({
      code: 'LEAGUE_UNSUPPORTED',
      message: 'Not ready',
    });
  });
});
