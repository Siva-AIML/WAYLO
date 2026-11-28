import type {
  BusRoute,
  BusStop,
  CachedVectorTile,
  LatLng,
  VectorTilePlace,
  VectorTileRoad,
} from '../types/transit.ts';

const DB_NAME = 'smart_stop_guardian_vector_tiles_v1';
const DB_VERSION = 1;
const STORE_TILES = 'vector_tiles';
const MAX_CACHED_TILES = 150;
const TILE_ZOOM = 14;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openVectorTileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TILES)) {
        const store = db.createObjectStore(STORE_TILES, { keyPath: 'key' });
        store.createIndex('by_cachedAt', 'cachedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open vector tile DB'));
  });
}

export function lonToTileX(lng: number, zoom = TILE_ZOOM): number {
  const n = Math.pow(2, zoom);
  const raw = Math.floor(((lng + 180) / 360) * n);
  return Math.max(0, Math.min(n - 1, raw));
}

export function latToTileY(lat: number, zoom = TILE_ZOOM): number {
  const clamped = Math.max(-85, Math.min(85, lat));
  const rad = (clamped * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const raw = Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n
  );
  return Math.max(0, Math.min(n - 1, raw));
}

export function tileToBounds(x: number, y: number, zoom = TILE_ZOOM) {
  const n = Math.pow(2, zoom);
  const west = (x / n) * 360 - 180;
  const east = ((x + 1) / n) * 360 - 180;
  const northRad = Math.PI - (2 * Math.PI * y) / n;
  const southRad = Math.PI - (2 * Math.PI * (y + 1)) / n;
  const north = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(northRad) - Math.exp(-northRad)));
  const south = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(southRad) - Math.exp(-southRad)));
  return { north, south, east, west };
}

export interface TileCoord {
  key: string;
  z: number;
  x: number;
  y: number;
}

export function getTilesForPoints(points: LatLng[], maxTiles = 16): TileCoord[] {
  if (points.length === 0) return [];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats) - 0.004;
  const maxLat = Math.max(...lats) + 0.004;
  const minLng = Math.min(...lngs) - 0.004;
  const maxLng = Math.max(...lngs) + 0.004;

  const minX = lonToTileX(minLng, TILE_ZOOM);
  const maxX = lonToTileX(maxLng, TILE_ZOOM);
  const minY = latToTileY(maxLat, TILE_ZOOM);
  const maxY = latToTileY(minLat, TILE_ZOOM);

  const coords: TileCoord[] = [];
  for (let x = minX; x <= maxX; x++) {
    for (let y = minY; y <= maxY; y++) {
      coords.push({
        key: `${TILE_ZOOM}/${x}/${y}`,
        z: TILE_ZOOM,
        x,
        y,
      });
      if (coords.length >= maxTiles) return coords;
    }
  }
  return coords;
}

export async function getCachedVectorTiles(keys: string[]): Promise<CachedVectorTile[]> {
  if (!isIndexedDbAvailable() || keys.length === 0) return [];
  let db: IDBDatabase | null = null;
  try {
    db = await openVectorTileDb();
    return await new Promise<CachedVectorTile[]>((resolve) => {
      const tx = db!.transaction(STORE_TILES, 'readonly');
      const store = tx.objectStore(STORE_TILES);
      const found: CachedVectorTile[] = [];
      let pending = keys.length;

      for (const key of keys) {
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result) {
            found.push(req.result as CachedVectorTile);
          }
          pending -= 1;
          if (pending === 0) resolve(found);
        };
        req.onerror = () => {
          pending -= 1;
          if (pending === 0) resolve(found);
        };
      }
    });
  } catch {
    return [];
  } finally {
    db?.close();
  }
}

