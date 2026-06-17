import { app } from 'electron';

import { createMainWindow } from './bootstrap/create-window';
import { registerIpcHandlers } from './bootstrap/register-ipc';
import { createServiceContainer } from './bootstrap/service-container';

const container = createServiceContainer(app.getVersion());

app.whenReady().then(() => {
  registerIpcHandlers(container);
  const window = createMainWindow();

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile('index.html');
  }
});
