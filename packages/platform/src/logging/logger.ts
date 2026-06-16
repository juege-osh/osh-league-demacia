export interface Logger {
  info(message: string, details?: unknown): void;
  error(message: string, details?: unknown): void;
}

export function createConsoleLogger(): Logger {
  return {
    info(message, details) {
      console.info(message, details);
    },
    error(message, details) {
      console.error(message, details);
    },
  };
}