export async function putVectorTiles(tiles: CachedVectorTile[]): Promise<void> {
  if (!isIndexedDbAvailable() || tiles.length === 0) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openVectorTileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_TILES, 'readwrite');
      const store = tx.objectStore(STORE_TILES);
      for (const tile of tiles) {
        store.put(tile);
      }

      const countReq = store.getAllKeys();
      countReq.onsuccess = () => {
        const allKeys = Array.isArray(countReq.result) ? countReq.result : [];
        if (allKeys.length > MAX_CACHED_TILES) {
          const allReq = store.getAll();
          allReq.onsuccess = () => {
            const all = (allReq.result as CachedVectorTile[]).sort(
              (a, b) => new Date(b.cachedAt).getTime() - new Date(a.cachedAt).getTime()
            );
            for (const stale of all.slice(MAX_CACHED_TILES)) {
              store.delete(stale.key);
            }
          };
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store vector tiles'));
    });
  } catch {
    // ignore storage quota errors
  } finally {
    db?.close();
  }
}

function buildFallbackCorridorTile(
  coord: TileCoord,
  route: BusRoute | null,
  stops: BusStop[]
): CachedVectorTile {
  const bounds = tileToBounds(coord.x, coord.y, coord.z);
  const roads: VectorTileRoad[] = [];
  const places: VectorTilePlace[] = [];

  if (route && route.polyline.length >= 2) {
    roads.push({
      id: `corridor-${route.id}-${coord.key}`,
      name: `Bus ${route.routeNumber}`,
      kind: 'corridor',
      points: route.polyline,
    });
  }

  for (const s of stops) {
    if (
      s.lat >= bounds.south - 0.008 &&
      s.lat <= bounds.north + 0.008 &&
      s.lng >= bounds.west - 0.008 &&
      s.lng <= bounds.east + 0.008
    ) {
      places.push({
        id: `stop-${s.id}`,
        name: s.nameEn,
        lat: s.lat,
        lng: s.lng,
        kind: 'stop',
      });
    }
  }

  return {
    key: coord.key,
    z: coord.z,
    x: coord.x,
    y: coord.y,
    bounds,
    roads,
    places,
    source: 'corridor_vector',
    cachedAt: new Date().toISOString(),
  };
}

export async function cacheVectorTilesForCorridor(options: {
  points: LatLng[];
  route: BusRoute | null;
  stops: BusStop[];
  isOnline: boolean;
  forceRefresh?: boolean;
}): Promise<{ tiles: CachedVectorTile[]; newlyCached: number }> {
  const coords = getTilesForPoints(options.points, 12);
  if (coords.length === 0) return { tiles: [], newlyCached: 0 };

  const existing = await getCachedVectorTiles(coords.map((c) => c.key));
  const existingMap = new Map(existing.map((t) => [t.key, t]));

  const maxAgeMs = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const missingCoords = coords.filter((c) => {
    if (options.forceRefresh) return true;
    const hit = existingMap.get(c.key);
    if (!hit) return true;
    return now - new Date(hit.cachedAt).getTime() > maxAgeMs;
  });

  if (missingCoords.length === 0) {
    return { tiles: existing, newlyCached: 0 };
  }

  const fetchedTiles: CachedVectorTile[] = [];
  if (options.isOnline) {
    await Promise.all(
      missingCoords.map(async (coord) => {
        try {
          const res = await fetch(
            `/api/vector-tile?z=${coord.z}&x=${coord.x}&y=${coord.y}`,
            { cache: 'no-store' }
          );
          if (res.ok) {
            const data = await res.json();
            if (data?.tile) {
              fetchedTiles.push(data.tile as CachedVectorTile);
              return;
            }
          }
        } catch {
          // fallback below
        }
        fetchedTiles.push(buildFallbackCorridorTile(coord, options.route, options.stops));
      })
    );
  }

  if (fetchedTiles.length > 0) {
    await putVectorTiles(fetchedTiles);
    for (const t of fetchedTiles) {
      existingMap.set(t.key, t);
    }
  }

  return {
    tiles: Array.from(existingMap.values()),
    newlyCached: fetchedTiles.length,
  };
}
