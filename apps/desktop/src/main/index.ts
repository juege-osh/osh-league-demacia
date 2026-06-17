import { app, BrowserWindow } from 'electron';

import { createMainWindow } from './bootstrap/create-window';
import { registerIpcHandlers } from './bootstrap/register-ipc';
import { createServiceContainer } from './bootstrap/service-container';

const container = createServiceContainer(app.getVersion());

function openMainWindow() {
  const window = createMainWindow();

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile('index.html');
  }
}

app.whenReady().then(() => {
  registerIpcHandlers(container);
  container.autoAcceptLoop.start();
  openMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  container.autoAcceptLoop.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
