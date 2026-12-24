import { useEffect, useRef } from 'react';
import { drawBuildingIcon } from './drawBuilding';
import { BUILDINGS, ITEMS, RECIPES } from '../sim/catalog';
import {
  computePoweredHexSet,
  computeProviderLinks,
  getPlacementHeatWarnings,
  POWER_PROVIDERS,
  previewPlacementModifiers,
} from '../sim/fields';
import {
  axialKeyToPixel,
  axialToPixel,
  findRailPath,
  hexCorners,
  hexDistanceKeys,
  hexKey,
  neighborKeys,
  pixelToAxial,
} from '../sim/hex';
import { canPlaceBuilding } from '../sim/actions';
import type { BuildingType, ItemId, PlanetState, VisualEvent } from '../sim/types';
import { useGameStore, visualEventBus } from '../store/useGameStore';

interface FlowParticle {
  planetId: string;
  pts: Array<{ x: number; y: number }>;
  progress: number;
  speed: number;
  color: string;
  isAirlift?: boolean;
}

interface LaunchArc {
  planetId: string;
  x: number;
  y: number;
  progress: number;
  color: string;
  isRocket: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

const HEX_SIZE = 44;

function generateStars(count: number): Star[] {
  const out: Star[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    out.push({
      x: rand(),
      y: rand(),
      r: 0.6 + rand() * 1.3,
      alpha: 0.14 + rand() * 0.42,
    });
  }
  return out;
}

const STARS = generateStars(110);

function getTileFill(planet: PlanetState, terrain: string): string {
  const b = planet.biome;
  if (terrain === 'water') return b === 'helios' ? '#0C2C3F' : '#0E354E';
  if (terrain === 'rift') return b === 'ignis' ? '#140908' : '#06090F';
  if (terrain === 'solar') {
    if (b === 'ignis') return '#2C1F12';
    if (b === 'helios') return '#2B2410';
    return '#1E2318';
  }
  if (terrain === 'wind') return '#10212D';
  // ground
  if (b === 'ignis') return '#1E1514';
  if (b === 'helios') return '#171C24';
  return '#121B29';
}

function drawOreCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ore: ItemId,
  hasBuilding: boolean
): void {
  const color = ITEMS[ore].color;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = hasBuilding ? 0.25 : 0.92;
  ctx.fillStyle = color;

  if (ore === 'crude_oil') {
    // Dark iridescent oil pool ring
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Faceted crystal cluster
    const shards = [
      { ox: -7, oy: 4, w: 6, h: 12, a: -0.28 },
      { ox: 6, oy: 5, w: 5, h: 10, a: 0.34 },
      { ox: 0, oy: -2, w: 7, h: 15, a: 0.05 },
    ];
    for (const sh of shards) {
      ctx.save();
      ctx.translate(sh.ox, sh.oy);
      ctx.rotate(sh.a);
      ctx.beginPath();
      ctx.moveTo(0, -sh.h);
      ctx.lineTo(sh.w, 0);
      ctx.lineTo(0, sh.h * 0.45);
      ctx.lineTo(-sh.w, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.moveTo(0, -sh.h);
      ctx.lineTo(sh.w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = color;
      ctx.restore();
    }
  }
  ctx.restore();
}

export function HexCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: 0, y: -18, zoom: 0.78 });
  const hoverRef = useRef<string | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; camX: number; camY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    camX: 0,
    camY: 0,
    moved: false,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const particlesRef = useRef<FlowParticle[]>([]);
  const arcsRef = useRef<LaunchArc[]>([]);
  const lastCamReqRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const consumeEvents = (events: VisualEvent[]) => {
      for (const ev of events) {
        if (ev.kind === 'flow') {
          const pts = ev.path
            ? ev.path.map((k) => axialKeyToPixel(k, HEX_SIZE))
            : [axialKeyToPixel(ev.fromHex, HEX_SIZE), axialKeyToPixel(ev.toHex, HEX_SIZE)];
          particlesRef.current.push({
            planetId: ev.planetId,
            pts,
            progress: 0,
            speed: ev.path ? 0.9 / Math.max(1, ev.path.length - 1) : 1.75,
            color: ITEMS[ev.item].color,
          });
        } else if (ev.kind === 'airlift') {
          particlesRef.current.push({
            planetId: ev.planetId,
            pts: [axialKeyToPixel(ev.fromHex, HEX_SIZE), axialKeyToPixel(ev.toHex, HEX_SIZE)],
            progress: 0,
            speed: 1.0,
            color: ITEMS[ev.item].color,
            isAirlift: true,
          });
        } else if (ev.kind === 'launch_sail' || ev.kind === 'launch_rocket') {
          const p = axialKeyToPixel(ev.fromHex, HEX_SIZE);
          arcsRef.current.push({
            planetId: ev.planetId,
            x: p.x,
            y: p.y,
            progress: 0,
            color: ev.kind === 'launch_rocket' ? '#F97316' : '#FDE047',
            isRocket: ev.kind === 'launch_rocket',
          });
        }
      }
      if (particlesRef.current.length > 260) {
        particlesRef.current.splice(0, particlesRef.current.length - 260);
      }
    };

    const render = (now: number) => {
      resize();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const store = useGameStore.getState();
      const { game, selectedTool, selectedHexKey, railStartHex, overlayMode, cameraRequest } = store;
      const planet = game.planets[game.activePlanetId];

      // Handle reset camera request
      if (cameraRequest.seq !== lastCamReqRef.current) {
        lastCamReqRef.current = cameraRequest.seq;
        const fitZoom = planet ? (planet.radius <= 2 ? 1.32 : planet.radius <= 3 ? 1.08 : planet.radius <= 5 ? 0.88 : 0.76) : 0.78;
        cameraRef.current = { x: 0, y: -18, zoom: fitZoom };
      }

      // WASD / Arrow smooth pan
      const panSpeed = 420 / cameraRef.current.zoom;
      if (keysRef.current.has('w') || keysRef.current.has('arrowup')) cameraRef.current.y += panSpeed * dt;
      if (keysRef.current.has('s') || keysRef.current.has('arrowdown')) cameraRef.current.y -= panSpeed * dt;
      if (keysRef.current.has('a') || keysRef.current.has('arrowleft')) cameraRef.current.x += panSpeed * dt;
      if (keysRef.current.has('d') || keysRef.current.has('arrowright')) cameraRef.current.x -= panSpeed * dt;

      if (visualEventBus.length > 0) {
        consumeEvents(visualEventBus.splice(0, visualEventBus.length));
      }

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h / 2;

      // 1. Deep space backdrop + subtle solar horizon glow
      ctx.fillStyle = '#080D16';
      ctx.fillRect(0, 0, w, h);

      const sunGrad = ctx.createRadialGradient(cx + 380, cy - 260, 20, cx + 380, cy - 260, 680);
      sunGrad.addColorStop(0, planet?.biome === 'ignis' ? 'rgba(249, 115, 22, 0.20)' : planet?.biome === 'helios' ? 'rgba(251, 191, 36, 0.24)' : 'rgba(245, 158, 11, 0.14)');
      sunGrad.addColorStop(0.55, 'rgba(14, 36, 56, 0.12)');
      sunGrad.addColorStop(1, 'rgba(8, 13, 22, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      for (const st of STARS) {
        ctx.fillStyle = `rgba(226, 232, 240, ${st.alpha})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!planet) {
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.save();
      ctx.translate(cx + cameraRef.current.x * cameraRef.current.zoom, cy + cameraRef.current.y * cameraRef.current.zoom);
      ctx.scale(cameraRef.current.zoom, cameraRef.current.zoom);

      // Subtle planetary halo disc + engineered orbital ring with telemetry ticks
      const discR = (planet.radius + 1.05) * HEX_SIZE * 1.68;
      const halo = ctx.createRadialGradient(0, 0, discR * 0.65, 0, 0, discR * 1.18);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
      halo.addColorStop(0.8, planet.biome === 'ignis' ? 'rgba(249, 115, 22, 0.09)' : planet.biome === 'helios' ? 'rgba(251, 191, 36, 0.09)' : 'rgba(56, 189, 248, 0.08)');
      halo.addColorStop(1, 'rgba(8, 13, 22, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, discR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Delicate orbital rim circle & compass ticks
      ctx.save();
      ctx.strokeStyle = planet.biome === 'ignis' ? 'rgba(249, 115, 22, 0.16)' : planet.biome === 'helios' ? 'rgba(251, 191, 36, 0.18)' : 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, discR * 1.03, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        const inner = discR * (i % 6 === 0 ? 1.0 : 1.015);
        const outer = discR * (i % 6 === 0 ? 1.065 : 1.04);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      const poweredHexes =
        overlayMode === 'power' || POWER_PROVIDERS.has(selectedTool as BuildingType)
          ? computePoweredHexSet(planet)
          : null;

      // 2. Render sculpted hex tiles
      for (const tile of Object.values(planet.tiles)) {
        const pt = axialToPixel(tile.q, tile.r, HEX_SIZE);
        const corners = hexCorners(pt.x, pt.y, HEX_SIZE - 1.5);

        ctx.beginPath();
        corners.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
        ctx.closePath();

        ctx.fillStyle = getTileFill(planet, tile.terrain);
        ctx.fill();

        // Subtle top-left bevel sheen on buildable tiles for sculpted depth
        if (tile.terrain !== 'rift') {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(corners[3].x, corners[3].y);
          ctx.lineTo(corners[4].x, corners[4].y);
          ctx.lineTo(corners[5].x, corners[5].y);
          ctx.stroke();
        }

        // Subtle biome textures inside tile
        if (tile.terrain === 'water') {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = 1.2;
          const wave = Math.sin(timeSec * 1.8 + tile.q + tile.r) * 3;
          ctx.beginPath();
          ctx.moveTo(pt.x - 12, pt.y - 4 + wave * 0.4);
          ctx.quadraticCurveTo(pt.x, pt.y - 8 + wave * 0.4, pt.x + 12, pt.y - 4 + wave * 0.4);
          ctx.moveTo(pt.x - 8, pt.y + 6 - wave * 0.3);
          ctx.quadraticCurveTo(pt.x + 2, pt.y + 2 - wave * 0.3, pt.x + 11, pt.y + 6 - wave * 0.3);
          ctx.stroke();
        } else if (tile.terrain === 'wind') {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 1.2;
          const drift = ((timeSec * 16 + tile.r * 9) % 24) - 12;
          ctx.beginPath();
          ctx.moveTo(pt.x - 12 + drift * 0.4, pt.y - 6);
          ctx.lineTo(pt.x + 6 + drift * 0.4, pt.y - 6);
          ctx.moveTo(pt.x - 8 - drift * 0.3, pt.y + 6);
          ctx.lineTo(pt.x + 10 - drift * 0.3, pt.y + 6);
          ctx.stroke();
        } else if (tile.terrain === 'solar') {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.26)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile.terrain === 'rift') {
          ctx.strokeStyle = planet.biome === 'ignis' ? 'rgba(249, 115, 22, 0.42)' : 'rgba(71, 85, 105, 0.4)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pt.x - 14, pt.y - 10);
          ctx.lineTo(pt.x - 2, pt.y + 2);
          ctx.lineTo(pt.x + 12, pt.y - 4);
          ctx.stroke();
        }

        // Overlay washes
        if (overlayMode === 'power' && poweredHexes?.has(tile.key)) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
          ctx.fill();
        } else if (overlayMode === 'thermal' && tile.buildingId) {
          const b = planet.buildings[tile.buildingId];
          if (b && b.modifiers.heat > 0) {
            ctx.fillStyle =
              b.modifiers.overheated
                ? 'rgba(248, 113, 113, 0.34)'
                : b.modifiers.heat >= 2
                  ? 'rgba(251, 146, 60, 0.24)'
                  : 'rgba(251, 191, 36, 0.14)';
            ctx.fill();
          }
        }

        // Crisp hairline border
        ctx.beginPath();
        corners.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
        ctx.closePath();
        ctx.strokeStyle =
          tile.key === selectedHexKey
            ? '#38BDF8'
            : tile.key === hoverRef.current
              ? 'rgba(186, 230, 253, 0.65)'
              : tile.terrain === 'solar'
                ? 'rgba(251, 191, 36, 0.24)'
                : 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = tile.key === selectedHexKey ? 2.4 : tile.key === hoverRef.current ? 1.9 : 1;
        ctx.stroke();

        // Ore veins + crisp Chinese micro-label when empty
        if (tile.ore) {
          drawOreCluster(ctx, pt.x, pt.y - (tile.buildingId ? 0 : 4), tile.ore, !!tile.buildingId);
          if (!tile.buildingId && cameraRef.current.zoom >= 0.65) {
            const short = ITEMS[tile.ore].shortName;
            ctx.font = '600 10px "Space Grotesk", "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(8, 13, 22, 0.72)';
            const tw = ctx.measureText(short).width + 8;
            ctx.fillRect(pt.x - tw / 2, pt.y + 11, tw, 13);
            ctx.fillStyle = ITEMS[tile.ore].color;
            ctx.fillText(short, pt.x, pt.y + 21);
          }
        }
      }

      // Power grid links in power overlay or while placing power providers
      if (overlayMode === 'power' || POWER_PROVIDERS.has(selectedTool as BuildingType)) {
        const links = computeProviderLinks(planet);
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.52)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        for (const [a, b] of links) {
          const pa = axialKeyToPixel(a, HEX_SIZE);
          const pb = axialKeyToPixel(b, HEX_SIZE);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 3. Render subtle adjacency couplers between neighboring industrial buildings
      const drawnPairs = new Set<string>();
      const INDUSTRIAL = new Set<BuildingType>([
        'core',
        'miner',
        'smelter',
        'assembler',
        'chem_plant',
        'lab',
        'depot',
        'thermal_gen',
        'logistics_tower',
        'rail_ejector',
        'rocket_silo',
        'ray_receiver',
      ]);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
      ctx.lineWidth = 3.2;
      for (const b of Object.values(planet.buildings)) {
        if (!INDUSTRIAL.has(b.type)) continue;
        const pa = axialKeyToPixel(b.hexKey, HEX_SIZE);
        for (const nk of neighborKeys(b.hexKey)) {
          const nbId = planet.tiles[nk]?.buildingId;
          if (!nbId) continue;
          const nb = planet.buildings[nbId];
          if (!nb || !INDUSTRIAL.has(nb.type)) continue;
          const pairKey = b.id < nb.id ? `${b.id}|${nb.id}` : `${nb.id}|${b.id}`;
          if (drawnPairs.has(pairKey)) continue;
          drawnPairs.add(pairKey);
          const pb = axialKeyToPixel(nb.hexKey, HEX_SIZE);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3b. Render Mag-Rail conduits under buildings
      for (const rail of planet.rails) {
        if (rail.path.length < 2) continue;
        const pts = rail.path.map((k) => axialKeyToPixel(k, HEX_SIZE));
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer track casing
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.lineWidth = 10;
        ctx.stroke();

        // Inner cyan energy rail
        ctx.strokeStyle = rail.activeFlow > 0.1 ? '#38BDF8' : 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Animated chevrons along rail
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 14]);
        ctx.lineDashOffset = -timeSec * (rail.activeFlow > 0.1 ? 32 : 10);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Rail preview line while connecting two buildings
      if (selectedTool === 'rail' && railStartHex) {
        const sp = axialKeyToPixel(railStartHex, HEX_SIZE);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, HEX_SIZE * 0.58, 0, Math.PI * 2);
        ctx.stroke();

        if (hoverRef.current && hoverRef.current !== railStartHex) {
          const found = findRailPath(planet, railStartHex, hoverRef.current);
          if (found.path) {
            const pts = found.path.map((k) => axialKeyToPixel(k, HEX_SIZE));
            ctx.save();
            ctx.beginPath();
            pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 4;
            ctx.setLineDash([8, 6]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }
      }

      // 4. Render buildings
      for (const b of Object.values(planet.buildings)) {
        const pt = axialKeyToPixel(b.hexKey, HEX_SIZE);
        ctx.save();
        if (
          overlayMode === 'bottleneck' &&
          b.status !== 'no_power' &&
          b.status !== 'starved' &&
          b.status !== 'blocked' &&
          !b.modifiers.overheated
        ) {
          ctx.globalAlpha = 0.35;
        }
        drawBuildingIcon(ctx, b.type, pt.x, pt.y, HEX_SIZE, timeSec, b, false);
        ctx.restore();

        // Crisp micro recipe pill under active production buildings
        if (b.recipeId && cameraRef.current.zoom >= 0.7) {
          const rec = RECIPES[b.recipeId];
          const label = rec.name.length > 3 ? rec.name.slice(0, 3) : rec.name;
          ctx.font = '600 9.5px "Space Grotesk", "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(label).width + 8;
          ctx.fillStyle = 'rgba(8, 13, 22, 0.85)';
          ctx.fillRect(pt.x - tw / 2, pt.y + HEX_SIZE * 0.44, tw, 13);
          ctx.fillStyle = rec.accentColor;
          ctx.fillText(label, pt.x, pt.y + HEX_SIZE * 0.44 + 10);
        }

        // Thermal badge
        if (overlayMode === 'thermal' && b.modifiers.heat > 0) {
          ctx.fillStyle = b.modifiers.overheated ? '#F87171' : '#FB923C';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`+${b.modifiers.heat}`, pt.x, pt.y - HEX_SIZE * 0.54);
        }

        // Bottleneck pulsing ring
        if (
          overlayMode === 'bottleneck' &&
          (b.status === 'starved' || b.status === 'blocked' || b.status === 'no_power' || b.modifiers.overheated)
        ) {
          const p = 0.5 + 0.5 * Math.sin(timeSec * 5);
          ctx.strokeStyle = b.status === 'blocked' ? `rgba(251, 191, 36, ${0.4 + p * 0.5})` : `rgba(248, 113, 113, ${0.4 + p * 0.55})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, HEX_SIZE * (0.62 + p * 0.08), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 5. Render animated flow packets (adjacency + mag-rails + airlifts)
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.progress += pt.speed * dt;
        if (pt.progress >= 1) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        if (pt.planetId !== planet.id || pt.pts.length < 2) continue;

        let x = 0;
        let y = 0;
        if (pt.isAirlift) {
          const a = pt.pts[0];
          const b = pt.pts[1];
          x = a.x + (b.x - a.x) * pt.progress;
          y = a.y + (b.y - a.y) * pt.progress - Math.sin(pt.progress * Math.PI) * 32;
        } else {
          const totalSegs = pt.pts.length - 1;
          const scaled = pt.progress * totalSegs;
          const idx = Math.min(totalSegs - 1, Math.floor(scaled));
          const t = scaled - idx;
          x = pt.pts[idx].x + (pt.pts[idx + 1].x - pt.pts[idx].x) * t;
          y = pt.pts[idx].y + (pt.pts[idx + 1].y - pt.pts[idx].y) * t;
        }

        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(x, y, pt.isAirlift ? 4.4 : 3.4, 0, Math.PI * 2);
        ctx.fill();
        if (pt.isAirlift) {
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // 6. Launch beams (Solar Sails & Carrier Rockets shooting into space!)
      for (let i = arcsRef.current.length - 1; i >= 0; i--) {
        const arc = arcsRef.current[i];
        arc.progress += dt * (arc.isRocket ? 0.65 : 1.1);
        if (arc.progress >= 1) {
          arcsRef.current.splice(i, 1);
          continue;
        }
        if (arc.planetId !== planet.id) continue;
        const p = arc.progress;
        const ex = arc.x + (arc.isRocket ? 40 * p : 380 * p);
        const ey = arc.y - (arc.isRocket ? 520 * p * p : 260 * p);
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = arc.isRocket ? 4 : 2.2;
        ctx.beginPath();
        ctx.moveTo(arc.x, arc.y);
        ctx.quadraticCurveTo(arc.x + (ex - arc.x) * 0.25, arc.y - 120 * p, ex, ey);
        ctx.stroke();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(ex, ey, arc.isRocket ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Hover ghost preview with live synergy pills
      const hoverKey = hoverRef.current;
      if (hoverKey && planet.tiles[hoverKey]) {
        const hp = axialKeyToPixel(hoverKey, HEX_SIZE);
        if (selectedTool !== 'select' && selectedTool !== 'rail' && selectedTool !== 'demolish' && selectedTool !== 'foundation') {
          const bType = selectedTool as BuildingType;
          const valid = canPlaceBuilding(game, planet.id, hoverKey, bType);
          const def = BUILDINGS[bType];

          // Radius preview for power providers / beacon / radiator
          if (def.powerRadius) {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
            ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
            ctx.lineWidth = 1.5;
            for (const tk of Object.keys(planet.tiles)) {
              if (hexDistanceKeys(hoverKey, tk) <= def.powerRadius) {
                const tp = axialKeyToPixel(tk, HEX_SIZE);
                const cs = hexCorners(tp.x, tp.y, HEX_SIZE - 2);
                ctx.beginPath();
                cs.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
                ctx.closePath();
                ctx.fill();
              }
            }
          }
          if (bType === 'beacon' || bType === 'radiator') {
            const col = bType === 'beacon' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(45, 212, 191, 0.22)';
            for (const nk of neighborKeys(hoverKey)) {
              if (!planet.tiles[nk]) continue;
              const tp = axialKeyToPixel(nk, HEX_SIZE);
              const cs = hexCorners(tp.x, tp.y, HEX_SIZE - 3);
              ctx.beginPath();
              cs.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
              ctx.closePath();
              ctx.fillStyle = col;
              ctx.fill();
            }
          }

          drawBuildingIcon(ctx, bType, hp.x, hp.y, HEX_SIZE, timeSec, undefined, true);

          if (!valid.ok) {
            ctx.strokeStyle = '#F87171';
            ctx.lineWidth = 2.4;
            const cs = hexCorners(hp.x, hp.y, HEX_SIZE - 2);
            ctx.beginPath();
            cs.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
            ctx.closePath();
            ctx.stroke();
          } else {
            // Live synergy pills right above hover ghost!
            const mod = previewPlacementModifiers(planet, hoverKey, bType, game);
            const neighborOverheats = getPlacementHeatWarnings(planet, hoverKey, bType);
            const badges: Array<{ text: string; color: string }> = [];
            for (const d of mod.details) {
              if (d.label === '核心反应堆') continue;
              badges.push({
                text: `${d.label} ${d.deltaText}`,
                color: d.positive ? '#2DD4BF' : '#F87171',
              });
            }
            if (neighborOverheats.length > 0) {
              badges.push({
                text: `警告：${neighborOverheats.length} 座邻格将过热`,
                color: '#FB923C',
              });
            }
            if (badges.length > 0) {
              ctx.font = '600 11px "Space Grotesk", "PingFang SC", sans-serif';
              ctx.textAlign = 'center';
              badges.slice(0, 3).forEach((bg, idx) => {
                const by = hp.y - HEX_SIZE * 0.92 - idx * 20;
                const tw = ctx.measureText(bg.text).width + 14;
                ctx.fillStyle = 'rgba(8, 13, 22, 0.92)';
                ctx.fillRect(hp.x - tw / 2, by - 12, tw, 17);
                ctx.strokeStyle = bg.color;
                ctx.lineWidth = 1;
                ctx.strokeRect(hp.x - tw / 2, by - 12, tw, 17);
                ctx.fillStyle = bg.color;
                ctx.fillText(bg.text, hp.x, by);
              });
            }
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getHexAtClient = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left - rect.width / 2;
    const sy = clientY - rect.top - rect.height / 2;
    const wx = sx / cameraRef.current.zoom - cameraRef.current.x;
    const wy = sy / cameraRef.current.zoom - cameraRef.current.y;
    const { q, r } = pixelToAxial(wx, wy, HEX_SIZE);
    const k = hexKey(q, r);
    const store = useGameStore.getState();
    const planet = store.game.planets[store.game.activePlanetId];
    return planet?.tiles[k] ? k : null;
  };

  return (
    <canvas
      id="hex-game-canvas"
      ref={canvasRef}
      className="hex-canvas"
      onPointerDown={(e) => {
        if (e.button === 1 || e.button === 0) {
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            camX: cameraRef.current.x,
            camY: cameraRef.current.y,
            moved: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={(e) => {
        if (dragRef.current.active) {
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          if (Math.abs(dx) + Math.abs(dy) > 6) {
            dragRef.current.moved = true;
            cameraRef.current.x = dragRef.current.camX + dx / cameraRef.current.zoom;
            cameraRef.current.y = dragRef.current.camY + dy / cameraRef.current.zoom;
          }
        }
        const nextHover = getHexAtClient(e.clientX, e.clientY);
        if (nextHover !== hoverRef.current) {
          hoverRef.current = nextHover;
          useGameStore.getState().setHoveredHex(nextHover);
        }
      }}
      onPointerLeave={() => {
        if (hoverRef.current !== null) {
          hoverRef.current = null;
          useGameStore.getState().setHoveredHex(null);
        }
      }}
      onPointerUp={(e) => {
        if (!dragRef.current.active) return;
        const wasClick = !dragRef.current.moved && e.button === 0;
        dragRef.current.active = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
        if (wasClick) {
          const k = getHexAtClient(e.clientX, e.clientY);
          if (k) {
            if (e.altKey) useGameStore.getState().handleEyedropper(k);
            else useGameStore.getState().handleHexClick(k);
          } else {
            useGameStore.getState().setSelectedHex(null);
          }
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const k = getHexAtClient(e.clientX, e.clientY);
        if (k) useGameStore.getState().handleHexRightClick(k);
      }}
      onWheel={(e) => {
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        cameraRef.current.zoom = Math.max(0.55, Math.min(2.1, cameraRef.current.zoom * factor));
      }}
    />
  );
}
