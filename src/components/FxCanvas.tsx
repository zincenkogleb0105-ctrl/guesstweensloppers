import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface FxCanvasHandle {
  boom: (x: number, y: number) => void;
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
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  c: string;
}

const BOOM_COLORS = ['#facc15', '#f43f5e', '#38bdf8', '#4ade80', '#e879f9'];

export const FxCanvas = forwardRef<FxCanvasHandle, FxCanvasProps>(
  ({ snowCount, snowSpeed }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const flakesRef = useRef<Flake[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const snowSpeedRef = useRef(snowSpeed);

    useEffect(() => {
      snowSpeedRef.current = snowSpeed;
    }, [snowSpeed]);

    useImperativeHandle(ref, () => ({
      boom(x: number, y: number) {
        for (let i = 0; i < 36; i++) {
          const a = (Math.PI * 2 * i) / 36;
          const sp = Math.random() * 4 + 2;
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 45,
            c: BOOM_COLORS[i % BOOM_COLORS.length],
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
          r: Math.random() * 3 + 1.5,
          d: Math.random() + 0.5,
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

      let rafId = 0;
      const loop = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';

        const flakes = flakesRef.current;
        const speed = snowSpeedRef.current;
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
          f.y += f.d * speed;
          if (f.y > canvas.height) {
            f.y = -5;
            f.x = Math.random() * canvas.width;
          }
        }

        const parts = particlesRef.current;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.08;
          p.life--;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
          if (p.life <= 0) {
            parts.splice(i, 1);
          }
        }

        rafId = window.requestAnimationFrame(loop);
      };

      rafId = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(rafId);
    }, []);

    return <canvas id="fxCanvas" ref={canvasRef} />;
  }
);

FxCanvas.displayName = 'FxCanvas';
