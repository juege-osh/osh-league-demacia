import { describe, expect, it } from 'vitest';

import { toCloneableIpcValue } from './register-ipc';

describe('toCloneableIpcValue', () => {
  it('removes values that cannot be cloned across Electron IPC', () => {
    const circular: Record<string, unknown> = {
      message: 'rune page apply failed',
    };
    circular.self = circular;

    const value = toCloneableIpcValue({
      ok: false,
      error: {
        code: 'LEAGUE_RUNE_PAGE_APPLY_FAILED',
        details: {
          error: new Error('LCU rejected rune page'),
          retry: () => undefined,
          circular,
        },
      },
    });

    expect(value).toEqual({
      ok: false,
      error: {
        code: 'LEAGUE_RUNE_PAGE_APPLY_FAILED',
        details: {
          error: {
            name: 'Error',
            message: 'LCU rejected rune page',
            stack: expect.any(String),
          },
          circular: {
            message: 'rune page apply failed',
            self: '[Circular]',
          },
        },
      },
    });
  });
});
