import { BUILDINGS, ITEMS, RECIPES } from '../sim/catalog';
import type { BuildingInstance, BuildingType, ThemeMode } from '../sim/types';

function drawHexPoly(ctx: CanvasRenderingContext2D, r: number, yScale = 1): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * yScale;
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
  isGhost = false,
  theme: ThemeMode = 'light',
  yScale = 1
): void {
  const s = hexSize * 0.56;
  const isLight = theme === 'light';
  const tilt = 1 - yScale; // 0 in 2D, ~0.38 in 2.5D
  const plinthH = tilt * 14;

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
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.16 * yScale + plinthH * 0.35, s * 0.9, s * 0.8 * yScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Extruded 2.5D plinth skirt under building chassis
  if (plinthH > 1.2) {
    ctx.save();
    ctx.translate(0, plinthH * 0.3);
    drawHexPoly(ctx, s * 0.9, yScale);
    ctx.fillStyle = isLight ? '#CBD5E1' : '#0B1220';
    ctx.fill();
    ctx.restore();
  }

  // Chassis base pad raised slightly in 2.5D
  ctx.translate(0, -plinthH * 0.35);
  drawHexPoly(ctx, s * 0.9, yScale);
  ctx.fillStyle = isLight
    ? isPowered
      ? '#FFFFFF'
      : '#F1F5F9'
    : isPowered
      ? '#111A2B'
      : '#181A20';
  ctx.fill();
  ctx.lineWidth = isLight ? 1.5 : 1.4;
  ctx.strokeStyle = isGhost
    ? def.accentColor
    : inst?.modifiers.overheated
      ? '#DC2626'
      : isPowered
        ? isLight
          ? '#94A3B8'
          : 'rgba(148, 163, 184, 0.38)'
        : '#EF4444';
  ctx.stroke();

  // Accent rim inner highlight
  drawHexPoly(ctx, s * 0.78, yScale);
  ctx.strokeStyle = isLight ? `${def.accentColor}30` : `${def.accentColor}44`;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Slightly compress icon vertically in 2.5D without squashing symbols unreadable
  const iconScaleY = 0.78 + 0.22 * yScale;
  ctx.save();
  ctx.scale(1, iconScaleY);

  switch (type) {
    case 'core': {
      ctx.save();
      ctx.rotate(timeSec * 0.35);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      drawHexPoly(ctx, s * 0.46, 1);
      ctx.fillStyle = isLight ? '#FEF3C7' : '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const pulse = 0.85 + 0.15 * Math.sin(timeSec * 3);
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.34 * pulse);
      grad.addColorStop(0, '#FFFBEB');
      grad.addColorStop(0.55, '#F59E0B');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34 * pulse, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'vertical_lift': {
      const isUp = !inst || inst.liftDirection === 'up';
      const col = isUp ? '#2563EB' : '#059669';
      // Elevator shaft frame
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88);
      ctx.fillStyle = isLight ? `${col}18` : `${col}30`;
      ctx.fillRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88);
      // Animated chevrons (up or down)
      const shift = ((timeSec * 1.8) % 1) * s * 0.24 * (isUp ? -1 : 1);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const offset of [-s * 0.14, s * 0.16]) {
        const cy = offset + shift;
        ctx.beginPath();
        if (isUp) {
          ctx.moveTo(-s * 0.24, cy + s * 0.1);
          ctx.lineTo(0, cy - s * 0.12);
          ctx.lineTo(s * 0.24, cy + s * 0.1);
        } else {
          ctx.moveTo(-s * 0.24, cy - s * 0.1);
          ctx.lineTo(0, cy + s * 0.12);
          ctx.lineTo(s * 0.24, cy - s * 0.1);
        }
        ctx.stroke();
      }
      break;
    }

    case 'splitter': {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.48, 0);
      ctx.lineTo(0, 0);
      ctx.lineTo(s * 0.42, -s * 0.34);
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.42, s * 0.34);
      ctx.stroke();
      ctx.fillStyle = inst?.filterItem ? ITEMS[inst.filterItem].color : '#0284C7';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'merger': {
      ctx.strokeStyle = '#0891B2';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 0.34);
      ctx.lineTo(0, 0);
      ctx.lineTo(s * 0.48, 0);
      ctx.moveTo(-s * 0.42, s * 0.34);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#0891B2';
      ctx.beginPath();
      ctx.moveTo(s * 0.48, 0);
      ctx.lineTo(s * 0.22, -s * 0.18);
      ctx.lineTo(s * 0.22, s * 0.18);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'dispatch_dock': {
      // ERP Outbound Shipping Bay
      ctx.fillStyle = isLight ? '#ECFDF5' : '#064E3B';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.fillRect(-s * 0.5, -s * 0.36, s * 1.0, s * 0.72);
      ctx.strokeRect(-s * 0.5, -s * 0.36, s * 1.0, s * 0.72);
      // Outbound arrow
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, 0);
      ctx.lineTo(s * 0.28, 0);
      ctx.moveTo(s * 0.08, -s * 0.18);
      ctx.lineTo(s * 0.28, 0);
      ctx.lineTo(s * 0.08, s * 0.18);
      ctx.stroke();
      break;
    }

    case 'miner': {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.18, Math.sin(a) * s * 0.18);
        ctx.lineTo(Math.cos(a) * s * 0.64, Math.sin(a) * s * 0.64);
        ctx.stroke();
      }
      ctx.save();
      ctx.rotate(spin * 2.8);
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const r = i % 2 === 0 ? s * 0.36 : s * 0.16;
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
      ctx.fillStyle = isLight ? '#E2E8F0' : '#334155';
      ctx.strokeStyle = isLight ? '#475569' : '#94A3B8';
      ctx.lineWidth = 1.6;
      const box = s * 0.56;
      ctx.fillRect(-box, -box * 0.72, box * 2, box * 1.44);
      ctx.strokeRect(-box, -box * 0.72, box * 2, box * 1.44);
      ctx.beginPath();
      ctx.moveTo(-box, 0);
      ctx.lineTo(box, 0);
      ctx.moveTo(0, -box * 0.72);
      ctx.lineTo(0, box * 0.72);
      ctx.stroke();
      if (inst?.uploadToStockpile) {
        ctx.fillStyle = '#059669';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'wind_turbine': {
      ctx.fillStyle = isLight ? '#0D9488' : '#5EEAD4';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.rotate(timeSec * (isPowered ? 2.4 : 0.4));
      ctx.strokeStyle = isLight ? '#0F766E' : '#99F6E4';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * s * 0.66, Math.sin(a) * s * 0.66);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'thermal_gen': {
      ctx.fillStyle = isLight ? '#FEF3C7' : '#291D16';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-s * 0.52, -s * 0.44, s * 1.04, s * 0.88);
      ctx.strokeRect(-s * 0.52, -s * 0.44, s * 1.04, s * 0.88);
      const glow = isActive ? 0.65 + 0.35 * Math.sin(timeSec * 8) : 0.25;
      ctx.fillStyle = `rgba(234, 88, 12, ${glow})`;
      ctx.fillRect(-s * 0.34, -s * 0.22, s * 0.68, s * 0.44);
      break;
    }

    case 'geothermal_gen': {
      // Magma core heat exchanger
      ctx.fillStyle = isLight ? '#FEE2E2' : '#450A0A';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2;
      drawHexPoly(ctx, s * 0.56, 1);
      ctx.fill();
      ctx.stroke();
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 4.2);
      ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'solar_panel': {
      ctx.fillStyle = isLight ? '#1E3A8A' : '#1E3A8A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-s * 0.58, -s * 0.44, s * 1.16, s * 0.88);
      ctx.strokeRect(-s * 0.58, -s * 0.44, s * 1.16, s * 0.88);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 1;
      for (const ox of [-s * 0.2, s * 0.2]) {
        ctx.beginPath();
        ctx.moveTo(ox, -s * 0.44);
        ctx.lineTo(ox, s * 0.44);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-s * 0.58, 0);
      ctx.lineTo(s * 0.58, 0);
      ctx.stroke();
      break;
    }

    case 'battery_bank': {
      ctx.fillStyle = isLight ? '#F0FDF4' : '#052E16';
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-s * 0.5, -s * 0.44, s * 1.0, s * 0.88);
      ctx.strokeRect(-s * 0.5, -s * 0.44, s * 1.0, s * 0.88);
      // 3 charge bars
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-s * 0.36 + i * s * 0.27, -s * 0.24, s * 0.18, s * 0.48);
      }
      break;
    }

    case 'power_pylon': {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.62);
      ctx.lineTo(-s * 0.44, s * 0.44);
      ctx.lineTo(s * 0.44, s * 0.44);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -s * 0.48, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'substation': {
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2;
      ctx.strokeRect(-s * 0.5, -s * 0.44, s * 1.0, s * 0.88);
      // Twin coils
      for (const ox of [-s * 0.22, s * 0.22]) {
        ctx.fillStyle = isLight ? '#DBEAFE' : '#1E3A8A';
        ctx.beginPath();
        ctx.arc(ox, 0, s * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, 0);
      ctx.lineTo(s * 0.22, 0);
      ctx.stroke();
      break;
    }

    case 'radiator': {
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.48, i * s * 0.18);
        ctx.lineTo(s * 0.48, i * s * 0.18);
        ctx.stroke();
      }
      ctx.fillStyle = '#14B8A6';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'smelter': {
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isActive ? '#F97316' : isLight ? '#FFEDD5' : '#431407';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      if (isActive) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'assembler': {
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.9;
      ctx.strokeRect(-s * 0.5, -s * 0.5, s * 1.0, s * 1.0);
      ctx.save();
      ctx.rotate(spin * 1.6);
      ctx.strokeStyle = isLight ? '#1D4ED8' : '#60A5FA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24);
        ctx.lineTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'flex_cell': {
      // Flexible Manufacturing Cell: dual concentric hex + robotic arm
      drawHexPoly(ctx, s * 0.56, 1);
      ctx.strokeStyle = '#0891B2';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.rotate(spin * 2.2);
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, 0);
      ctx.lineTo(s * 0.32, 0);
      ctx.moveTo(0, -s * 0.32);
      ctx.lineTo(0, s * 0.32);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#0891B2';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'chem_plant': {
      for (const ox of [-s * 0.24, s * 0.24]) {
        ctx.fillStyle = isLight ? '#DCFCE7' : '#064E3B';
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox, 0, s * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.24, -s * 0.26);
      ctx.lineTo(s * 0.24, -s * 0.26);
      ctx.stroke();
      break;
    }

    case 'beacon': {
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 3.5);
      ctx.strokeStyle = `rgba(217, 119, 6, ${pulse})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.38);
      ctx.lineTo(s * 0.32, 0);
      ctx.lineTo(0, s * 0.38);
      ctx.lineTo(-s * 0.32, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'qc_station': {
      // QMS Optical Inspection Station
      ctx.fillStyle = isLight ? '#ECFDF5' : '#064E3B';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Checkmark
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, 0);
      ctx.lineTo(-s * 0.04, s * 0.18);
      ctx.lineTo(s * 0.26, -s * 0.18);
      ctx.stroke();
      break;
    }

    case 'maint_bay': {
      // TPM Maintenance Bay
      ctx.fillStyle = isLight ? '#EFF6FF' : '#1E3A8A';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.fillRect(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92);
      ctx.strokeRect(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92);
      // Cross / service icon
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(-s * 0.1, -s * 0.28, s * 0.2, s * 0.56);
      ctx.fillRect(-s * 0.28, -s * 0.1, s * 0.56, s * 0.2);
      break;
    }

    case 'logistics_tower': {
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lab': {
      const matColor =
        inst?.recipeId && RECIPES[inst.recipeId] ? RECIPES[inst.recipeId].accentColor : '#2563EB';
      ctx.strokeStyle = matColor;
      ctx.lineWidth = 2;
      drawHexPoly(ctx, s * 0.58, 1);
      ctx.stroke();
      ctx.fillStyle = matColor;
      ctx.globalAlpha = isGhost ? 0.5 : isActive ? 0.85 : 0.45;
      drawHexPoly(ctx, s * 0.34, 1);
      ctx.fill();
      ctx.globalAlpha = isGhost ? 0.72 : 1;
      break;
    }

    case 'rail_ejector': {
      ctx.save();
      ctx.rotate(-Math.PI / 5);
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.14);
      ctx.lineTo(s * 0.58, -s * 0.14);
      ctx.moveTo(-s * 0.5, s * 0.14);
      ctx.lineTo(s * 0.58, s * 0.14);
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(-s * 0.22, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'rocket_silo': {
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isLight ? '#FFEDD5' : '#431407';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.lineTo(s * 0.2, s * 0.16);
      ctx.lineTo(-s * 0.2, s * 0.16);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'ray_receiver': {
      const col = inst?.rayMode === 'photon' ? '#7C3AED' : '#D97706';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore(); // undo iconScaleY

  // Production progress ring
  if (inst && !isGhost && inst.progress > 0.02 && inst.status === 'active') {
    const r = s * 0.84;
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * yScale, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * inst.progress);
    ctx.stroke();
  }

  // Tier Badge (Mk.II / Mk.III)
  if (inst && !isGhost && inst.tier > 1) {
    const badge = inst.tier === 3 ? 'III' : 'II';
    ctx.fillStyle = inst.tier === 3 ? '#D97706' : '#2563EB';
    ctx.beginPath();
    ctx.roundRect(s * 0.28, -s * 0.86 * yScale, s * 0.56, s * 0.36, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(8, Math.round(hexSize * 0.2))}px var(--font-mono, monospace)`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, s * 0.56, -s * 0.68 * yScale);
  }

  // Recipe output badge dot (bottom-right)
  if (inst && !isGhost && inst.recipeId && RECIPES[inst.recipeId]) {
    const outKey = Object.keys(RECIPES[inst.recipeId].outputs)[0] as keyof typeof ITEMS | undefined;
    if (outKey && ITEMS[outKey]) {
      ctx.fillStyle = ITEMS[outKey].color;
      ctx.strokeStyle = isLight ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.44 * yScale, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Alert status badge (top-left)
  if (inst && !isGhost) {
    let alertColor: string | null = null;
    if (inst.modifiers.overheated) alertColor = '#DC2626';
    else if (!inst.modifiers.powered && def.powerDemandMW > 0) alertColor = '#EF4444';
    else if (inst.status === 'blocked') alertColor = '#D97706';

    if (alertColor) {
      ctx.fillStyle = alertColor;
      ctx.strokeStyle = isLight ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-s * 0.58, -s * 0.48 * yScale, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}
