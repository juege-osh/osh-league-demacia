import { createHash } from 'node:crypto';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { request as httpsRequest } from 'node:https';
import { join } from 'node:path';

import type { AramMayhemAugmentDto } from '@league-demacia/shared';

const defaultDownloadConcurrency = 8;

interface AramAugmentIconPackManifest {
  augmentIds: number[];
  version: string;
}

export interface AramAugmentIconPack {
  getIconFilePath(augmentId: number): Promise<string | null>;
  start(): void;
}

interface AramAugmentIconPackOptions {
  cacheRoot: string;
  downloadConcurrency?: number;
  getCatalog: () => Promise<AramMayhemAugmentDto[]>;
  onError?: (error: unknown) => void;
  request?: (url: URL) => Promise<Buffer>;
}

/**
 * Preloads the full ARAM: Mayhem icon set so the renderer can resolve local
 * files immediately after the first warm-up, matching champion avatar behavior.
 */
export function createAramAugmentIconPack(
  options: AramAugmentIconPackOptions,
): AramAugmentIconPack {
  const request = options.request ?? requestRemoteFile;
  const downloadConcurrency = Math.max(
    1,
    options.downloadConcurrency ?? defaultDownloadConcurrency,
  );
  let activeManifest: AramAugmentIconPackManifest | null = null;
  let activeManifestPromise: Promise<AramAugmentIconPackManifest | null> | null =
    null;
  let refreshPromise: Promise<void> | null = null;

  return {
    async getIconFilePath(augmentId) {
      let manifest = await getActiveManifest();
      if (!manifest && refreshPromise) {
        await refreshPromise.catch(() => undefined);
        manifest = await getActiveManifest();
      }

      if (!manifest || !manifest.augmentIds.includes(augmentId)) {
        return null;
      }

      return join(options.cacheRoot, manifest.version, `${augmentId}.png`);
    },
    start() {
      if (refreshPromise) {
        return;
      }

      const task = refresh().catch((error) => {
        options.onError?.(error);
      });
      refreshPromise = task;
      void task.finally(() => {
        if (refreshPromise === task) {
          refreshPromise = null;
        }
      });
    },
  };

  async function getActiveManifest(): Promise<AramAugmentIconPackManifest | null> {
    if (activeManifest) {
      return activeManifest;
    }

    if (!activeManifestPromise) {
      activeManifestPromise = readManifest(
        join(options.cacheRoot, 'current.json'),
      ).then((manifest) => {
        activeManifest = manifest;
        return manifest;
      });
    }

    return activeManifestPromise;
  }

  async function refresh() {
    const catalog = (await options.getCatalog()).filter(
      (augment) => augment.id > 0 && augment.iconUrl,
    );
    if (catalog.length === 0) {
      return;
    }

    await removeStaleTemporaryDirectories(options.cacheRoot);
    const version = createCatalogVersion(catalog);
    const currentManifest = await getActiveManifest();
    if (currentManifest?.version === version) {
      return;
    }

    const manifest: AramAugmentIconPackManifest = {
      augmentIds: catalog.map((augment) => augment.id),
      version,
    };
    const temporaryDirectory = join(
      options.cacheRoot,
      `.${version}-${process.pid}-${Date.now()}`,
    );
    const versionDirectory = join(options.cacheRoot, version);

    await rm(temporaryDirectory, { force: true, recursive: true });
    await mkdir(temporaryDirectory, { recursive: true });

    try {
      await runWithConcurrency(catalog, downloadConcurrency, async (augment) => {
        const image = await request(new URL(augment.iconUrl));
        await writeFile(
          join(temporaryDirectory, `${augment.id}.png`),
          image,
        );
      });
      await writeFile(
        join(temporaryDirectory, 'manifest.json'),
        JSON.stringify(manifest),
        'utf8',
      );
      await rm(versionDirectory, { force: true, recursive: true });
      await rename(temporaryDirectory, versionDirectory);
      await writeFile(
        join(options.cacheRoot, 'current.json'),
        JSON.stringify(manifest),
        'utf8',
      );
      activeManifest = manifest;
      activeManifestPromise = Promise.resolve(manifest);
    } catch (error) {
      await rm(temporaryDirectory, { force: true, recursive: true });
      throw error;
    }
  }
}

export function getLeagueAugmentProtocolAugmentId(url: string): number | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'league-augment:' || parsed.hostname !== 'local') {
      return null;
    }

    const matched = /^\/(\d+)\.png$/.exec(parsed.pathname);
    if (!matched) {
      return null;
    }

    const augmentId = Number(matched[1]);
    return Number.isSafeInteger(augmentId) && augmentId > 0 ? augmentId : null;
  } catch {
    return null;
  }
}

function createCatalogVersion(catalog: AramMayhemAugmentDto[]) {
  return createHash('sha1')
    .update(
      JSON.stringify(
        catalog
          .map((augment) => [augment.id, augment.iconUrl] as const)
          .sort((left, right) => left[0] - right[0]),
      ),
    )
    .digest('hex')
    .slice(0, 12);
}

async function readManifest(
  path: string,
): Promise<AramAugmentIconPackManifest | null> {
  try {
    const manifest = JSON.parse(
      await readFile(path, 'utf8'),
    ) as Partial<AramAugmentIconPackManifest>;
    if (
      typeof manifest.version !== 'string' ||
      manifest.version.length === 0 ||
      !Array.isArray(manifest.augmentIds) ||
      !manifest.augmentIds.every(
        (augmentId) => Number.isSafeInteger(augmentId) && augmentId > 0,
      )
    ) {
      return null;
    }

    return {
      augmentIds: manifest.augmentIds,
      version: manifest.version,
    };
  } catch {
    return null;
  }
}

async function removeStaleTemporaryDirectories(cacheRoot: string) {
  try {
    const entries = await readdir(cacheRoot, { withFileTypes: true });
    await Promise.all(
      entries
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('.'))
        .map((entry) =>
          rm(join(cacheRoot, entry.name), { force: true, recursive: true }),
        ),
    );
  } catch {
    // A missing cache directory is expected on first use.
  }
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) {
          return;
        }

        await worker(item);
      }
    }),
  );
}

function requestRemoteFile(url: URL, redirectCount = 0): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const request = httpsRequest(
      url,
      {
        headers: {
          'user-agent': 'League-Demacia',
        },
      },
      (response) => {
        const statusCode = response.statusCode ?? 500;
        if (
          statusCode >= 300 &&
          statusCode < 400 &&
          response.headers.location &&
          redirectCount < 5
        ) {
          response.resume();
          resolve(
            requestRemoteFile(new URL(response.headers.location, url), redirectCount + 1),
          );
          return;
        }

        if (statusCode < 200 || statusCode >= 300) {
          response.resume();
          reject(new Error(`Unexpected response ${statusCode} from ${url}.`));
          return;
        }

        const chunks: Buffer[] = [];
        response.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        response.on('end', () => {
          resolve(Buffer.concat(chunks));
        });
      },
    );

    request.on('error', reject);
    request.end();
  });
}
