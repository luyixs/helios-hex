import { BUILDINGS, ITEMS, RECIPES } from '../sim/catalog';
import type { BuildingInstance, BuildingType } from '../sim/types';

function drawHexPoly(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawBuildingIcon(
  ctx: CanvasRenderingContext2D,
  type: BuildingType,
  x: number,
  y: number,
  hexSize: number,
  timeSec: number,
  inst?: BuildingInstance,
  isGhost = false
): void {
  const s = hexSize * 0.56;
  ctx.save();
  ctx.translate(x, y);
  if (isGhost) {
    ctx.globalAlpha = 0.72;
  }

  const def = BUILDINGS[type];
  const isPowered = inst ? inst.modifiers.powered : true;
  const isActive = inst ? inst.status === 'active' || inst.status === 'low_power' : false;
  const spin = isActive || isGhost ? timeSec : 0;

  // Ground contact shadow
  if (!isGhost) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.14, s * 0.88, s * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chassis base pad for industrial coherence
  drawHexPoly(ctx, s * 0.92);
  ctx.fillStyle = isPowered ? '#111A2B' : '#181A20';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = isGhost
    ? def.accentColor
    : inst?.modifiers.overheated
      ? '#F87171'
      : isPowered
        ? 'rgba(148, 163, 184, 0.35)'
        : 'rgba(248, 113, 113, 0.5)';
  ctx.stroke();

  switch (type) {
    case 'core': {
      // Rotating outer brass ring
      ctx.save();
      ctx.rotate(timeSec * 0.35);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner hexagonal reactor
      drawHexPoly(ctx, s * 0.48);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glowing solar heart
      const pulse = 0.85 + 0.15 * Math.sin(timeSec * 3);
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.36 * pulse);
      grad.addColorStop(0, '#FFFBEB');
      grad.addColorStop(0.5, '#F59E0B');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.36 * pulse, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'miner': {
      // Tripod housing
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2);
        ctx.lineTo(Math.cos(a) * s * 0.68, Math.sin(a) * s * 0.68);
        ctx.stroke();
      }
      // Rotating drill bit
      ctx.save();
      ctx.rotate(spin * 2.8);
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const r = i % 2 === 0 ? s * 0.38 : s * 0.18;
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'depot': {
      const w = s * 0.72;
      ctx.fillStyle = '#334155';
      ctx.fillRect(-w * 0.6, -w * 0.55, w * 1.2, w * 1.1);
      ctx.strokeStyle = inst?.uploadToStockpile ? '#38BDF8' : '#94A3B8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-w * 0.6, -w * 0.55, w * 1.2, w * 1.1);
      // Up-arrow glyph when uploading to stockpile
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.28);
      ctx.lineTo(w * 0.26, w * 0.04);
      ctx.lineTo(-w * 0.26, w * 0.04);
      ctx.closePath();
      ctx.fillStyle = inst?.uploadToStockpile ? '#38BDF8' : '#64748B';
      ctx.fill();
      ctx.fillRect(-w * 0.22, w * 0.18, w * 0.44, 2.2);
      break;
    }

    case 'wind_turbine': {
      // Mast hub
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      // 3 sweeping blades
      ctx.save();
      ctx.rotate(timeSec * (inst?.modifiers.powered ? 2.4 : 0.4) + (inst?.hexKey.length ?? 0));
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 3);
        ctx.fillStyle = inst?.modifiers.adjacentWinds ? '#FDBA74' : '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.14, -s * 0.35, 0, -s * 0.78);
        ctx.quadraticCurveTo(-s * 0.08, -s * 0.32, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'thermal_gen': {
      drawHexPoly(ctx, s * 0.58);
      ctx.fillStyle = '#2A1D18';
      ctx.fill();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Dual chimney rings
      const burning = inst ? inst.fuelEnergyLeft > 0 : false;
      ctx.fillStyle = burning ? '#FB923C' : '#475569';
      ctx.beginPath();
      ctx.arc(-s * 0.22, -s * 0.12, s * 0.18, 0, Math.PI * 2);
      ctx.arc(s * 0.22, s * 0.12, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      if (burning) {
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.45);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
        g.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'solar_panel': {
      ctx.fillStyle = '#0F2942';
      ctx.fillRect(-s * 0.62, -s * 0.46, s * 1.24, s * 0.92);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-s * 0.62, -s * 0.46, s * 1.24, s * 0.92);
      // Grid lines
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.lineTo(0, s * 0.46);
      ctx.moveTo(-s * 0.62, 0);
      ctx.lineTo(s * 0.62, 0);
      ctx.moveTo(-s * 0.31, -s * 0.46);
      ctx.lineTo(-s * 0.31, s * 0.46);
      ctx.moveTo(s * 0.31, -s * 0.46);
      ctx.lineTo(s * 0.31, s * 0.46);
      ctx.stroke();
      break;
    }

    case 'power_pylon': {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'radiator': {
      // Cryo fan blades in teal
      ctx.save();
      ctx.rotate(-timeSec * (inst?.modifiers.powered ? 2.6 : 0.2));
      ctx.strokeStyle = '#2DD4BF';
      ctx.lineWidth = 2.1;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.14, Math.sin(a) * s * 0.14);
        ctx.lineTo(Math.cos(a) * s * 0.68, Math.sin(a) * s * 0.68);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48);
        ctx.lineTo(Math.cos(a + 0.35) * s * 0.64, Math.sin(a + 0.35) * s * 0.64);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#CCFBF1';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'smelter': {
      // Glowing arc crucible
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2;
      ctx.stroke();
      const glow = isActive ? 0.78 + 0.22 * Math.sin(timeSec * 6) : 0.35;
      ctx.fillStyle = `rgba(251, 146, 60, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Recipe item color core
      if (inst?.recipeId) {
        ctx.fillStyle = RECIPES[inst.recipeId].accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'assembler': {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-s * 0.52, -s * 0.52, s * 1.04, s * 1.04);
      ctx.save();
      ctx.rotate(spin * 1.5);
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-s * 0.28, -s * 0.28, s * 0.56, s * 0.56);
      ctx.restore();
      if (inst?.recipeId) {
        ctx.fillStyle = RECIPES[inst.recipeId].accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'chem_plant': {
      // Twin pressurized spheres
      ctx.fillStyle = '#0F2A2E';
      ctx.strokeStyle = '#2DD4BF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-s * 0.25, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.25, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inst?.recipeId ? RECIPES[inst.recipeId].accentColor : '#5EEAD4';
      ctx.beginPath();
      ctx.arc(-s * 0.25, 0, s * 0.12, 0, Math.PI * 2);
      ctx.arc(s * 0.25, 0, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'beacon': {
      // Expanding subtle resonance rings in solar amber/teal
      const p = (timeSec * 0.8) % 1;
      ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - p) * 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, s * (0.28 + p * 0.6), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      drawHexPoly(ctx, s * 0.36);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'junction': {
      // Multi-lane crossing interchange
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -s * 0.72, Math.sin(a) * -s * 0.72);
        ctx.lineTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72);
        ctx.stroke();
      }
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    }

    case 'logistics_tower': {
      ctx.fillStyle = '#0C1F33';
      drawHexPoly(ctx, s * 0.72);
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.rotate(timeSec * 0.9);
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lab': {
      // Glowing Matrix Cube in center!
      const color = inst?.recipeId ? RECIPES[inst.recipeId].accentColor : '#38BDF8';
      ctx.save();
      ctx.rotate(spin * 0.7);
      const q = s * 0.44;
      ctx.fillStyle = color;
      ctx.globalAlpha = isGhost ? 0.65 : 0.28;
      ctx.fillRect(-q, -q, q * 2, q * 2);
      ctx.globalAlpha = isGhost ? 0.72 : 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-q, -q, q * 2, q * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'rail_ejector': {
      // Sleek magnetic accelerator barrel angled toward star
      ctx.save();
      ctx.rotate(-0.65 + Math.sin(timeSec * 0.5) * 0.15);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-s * 0.45, -s * 0.18, s * 1.15, s * 0.36);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-s * 0.45, -s * 0.18, s * 1.15, s * 0.36);
      // Coils
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.24);
      ctx.lineTo(0, s * 0.24);
      ctx.moveTo(s * 0.32, -s * 0.24);
      ctx.lineTo(s * 0.32, s * 0.24);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rocket_silo': {
      // Deep launch bay ring + nosecone
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.38);
      ctx.lineTo(s * 0.2, s * 0.26);
      ctx.lineTo(-s * 0.2, s * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(0, s * 0.28, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ray_receiver': {
      const photon = inst?.rayMode === 'photon';
      const c = photon ? '#F8FAFC' : '#F59E0B';
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + timeSec * 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.22, Math.sin(a) * s * 0.22);
        ctx.lineTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62);
        ctx.stroke();
      }
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Progress arc around active machines
  if (!isGhost && inst && inst.progress > 0.01 && inst.type !== 'core') {
    ctx.strokeStyle =
      inst.status === 'overheated'
        ? '#F87171'
        : inst.recipeId
          ? RECIPES[inst.recipeId].accentColor
          : def.accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, inst.progress));
    ctx.stroke();
  }

  // Tiny status badge dot (only for problems so clean layouts stay tranquil)
  if (!isGhost && inst) {
    if (!inst.modifiers.powered && inst.type !== 'core') {
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.arc(s * 0.56, -s * 0.52, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (inst.modifiers.overheated) {
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(s * 0.56, -s * 0.52, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (inst.status === 'blocked') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(s * 0.56, -s * 0.52, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Small ore/item color dot for last produced item inside depots/miners
    if (inst.type === 'miner' && inst.lastProducedItem) {
      ctx.fillStyle = ITEMS[inst.lastProducedItem].color;
      ctx.beginPath();
      ctx.arc(-s * 0.54, s * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
