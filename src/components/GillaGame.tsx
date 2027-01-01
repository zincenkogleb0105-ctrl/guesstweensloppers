import { useEffect, useRef, useState } from 'react';
import { playSfx } from '../audio/soundEngine';
import { startFixedLoop } from '../utils/fixedLoop';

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
  ringAnim: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface SnowDot {
  x: number;
  y: number;
  r: number;
  s: number;
}

const VIEW_WIDTH = 760;
const VIEW_HEIGHT = 340;
const WORLD_WIDTH = 2800;

const PLATFORMS = [
  { x: 0, y: 305, w: WORLD_WIDTH, h: 35 },
  // Section 1: Start ridge
  { x: 160, y: 235, w: 155, h: 14 },
  { x: 370, y: 185, w: 145, h: 14 },
  { x: 560, y: 205, w: 165, h: 14 },
  // Section 2: Mid-forest run
  { x: 820, y: 240, w: 170, h: 14 },
  { x: 1060, y: 190, w: 160, h: 14 },
  { x: 1290, y: 225, w: 150, h: 14 },
  { x: 1475, y: 165, w: 175, h: 14 },
  // Section 3: Summit & North Pole finish
  { x: 1740, y: 235, w: 160, h: 14 },
  { x: 1970, y: 195, w: 150, h: 14 },
  { x: 2180, y: 240, w: 170, h: 14 },
  { x: 2430, y: 205, w: 180, h: 14 },
];

const INITIAL_BELLS = [
  { x: 642, y: 172 },
  { x: 1562, y: 132 },
  { x: 2520, y: 172 },
];

const STARS: Star[] = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 97 + 23) % 860) + 10,
  y: ((i * 53 + 11) % 155) + 12,
  r: (i % 3) * 0.55 + 0.8,
  phase: i * 0.9,
}));

const PINE_TREES = Array.from({ length: 24 }, (_, i) => ({
  x: i * 110 + ((i * 37) % 45),
  h: 48 + ((i * 19) % 34),
  w: 32 + ((i * 13) % 20),
}));

