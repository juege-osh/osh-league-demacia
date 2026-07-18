import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { request as httpsRequest } from 'node:https';
import { extname, join } from 'node:path';

import type {
  LeagueLockfileInfo,
  LeagueLockfileReader,
} from '@league-demacia/platform';

const defaultCacheVersion = 'current';
const assetPathPrefix = '/lol-game-data/assets/';
const defaultMaximumConcurrentRequests = 6;

export interface LeagueAssetCache {
  getAsset(assetPath: string): Promise<Buffer>;
  getAssetPath(assetPath: string): Promise<string>;
  getGameVersion(): Promise<string>;
}

export interface LeagueAssetCacheOptions {
  cacheRoot: string;
  lockfileReader: LeagueLockfileReader;
  maximumConcurrentRequests?: number;
  requestBinary?: (
    lockfile: LeagueLockfileInfo,
    path: string,
  ) => Promise<Buffer>;
}

export function createLeagueAssetCache(
  options: LeagueAssetCacheOptions,
): LeagueAssetCache {
  const requestBinary = options.requestBinary ?? requestLcuBinary;
  const inFlight = new Map<string, Promise<string>>();
  const requestQueue: Array<() => void> = [];
  const maximumConcurrentRequests = Math.max(
    1,
    options.maximumConcurrentRequests ?? defaultMaximumConcurrentRequests,
  );
  let activeRequestCount = 0;
  let cacheVersionPromise: Promise<string> | null = null;

  return {
    async getAsset(assetPath) {
      return readFile(await getAssetPath(assetPath));
    },
    async getAssetPath(assetPath) {
      return getAssetPath(assetPath);
    },
    async getGameVersion() {
      const lockfile = await options.lockfileReader.read();
      if (!lockfile.ok) {
        throw new Error(lockfile.error.message);
      }

      return getCacheVersion(lockfile.data);
    },
  };

  function getAssetPath(assetPath: string): Promise<string> {
    if (!isAllowedAssetPath(assetPath)) {
      return Promise.reject(
        new Error(`Unsupported League asset path: ${assetPath}`),
      );
    }

    const existing = inFlight.get(assetPath);
    if (existing) {
      return existing;
    }

    const operation = loadAsset(assetPath).finally(() => {
      inFlight.delete(assetPath);
    });
    inFlight.set(assetPath, operation);
    return operation;
  }

  async function loadAsset(assetPath: string): Promise<string> {
    const lockfile = await options.lockfileReader.read();
    if (!lockfile.ok) {
      throw new Error(lockfile.error.message);
    }

    const cacheVersion = await getCacheVersion(lockfile.data);
    const cachePath = getCachePath(options.cacheRoot, cacheVersion, assetPath);

    try {
      await readFile(cachePath);
      return cachePath;
    } catch {
      const asset = await requestBinaryWithLimit(lockfile.data, assetPath);
      await mkdir(join(options.cacheRoot, cacheVersion), { recursive: true });
      const temporaryPath = `${cachePath}.${process.pid}.tmp`;
      await writeFile(temporaryPath, asset);
      await rename(temporaryPath, cachePath);
      return cachePath;
    }
  }

  function getCacheVersion(lockfile: LeagueLockfileInfo): Promise<string> {
    if (!cacheVersionPromise) {
      cacheVersionPromise = requestBinaryWithLimit(
        lockfile,
        '/lol-patch/v1/game-version',
      )
        .then((payload) => normalizeCacheVersion(payload.toString('utf8')))
        .catch(() => defaultCacheVersion);
    }

    return cacheVersionPromise;
  }

  function requestBinaryWithLimit(
    lockfile: LeagueLockfileInfo,
    path: string,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      requestQueue.push(() => {
        activeRequestCount += 1;
        void Promise.resolve()
          .then(() => requestBinary(lockfile, path))
          .then(resolve, reject)
          .finally(() => {
            activeRequestCount -= 1;
            startPendingRequests();
          });
      });
      startPendingRequests();
    });
  }

  function startPendingRequests() {
    while (
      activeRequestCount < maximumConcurrentRequests &&
      requestQueue.length > 0
    ) {
      requestQueue.shift()?.();
    }
  }
}

export function getLeagueAssetProtocolPath(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'league-asset:' || parsed.hostname !== 'lcu') {
      return null;
    }

    const assetPath = decodeURIComponent(parsed.pathname);
    return isAllowedAssetPath(assetPath) ? assetPath : null;
  } catch {
    return null;
  }
}

export function getLeagueAssetContentType(assetPath: string): string {
  switch (extname(assetPath).toLowerCase()) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
    default:
      return 'image/png';
  }
}

function getCachePath(
  cacheRoot: string,
  version: string,
  assetPath: string,
): string {
  const extension = extname(assetPath).toLowerCase() || '.bin';
  const digest = createHash('sha256').update(assetPath).digest('hex');
  return join(cacheRoot, version, `${digest}${extension}`);
}

function isAllowedAssetPath(assetPath: string): boolean {
  return assetPath.startsWith(assetPathPrefix) && !assetPath.includes('..');
}

function normalizeCacheVersion(value: string): string {
  const parsed = JSON.parse(value) as unknown;
  const versionFields = ['version', 'gameVersion', 'productVersion'];
  const rawVersion =
    typeof parsed === 'string'
      ? parsed
      : typeof parsed === 'object' && parsed !== null
        ? (versionFields
            .map((field) => (parsed as Record<string, unknown>)[field])
            .find((candidate) => typeof candidate === 'string') ??
          defaultCacheVersion)
        : defaultCacheVersion;
  const normalized = rawVersion.replace(/[^0-9A-Za-z._-]/g, '');
  return normalized || defaultCacheVersion;
}

function requestLcuBinary(
  lockfile: LeagueLockfileInfo,
  path: string,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const request = httpsRequest(
      {
        hostname: '127.0.0.1',
        port: lockfile.port,
        path,
        method: 'GET',
        auth: `riot:${lockfile.password}`,
        rejectUnauthorized: false,
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => {
          if ((response.statusCode ?? 500) >= 400) {
            reject(
              new Error(`LCU asset request failed with ${response.statusCode}`),
            );
            return;
          }

          resolve(Buffer.concat(chunks));
        });
      },
    );

    request.on('error', reject);
    request.end();
  });
}
