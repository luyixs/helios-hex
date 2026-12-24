import { ITEMS } from '../sim/catalog';
import type { ItemId, ThemeMode } from '../sim/types';

/**
 * Draws a distinct, recognizable miniature item glyph on the 60 FPS Canvas
 * (used for cargo riding L0/L1 conveyor belts and building recipe badges).
 */
export function drawCanvasItemGlyph(
  ctx: CanvasRenderingContext2D,
  item: ItemId,
  x: number,
  y: number,
  radius: number,
  theme: ThemeMode = 'light'
): void {
  const def = ITEMS[item];
  const color = def?.color ?? '#2563EB';
  const r = radius;

  ctx.save();
  ctx.translate(x, y);

  // Crisp backing halo so items pop on both Light & Dark conveyor decks
  ctx.fillStyle = theme === 'light' ? '#FFFFFF' : '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, r + 1.4, 0, Math.PI * 2);
  ctx.fill();

  switch (def?.category) {
    case 'ore': {
      // Faceted rock polygon
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, -r * 0.3);
      ctx.lineTo(r * 0.65, r * 0.85);
      ctx.lineTo(-r * 0.75, r * 0.75);
      ctx.lineTo(-r * 0.9, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.55, -r * 0.15);
      ctx.lineTo(-r * 0.4, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'material': {
      // Chamfered ingot bar
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.25);
      ctx.lineTo(r * 0.25, -r * 0.85);
      ctx.lineTo(r * 0.95, r * 0.15);
      ctx.lineTo(-r * 0.2, r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }
    case 'matrix': {
      // Glowing isometric cube
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dyson': {
      // Diamond sail / rocket cone
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      // Component (gear / PCB / processor): rounded square with inner pin
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64, 1.8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
