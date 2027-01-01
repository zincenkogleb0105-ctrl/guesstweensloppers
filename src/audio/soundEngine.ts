import type { TrackItem } from '../data/tracks';

let audioCtx: AudioContext | null = null;
let synthTimer: number | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function stopSynth() {
  if (synthTimer !== null) {
    window.clearInterval(synthTimer);
    synthTimer = null;
  }
}

export function isSynthPlaying() {
  return synthTimer !== null;
}

export function playSfx(kind: 'c' | 'e' | 'w') {
  try {
    const c = getCtx();
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g);
    g.connect(c.destination);

    if (kind === 'c') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(180, t + 0.08);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
      o.start(t);
      o.stop(t + 0.08);
    } else if (kind === 'e') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(130, t);
      o.frequency.linearRampToValueAtTime(55, t + 0.3);
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
      o.start(t);
      o.stop(t + 0.3);
    } else {
      [523, 659, 784, 1046].forEach((f, i) => {
        const x = c.createOscillator();
        const y = c.createGain();
        x.type = 'square';
        x.frequency.setValueAtTime(f, t + i * 0.06);
        y.gain.setValueAtTime(0.11, t + i * 0.06);
        y.gain.exponentialRampToValueAtTime(0.01, t + i * 0.06 + 0.22);
        x.connect(y);
        y.connect(c.destination);
        x.start(t + i * 0.06);
        x.stop(t + i * 0.06 + 0.22);
      });
    }
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function playTrackSynth(track: TrackItem) {
  stopSynth();
  try {
    const c = getCtx();
    let i = 0;
    synthTimer = window.setInterval(() => {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = track.y;
      o.frequency.setValueAtTime(track.n[i % track.n.length], t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.005, t + 0.13);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.13);
      i++;
    }, track.s);
  } catch {
    // Ignore audio errors
  }
}

export function playJingleBells() {
  stopSynth();
  try {
    const c = getCtx();
    const notes = [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659];
    let i = 0;
    synthTimer = window.setInterval(() => {
      const f = notes[i % notes.length];
      if (f > 0) {
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
        o.connect(g);
        g.connect(c.destination);
        o.start(t);
        o.stop(t + 0.15);
      }
      i++;
    }, 180);
  } catch {
    // Ignore audio errors
  }
}

export function playBassBoost() {
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(55, c.currentTime);
    g.gain.setValueAtTime(0.4, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + 1);
  } catch {
    // Ignore audio errors
  }
}
