import { useEffect, useRef, useState } from 'react';
import { playSfx } from '../audio/soundEngine';

interface GillaGameProps {
  active: boolean;
  godMode: boolean;
  jumpPower: number;
  listenerSpeed: number;
  explodeTrigger: number;
  onBoom: () => void;
}

interface Bell {
  x: number;
  y: number;
  r: boolean;
}

const PLATFORMS = [
  { x: 0, y: 305, w: 760, h: 35 },
  { x: 140, y: 225, w: 160, h: 14 },
  { x: 360, y: 165, w: 170, h: 14 },
  { x: 560, y: 225, w: 160, h: 14 },
];

export function GillaGame({
  active,
  godMode,
  jumpPower,
  listenerSpeed,
  explodeTrigger,
  onBoom,
}: GillaGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bellsCount, setBellsCount] = useState(0);

  const godRef = useRef(godMode);
  const jumpRef = useRef(jumpPower);
  const speedRef = useRef(listenerSpeed);
  const onBoomRef = useRef(onBoom);

  const keysRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef({
    gp: { x: 70, y: 260, vx: 0, vy: 0, r: 15, g: false },
    gm: { x: 700, y: 285 },
    bells: [
      { x: 220, y: 200, r: false },
      { x: 445, y: 140, r: false },
      { x: 640, y: 200, r: false },
    ] as Bell[],
    win: false,
    lose: false,
  });

  useEffect(() => {
    godRef.current = godMode;
  }, [godMode]);

  useEffect(() => {
    jumpRef.current = jumpPower;
  }, [jumpPower]);

  useEffect(() => {
    speedRef.current = listenerSpeed;
  }, [listenerSpeed]);

  useEffect(() => {
    onBoomRef.current = onBoom;
  }, [onBoom]);

  const resetGame = () => {
    stateRef.current = {
      gp: { x: 70, y: 260, vx: 0, vy: 0, r: 15, g: false },
      gm: { x: 700, y: 285 },
      bells: [
        { x: 220, y: 200, r: false },
        { x: 445, y: 140, r: false },
        { x: 640, y: 200, r: false },
      ],
      win: false,
      lose: false,
    };
    setBellsCount(0);
  };

  useEffect(() => {
    if (explodeTrigger > 0) {
      stateRef.current.bells.forEach((b) => {
        b.r = true;
      });
      stateRef.current.win = true;
      setBellsCount(3);
    }
  }, [explodeTrigger]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (active && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
        e.preventDefault();
        const st = stateRef.current;
        if (st.gp.g) {
          st.gp.vy = jumpRef.current;
          st.gp.g = false;
          playSfx('c');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let prevCount = 0;

    const loop = () => {
      const st = stateRef.current;
      const gp = st.gp;
      const gm = st.gm;

      ctx.fillStyle = '#07090f';
      ctx.fillRect(0, 0, 760, 340);
      ctx.fillStyle = '#1e293b';
      PLATFORMS.forEach((p) => ctx.fillRect(p.x, p.y, p.w, p.h));

      if (!st.win && !st.lose) {
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) gp.vx = -5.5;
        else if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) gp.vx = 5.5;
        else gp.vx *= 0.82;

        gp.vy += 0.52;
        gp.x += gp.vx;
        gp.y += gp.vy;
        gp.g = false;

        if (gp.x < gp.r) gp.x = gp.r;
        if (gp.x > 760 - gp.r) gp.x = 760 - gp.r;

        PLATFORMS.forEach((p) => {
          if (
            gp.x > p.x &&
            gp.x < p.x + p.w &&
            gp.y + gp.r >= p.y &&
            gp.y + gp.r <= p.y + p.h + 14 &&
            gp.vy >= 0
          ) {
            gp.y = p.y - gp.r;
            gp.vy = 0;
            gp.g = true;
          }
        });

        let c = 0;
        st.bells.forEach((b) => {
          if (!b.r && Math.hypot(gp.x - b.x, gp.y - b.y) < 35) {
            b.r = true;
            playSfx('w');
          }
          if (b.r) c++;
        });
        if (c !== prevCount) {
          prevCount = c;
          setBellsCount(c);
        }
        if (c === 3) {
          st.win = true;
          playSfx('w');
          onBoomRef.current();
        }

        gm.x += gp.x > gm.x ? speedRef.current : -speedRef.current;
        if (!godRef.current && Math.hypot(gp.x - gm.x, gp.y - gm.y) < 28) {
          st.lose = true;
          playSfx('e');
        }
      }

      st.bells.forEach((b) => {
        ctx.fillStyle = b.r ? '#22c55e' : '#facc15';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = godRef.current ? '#facc15' : '#a855f7';
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, gp.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.fillRect(gm.x - 14, gm.y - 34, 28, 56);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(gm.x - 8, gm.y - 24, 5, 5);
      ctx.fillRect(gm.x + 3, gm.y - 24, 5, 5);

      if (st.win || st.lose) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, 760, 340);
        ctx.fillStyle = st.win ? '#4ade80' : '#ef4444';
        ctx.font = '24px Arial Black';
        ctx.textAlign = 'center';
        ctx.fillText(st.win ? '🏆 ПОБЕДА В GILLA!' : '💀 СЛУШАТЕЛЬ ПОЙМАЛ!', 380, 175);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (760 / r.width);
    const st = stateRef.current;
    st.gp.vx = (mx > st.gp.x ? 1 : -1) * 7.5;
    st.gp.vy = jumpRef.current;
    st.gp.g = false;
    playSfx('c');
  };

  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ color: '#4ade80' }}>🦍 GILLA (A/D — бег, W/Клик — прыжок)</h3>
        <div style={{ color: '#facc15' }}>🔔 {bellsCount} / 3</div>
      </div>
      <canvas
        ref={canvasRef}
        className="gamec"
        width={760}
        height={340}
        onPointerDown={handlePointerDown}
      />
      <button className="btn btn-g" onClick={resetGame}>
        ↻ Заново
      </button>
    </div>
  );
}
