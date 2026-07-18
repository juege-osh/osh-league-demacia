import { app, BrowserWindow, net, protocol } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createMainWindow } from './bootstrap/create-window';
import {
  createAramAugmentIconPack,
  getLeagueAugmentProtocolAugmentId,
  type AramAugmentIconPack,
} from './bootstrap/aram-augment-icon-pack';
import {
  createChampionAvatarPack,
  getLeagueAvatarProtocolChampionId,
  type ChampionAvatarPack,
} from './bootstrap/champion-avatar-pack';
import {
  createLeagueAssetCache,
  getLeagueAssetProtocolPath,
} from './bootstrap/league-asset-cache';
import { registerIpcHandlers } from './bootstrap/register-ipc';
import { createServiceContainer } from './bootstrap/service-container';

const currentDir = dirname(fileURLToPath(import.meta.url));
const container = createServiceContainer(app.getVersion());
let aramAugmentIconPack: AramAugmentIconPack | undefined;
let championAvatarPack: ChampionAvatarPack | undefined;
let championAvatarPackSubscription: { unsubscribe: () => void } | undefined;

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'league-asset',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
    },
  },
  {
    scheme: 'league-avatar',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
    },
  },
  {
    scheme: 'league-augment',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
    },
  },
]);

function openMainWindow() {
  const window = createMainWindow();

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile(join(currentDir, '../../out/renderer/index.html'));
  }
}

app.whenReady().then(() => {
  const assetCache = createLeagueAssetCache({
    cacheRoot: join(app.getPath('userData'), 'league-assets'),
    lockfileReader: container.lockfileReader,
  });
  championAvatarPack = createChampionAvatarPack({
    cacheRoot: join(app.getPath('userData'), 'champion-avatars'),
    getClientVersion: () => assetCache.getGameVersion(),
    onError: (error) => {
      container.logger.error(
        'Failed to update the champion avatar pack.',
        error,
      );
    },
  });
  aramAugmentIconPack = createAramAugmentIconPack({
    cacheRoot: join(app.getPath('userData'), 'aram-augment-icons'),
    getCatalog: async () => {
      const result = await container.leagueClientProvider.getAramMayhemAugmentCatalog();
      return result.ok ? result.data : [];
    },
    onError: (error) => {
      container.logger.error(
        'Failed to update the ARAM: Mayhem augment icon pack.',
        error,
      );
    },
  });
  aramAugmentIconPack.start();
  championAvatarPackSubscription =
    container.leagueClientProcessListener.onEvent((event) => {
      if (event.type === 'started' || event.type === 'changed') {
        championAvatarPack?.start();
      }
    });
  protocol.handle('league-avatar', async (request) => {
    const championId = getLeagueAvatarProtocolChampionId(request.url);
    if (championId) {
      championAvatarPack?.start();
    }
    const avatarPath = championId
      ? await championAvatarPack?.getAvatarFilePath(championId)
      : null;
    if (avatarPath) {
      return net.fetch(pathToFileURL(avatarPath).toString());
    }

    if (championId) {
      try {
        const fallbackPath = await assetCache.getAssetPath(
          `/lol-game-data/assets/v1/champion-icons/${championId}.png`,
        );
        return net.fetch(pathToFileURL(fallbackPath).toString());
      } catch (error) {
        container.logger.error(
          'Failed to load fallback champion avatar from League asset cache.',
          error,
        );
      }
    }

    return new Response(null, { status: 404 });
  });
  protocol.handle('league-augment', async (request) => {
    const augmentId = getLeagueAugmentProtocolAugmentId(request.url);
    if (augmentId) {
      aramAugmentIconPack?.start();
    }
    const iconPath = augmentId
      ? await aramAugmentIconPack?.getIconFilePath(augmentId)
      : null;
    return iconPath
      ? net.fetch(pathToFileURL(iconPath).toString())
      : new Response(null, { status: 404 });
  });
  protocol.handle('league-asset', async (request) => {
    const assetPath = getLeagueAssetProtocolPath(request.url);
    if (!assetPath) {
      return new Response(null, { status: 404 });
    }

    try {
      const cachePath = await assetCache.getAssetPath(assetPath);
      return net.fetch(pathToFileURL(cachePath).toString());
    } catch (error) {
      container.logger.error('Failed to load League asset from cache.', error);
      return new Response(null, { status: 404 });
    }
  });
  registerIpcHandlers(container);
  container.autoAcceptLoop.start();
  container.leagueClientProcessListener.start();
  openMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  championAvatarPackSubscription?.unsubscribe();
  container.autoAcceptLoop.stop();
  container.leagueClientProcessListener.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
