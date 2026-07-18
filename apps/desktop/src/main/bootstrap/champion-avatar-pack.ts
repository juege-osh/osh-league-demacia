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

const dataDragonBaseUrl = 'https://ddragon.leagueoflegends.com';
const defaultDownloadConcurrency = 8;

interface ChampionAvatarPackManifest {
  championIds: number[];
  version: string;
}

interface DataDragonChampionEntry {
  id?: string;
  key?: string;
}

interface DataDragonChampionCatalog {
  data?: Record<string, DataDragonChampionEntry>;
}

export interface ChampionAvatarPack {
  getAvatarFilePath(championId: number): Promise<string | null>;
  start(): void;
}

interface ChampionAvatarPackOptions {
  cacheRoot: string;
  downloadConcurrency?: number;
  getClientVersion?: () => Promise<string>;
  onError?: (error: unknown) => void;
  request?: (url: URL) => Promise<Buffer>;
}

/**
 * Downloads a complete versioned avatar pack before making it active. UI image
 * requests therefore resolve only to local files and never to individual LCU
 * asset requests.
 */
export function createChampionAvatarPack(
  options: ChampionAvatarPackOptions,
): ChampionAvatarPack {
  const request = options.request ?? requestRemoteFile;
  const downloadConcurrency = Math.max(
    1,
    options.downloadConcurrency ?? defaultDownloadConcurrency,
  );
  let activeManifest: ChampionAvatarPackManifest | null = null;
  let activeManifestPromise: Promise<ChampionAvatarPackManifest | null> | null =
    null;
  let refreshPromise: Promise<void> | null = null;

  return {
    async getAvatarFilePath(championId) {
      let manifest = await getActiveManifest();
      if (!manifest && refreshPromise) {
        await refreshPromise.catch(() => undefined);
        manifest = await getActiveManifest();
      }

      if (!manifest || !manifest.championIds.includes(championId)) {
        return null;
      }

      return join(options.cacheRoot, manifest.version, `${championId}.png`);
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

  async function getActiveManifest(): Promise<ChampionAvatarPackManifest | null> {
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
    const clientVersion = await options
      .getClientVersion?.()
      .catch(() => undefined);
    const version = await getLatestDataDragonVersion(request, clientVersion);
    await removeStaleTemporaryDirectories(options.cacheRoot);
    const currentManifest = await getActiveManifest();
    if (currentManifest?.version === version) {
      return;
    }

    const champions = await getChampionEntries(version, request);
    const manifest: ChampionAvatarPackManifest = {
      championIds: champions.map((champion) => champion.championId),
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
      await runWithConcurrency(
        champions,
        downloadConcurrency,
        async (champion) => {
          const assetUrl = new URL(
            `/cdn/${version}/img/champion/${encodeURIComponent(champion.alias)}.png`,
            dataDragonBaseUrl,
          );
          const image = await request(assetUrl);
          await writeFile(
            join(temporaryDirectory, `${champion.championId}.png`),
            image,
          );
        },
      );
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

export function getLeagueAvatarProtocolChampionId(url: string): number | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'league-avatar:' || parsed.hostname !== 'local') {
      return null;
    }

    const matched = /^\/(\d+)\.png$/.exec(parsed.pathname);
    if (!matched) {
      return null;
    }

    const championId = Number(matched[1]);
    return Number.isSafeInteger(championId) && championId > 0
      ? championId
      : null;
  } catch {
    return null;
  }
}

async function getLatestDataDragonVersion(
  request: (url: URL) => Promise<Buffer>,
  clientVersion?: string,
): Promise<string> {
  const payload = await request(
    new URL('/api/versions.json', dataDragonBaseUrl),
  );
  const versions = JSON.parse(payload.toString('utf8')) as unknown;
  const versionFamily = /^(\d+\.\d+)/.exec(clientVersion ?? '')?.[1];
  const version = Array.isArray(versions)
    ? ((versionFamily
        ? versions.find(
            (candidate) =>
              typeof candidate === 'string' &&
              candidate.startsWith(`${versionFamily}.`),
          )
        : undefined) ?? versions[0])
    : undefined;

  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error('Data Dragon returned an invalid game version.');
  }

  return version;
}

async function getChampionEntries(
  version: string,
  request: (url: URL) => Promise<Buffer>,
): Promise<Array<{ alias: string; championId: number }>> {
  const catalogUrl = new URL(
    `/cdn/${version}/data/zh_CN/champion.json`,
    dataDragonBaseUrl,
  );
  const payload = JSON.parse(
    (await request(catalogUrl)).toString('utf8'),
  ) as DataDragonChampionCatalog;
  const entries = Object.values(payload.data ?? [])
    .map((champion) => ({
      alias: champion.id ?? '',
      championId: Number(champion.key),
    }))
    .filter(
      (champion) =>
        champion.alias.length > 0 &&
        Number.isSafeInteger(champion.championId) &&
        champion.championId > 0,
    );

  if (entries.length === 0) {
    throw new Error('Data Dragon champion catalog is empty.');
  }

  return entries;
}

async function readManifest(
  path: string,
): Promise<ChampionAvatarPackManifest | null> {
  try {
    const manifest = JSON.parse(
      await readFile(path, 'utf8'),
    ) as Partial<ChampionAvatarPackManifest>;
    if (
      typeof manifest.version !== 'string' ||
      !/^\d+\.\d+\.\d+$/.test(manifest.version) ||
      !Array.isArray(manifest.championIds) ||
      !manifest.championIds.every(
        (championId) => Number.isSafeInteger(championId) && championId > 0,
      )
    ) {
      return null;
    }

    return {
      championIds: manifest.championIds,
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
          redirectCount < 3
        ) {
          response.resume();
          void requestRemoteFile(
            new URL(response.headers.location, url),
            redirectCount + 1,
          ).then(resolve, reject);
          return;
        }

        if (statusCode >= 400) {
          response.resume();
          reject(new Error(`Data Dragon request failed with ${statusCode}.`));
          return;
        }

        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => resolve(Buffer.concat(chunks)));
      },
    );

    request.on('error', reject);
    request.setTimeout(15_000, () => {
      request.destroy(new Error('Data Dragon request timed out.'));
    });
    request.end();
  });
}