const BULB_COLORS = ['#f43f5e', '#facc15', '#38bdf8', '#4ade80'];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWinterBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  camX: number,
  snow: SnowDot[]
) {
  // Deep winter aurora sky
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#070b1a');
  sky.addColorStop(0.55, '#131836');
  sky.addColorStop(1, '#1e293b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Subtle aurora ribbon with slow parallax
  const auroraX = 380 - ((camX * 0.08) % 260) + 130;
  const aurora = ctx.createRadialGradient(auroraX, 70, 20, auroraX, 120, 380);
  aurora.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
  aurora.addColorStop(0.5, 'rgba(168, 85, 247, 0.09)');
  aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, VIEW_WIDTH, 260);

  // Glowing crescent moon (very slow parallax)
  const moonX = 640 - camX * 0.04;
  ctx.save();
  const moonGlow = ctx.createRadialGradient(moonX, 62, 12, moonX, 62, 66);
  moonGlow.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
  moonGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, 62, 66, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(moonX, 62, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d142a';
  ctx.beginPath();
  ctx.arc(moonX + 9, 56, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twinkling stars with gentle parallax
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    const sx = ((s.x - camX * 0.08) % (VIEW_WIDTH + 60) + (VIEW_WIDTH + 60)) % (VIEW_WIDTH + 60) - 30;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.1 + s.phase));
    ctx.fillStyle = `rgba(255, 250, 220, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant snowy hills (0.25x parallax repeating smoothly)
  const hillOffset = -(camX * 0.25) % 760;
  ctx.fillStyle = '#0f172a';
  for (let rep = -1; rep <= 1; rep++) {
    const ox = hillOffset + rep * 760;
    ctx.beginPath();
    ctx.moveTo(ox, 305);
    ctx.quadraticCurveTo(ox + 190, 232, ox + 380, 274);
    ctx.quadraticCurveTo(ox + 570, 218, ox + 760, 305);
    ctx.closePath();
    ctx.fill();
  }

  // Midground pine forest (0.45x parallax)
  const pineSpan = 2640;
  for (let i = 0; i < PINE_TREES.length; i++) {
    const p = PINE_TREES[i];
    const px = ((p.x - camX * 0.45) % pineSpan + pineSpan) % pineSpan - 60;
    if (px < -80 || px > VIEW_WIDTH + 80) continue;

    const base = 305;
    for (let layer = 0; layer < 3; layer++) {
      const ly = base - layer * (p.h * 0.25);
      const lh = p.h * (0.48 - layer * 0.08);
      const lw = p.w * (1 - layer * 0.2);

      ctx.fillStyle = layer === 0 ? '#0c2229' : layer === 1 ? '#113038' : '#16424c';
      ctx.beginPath();
      ctx.moveTo(px, ly - lh);
      ctx.lineTo(px - lw / 2, ly);
      ctx.lineTo(px + lw / 2, ly);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.moveTo(px, ly - lh);
      ctx.lineTo(px - lw * 0.24, ly - lh * 0.56);
      ctx.lineTo(px, ly - lh * 0.68);
      ctx.lineTo(px + lw * 0.24, ly - lh * 0.56);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Falling snow inside arena (viewport-space)
  ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
  for (let i = 0; i < snow.length; i++) {
    const f = snow[i];
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLandmarks(ctx: CanvasRenderingContext2D, t: number, camX: number) {
  // Start signpost at x = 28
  if (camX < 140) {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(28, 250, 8, 56);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 16, 240, 56, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 10px Rubik, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('СТАРТ →', 44, 255);
  }

  // North Pole festive finish arch near the end of the map
  const archX = 2665;
  if (archX + 120 > camX && archX - 60 < camX + VIEW_WIDTH) {
    // Candy-striped wooden poles
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(archX, 178, 12, 128);
    ctx.fillRect(archX + 94, 178, 12, 128);
    ctx.fillStyle = '#f8fafc';
    for (let y = 188; y < 300; y += 22) {
      ctx.fillRect(archX, y, 12, 8);
      ctx.fillRect(archX + 94, y, 12, 8);
    }

    // Glowing overhead banner
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, archX - 10, 152, 126, 34, 10);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.7 + 0.3 * Math.sin(t * 5);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 14px Rubik, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎄 2027 ФИНИШ', archX + 53, 174);
    ctx.restore();
  }

  // Subtle distance candy-cane markers every 500px
  for (let mx = 500; mx < 2600; mx += 500) {
    if (mx < camX - 40 || mx > camX + VIEW_WIDTH + 40) continue;
    ctx.fillStyle = '#475569';
    ctx.fillRect(mx, 282, 4, 24);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px Rubik, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(mx / 10)}м`, mx + 2, 278);
  }
}

