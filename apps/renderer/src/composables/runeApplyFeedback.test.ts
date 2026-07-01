import { describe, expect, it } from 'vitest';
import type { AppError } from '@league-demacia/shared';

import { formatRuneApplyError } from './runeApplyFeedback';

describe('formatRuneApplyError', () => {
  it('explains Electron IPC clone failures in Chinese', () => {
    expect(
      formatRuneApplyError({
        code: 'LEAGUE_RUNE_PAGE_APPLY_FAILED',
        message: 'Failed to apply rune page.',
        details: 'An object could not be cloned.',
      }),
    ).toBe('应用请求或失败结果无法在窗口进程之间传输。请完全关闭并重新启动本应用后再试一次。');
  });

  it('keeps LCU status and body details visible', () => {
    const error: AppError = {
      code: 'LEAGUE_RUNE_PAGE_APPLY_FAILED',
      message: 'Failed to apply rune page.',
      details: {
        details: {
          status: 400,
          statusText: 'Bad Request',
          body: '{"message":"page is not editable"}',
        },
      },
    };

    expect(formatRuneApplyError(error)).toBe(
      '客户端拒绝写入符文页（LCU 400 Bad Request：page is not editable）。 请确认英雄联盟客户端在线，并且当前符文页可以编辑。',
    );
  });
});
