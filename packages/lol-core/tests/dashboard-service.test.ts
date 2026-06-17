import { describe, expect, it } from 'vitest';
import { createDashboardService } from '../src/services/dashboard-service';
import { createMockLeagueClientProvider } from '../src/providers/mock-league-client-provider';

describe('dashboard service', () => {
  it('builds a dashboard snapshot', async () => {
    const service = createDashboardService(createMockLeagueClientProvider());
    const snapshot = await service.getSnapshot();

    expect(snapshot.clientStatus.state).toBe('mock');
    expect(Number.isNaN(Date.parse(snapshot.lastUpdatedAt))).toBe(false);
  });
});
