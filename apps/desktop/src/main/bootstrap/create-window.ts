import { BrowserWindow } from 'electron';
import { join } from 'node:path';

export function createMainWindow() {
  return new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1180,
    minHeight: 720,
    title: 'League Demacia',
    backgroundColor: '#0d1526',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
}
