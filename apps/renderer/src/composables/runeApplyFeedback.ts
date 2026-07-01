import type { AppError } from '@league-demacia/shared';

const genericRuneApplyMessages = [
  'Failed to apply rune page.',
  'Failed to apply rune page to League Client.',
];

export function formatRuneApplyError(error: AppError) {
  const detail = extractRuneApplyErrorDetail(error.details) ?? normalizeRuneApplyErrorText(error.message);
  if (!detail || genericRuneApplyMessages.includes(detail)) {
    return '未能写入客户端符文页，请确认英雄联盟客户端在线，并且当前符文页可以编辑。';
  }

  if (detail === 'An object could not be cloned.') {
    return '应用请求或失败结果无法在窗口进程之间传输。请完全关闭并重新启动本应用后再试一次。';
  }

  return `${translateRuneApplyErrorDetail(detail)} 请确认英雄联盟客户端在线，并且当前符文页可以编辑。`;
}

function extractRuneApplyErrorDetail(value: unknown, seen = new Set<unknown>()): string | null {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return extractRuneApplyErrorBodyText(value);
  }

  if (typeof value !== 'object') {
    return null;
  }

  if (seen.has(value)) {
    return null;
  }
  seen.add(value);

  const payload = value as Record<string, unknown>;
  const status = typeof payload.status === 'number' ? payload.status : null;
  const statusText = typeof payload.statusText === 'string' ? payload.statusText.trim() : '';
  const bodyText = extractRuneApplyErrorBodyText(payload.body);

  if (status) {
    const label = statusText ? `LCU ${status} ${statusText}` : `LCU ${status}`;
    return bodyText ? `${label}：${bodyText}` : label;
  }

  const nestedDetail =
    extractRuneApplyErrorDetail(payload.details, seen) ??
    extractRuneApplyErrorDetail(payload.cause, seen) ??
    extractRuneApplyErrorDetail(payload.error, seen);
  if (nestedDetail) {
    return nestedDetail;
  }

  return normalizeRuneApplyErrorText(payload.message);
}

function extractRuneApplyErrorBodyText(value: unknown): string | null {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    const text = normalizeRuneApplyErrorText(value);
    if (!text) {
      return null;
    }

    try {
      return extractRuneApplyErrorBodyText(JSON.parse(text)) ?? text;
    } catch {
      return text;
    }
  }

  if (typeof value !== 'object') {
    return normalizeRuneApplyErrorText(String(value));
  }

  const payload = value as Record<string, unknown>;
  for (const key of ['message', 'reason', 'error', 'errorCode', 'messageKey']) {
    const text = normalizeRuneApplyErrorText(payload[key]);
    if (text) {
      return text;
    }
  }

  return normalizeRuneApplyErrorText(JSON.stringify(value));
}

function normalizeRuneApplyErrorText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) {
    return null;
  }

  return text.length > 180 ? `${text.slice(0, 180)}...` : text;
}

function translateRuneApplyErrorDetail(text: string) {
  if (text.startsWith('LCU ')) {
    return `客户端拒绝写入符文页（${text}）。`;
  }

  if (text.includes('timed out')) {
    return '连接英雄联盟客户端超时。';
  }

  if (text.includes('Failed to reach League Client API')) {
    return '无法连接英雄联盟客户端。';
  }

  return `客户端返回：${text}。`;
}
