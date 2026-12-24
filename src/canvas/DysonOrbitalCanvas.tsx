import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

interface DysonOrbitalCanvasProps {
  compact?: boolean;
}

export function DysonOrbitalCanvas({ compact = false }: DysonOrbitalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    // Precompute geodesic latitude/longitude nodes for Dyson shell sphere
    const shellNodes: Array<{ lat: number; lon: number }> = [];
    const rings = 5;
    for (let i = 1; i < rings; i++) {
      const lat = -Math.PI / 2 + (Math.PI * i) / rings;
      const cols = Math.max(6, Math.round(Math.cos(lat) * 12));
      for (let j = 0; j < cols; j++) {
        shellNodes.push({ lat, lon: (Math.PI * 2 * j) / cols });
      }
    }

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const t = now / 1000;
      const { dyson } = useGameStore.getState().game;
      const cx = w / 2;
      const cy = h / 2;
      const starR = compact ? Math.min(w, h) * 0.22 : Math.min(w, h) * 0.16;
      const swarmR = starR * 2.1;
      const shellR = starR * 1.62;

      ctx.clearRect(0, 0, w, h);

      // Deep background for large modal view
      if (!compact) {
        const bg = ctx.createRadialGradient(cx, cy, starR * 0.5, cx, cy, Math.max(w, h) * 0.6);
        bg.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
        bg.addColorStop(0.5, 'rgba(15, 23, 42, 0.55)');
        bg.addColorStop(1, 'rgba(8, 13, 22, 1)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }

      // Draw orbital guide rings
      const inclinations = [0.35, -0.52, 0.9];
      inclinations.forEach((inc, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(inc + idx * 0.3);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, swarmR + idx * (compact ? 3 : 18), (swarmR + idx * (compact ? 3 : 18)) * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Back half of Dyson shell nodes
      const visibleShellCount = Math.round(dyson.shellProgress * shellNodes.length);
      const drawShellHalf = (front: boolean) => {
        for (let i = 0; i < shellNodes.length; i++) {
          const n = shellNodes[i];
          const lon = n.lon + t * 0.28;
          const x3 = Math.cos(n.lat) * Math.cos(lon);
          const y3 = Math.sin(n.lat);
          const z3 = Math.cos(n.lat) * Math.sin(lon);
          if ((z3 >= 0) !== front) continue;

          const px = cx + x3 * shellR;
          const py = cy + y3 * shellR;
          const filled = i < visibleShellCount;
          if (filled) {
            ctx.fillStyle = front ? 'rgba(56, 189, 248, 0.78)' : 'rgba(56, 189, 248, 0.3)';
            ctx.strokeStyle = front ? '#F59E0B' : 'rgba(245, 158, 11, 0.35)';
            ctx.lineWidth = compact ? 0.8 : 1.3;
            ctx.beginPath();
            const pr = compact ? 2.6 : 11;
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI / 3) * k;
              const hx = px + Math.cos(a) * pr;
              const hy = py + Math.sin(a) * pr;
              if (k === 0) ctx.moveTo(hx, hy);
              else ctx.lineTo(hx, hy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (!compact) {
            ctx.fillStyle = front ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.08)';
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      drawShellHalf(false);

      // Central star corona
      const pulse = 1 + 0.04 * Math.sin(t * 2.6);
      const corona = ctx.createRadialGradient(cx, cy, starR * 0.2, cx, cy, starR * 1.9 * pulse);
      corona.addColorStop(0, '#FFFBEB');
      corona.addColorStop(0.4, '#F59E0B');
      corona.addColorStop(0.68, 'rgba(249, 115, 22, 0.32)');
      corona.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, starR * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(cx, cy, starR * 0.92, 0, Math.PI * 2);
      ctx.fill();

      drawShellHalf(true);

      // Orbiting Solar Sails (scaled smoothly with sailsInOrbit)
      const visualSails = Math.min(compact ? 18 : 120, Math.max(0, Math.round(dyson.sailsInOrbit)));
      for (let i = 0; i < visualSails; i++) {
        const ringIdx = i % 3;
        const angle = (i * 2.39996) + t * (0.45 + ringIdx * 0.14);
        const rx = swarmR + ringIdx * (compact ? 3 : 18);
        const ry = rx * 0.32;
        const inc = inclinations[ringIdx] + ringIdx * 0.3;
        const lx = Math.cos(angle) * rx;
        const ly = Math.sin(angle) * ry;
        const sx = cx + lx * Math.cos(inc) - ly * Math.sin(inc);
        const sy = cy + lx * Math.sin(inc) + ly * Math.cos(inc);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(sx, sy, compact ? 1.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [compact]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
}
