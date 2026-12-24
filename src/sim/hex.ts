export interface AxialCoord {
  q: number;
  r: number;
}

export const SQRT3 = Math.sqrt(3);

export const HEX_DIRS: readonly AxialCoord[] = [
  { q: 1, r: 0 },   // 0: E
  { q: 1, r: -1 },  // 1: NE
  { q: 0, r: -1 },  // 2: NW
  { q: -1, r: 0 },  // 3: W
  { q: -1, r: 1 },  // 4: SW
  { q: 0, r: 1 },   // 5: SE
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

export function neighborInDir(key: string, dir: number): string {
  const { q, r } = parseHexKey(key);
  const d = HEX_DIRS[((dir % 6) + 6) % 6];
  return hexKey(q + d.q, r + d.r);
}

/**
 * Returns hex direction index 0..5 from `fromKey` to adjacent `toKey`, or -1 if not adjacent.
 */
export function directionBetween(fromKey: string, toKey: string): number {
  const a = parseHexKey(fromKey);
  const b = parseHexKey(toKey);
  const dq = b.q - a.q;
  const dr = b.r - a.r;
  for (let i = 0; i < 6; i++) {
    if (HEX_DIRS[i].q === dq && HEX_DIRS[i].r === dr) return i;
  }
  return -1;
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

export function hexCorners(
  cx: number,
  cy: number,
  size: number,
  yScale = 1
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push({
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle) * yScale,
    });
  }
  return pts;
}

/**
 * Shortest hex line / drag interpolation between two axial coordinates (for smooth belt dragging!).
 */
export function hexLineKeys(fromKey: string, toKey: string): string[] {
  const a = parseHexKey(fromKey);
  const b = parseHexKey(toKey);
  const N = hexDistance(a, b);
  if (N === 0) return [fromKey];
  const res: string[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const fq = a.q + (b.q - a.q) * t + 1e-6;
    const fr = a.r + (b.r - a.r) * t + 1e-6;
    const c = axialRound(fq, fr);
    const k = hexKey(c.q, c.r);
    if (res[res.length - 1] !== k) res.push(k);
  }
  return res;
}

/**
 * Assigns a clean deterministic sector ID for radius-10 planets (1 core + 6 directional sectors).
 */
export function sectorForAxial(q: number, r: number, coreRadius = 4): string {
  const dist = hexDistance({ q, r }, { q: 0, r: 0 });
  if (dist <= coreRadius) return 'sector_core';
  const pt = axialToPixel(q, r, 1);
  const angle = Math.atan2(pt.y, pt.x); // -pi .. pi
  // Divide into 6 clean 60-degree wedges
  const deg = ((angle * 180) / Math.PI + 360) % 360;
  if (deg >= 330 || deg < 30) return 'sector_e';
  if (deg >= 30 && deg < 90) return 'sector_se';
  if (deg >= 90 && deg < 150) return 'sector_sw';
  if (deg >= 150 && deg < 210) return 'sector_w';
  if (deg >= 210 && deg < 270) return 'sector_nw';
  return 'sector_ne';
}
