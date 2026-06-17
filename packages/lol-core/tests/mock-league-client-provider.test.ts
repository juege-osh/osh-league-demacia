import { describe, expect, it } from 'vitest';
import { createMockLeagueClientProvider } from '../src/providers/mock-league-client-provider';

describe('mock league client provider', () => {
  it('returns a mock client status', async () => {
    const provider = createMockLeagueClientProvider();
    await expect(provider.getClientStatus()).resolves.toEqual({
      state: 'mock',
      message: 'LCU integration not enabled yet',
    });
  });
});
