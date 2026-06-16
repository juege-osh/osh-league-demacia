import type { AppError } from '../result/result';

export function createAppError(
  code: string,
  message: string,
  details?: unknown,
  retryable?: boolean,
): AppError {
  return {
    code,
    message,
    ...(details === undefined ? {} : { details }),
    ...(retryable === undefined ? {} : { retryable }),
  };
}
