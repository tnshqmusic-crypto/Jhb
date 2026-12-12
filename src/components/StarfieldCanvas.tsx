import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  depth: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  speed: number;
  hue: 'gold' | 'white' | 'violet' | 'cyan';
}

interface NebulaPuff {
  xPct: number;
  yPct: number;
  rPct: number;
  driftPhase: number;
  driftSpeed: number;
  colorDark: string;
  colorLight: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let stars: Star[] = [];
    let shooter: ShootingStar | null = null;
    let nextShooterAt = performance.now() + 4500;
    let scrollY = window.scrollY || 0;
    let smoothScroll = scrollY;
    let rafId = 0;

    const pointer = { x: -9999, y: -9999, nx: 0, ny: 0, active: false };
    const smoothPtr = { nx: 0, ny: 0 };

    const nebulae: NebulaPuff[] = [
      {
        xPct: 0.16,
        yPct: 0.24,
        rPct: 0.44,
        driftPhase: 0.4,
        driftSpeed: 0.00011,
        colorDark: 'rgba(104, 58, 178, 0.20)',
        colorLight: 'rgba(46, 74, 152, 0.065)',
      },
      {
        xPct: 0.84,
        yPct: 0.18,
        rPct: 0.46,
        driftPhase: 2.1,
        driftSpeed: 0.00008,
        colorDark: 'rgba(208, 160, 56, 0.16)',
        colorLight: 'rgba(204, 154, 56, 0.085)',
      },
      {
        xPct: 0.56,
        yPct: 0.62,
        rPct: 0.48,
        driftPhase: 4.0,
        driftSpeed: 0.00007,
        colorDark: 'rgba(32, 108, 158, 0.18)',
        colorLight: 'rgba(138, 24, 48, 0.035)',
      },
    ];

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.nx = e.clientX / Math.max(1, width) - 0.5;
      pointer.ny = e.clientY / Math.max(1, height) - 0.5;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(220, Math.max(90, Math.floor((width * height) / 6400)));
      stars = Array.from({ length: count }, () => {
        const roll = Math.random();
        const depth = roll < 0.55 ? 0.25 + Math.random() * 0.22 : roll < 0.85 ? 0.52 + Math.random() * 0.22 : 0.82 + Math.random() * 0.28;
        const cRoll = Math.random();
        const hue: Star['hue'] =
          cRoll < 0.45 ? 'gold' : cRoll < 0.78 ? 'white' : cRoll < 0.91 ? 'cyan' : 'violet';
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          depth,
          vx: (Math.random() - 0.5) * 0.055 * depth,
          vy: (Math.random() - 0.5) * 0.04 * depth,
          r: (Math.random() * 1.15 + 0.35) * (0.6 + depth * 0.8),
          phase: Math.random() * Math.PI * 2,
          speed: 0.0005 + Math.random() * 0.0014,
          hue,
        };
      });
    };

    const draw = (now: number) => {
      const isCosmos = document.documentElement.getAttribute('data-theme') === 'cosmos';
      ctx.clearRect(0, 0, width, height);

      if (!reduceMotion) {
        smoothScroll += (scrollY - smoothScroll) * 0.07;
        smoothPtr.nx += ((pointer.active ? pointer.nx : 0) - smoothPtr.nx) * 0.04;
        smoothPtr.ny += ((pointer.active ? pointer.ny : 0) - smoothPtr.ny) * 0.04;
      }

      // Soft celestial nebula / warm atmospheric washes
      const maxDim = Math.max(width, height);
      for (const n of nebulae) {
        const dx = reduceMotion ? 0 : Math.sin(now * n.driftSpeed + n.driftPhase) * 26;
        const dy = reduceMotion ? 0 : Math.cos(now * n.driftSpeed * 0.8 + n.driftPhase) * 18;
        const cx = width * n.xPct + dx - smoothPtr.nx * 24;
        const cy = height * n.yPct + dy - smoothPtr.ny * 18;
        const radius = maxDim * n.rPct;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        const col = isCosmos ? n.colorDark : n.colorLight;
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Project stars with subtle scroll + cursor parallax
      const projected: Array<{ s: Star; sx: number; sy: number }> = [];
      for (const s of stars) {
        if (!reduceMotion) {
          s.x = (s.x + s.vx + width) % width;
          s.y = (s.y + s.vy + height) % height;
        }
        const parX = -smoothPtr.nx * s.depth * 30;
        const parY = -smoothPtr.ny * s.depth * 20 - smoothScroll * s.depth * 0.075;
        const sx = ((s.x + parX) % width + width) % width;
        const sy = ((s.y + parY) % height + height) % height;
        projected.push({ s, sx, sy });
      }

      // Interactive cursor constellations (sapphire-gold on light ivory, radiant gold on cosmos!)
      if (!reduceMotion && pointer.active) {
        const nearby: Array<{ sx: number; sy: number }> = [];
        for (const p of projected) {
          if (p.s.depth < 0.42) continue;
          const dist = Math.hypot(p.sx - pointer.x, p.sy - pointer.y);
          if (dist < 150) {
            nearby.push({ sx: p.sx, sy: p.sy });
            const alpha = (1 - dist / 150) * (isCosmos ? 0.30 : 0.22);
            ctx.strokeStyle = isCosmos
              ? `rgba(230, 194, 110, ${alpha})`
              : `rgba(154, 108, 24, ${alpha})`;
            ctx.lineWidth = 0.72;
            ctx.beginPath();
            ctx.moveTo(p.sx, p.sy);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
        for (let i = 0; i < nearby.length; i++) {
          for (let j = i + 1; j < nearby.length; j++) {
            const d = Math.hypot(nearby[i].sx - nearby[j].sx, nearby[i].sy - nearby[j].sy);
            if (d < 102) {
              const a = (1 - d / 102) * (isCosmos ? 0.18 : 0.14);
              ctx.strokeStyle = isCosmos
                ? `rgba(230, 194, 110, ${a})`
                : `rgba(27, 40, 84, ${a})`;
              ctx.lineWidth = 0.55;
              ctx.beginPath();
              ctx.moveTo(nearby[i].sx, nearby[i].sy);
              ctx.lineTo(nearby[j].sx, nearby[j].sy);
              ctx.stroke();
            }
          }
        }
      }

      // Draw stars/motes
      for (const p of projected) {
        const twinkle = reduceMotion
          ? 0.7
          : 0.34 + 0.66 * Math.abs(Math.sin(p.s.phase + now * p.s.speed));
        const alpha = twinkle * (isCosmos ? 0.45 + p.s.depth * 0.52 : 0.26 + p.s.depth * 0.34);

        if (isCosmos) {
          ctx.fillStyle =
            p.s.hue === 'gold'
              ? `rgba(246, 218, 152, ${alpha})`
              : p.s.hue === 'cyan'
                ? `rgba(176, 224, 248, ${alpha})`
                : p.s.hue === 'violet'
                  ? `rgba(208, 190, 246, ${alpha})`
                  : `rgba(244, 241, 236, ${alpha})`;
        } else {
          ctx.fillStyle =
            p.s.hue === 'gold'
              ? `rgba(168, 120, 32, ${alpha})`
              : `rgba(38, 56, 116, ${alpha * 0.75})`;
        }

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional golden shooting star
      if (!reduceMotion && now >= nextShooterAt && !shooter) {
        shooter = {
          x: Math.random() * width * 0.76 + width * 0.18,
          y: Math.random() * height * 0.32,
          vx: -4.2 - Math.random() * 2.0,
          vy: 1.9 + Math.random() * 1.1,
          life: 0,
          maxLife: 48,
        };
        nextShooterAt = now + 7600 + Math.random() * 6800;
      }

      if (shooter) {
        shooter.x += shooter.vx;
        shooter.y += shooter.vy;
        shooter.life += 1;
        const alpha = Math.sin((shooter.life / shooter.maxLife) * Math.PI);
        const tailX = shooter.x - shooter.vx * 22;
        const tailY = shooter.y - shooter.vy * 22;
        const grad = ctx.createLinearGradient(shooter.x, shooter.y, tailX, tailY);
        if (isCosmos) {
          grad.addColorStop(0, `rgba(255, 248, 224, ${alpha})`);
          grad.addColorStop(0.4, `rgba(230, 194, 110, ${alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(230, 194, 110, 0)');
        } else {
          grad.addColorStop(0, `rgba(154, 108, 24, ${alpha * 0.65})`);
          grad.addColorStop(0.4, `rgba(201, 151, 56, ${alpha * 0.25})`);
          grad.addColorStop(1, 'rgba(201, 151, 56, 0)');
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(shooter.x, shooter.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        if (shooter.life >= shooter.maxLife) shooter = null;
      }

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw(performance.now());
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
