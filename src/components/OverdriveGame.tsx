import { useEffect, useRef, useState } from 'react';
import { playSfx } from '../audio/soundEngine';
import { startFixedLoop } from '../utils/fixedLoop';

interface Note {
  l: number;
  y: number;
  h: boolean;
}

interface OverdriveState {
  notes: Note[];
  score: number;
  combo: number;
  charge: number;
  tick: number;
}

interface OverdriveGameProps {
  active: boolean;
  autoBot: boolean;
  bonusTrigger: number;
  onBoom: () => void;
}

const LANES = ['A', 'S', 'D', 'F'];
const COLORS = ['#38bdf8', '#f43f5e', '#facc15', '#4ade80'];

export function OverdriveGame({ active, autoBot, bonusTrigger, onBoom }: OverdriveGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<OverdriveState>({ notes: [], score: 0, combo: 0, charge: 0, tick: 0 });
  const autoBotRef = useRef(autoBot);
  const onBoomRef = useRef(onBoom);
  const [hud, setHud] = useState({ score: 0, combo: 0, charge: 0 });

  useEffect(() => {
    autoBotRef.current = autoBot;
  }, [autoBot]);

  useEffect(() => {
    onBoomRef.current = onBoom;
  }, [onBoom]);

  useEffect(() => {
    if (bonusTrigger > 0) {
      stateRef.current.score += 202700;
      stateRef.current.charge = 100;
      setHud({
        score: stateRef.current.score,
        combo: stateRef.current.combo,
        charge: stateRef.current.charge,
      });
    }
  }, [bonusTrigger]);

  const hitLane = (idx: number) => {
    const st = stateRef.current;
    let hit = false;
    for (let i = 0; i < st.notes.length; i++) {
      const n = st.notes[i];
      if (n.l === idx && !n.h && Math.abs(n.y - 285) < 42) {
        n.h = true;
        hit = true;
        st.combo++;
        st.score += 100 * Math.max(1, Math.floor(st.combo / 5));
        st.charge = Math.min(100, st.charge + 10);
        playSfx('c');
        break;
      }
    }
    if (!hit) {
      st.combo = 0;
      playSfx('e');
    }
  };

  const blastOd = () => {
    const st = stateRef.current;
    if (st.charge < 100) return;
    st.charge = 0;
    st.score += 2027;
    playSfx('w');
    onBoomRef.current();
    st.notes.forEach((n) => {
      n.h = true;
    });
  };

  const resetOd = () => {
    stateRef.current = { notes: [], score: 0, combo: 0, charge: 0, tick: 0 };
    setHud({ score: 0, combo: 0, charge: 0 });
  };

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyA') hitLane(0);
      else if (e.code === 'KeyS') hitLane(1);
      else if (e.code === 'KeyD') hitLane(2);
      else if (e.code === 'KeyF') hitLane(3);
      else if (e.code === 'Space') {
        e.preventDefault();
        blastOd();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastHudTick = 0;

    return startFixedLoop(
      () => {
        // 120 Hz simulation tick
        const st = stateRef.current;
        st.tick++;
        if (st.tick % 52 === 0) {
          st.notes.push({ l: Math.floor(Math.random() * 4), y: -20, h: false });
        }

        for (let i = st.notes.length - 1; i >= 0; i--) {
          const n = st.notes[i];
          if (n.h) {
            st.notes.splice(i, 1);
            continue;
          }
          n.y += 2.3;
          if (autoBotRef.current && Math.abs(n.y - 285) < 10) {
            hitLane(n.l);
            continue;
          }
          if (n.y > 345) {
            n.h = true;
            st.combo = 0;
            st.notes.splice(i, 1);
          }
        }
      },
      () => {
        // Locked 60 FPS render
        const st = stateRef.current;
        ctx.fillStyle = '#07090f';
        ctx.fillRect(0, 0, 760, 340);

        for (let i = 0; i < 4; i++) {
          const lx = 140 + i * 120;
          ctx.fillStyle = 'rgba(30,41,59,0.6)';
          ctx.fillRect(lx, 0, 100, 340);
          ctx.strokeStyle = COLORS[i];
          ctx.lineWidth = 3;
          ctx.strokeRect(lx + 5, 265, 90, 42);
          ctx.fillStyle = '#fff';
          ctx.font = '18px Arial Black';
          ctx.textAlign = 'center';
          ctx.fillText(LANES[i], lx + 50, 293);
        }

        for (let i = 0; i < st.notes.length; i++) {
          const n = st.notes[i];
          if (n.h) continue;
          ctx.fillStyle = COLORS[n.l];
          ctx.fillRect(150 + n.l * 120, n.y - 14, 80, 28);
        }

        if (st.tick - lastHudTick >= 6) {
          lastHudTick = st.tick;
          setHud({ score: st.score, combo: st.combo, charge: st.charge });
        }
      }
    );
  }, [active]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (760 / r.width);
    const idx = Math.floor((mx - 140) / 120);
    if (idx >= 0 && idx < 4) hitLane(idx);
  };

  return (
    <div className="card" style={{ textAlign: 'center', borderColor: '#f43f5e' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <h3 style={{ color: '#f43f5e' }}>🎛️ TWEENSLOP OVERDRIVE</h3>
        <div style={{ fontSize: '13px', color: '#facc15' }}>
          Очки: {hud.score} | Комбо: {hud.combo}x | Overdrive: {hud.charge}%
        </div>
      </div>
      <p className="arial" style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>
        Жми клавиши <b>A</b>, <b>S</b>, <b>D</b>, <b>F</b> (или кликай по колонкам), когда нота внизу! Накопи 100% и жми <b>Пробел</b>!
      </p>
      <canvas
        ref={canvasRef}
        className="gamec"
        width={760}
        height={340}
        onPointerDown={handlePointerDown}
      />
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-p" onClick={resetOd}>
          ↻ Новый сет
        </button>
        {hud.charge >= 100 && (
          <button className="btn btn-y" onClick={blastOd}>
            ⚡ OVERDRIVE (Пробел)
          </button>
        )}
      </div>
    </div>
  );
}
