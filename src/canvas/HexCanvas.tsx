import React, { useEffect, useRef } from 'react';
import { BUILDINGS, ITEMS, RECIPES } from '../sim/catalog';
import { previewPlacementModifiers } from '../sim/fields';
import {
  HEX_DIRS,
  axialKeyToPixel,
  axialToPixel,
  hexCorners,
  hexDistanceKeys,
  hexKey,
  parseHexKey,
  pixelToAxial,
} from '../sim/hex';
import type { BeltNode, BuildingType, LayerId, OreType, PlanetState, TerrainType, ThemeMode } from '../sim/types';
import { useGameStore, visualEventBus } from '../store/useGameStore';
import { drawBuildingIcon } from './drawBuilding';

const HEX_SIZE = 34;

interface FlowParticle {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  layer: LayerId;
  color: string;
  progress: number;
  speed: number;
  kind: 'flow' | 'airlift' | 'launch_sail' | 'launch_rocket';
}

interface PulseRing {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

interface CanvasPalette {
  bg: string;
  gridDot: string;
  terrain: Record<TerrainType, string>;
  terrainSide: Record<TerrainType, string>;
  tileStroke: string;
  lockedVeil: string;
  lockedStroke: string;
  sectorBadgeBg: string;
  sectorBadgeBorder: string;
  sectorBadgeText: string;
  beltL0Track: string;
  beltL0Edge: string;
  beltL1Track: string;
  beltL1Edge: string;
  pylonColor: string;
  shadowL1: string;
}

const LIGHT_PALETTE: CanvasPalette = {
  bg: '#E8EEF5',
  gridDot: 'rgba(100, 116, 139, 0.16)',
  terrain: {
    ground: '#F8FAFC',
    water: '#DBEAFE',
    wind: '#CCFBF1',
    solar: '#FEF3C7',
    rift: '#FEE2E2',
  },
  terrainSide: {
    ground: '#CBD5E1',
    water: '#93C5FD',
    wind: '#5EEAD4',
    solar: '#FCD34D',
    rift: '#FCA5A5',
  },
  tileStroke: '#CBD5E1',
  lockedVeil: 'rgba(203, 213, 225, 0.62)',
  lockedStroke: 'rgba(148, 163, 184, 0.55)',
  sectorBadgeBg: 'rgba(255, 255, 255, 0.94)',
  sectorBadgeBorder: '#94A3B8',
  sectorBadgeText: '#0F172A',
  beltL0Track: '#E2E8F0',
  beltL0Edge: '#64748B',
  beltL1Track: '#EFF6FF',
  beltL1Edge: '#2563EB',
  pylonColor: '#64748B',
  shadowL1: 'rgba(15, 23, 42, 0.14)',
};

const DARK_PALETTE: CanvasPalette = {
  bg: '#090E17',
  gridDot: 'rgba(148, 163, 184, 0.12)',
  terrain: {
    ground: '#131D2E',
    water: '#0C2D48',
    wind: '#0E2F36',
    solar: '#2E2311',
    rift: '#2B141A',
  },
  terrainSide: {
    ground: '#0B1220',
    water: '#081D30',
    wind: '#091E24',
    solar: '#1D150A',
    rift: '#1D0B10',
  },
  tileStroke: 'rgba(148, 163, 184, 0.2)',
  lockedVeil: 'rgba(9, 14, 23, 0.66)',
  lockedStroke: 'rgba(71, 85, 105, 0.4)',
  sectorBadgeBg: 'rgba(15, 23, 42, 0.92)',
  sectorBadgeBorder: '#475569',
  sectorBadgeText: '#F8FAFC',
  beltL0Track: '#1E293B',
  beltL0Edge: '#64748B',
  beltL1Track: '#172554',
  beltL1Edge: '#38BDF8',
  pylonColor: '#475569',
  shadowL1: 'rgba(0, 0, 0, 0.36)',
};

function drawOreCluster(ctx: CanvasRenderingContext2D, x: number, y: number, ore: OreType, yScale: number, theme: ThemeMode): void {
  const col = ITEMS[ore].color;
  ctx.save();
  ctx.translate(x, y);
  // Subtle mineral ring
  ctx.strokeStyle = theme === 'light' ? `${col}88` : `${col}AA`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 12 * yScale, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 4 crystalline shards
  const pts = [
    [-6, -3, 3.6],
    [5, -4, 3.2],
    [-2, 5, 3.8],
    [6, 4, 2.8],
  ];
  ctx.fillStyle = col;
  for (const [px, py, r] of pts) {
    ctx.beginPath();
    ctx.arc(px, py * yScale, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBeltSegment(
  ctx: CanvasRenderingContext2D,
  belt: BeltNode,
  wx: number,
  wy: number,
  yScale: number,
  elevY: number,
  timeSec: number,
  palette: CanvasPalette,
  theme: ThemeMode,
  dimmed: boolean
): void {
  const isL1 = belt.layer === 1;
  const d = HEX_DIRS[belt.dir] ?? HEX_DIRS[0];
  const nextRaw = axialToPixel(d.q, d.r, HEX_SIZE);
  const dx = nextRaw.x;
  const dy = nextRaw.y * yScale;
  const angle = Math.atan2(dy, dx);
  const len = Math.hypot(dx, dy);

  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.48;

  // For L1 Sky-Belts: draw ground drop shadow + support pylon!
  if (isL1 && elevY > 2) {
    ctx.save();
    ctx.translate(wx, wy + 2);
    ctx.rotate(angle);
    ctx.fillStyle = palette.shadowL1;
    ctx.beginPath();
    ctx.roundRect(-len * 0.34, -6, len * 0.82, 12, 6);
    ctx.fill();
    ctx.restore();

    // Slim support pylon from L0 ground up to L1 deck
    ctx.strokeStyle = palette.pylonColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wx, wy + 2);
    ctx.lineTo(wx, wy - elevY + 5);
    ctx.stroke();
    ctx.fillStyle = palette.pylonColor;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 2, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const cy = wy - elevY;
  ctx.translate(wx, cy);
  ctx.rotate(angle);

  const trackW = isL1 ? 13 : 12;
  // Deck strip spanning slightly across hex edge for continuous visual connection
  ctx.fillStyle = isL1 ? palette.beltL1Track : palette.beltL0Track;
  ctx.strokeStyle =
    belt.tier === 3 ? '#D97706' : belt.tier === 2 ? '#2563EB' : isL1 ? palette.beltL1Edge : palette.beltL0Edge;
  ctx.lineWidth = isL1 ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.roundRect(-len * 0.34, -trackW / 2, len * 0.84, trackW, 5);
  ctx.fill();
  ctx.stroke();

  // Animated directional chevrons
  const speed = belt.tier === 3 ? 2.8 : belt.tier === 2 ? 1.8 : 1.1;
  const phase = (timeSec * speed) % 1;
  ctx.strokeStyle =
    belt.tier === 3
      ? '#D97706'
      : belt.tier === 2
        ? '#2563EB'
        : isL1
          ? theme === 'light'
            ? '#2563EB'
            : '#38BDF8'
          : theme === 'light'
            ? '#475569'
            : '#94A3B8';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    const t = ((phase + i * 0.5) % 1) * (len * 0.56) - len * 0.16;
    ctx.beginPath();
    ctx.moveTo(t - 3.5, -3.5);
    ctx.lineTo(t + 2.5, 0);
    ctx.lineTo(t - 3.5, 3.5);
    ctx.stroke();
  }

  // Render cargo item dot currently riding this belt segment
  const carriedItem = belt.lastItem && (belt.buffer[belt.lastItem] ?? 0) > 0
    ? belt.lastItem
    : (Object.entries(belt.buffer).find(([, v]) => (v ?? 0) > 0)?.[0] as keyof typeof ITEMS | undefined);
  if (carriedItem && ITEMS[carriedItem]) {
    const itemOffset = ((phase + 0.25) % 1) * (len * 0.44) - len * 0.12;
    ctx.fillStyle = ITEMS[carriedItem].color;
    ctx.strokeStyle = theme === 'light' ? '#FFFFFF' : '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(itemOffset, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export const HexCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef({ x: 0, y: 0, zoom: 1.0 });
  const yScaleRef = useRef(useGameStore.getState().viewMode === '2.5d' ? 0.62 : 1.0);
  const particlesRef = useRef<FlowParticle[]>([]);
  const ringsRef = useRef<PulseRing[]>([]);

  const dragRef = useRef<{
    active: boolean;
    mode: 'pan' | 'belt';
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    moved: boolean;
    lastBeltHex: string | null;
  }>({
    active: false,
    mode: 'pan',
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    moved: false,
    lastBeltHex: null,
  });

  const sortedTilesCacheRef = useRef<{ planetId: string; count: number; keys: string[] }>({
    planetId: '',
    count: 0,
    keys: [],
  });

  const cameraRequest = useGameStore((s) => s.cameraRequest);

  useEffect(() => {
    if (cameraRequest.seq === 0) return;
    if (cameraRequest.target === 'center') {
      camRef.current = { x: 0, y: 0, zoom: 1.0 };
    } else if (cameraRequest.target === 'hex' && cameraRequest.hexKey) {
      const pos = axialKeyToPixel(cameraRequest.hexKey, HEX_SIZE);
      const ys = yScaleRef.current;
      camRef.current = {
        x: -pos.x * camRef.current.zoom,
        y: -pos.y * ys * camRef.current.zoom,
        zoom: Math.max(1.05, camRef.current.zoom),
      };
    }
  }, [cameraRequest]);

  // Helper: screen coordinates -> axial hex key respecting live 2D/2.5D yScale!
  const screenToHexKey = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = camRef.current;
    const ys = yScaleRef.current;
    const wx = (sx - rect.width / 2 - cam.x) / cam.zoom;
    const wy = (sy - rect.height / 2 - cam.y) / cam.zoom / ys;
    const axial = pixelToAxial(wx, wy, HEX_SIZE);
    const key = hexKey(axial.q, axial.r);
    const st = useGameStore.getState();
    const planet = st.game.planets[st.game.activePlanetId];
    return planet?.tiles[key] ? key : null;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const getSortedKeys = (planet: PlanetState): string[] => {
      const keys = Object.keys(planet.tiles);
      if (
        sortedTilesCacheRef.current.planetId === planet.id &&
        sortedTilesCacheRef.current.count === keys.length
      ) {
        return sortedTilesCacheRef.current.keys;
      }
      keys.sort((a, b) => {
        const pa = parseHexKey(a);
        const pb = parseHexKey(b);
        return pa.r !== pb.r ? pa.r - pb.r : pa.q - pb.q;
      });
      sortedTilesCacheRef.current = { planetId: planet.id, count: keys.length, keys };
      return keys;
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const store = useGameStore.getState();
      const {
        game,
        selectedTool,
        activeLayer,
        beltDir,
        viewMode,
        themeMode,
        selectedHexKey,
        selectedSectorId,
        hoveredHexKey,
        bomHighlightItem,
        overlayMode,
      } = store;

      const planet = game.planets[game.activePlanetId];
      if (!planet) {
        rafId = requestAnimationFrame(render);
        return;
      }

      // Smoothly animate 2D (1.0) <-> 2.5D (0.62) yScale!
      const targetYScale = viewMode === '2.5d' ? 0.62 : 1.0;
      yScaleRef.current += (targetYScale - yScaleRef.current) * Math.min(1, dt * 11);
      const yScale = yScaleRef.current;
      const tilt = Math.max(0, 1 - yScale); // 0 in 2D, 0.38 in 2.5D
      const hexDepth = tilt * 24;
      const l1ElevY = tilt * 48 + 8;

      const palette = themeMode === 'light' ? LIGHT_PALETTE : DARK_PALETTE;
      const cam = camRef.current;

      // Consume visual events into particles & pulse rings
      while (visualEventBus.length > 0) {
        const ev = visualEventBus.shift()!;
        if (ev.planetId !== planet.id) continue;
        if (ev.kind === 'flow' || ev.kind === 'airlift') {
          const from = axialKeyToPixel(ev.fromHex, HEX_SIZE);
          const to = axialKeyToPixel(ev.toHex, HEX_SIZE);
          particlesRef.current.push({
            fromX: from.x,
            fromY: from.y,
            toX: to.x,
            toY: to.y,
            layer: ev.kind === 'flow' ? ev.layer : 1,
            color: ITEMS[ev.item]?.color ?? '#2563EB',
            progress: 0,
            speed: ev.kind === 'airlift' ? 1.4 : 2.6,
            kind: ev.kind,
          });
        } else if (ev.kind === 'launch_sail' || ev.kind === 'launch_rocket') {
          const from = axialKeyToPixel(ev.fromHex, HEX_SIZE);
          particlesRef.current.push({
            fromX: from.x,
            fromY: from.y,
            toX: from.x + (ev.kind === 'launch_sail' ? 220 : 20),
            toY: from.y - 360,
            layer: 1,
            color: ev.kind === 'launch_sail' ? '#EAB308' : '#EA580C',
            progress: 0,
            speed: ev.kind === 'launch_sail' ? 1.4 : 0.9,
            kind: ev.kind,
          });
        } else if (ev.kind === 'place' || ev.kind === 'demolish') {
          const p = axialKeyToPixel(ev.hexKey, HEX_SIZE);
          ringsRef.current.push({
            x: p.x,
            y: p.y,
            color: ev.kind === 'place' ? '#2563EB' : '#DC2626',
            age: 0,
            maxAge: 0.45,
          });
        }
      }

      // Clear background
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle CAD blueprint dot grid in screen space
      const gridSpacing = Math.max(20, 32 * cam.zoom);
      const offX = ((width / 2 + cam.x) % gridSpacing + gridSpacing) % gridSpacing;
      const offY = ((height / 2 + cam.y) % gridSpacing + gridSpacing) % gridSpacing;
      ctx.fillStyle = palette.gridDot;
      for (let gx = offX; gx < width; gx += gridSpacing) {
        for (let gy = offY; gy < height; gy += gridSpacing) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      // Enter world space
      ctx.save();
      ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
      ctx.scale(cam.zoom, cam.zoom);

      const sortedKeys = getSortedKeys(planet);
      const hoveredTile = hoveredHexKey ? planet.tiles[hoveredHexKey] : null;
      const hoveredLockedSectorId =
        hoveredTile && planet.sectors[hoveredTile.sectorId] && !planet.sectors[hoveredTile.sectorId].unlocked
          ? hoveredTile.sectorId
          : null;

      // PASS 1: Terrain Hexes (with 2.5D extruded rim + locked sector shading)
      for (const k of sortedKeys) {
        const tile = planet.tiles[k];
        const raw = axialToPixel(tile.q, tile.r, HEX_SIZE);
        const wx = raw.x;
        const wy = raw.y * yScale;
        const sec = planet.sectors[tile.sectorId];
        const unlocked = !sec || sec.unlocked;
        const corners = hexCorners(wx, wy, HEX_SIZE - 0.8, yScale);

        // Extruded 3D bottom skirt in 2.5D mode
        if (hexDepth > 1.2) {
          ctx.fillStyle = unlocked ? palette.terrainSide[tile.terrain] : palette.lockedStroke;
          ctx.beginPath();
          // Bottom-right -> bottom -> bottom-left corners (indices 0, 1, 2, 3 in pointy-top hex)
          ctx.moveTo(corners[0].x, corners[0].y);
          ctx.lineTo(corners[1].x, corners[1].y);
          ctx.lineTo(corners[2].x, corners[2].y);
          ctx.lineTo(corners[3].x, corners[3].y);
          ctx.lineTo(corners[3].x, corners[3].y + hexDepth);
          ctx.lineTo(corners[2].x, corners[2].y + hexDepth);
          ctx.lineTo(corners[1].x, corners[1].y + hexDepth);
          ctx.lineTo(corners[0].x, corners[0].y + hexDepth);
          ctx.closePath();
          ctx.fill();
        }

        // Top hex face
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          if (i === 0) ctx.moveTo(corners[i].x, corners[i].y);
          else ctx.lineTo(corners[i].x, corners[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = palette.terrain[tile.terrain];
        ctx.fill();

        if (!unlocked) {
          ctx.fillStyle = palette.lockedVeil;
          ctx.fill();
        }

        // Subtle terrain water ripple / solar shimmer
        if (tile.terrain === 'water' && unlocked) {
          ctx.strokeStyle = themeMode === 'light' ? 'rgba(37, 99, 235, 0.18)' : 'rgba(56, 189, 248, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(wx - 9, wy - 2);
          ctx.lineTo(wx + 9, wy - 2);
          ctx.moveTo(wx - 6, wy + 4);
          ctx.lineTo(wx + 6, wy + 4);
          ctx.stroke();
        } else if (tile.terrain === 'rift') {
          ctx.strokeStyle = themeMode === 'light' ? 'rgba(220, 38, 38, 0.35)' : 'rgba(248, 113, 113, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(wx - 10, wy - 4 * yScale);
          ctx.lineTo(wx - 2, wy + 2 * yScale);
          ctx.lineTo(wx + 10, wy - 3 * yScale);
          ctx.stroke();
        }

        // Overlay tinting (Power / Thermal / Bottleneck)
        if (unlocked && overlayMode !== 'standard') {
          const bld = tile.buildingId ? planet.buildings[tile.buildingId] : null;
          if (overlayMode === 'power') {
            let covered = false;
            for (const b of Object.values(planet.buildings)) {
              const rad = BUILDINGS[b.type].powerRadius;
              if (rad && hexDistanceKeys(b.hexKey, k) <= rad) {
                covered = true;
                break;
              }
            }
            if (covered) {
              ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
              ctx.fill();
            }
          } else if (overlayMode === 'thermal' && bld) {
            if (bld.modifiers.heat >= 3) {
              ctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
              ctx.fill();
            } else if (bld.modifiers.heat > 0) {
              ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
              ctx.fill();
            } else if (bld.modifiers.radiatorCooling > 0) {
              ctx.fillStyle = 'rgba(13, 148, 136, 0.22)';
              ctx.fill();
            }
          } else if (overlayMode === 'bottleneck' && bld) {
            if (bld.status === 'starved' || bld.status === 'no_power') {
              ctx.fillStyle = 'rgba(220, 38, 38, 0.32)';
              ctx.fill();
            } else if (bld.status === 'blocked') {
              ctx.fillStyle = 'rgba(217, 119, 6, 0.32)';
              ctx.fill();
            } else if (bld.status === 'active') {
              ctx.fillStyle = 'rgba(5, 150, 105, 0.16)';
              ctx.fill();
            }
          }
        }

        // Tile border
        const isHighlightedSector =
          !unlocked && (tile.sectorId === hoveredLockedSectorId || tile.sectorId === selectedSectorId);
        ctx.strokeStyle = isHighlightedSector
          ? '#2563EB'
          : unlocked
            ? palette.tileStroke
            : palette.lockedStroke;
        ctx.lineWidth = isHighlightedSector ? 1.5 : 1;
        ctx.stroke();

        // Ore veins
        if (tile.ore) {
          ctx.save();
          if (!unlocked) ctx.globalAlpha = 0.45;
          drawOreCluster(ctx, wx, wy, tile.ore, yScale, themeMode);
          ctx.restore();
        }
      }

      // PASS 2: L0 Ground Belts
      for (const belt of Object.values(planet.beltsL0)) {
        const raw = axialKeyToPixel(belt.hexKey, HEX_SIZE);
        drawBeltSegment(
          ctx,
          belt,
          raw.x,
          raw.y * yScale,
          yScale,
          0,
          timeSec,
          palette,
          themeMode,
          activeLayer === 1
        );
      }

      // PASS 3: L0 Ground Buildings (depth-sorted by r)
      for (const k of sortedKeys) {
        const tile = planet.tiles[k];
        if (!tile.buildingId) continue;
        const b = planet.buildings[tile.buildingId];
        if (!b) continue;
        const raw = axialToPixel(tile.q, tile.r, HEX_SIZE);
        const wx = raw.x;
        const wy = raw.y * yScale;

        ctx.save();
        if (activeLayer === 1 && b.type !== 'vertical_lift') {
          ctx.globalAlpha = 0.62;
        }
        drawBuildingIcon(ctx, b.type, wx, wy, HEX_SIZE, timeSec, b, false, themeMode, yScale);
        ctx.restore();

        // BOM Map Highlight radar ring
        if (bomHighlightItem) {
          const matchesMiner = b.type === 'miner' && tile.ore === bomHighlightItem;
          const matchesRecipe =
            b.recipeId && RECIPES[b.recipeId] && Boolean(RECIPES[b.recipeId].outputs[bomHighlightItem]);
          if (matchesMiner || matchesRecipe) {
            const p = 0.55 + 0.45 * Math.sin(timeSec * 5);
            ctx.strokeStyle = `rgba(37, 99, 235, ${p})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(wx, wy, HEX_SIZE * 0.96, HEX_SIZE * 0.96 * yScale, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // PASS 4: L1 Elevated Sky-Belts & L1 Upper Buildings (Floating with pylons + shadows!)
      for (const belt of Object.values(planet.beltsL1)) {
        const raw = axialKeyToPixel(belt.hexKey, HEX_SIZE);
        drawBeltSegment(
          ctx,
          belt,
          raw.x,
          raw.y * yScale,
          yScale,
          l1ElevY,
          timeSec,
          palette,
          themeMode,
          false
        );
      }

      for (const k of sortedKeys) {
        const tile = planet.tiles[k];
        if (!tile.upperBuildingId) continue;
        const b = planet.buildings[tile.upperBuildingId];
        if (!b) continue;
        const raw = axialToPixel(tile.q, tile.r, HEX_SIZE);
        const wx = raw.x;
        const wy = raw.y * yScale;

        // Pylon under elevated L1 splitter/merger
        ctx.strokeStyle = palette.pylonColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(wx, wy + 2);
        ctx.lineTo(wx, wy - l1ElevY + 4);
        ctx.stroke();
        drawBuildingIcon(ctx, b.type, wx, wy - l1ElevY, HEX_SIZE * 0.9, timeSec, b, false, themeMode, yScale);
      }

      // PASS 5: Interactive FTUE Guide Pulse (Campaign onboardingStep < 4 on Terra)
      if (game.mode === 'campaign' && planet.id === 'terra' && game.onboardingStep < 4) {
        const guideKey =
          game.onboardingStep === 0
            ? '1,0'
            : game.onboardingStep === 1
              ? '1,-1'
              : game.onboardingStep === 2
                ? '-1,-1'
                : null;
        if (guideKey && planet.tiles[guideKey]) {
          const p = axialKeyToPixel(guideKey, HEX_SIZE);
          const wx = p.x;
          const wy = p.y * yScale;
          const pulse = 0.7 + 0.3 * Math.sin(timeSec * 5);
          ctx.save();
          ctx.strokeStyle = `rgba(37, 99, 235, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(wx, wy, HEX_SIZE * 0.92, HEX_SIZE * 0.92 * yScale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // PASS 6: Selected Hex Highlight
      if (selectedHexKey && planet.tiles[selectedHexKey]) {
        const raw = axialKeyToPixel(selectedHexKey, HEX_SIZE);
        const corners = hexCorners(raw.x, raw.y * yScale, HEX_SIZE - 0.5, yScale);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          if (i === 0) ctx.moveTo(corners[i].x, corners[i].y);
          else ctx.lineTo(corners[i].x, corners[i].y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // PASS 7: Hover Ghost Preview (Building or Belt)
      if (hoveredHexKey && planet.tiles[hoveredHexKey]) {
        const tile = planet.tiles[hoveredHexKey];
        const raw = axialToPixel(tile.q, tile.r, HEX_SIZE);
        const wx = raw.x;
        const wy = raw.y * yScale;
        const sec = planet.sectors[tile.sectorId];
        const unlocked = !sec || sec.unlocked;

        if (unlocked && selectedTool === 'belt') {
          const previewBelt: BeltNode = {
            hexKey: hoveredHexKey,
            layer: activeLayer,
            tier: 1,
            dir: beltDir,
            filter: null,
            buffer: {},
            transferAccum: 0,
            lastItem: null,
          };
          ctx.save();
          ctx.globalAlpha = 0.72;
          drawBeltSegment(
            ctx,
            previewBelt,
            wx,
            wy,
            yScale,
            activeLayer === 1 ? l1ElevY : 0,
            timeSec,
            palette,
            themeMode,
            false
          );
          ctx.restore();
        } else if (
          unlocked &&
          selectedTool !== 'select' &&
          selectedTool !== 'demolish' &&
          selectedTool !== 'foundation' &&
          selectedTool !== 'upgrade'
        ) {
          const bType = selectedTool as BuildingType;
          const preview = previewPlacementModifiers(planet, hoveredHexKey, bType, game);
          const elev = activeLayer === 1 && BUILDINGS[bType].allowedLayers?.includes(1) && bType !== 'vertical_lift'
            ? l1ElevY
            : 0;
          drawBuildingIcon(ctx, bType, wx, wy - elev, HEX_SIZE, timeSec, undefined, true, themeMode, yScale);

          // Power / QC / Beacon radius ring on hover
          const radius =
            BUILDINGS[bType].powerRadius ??
            (bType === 'qc_station' ? 2 : bType === 'maint_bay' ? 3 : bType === 'beacon' || bType === 'radiator' ? 1 : 0);
          if (radius > 0) {
            ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.ellipse(
              wx,
              wy,
              HEX_SIZE * (radius * 1.75 + 0.5),
              HEX_SIZE * (radius * 1.75 + 0.5) * yScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (preview.details.length > 0) {
            const label = preview.details.map((d) => `${d.label} ${d.deltaText}`).join(' · ');
            ctx.font = '600 11px var(--font-sans, sans-serif)';
            const tw = ctx.measureText(label).width;
            ctx.fillStyle = themeMode === 'light' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(15, 23, 42, 0.94)';
            ctx.beginPath();
            ctx.roundRect(wx - tw / 2 - 8, wy - elev - HEX_SIZE - 22, tw + 16, 22, 6);
            ctx.fill();
            ctx.fillStyle = '#F8FAFC';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, wx, wy - elev - HEX_SIZE - 11);
          }
        } else {
          // Subtle hover hex outline
          const corners = hexCorners(wx, wy, HEX_SIZE - 1, yScale);
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            if (i === 0) ctx.moveTo(corners[i].x, corners[i].y);
            else ctx.lineTo(corners[i].x, corners[i].y);
          }
          ctx.closePath();
          ctx.strokeStyle =
            selectedTool === 'demolish'
              ? '#DC2626'
              : selectedTool === 'upgrade'
                ? '#D97706'
                : 'rgba(37, 99, 235, 0.55)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // PASS 8: Flow Particles & Launch Trails
      const nextParticles: FlowParticle[] = [];
      for (const p of particlesRef.current) {
        p.progress += dt * p.speed;
        if (p.progress >= 1) continue;
        nextParticles.push(p);
        const t = p.progress;
        const elev = p.layer === 1 ? l1ElevY : 0;
        const arcLift = p.kind === 'airlift' ? Math.sin(t * Math.PI) * 38 : 0;
        const px = p.fromX + (p.toX - p.fromX) * t;
        const py = (p.fromY + (p.toY - p.fromY) * t) * yScale - elev - arcLift;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.kind === 'launch_rocket' ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      particlesRef.current = nextParticles;

      // Pulse Rings
      const nextRings: PulseRing[] = [];
      for (const r of ringsRef.current) {
        r.age += dt;
        if (r.age >= r.maxAge) continue;
        nextRings.push(r);
        const k = r.age / r.maxAge;
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = 2.2 * (1 - k);
        ctx.beginPath();
        ctx.ellipse(
          r.x,
          r.y * yScale,
          HEX_SIZE * (0.5 + k * 0.9),
          HEX_SIZE * (0.5 + k * 0.9) * yScale,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ringsRef.current = nextRings;

      // PASS 9: Locked Sector Floating Unlock Pills (always sharp on top!)
      for (const sec of Object.values(planet.sectors)) {
        if (sec.unlocked) continue;
        const center = axialKeyToPixel(sec.centerKey, HEX_SIZE);
        const cx = center.x;
        const cy = center.y * yScale;
        const isHot = sec.id === hoveredLockedSectorId || sec.id === selectedSectorId;

        ctx.save();
        ctx.font = '700 12px var(--font-sans, sans-serif)';
        const titleW = ctx.measureText(sec.name).width;
        const sub = `点击解锁 · ${sec.unlockCostCR} CR`;
        ctx.font = '600 11px var(--font-mono, monospace)';
        const subW = ctx.measureText(sub).width;
        const boxW = Math.max(titleW, subW) + 24;
        const boxH = 42;

        ctx.fillStyle = palette.sectorBadgeBg;
        ctx.strokeStyle = isHot ? '#2563EB' : palette.sectorBadgeBorder;
        ctx.lineWidth = isHot ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.sectorBadgeText;
        ctx.font = '700 12px var(--font-sans, sans-serif)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sec.name, cx, cy - 8);

        ctx.fillStyle = game.credits >= sec.unlockCostCR ? '#059669' : '#D97706';
        ctx.font = '600 11px var(--font-mono, monospace)';
        ctx.fillText(sub, cx, cy + 10);
        ctx.restore();
      }

      ctx.restore(); // exit world space
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = useGameStore.getState();
    const isBeltPaint = e.button === 0 && st.selectedTool === 'belt';
    const startHex = screenToHexKey(e.clientX, e.clientY);

    dragRef.current = {
      active: true,
      mode: isBeltPaint ? 'belt' : 'pan',
      startX: e.clientX,
      startY: e.clientY,
      camStartX: camRef.current.x,
      camStartY: camRef.current.y,
      moved: false,
      lastBeltHex: startHex,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hovered = screenToHexKey(e.clientX, e.clientY);
    useGameStore.getState().setHoveredHex(hovered);

    const d = dragRef.current;
    if (!d.active) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 5) d.moved = true;

    if (d.mode === 'pan') {
      camRef.current.x = d.camStartX + dx;
      camRef.current.y = d.camStartY + dy;
    } else if (d.mode === 'belt' && hovered && d.lastBeltHex && hovered !== d.lastBeltHex) {
      d.moved = true;
      useGameStore.getState().handleBeltDragStroke(d.lastBeltHex, hovered);
      d.lastBeltHex = hovered;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    const wasMoved = d.moved;
    d.active = false;
    d.lastBeltHex = null;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!wasMoved) {
      const hex = screenToHexKey(e.clientX, e.clientY);
      if (!hex) return;
      if (e.button === 0) {
        if (e.altKey) {
          useGameStore.getState().handleEyedropper(hex);
        } else {
          useGameStore.getState().handleHexClick(hex);
        }
      } else if (e.button === 2) {
        useGameStore.getState().handleHexRightClick(hex);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    camRef.current.zoom = Math.max(0.45, Math.min(2.2, camRef.current.zoom * factor));
  };

  return (
    <canvas
      ref={canvasRef}
      className="hex-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => useGameStore.getState().setHoveredHex(null)}
      onWheel={handleWheel}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
