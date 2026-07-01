import { BrowserWindow, Menu } from 'electron';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const appIconPath = process.env.NODE_ENV === 'development'
  ? resolve(currentDir, '../../resources/app-icon.ico')
  : join(process.resourcesPath, 'resources/app-icon.ico');

export function createMainWindow() {
  Menu.setApplicationMenu(null);

  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1180,
    minHeight: 720,
    title: 'League Demacia',
    icon: appIconPath,
    autoHideMenuBar: true,
    backgroundColor: '#0d1526',
    webPreferences: {
      preload: join(currentDir, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenu(null);

  return mainWindow;
}
