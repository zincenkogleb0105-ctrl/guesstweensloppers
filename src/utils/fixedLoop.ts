export const SIMULATION_HZ = 120;
export const RENDER_FPS = 60;

const TICK_MS = 1000 / SIMULATION_HZ;
const FRAME_MS = 1000 / RENDER_FPS;
const MAX_DELTA_MS = 100;

/**
 * Runs a fixed-timestep simulation loop at 120 Hz while locking rendering to 60 FPS,
 * independent of the display refresh rate (60Hz / 120Hz / 144Hz / 240Hz).
 */
export function startFixedLoop(
  onTick: (tickMs: number) => void,
  onRender: () => void
): () => void {
  let rafId = 0;
  let lastTime = performance.now();
  let tickAccumulator = 0;
  let renderAccumulator = FRAME_MS; // Render first frame immediately

  const loop = (now: number) => {
    const rawDelta = now - lastTime;
    lastTime = now;
    const clampedDelta = Math.min(Math.max(rawDelta, 0), MAX_DELTA_MS);

    tickAccumulator += clampedDelta;
    renderAccumulator += clampedDelta;

    while (tickAccumulator >= TICK_MS) {
      onTick(TICK_MS);
      tickAccumulator -= TICK_MS;
    }

    if (renderAccumulator >= FRAME_MS - 0.5) {
      onRender();
      renderAccumulator = Math.max(0, renderAccumulator - FRAME_MS) % FRAME_MS;
    }

    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);
  return () => window.cancelAnimationFrame(rafId);
}
