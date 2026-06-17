export interface GameflowService {
  getPhase(): Promise<'unavailable'>;
}

export function createGameflowService(): GameflowService {
  return {
    async getPhase() {
      return 'unavailable';
    },
  };
}
