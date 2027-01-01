import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { startFixedLoop } from '../utils/fixedLoop';
import { playFireworkSound } from '../audio/soundEngine';

export interface FxCanvasHandle {
  boom: (x: number, y: number, big?: boolean) => void;
}

interface FxCanvasProps {
  snowCount: number;
  snowSpeed: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  d: number;
  phase: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  c: string;
  size: number;
  sparkle: boolean;
}

interface FlashRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

const PALETTES = [
  ['#fff7cc', '#facc15', '#fb923c', '#f43f5e'],
  ['#e0f2fe', '#38bdf8', '#818cf8', '#e879f9'],
  ['#fef9c3', '#4ade80', '#2dd4bf', '#38bdf8'],
  ['#ffe4e6', '#fb7185', '#facc15', '#ffffff'],
];

export const FxCanvas = forwardRef<FxCanvasHandle, FxCanvasProps>(
  ({ snowCount, snowSpeed }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const flakesRef = useRef<Flake[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const flashesRef = useRef<FlashRing[]>([]);
    const snowSpeedRef = useRef(snowSpeed);
    const timeRef = useRef(0);

    useEffect(() => {
      snowSpeedRef.current = snowSpeed;
    }, [snowSpeed]);

    useImperativeHandle(ref, () => ({
      boom(x: number, y: number, big = false) {
        const pan = (x / Math.max(1, window.innerWidth)) * 2 - 1;
        playFireworkSound(pan, big);

        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        const count = big ? 68 : 48;

        // Bright core flash ring
        flashesRef.current.push({
          x,
          y,
          r: 8,
          maxR: big ? 130 : 88,
          life: 26,
          maxLife: 26,
          color: palette[1],
        });

        // Outer radial shell
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
          const speed = (big ? 5.6 : 4.2) * (0.55 + Math.random() * 0.65);
          const maxLife = (big ? 115 : 85) + Math.floor(Math.random() * 40);
          particlesRef.current.push({
            x,
            y,
            px: x,
            py: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: maxLife,
            maxLife,
            c: palette[i % palette.length],
            size: 1.8 + Math.random() * 2.2,
            sparkle: i % 3 === 0,
          });
        }

        // Inner golden willow core
        const coreCount = big ? 28 : 18;
        for (let i = 0; i < coreCount; i++) {
          const angle = (Math.PI * 2 * i) / coreCount + Math.random() * 0.25;
          const speed = (big ? 2.8 : 2.1) * (0.4 + Math.random() * 0.8);
          const maxLife = 60 + Math.floor(Math.random() * 35);
          particlesRef.current.push({
            x,
            y,
            px: x,
            py: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: maxLife,
            maxLife,
            c: '#fff7d6',
            size: 1.4 + Math.random() * 1.4,
            sparkle: true,
          });
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const initSnow = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        flakesRef.current = Array.from({ length: snowCount }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 2.8 + 1,
          d: Math.random() * 0.85 + 0.45,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.35 + Math.random() * 0.55,
        }));
      };
      initSnow();
      window.addEventListener('resize', initSnow);
      return () => window.removeEventListener('resize', initSnow);
    }, [snowCount]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      return startFixedLoop(
        () => {
          // 120 Hz physics tick
          timeRef.current += 0.015;
          const t = timeRef.current;
          const flakes = flakesRef.current;
          const speed = snowSpeedRef.current;

          for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.y += f.d * speed * 0.48;
            f.x += Math.sin(t + f.phase) * 0.22 * (0.6 + f.d * 0.4);
            if (f.y > canvas.height + 6) {
              f.y = -6;
              f.x = Math.random() * canvas.width;
            }
            if (f.x < -8) f.x = canvas.width + 8;
            else if (f.x > canvas.width + 8) f.x = -8;
          }

          const flashes = flashesRef.current;
          for (let i = flashes.length - 1; i >= 0; i--) {
            const fl = flashes[i];
            fl.life--;
            const p = 1 - fl.life / fl.maxLife;
            fl.r = 8 + (fl.maxR - 8) * Math.pow(p, 0.55);
            if (fl.life <= 0) flashes.splice(i, 1);
          }

          const parts = particlesRef.current;
          for (let i = parts.length - 1; i >= 0; i--) {
            const p = parts[i];
            p.px = p.x;
            p.py = p.y;
            p.vx *= 0.986;
            p.vy *= 0.986;
            p.vy += 0.032;
            p.x += p.vx * 0.55;
            p.y += p.vy * 0.55;
            p.life--;
            if (p.life <= 0) {
              parts.splice(i, 1);
            }
          }
        },
        () => {
          // Locked 60 FPS render
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Snowflakes with soft winter depth
          const flakes = flakesRef.current;
          for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            ctx.fillStyle = `rgba(241, 245, 255, ${f.alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Additive firework glow layer
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          const flashes = flashesRef.current;
          for (let i = 0; i < flashes.length; i++) {
            const fl = flashes[i];
            const ratio = fl.life / fl.maxLife;
            const grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.r);
            grad.addColorStop(0, `rgba(255, 250, 220, ${(ratio * 0.55).toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(250, 204, 21, ${(ratio * 0.22).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
            ctx.fill();
          }

          const parts = particlesRef.current;
          ctx.lineCap = 'round';
          for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            const ratio = Math.max(0, p.life / p.maxLife);
            const twinkle = p.sparkle && ratio < 0.45 && Math.random() > 0.65 ? 0.3 : 1;
            const alpha = Math.pow(ratio, 0.8) * twinkle;

            // Luminous spark streak
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = p.c;
            ctx.lineWidth = p.size * 1.1;
            ctx.beginPath();
            ctx.moveTo(p.px - p.vx * 1.9, p.py - p.vy * 1.9);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            // Glowing tip
            ctx.globalAlpha = alpha;
            ctx.fillStyle = ratio > 0.72 ? '#ffffff' : p.c;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.55 + ratio * 0.45), 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      );
    }, []);

    return <canvas id="fxCanvas" ref={canvasRef} />;
  }
);

FxCanvas.displayName = 'FxCanvas';
