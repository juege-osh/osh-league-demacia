import { describe, expect, it, vi } from 'vitest';

import { createLeagueClientProcessListener } from './league-client-process-listener';

describe('createLeagueClientProcessListener', () => {
  it('emits started when LeagueClientUx appears for the first time', async () => {
    const listener = createLeagueClientProcessListener({
      pollIntervalMs: 10,
      getClientProcessIds: vi.fn(async () => [20476]),
      isGameProcessRunning: vi.fn(async () => false),
    });
    const handler = vi.fn();

    listener.onEvent(handler);
    await listener.pollOnce();

    expect(handler).toHaveBeenCalledWith({
      processId: 20476,
      receivedAt: expect.any(String),
      type: 'started',
    });
  });

  it('emits changed when the active LeagueClientUx pid changes', async () => {
    const listener = createLeagueClientProcessListener({
      pollIntervalMs: 10,
      getClientProcessIds: vi
        .fn()
        .mockResolvedValueOnce([100])
        .mockResolvedValueOnce([200]),
      isGameProcessRunning: vi.fn(async () => false),
    });
    const handler = vi.fn();

    listener.onEvent(handler);
    await listener.pollOnce();
    await listener.pollOnce();

    expect(handler).toHaveBeenLastCalledWith({
      previousProcessId: 100,
      processId: 200,
      receivedAt: expect.any(String),
      type: 'changed',
    });
  });

  it('emits ended only after the client disappears and the game is not running', async () => {
    const listener = createLeagueClientProcessListener({
      pollIntervalMs: 10,
      getClientProcessIds: vi
        .fn()
        .mockResolvedValueOnce([100])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]),
      isGameProcessRunning: vi
        .fn()
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false),
    });
    const handler = vi.fn();

    listener.onEvent(handler);
    await listener.pollOnce();
    await listener.pollOnce();
    await listener.pollOnce();

    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler).toHaveBeenLastCalledWith({
      previousProcessId: 100,
      receivedAt: expect.any(String),
      type: 'ended',
    });
  });
});
