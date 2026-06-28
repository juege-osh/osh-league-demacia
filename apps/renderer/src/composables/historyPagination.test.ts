import { describe, expect, it } from 'vitest';

import {
  createInitialHistoryPageRequest,
  createNextHistoryPageRequest,
  historyBackgroundLoadSize,
  historyInitialLoadSize,
  historyPageSize,
} from './historyPagination';

describe('history pagination requests', () => {
  it('keeps visible pages at 10 matches', () => {
    expect(historyPageSize).toBe(10);
  });

  it('loads the first two visible pages in the initial request', () => {
    expect(historyInitialLoadSize).toBe(20);
    expect(createInitialHistoryPageRequest()).toEqual({
      count: 20,
      startIndex: 0,
    });
  });

  it('loads background pages in 10 match windows after the initial request', () => {
    expect(historyBackgroundLoadSize).toBe(10);
    expect(createNextHistoryPageRequest(20)).toEqual({
      count: 10,
      startIndex: 20,
    });
  });
});
