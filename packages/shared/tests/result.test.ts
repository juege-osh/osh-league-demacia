import { describe, expect, it } from 'vitest';
import { err, ok } from '../src/result/result';

describe('result helpers', () => {
  it('creates ok results', () => {
    expect(ok({ ready: true })).toEqual({
      ok: true,
      data: { ready: true },
    });
  });

  it('creates error results', () => {
    expect(err({ code: 'TEST', message: 'boom' })).toEqual({
      ok: false,
      error: { code: 'TEST', message: 'boom' },
    });
  });
});
