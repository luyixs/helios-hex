import type { HexTile, PlanetState } from './types';

export interface AxialCoord {
  q: number;
  r: number;
}

export const SQRT3 = Math.sqrt(3);

export const HEX_DIRS: readonly AxialCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseHexKey(key: string): AxialCoord {
  const idx = key.indexOf(',');
  return {
    q: Number(key.slice(0, idx)),
    r: Number(key.slice(idx + 1)),
  };
}

export function hexDistance(a: AxialCoord, b: AxialCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}

export function hexDistanceKeys(aKey: string, bKey: string): number {
  return hexDistance(parseHexKey(aKey), parseHexKey(bKey));
}

export function neighborKeys(key: string): string[] {
  const { q, r } = parseHexKey(key);
  return HEX_DIRS.map((d) => hexKey(q + d.q, r + d.r));
}

export function hexesInRadius(center: AxialCoord, radius: number): AxialCoord[] {
  const results: AxialCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      results.push({ q: center.q + q, r: center.r + r });
    }
  }
  return results;
}

export function hexSpiral(radius: number): AxialCoord[] {
  return hexesInRadius({ q: 0, r: 0 }, radius).sort((a, b) => {
    const da = hexDistance(a, { q: 0, r: 0 });
    const db = hexDistance(b, { q: 0, r: 0 });
    if (da !== db) return da - db;
    return a.q !== b.q ? a.q - b.q : a.r - b.r;
  });
}

// Pointy-top hex axial <-> pixel conversion
export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  const x = size * (SQRT3 * q + (SQRT3 / 2) * r);
  const y = size * (1.5 * r);
  return { x, y };
}

export function axialKeyToPixel(key: string, size: number): { x: number; y: number } {
  const { q, r } = parseHexKey(key);
  return axialToPixel(q, r, size);
}

export function pixelToAxial(x: number, y: number, size: number): AxialCoord {
  const fq = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
  const fr = ((2 / 3) * y) / size;
  return axialRound(fq, fr);
}

export function axialRound(fq: number, fr: number): AxialCoord {
  const fs = -fq - fr;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(fs);

  const qDiff = Math.abs(q - fq);
  const rDiff = Math.abs(r - fr);
  const sDiff = Math.abs(s - fs);

  if (qDiff > rDiff && qDiff > sDiff) {
    q = -r - s;
  } else if (rDiff > sDiff) {
    r = -q - s;
  }
  return { q, r };
}

export function hexCorners(cx: number, cy: number, size: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push({
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle),
    });
  }
  return pts;
}

export function countRailsOnHex(planet: PlanetState, key: string): number {
  let count = 0;
  for (const rail of planet.rails) {
    // Intermediate hexes only (endpoints are buildings)
    for (let i = 1; i < rail.path.length - 1; i++) {
      if (rail.path[i] === key) {
        count++;
        break;
      }
    }
  }
  return count;
}

export function isHexBuildableForRail(
  planet: PlanetState,
  tile: HexTile,
  ignoreRailId?: string
): boolean {
  if (tile.terrain === 'rift' || tile.terrain === 'water') {
    return false;
  }
  if (tile.buildingId) {
    const b = planet.buildings[tile.buildingId];
    if (!b || b.type !== 'junction') return false;
    let count = 0;
    for (const rail of planet.rails) {
      if (rail.id === ignoreRailId) continue;
      for (let i = 1; i < rail.path.length - 1; i++) {
        if (rail.path[i] === tile.key) {
          count++;
          break;
        }
      }
    }
    return count < 3;
  }
  // Empty buildable hex cannot cross an existing rail
  for (const rail of planet.rails) {
    if (rail.id === ignoreRailId) continue;
    for (let i = 1; i < rail.path.length - 1; i++) {
      if (rail.path[i] === tile.key) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Finds the shortest non-crossing Mag-Rail path between two building hexes.
 * Passing through a `junction` hex allows up to 3 independent rails to cross.
 * Rejects directly adjacent buildings since they auto-connect for free.
 */
export function findRailPath(
  planet: PlanetState,
  fromKey: string,
  toKey: string
): { path: string[] | null; reason?: string } {
  if (fromKey === toKey) {
    return { path: null, reason: '起点与终点相同' };
  }
  const fromTile = planet.tiles[fromKey];
  const toTile = planet.tiles[toKey];
  if (!fromTile?.buildingId || !toTile?.buildingId) {
    return { path: null, reason: '磁轨必须连接两座建筑' };
  }
  if (hexDistanceKeys(fromKey, toKey) === 1) {
    return { path: null, reason: '相邻建筑已自动连通，无需磁轨' };
  }

  const visited = new Set<string>([fromKey]);
  const prev = new Map<string, string>();
  const queue: string[] = [fromKey];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const nextKey of neighborKeys(curr)) {
      if (visited.has(nextKey)) continue;
      const nextTile = planet.tiles[nextKey];
      if (!nextTile) continue;

      if (nextKey === toKey) {
        const path: string[] = [toKey];
        let step: string | undefined = curr;
        while (step) {
          path.push(step);
          step = prev.get(step);
        }
        path.reverse();
        return { path };
      }

      if (isHexBuildableForRail(planet, nextTile)) {
        visited.add(nextKey);
        prev.set(nextKey, curr);
        queue.push(nextKey);
      }
    }
  }

  return { path: null, reason: '路径被裂谷、水域、建筑或其他磁轨阻断（可建造立交枢纽跨越）' };
}

export function railCostSteps(path: string[]): number {
  return Math.max(0, path.length - 1);
}