function drawFestivePlatform(
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number; w: number; h: number },
  t: number,
  isGround: boolean,
  camX: number
) {
  // Cull offscreen floating platforms
  if (!isGround && (p.x + p.w < camX - 40 || p.x > camX + VIEW_WIDTH + 40)) return;

  const drawX = isGround ? Math.max(0, Math.floor(camX - 24)) : p.x;
  const drawW = isGround ? Math.min(WORLD_WIDTH - drawX, VIEW_WIDTH + 48) : p.w;

  const beamGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  if (isGround) {
    beamGrad.addColorStop(0, '#1e293b');
    beamGrad.addColorStop(1, '#090d16');
  } else {
    beamGrad.addColorStop(0, '#452c22');
    beamGrad.addColorStop(1, '#261712');
  }
  ctx.fillStyle = beamGrad;
  drawRoundedRect(ctx, drawX, p.y, drawW, p.h, isGround ? 0 : 6);
  ctx.fill();

  if (!isGround) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 6);
    ctx.stroke();
  }

  // Thick sculpted snow cap on top
  const snowGrad = ctx.createLinearGradient(0, p.y - 3, 0, p.y + 8);
  snowGrad.addColorStop(0, '#f8fafc');
  snowGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = snowGrad;
  ctx.beginPath();
  ctx.moveTo(drawX, p.y + 5);
  ctx.lineTo(drawX, p.y);
  ctx.lineTo(drawX + drawW, p.y);
  ctx.lineTo(drawX + drawW, p.y + 5);

  const step = 24;
  const startIdx = Math.ceil((drawX + drawW) / step);
  const endIdx = Math.floor(drawX / step);
  for (let i = startIdx; i >= endIdx; i--) {
    const bx = i * step;
    const dip = isGround ? 7 + (Math.abs(i) % 2) * 3 : 6 + (Math.abs(i) % 2) * 3.5;
    ctx.quadraticCurveTo(bx - step / 2, p.y + dip + 2, bx, p.y + dip - 2);
  }
  ctx.closePath();
  ctx.fill();

  // Floating platform festive string lights
  if (!isGround) {
    const lightCount = Math.floor(p.w / 28);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + p.h);
    for (let i = 1; i <= lightCount; i++) {
      const lx = p.x + 10 + ((p.w - 20) * i) / lightCount;
      ctx.quadraticCurveTo(lx - 14, p.y + p.h + 7, lx, p.y + p.h + 1);
    }
    ctx.stroke();

    for (let i = 0; i <= lightCount; i++) {
      const lx = p.x + 10 + ((p.w - 20) * i) / lightCount;
      const col = BULB_COLORS[i % BULB_COLORS.length];
      const pulse = 0.55 + 0.45 * Math.sin(t * 4.5 + i * 1.4);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(lx, p.y + p.h + 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawBell(ctx: CanvasRenderingContext2D, b: Bell, t: number) {
  const sway = b.r ? Math.sin(t * 14) * 0.08 * b.ringAnim : Math.sin(t * 3 + b.x) * 0.14;

  if (b.r && b.ringAnim > 0.02) {
    const waveR = 14 + (1 - b.ringAnim) * 44;
    ctx.save();
    ctx.strokeStyle = `rgba(74, 222, 128, ${(b.ringAnim * 0.8).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, waveR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(b.x, b.y - 10);
  ctx.rotate(sway);

  const glow = ctx.createRadialGradient(0, 10, 4, 0, 10, 26);
  if (b.r) {
    glow.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
  } else {
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 10, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = b.r ? '#bbf7d0' : '#fef08a';
  ctx.beginPath();
  ctx.arc(Math.sin(t * 6 + b.x) * 1.5, 22, 4, 0, Math.PI * 2);
  ctx.fill();

  const bellGrad = ctx.createLinearGradient(-12, 0, 12, 20);
  if (b.r) {
    bellGrad.addColorStop(0, '#86efac');
    bellGrad.addColorStop(0.5, '#22c55e');
    bellGrad.addColorStop(1, '#14532d');
  } else {
    bellGrad.addColorStop(0, '#fef08a');
    bellGrad.addColorStop(0.5, '#facc15');
    bellGrad.addColorStop(1, '#a16207');
  }
  ctx.fillStyle = bellGrad;
  ctx.strokeStyle = b.r ? '#dcfce7' : '#fef9c3';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.bezierCurveTo(-11, 1, -12, 12, -16, 19);
  ctx.lineTo(16, 19);
  ctx.bezierCurveTo(12, 12, 11, 1, 0, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-5, 9, 2.2, 5, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.ellipse(-5, 1, 5.5, 3.2, -0.35, 0, Math.PI * 2);
  ctx.ellipse(5, 1, 5.5, 3.2, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(0, 1, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlayerGilla(
  ctx: CanvasRenderingContext2D,
  gp: { x: number; y: number; vx: number; vy: number; r: number; g: boolean },
  facing: number,
  godMode: boolean,
  t: number
) {
  const speed = Math.abs(gp.vx);
  const runCycle = gp.g && speed > 0.3 ? Math.sin(t * 18) : 0;
  const stretchY = gp.g ? 1 : Math.min(1.16, 1 + Math.abs(gp.vy) * 0.015);
  const stretchX = 1 / stretchY;

  ctx.save();
  ctx.translate(gp.x, gp.y);

  if (godMode) {
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 34);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    aura.addColorStop(0.6, 'rgba(251, 191, 36, 0.2)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  if (gp.g) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, gp.r - 1, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(facing * stretchX, stretchY);

  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.quadraticCurveTo(-18, 6 + Math.sin(t * 12) * 3, -24 - speed * 0.9, 10 + Math.cos(t * 10) * 3);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-5 + runCycle * 6, 13, 5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - runCycle * 6, 13, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 16);
  if (godMode) {
    bodyGrad.addColorStop(0, '#fef08a');
    bodyGrad.addColorStop(0.65, '#f59e0b');
    bodyGrad.addColorStop(1, '#92400e');
  } else {
    bodyGrad.addColorStop(0, '#d8b4fe');
    bodyGrad.addColorStop(0.65, '#9333ea');
    bodyGrad.addColorStop(1, '#4c1d95');
  }
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = godMode ? '#fef9c3' : '#e9d5ff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(4, 1, 7.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(2.5, -0.5, 2, 0, Math.PI * 2);
  ctx.arc(8, -0.5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(3.1, -1.2, 0.8, 0, Math.PI * 2);
  ctx.arc(8.6, -1.2, 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(5.5, 2.2, 2.8, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(-6, -1, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (godMode) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(-9, -22);
    ctx.lineTo(-3, -15);
    ctx.lineTo(1, -24);
    ctx.lineTo(5, -15);
    ctx.lineTo(10, -21);
    ctx.lineTo(9, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.quadraticCurveTo(-2, -28, 12, -13);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, -17);
    ctx.quadraticCurveTo(-15, -20, -17, -11 + Math.sin(t * 10) * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-18, -10 + Math.sin(t * 10) * 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -13, -12, 25, 6, 3);
    ctx.fill();
  }

  ctx.restore();
}

function drawListenerMonster(
  ctx: CanvasRenderingContext2D,
  gm: { x: number; y: number },
  playerX: number,
  t: number
) {
  const dir = playerX >= gm.x ? 1 : -1;
  const stomp = Math.sin(t * 11);

  ctx.save();
  ctx.translate(gm.x, gm.y);

  const aura = ctx.createRadialGradient(0, -10, 6, 0, -10, 42);
  aura.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
  aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -10, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(dir, 1);

  ctx.fillStyle = '#09090b';
  drawRoundedRect(ctx, -12 + stomp * 4, 6, 10, 16, 4);
  ctx.fill();
  drawRoundedRect(ctx, 2 - stomp * 4, 6, 10, 16, 4);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -38, 0, 12);
  bodyGrad.addColorStop(0, '#18181b');
  bodyGrad.addColorStop(0.6, '#09090b');
  bodyGrad.addColorStop(1, '#270a10');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-17, 10);
  ctx.quadraticCurveTo(-22, -18, -14, -34);
  ctx.lineTo(-6, -39);
  ctx.lineTo(0, -34);
  ctx.lineTo(7, -40);
  ctx.lineTo(15, -32);
  ctx.quadraticCurveTo(22, -14, 17, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -14);
  ctx.quadraticCurveTo(22, -4 - stomp * 4, 18, 9 - stomp * 5);
  ctx.stroke();

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1, -24, 15, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(-13, -22, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ff2a2a';
  ctx.beginPath();
  ctx.ellipse(-3, -23, 3.6, 3, -0.25, 0, Math.PI * 2);
  ctx.ellipse(8, -23, 4, 3, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-2.5, -23, 1.2, 0, Math.PI * 2);
  ctx.arc(8.5, -23, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -13);
  ctx.lineTo(-1, -10);
  ctx.lineTo(3, -13);
  ctx.lineTo(7, -10);
  ctx.lineTo(11, -13);
  ctx.stroke();

  ctx.restore();
}

function drawMiniRouteBar(
  ctx: CanvasRenderingContext2D,
  playerX: number,
  monsterX: number,
  bells: Bell[],
  camX: number
) {
  const barX = 110;
  const barY = 323;
  const barW = 540;
  const barH = 8;

  // Track background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, barX, barY, barW, barH, 4);
  ctx.fill();
  ctx.stroke();

  // Viewport window highlight
  const winX = barX + (camX / WORLD_WIDTH) * barW;
  const winW = (VIEW_WIDTH / WORLD_WIDTH) * barW;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  drawRoundedRect(ctx, winX, barY, winW, barH, 4);
  ctx.fill();

  // Bell markers
  bells.forEach((b) => {
    const bx = barX + (b.x / WORLD_WIDTH) * barW;
    ctx.fillStyle = b.r ? '#4ade80' : '#facc15';
    ctx.beginPath();
    ctx.arc(bx, barY + barH / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Monster dot
  const mx = barX + (monsterX / WORLD_WIDTH) * barW;
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(mx, barY + barH / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Player dot
  const px = barX + (playerX / WORLD_WIDTH) * barW;
  ctx.fillStyle = '#c084fc';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, barY + barH / 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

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
  const facingRef = useRef(1);
  const animTimeRef = useRef(0);

  const keysRef = useRef<Record<string, boolean>>({});
  const snowRef = useRef<SnowDot[]>(
    Array.from({ length: 34 }, () => ({
      x: Math.random() * VIEW_WIDTH,
      y: Math.random() * 305,
      r: Math.random() * 2 + 0.8,
      s: Math.random() * 0.55 + 0.3,
    }))
  );

  const stateRef = useRef({
    gp: { x: 70, y: 260, vx: 0, vy: 0, r: 15, g: false },
    gm: { x: 960, y: 285 },
    camX: 0,
    bells: INITIAL_BELLS.map((b) => ({ x: b.x, y: b.y, r: false, ringAnim: 0 })) as Bell[],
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
      gm: { x: 960, y: 285 },
      camX: 0,
      bells: INITIAL_BELLS.map((b) => ({ x: b.x, y: b.y, r: false, ringAnim: 0 })),
      win: false,
      lose: false,
    };
    facingRef.current = 1;
    setBellsCount(0);
  };

  useEffect(() => {
    if (explodeTrigger > 0) {
      stateRef.current.bells.forEach((b) => {
        b.r = true;
        b.ringAnim = 1;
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

    let prevCount = stateRef.current.bells.filter((b) => b.r).length;
    const friction = Math.pow(0.82, 0.5);

    return startFixedLoop(
      () => {
        // 120 Hz physics tick
        animTimeRef.current += 1 / 120;
        const st = stateRef.current;
        const gp = st.gp;
        const gm = st.gm;

        const snow = snowRef.current;
        for (let i = 0; i < snow.length; i++) {
          const f = snow[i];
          f.y += f.s;
          f.x += Math.sin(animTimeRef.current * 1.4 + i) * 0.2;
          if (f.y > 305) {
            f.y = -4;
            f.x = Math.random() * VIEW_WIDTH;
          }
        }

        st.bells.forEach((b) => {
          if (b.ringAnim > 0) b.ringAnim = Math.max(0, b.ringAnim - 0.015);
        });

        if (!st.win && !st.lose) {
          if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) {
            gp.vx = -5.8;
            facingRef.current = -1;
          } else if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) {
            gp.vx = 5.8;
            facingRef.current = 1;
          } else {
            gp.vx *= friction;
          }

          gp.vy += 0.26;
          gp.x += gp.vx * 0.5;
          gp.y += gp.vy * 0.5;
          gp.g = false;

          if (gp.x < gp.r) gp.x = gp.r;
          if (gp.x > WORLD_WIDTH - gp.r) gp.x = WORLD_WIDTH - gp.r;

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
              b.ringAnim = 1;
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

          gm.x += (gp.x > gm.x ? speedRef.current : -speedRef.current) * 0.5;
          if (!godRef.current && Math.hypot(gp.x - gm.x, gp.y - gm.y) < 28) {
            st.lose = true;
            playSfx('e');
          }
        }

        // Smooth side-scrolling camera clamped to the 2800px world
        const targetCam = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, gp.x - VIEW_WIDTH * 0.38));
        st.camX += (targetCam - st.camX) * 0.08;
      },
      () => {
        // Locked 60 FPS render
        const st = stateRef.current;
        const t = animTimeRef.current;
        const camX = st.camX;

        drawWinterBackdrop(ctx, t, camX, snowRef.current);

        // World-space entities
        ctx.save();
        ctx.translate(-camX, 0);
        drawLandmarks(ctx, t, camX);
        PLATFORMS.forEach((p, idx) => drawFestivePlatform(ctx, p, t, idx === 0, camX));
        st.bells.forEach((b) => {
          if (b.x > camX - 60 && b.x < camX + VIEW_WIDTH + 60) {
            drawBell(ctx, b, t);
          }
        });
        drawPlayerGilla(ctx, st.gp, facingRef.current, godRef.current, t);
        if (st.gm.x > camX - 80 && st.gm.x < camX + VIEW_WIDTH + 80) {
          drawListenerMonster(ctx, st.gm, st.gp.x, t);
        }
        ctx.restore();

        // Offscreen next-bell directional hints
        const hasRightBell = st.bells.some((b) => !b.r && b.x > camX + VIEW_WIDTH - 10);
        const hasLeftBell = st.bells.some((b) => !b.r && b.x < camX + 10);
        if (!st.win && !st.lose && (hasRightBell || hasLeftBell)) {
          const pulse = 0.6 + 0.4 * Math.sin(t * 6);
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#facc15';
          ctx.font = '800 18px Rubik, Arial, sans-serif';
          ctx.textAlign = 'center';
          if (hasRightBell) ctx.fillText('🔔 ▸', VIEW_WIDTH - 34, 34);
          if (hasLeftBell) ctx.fillText('◂ 🔔', 34, 34);
          ctx.restore();
        }

        // Bottom snow-embedded progress route bar
        drawMiniRouteBar(ctx, st.gp.x, st.gm.x, st.bells, camX);

        if (st.win || st.lose) {
          ctx.fillStyle = 'rgba(7, 9, 15, 0.72)';
          ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

          const cardW = 420;
          const cardH = 104;
          const cx = (VIEW_WIDTH - cardW) / 2;
          const cy = (VIEW_HEIGHT - cardH) / 2;

          ctx.fillStyle = st.win ? 'rgba(6, 78, 59, 0.92)' : 'rgba(69, 10, 10, 0.92)';
          ctx.strokeStyle = st.win ? '#4ade80' : '#ef4444';
          ctx.lineWidth = 3;
          drawRoundedRect(ctx, cx, cy, cardW, cardH, 18);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = st.win ? '#fef08a' : '#fecaca';
          ctx.font = '800 24px Rubik, Arial Black, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(st.win ? '🏆 ПОБЕДА В GILLA!' : '💀 СЛУШАТЕЛЬ ПОЙМАЛ!', 380, 166);

          ctx.fillStyle = st.win ? '#bbf7d0' : '#fca5a5';
          ctx.font = '600 13px Rubik, Arial, sans-serif';
          ctx.fillText(
            st.win ? 'Все 3 новогодних колокола прозвенели!' : 'Жми «Заново» и попробуй ещё раз!',
            380,
            195
          );
        }
      }
    );
  }, [active]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const st = stateRef.current;
    const worldX = (e.clientX - r.left) * (VIEW_WIDTH / r.width) + st.camX;
    const dir = worldX > st.gp.x ? 1 : -1;
    facingRef.current = dir;
    st.gp.vx = dir * 7.5;
    st.gp.vy = jumpRef.current;
    st.gp.g = false;
    playSfx('c');
  };

  return (
    <div className="card" style={{ textAlign: 'center', borderColor: '#4ade80' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <h3 style={{ color: '#4ade80' }}>🦍 GILLA (A/D — бег, W/Клик — прыжок)</h3>
        <div className="bell-pill">🔔 {bellsCount} / 3</div>
      </div>
      <canvas
        ref={canvasRef}
        className="gamec"
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        onPointerDown={handlePointerDown}
      />
      <button className="btn btn-g" onClick={resetGame}>
        ↻ Заново
      </button>
    </div>
  );
}
