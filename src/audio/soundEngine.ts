import type { TrackItem } from '../data/tracks';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let synthTimer: number | null = null;
let lastFireworkTime = 0;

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

function getNoiseBuffer(c: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(c.sampleRate * 1.5);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function unlockAudio() {
  try {
    getCtx();
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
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
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
      o.start(t);
      o.stop(t + 0.08);
    } else if (kind === 'e') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(130, t);
      o.frequency.linearRampToValueAtTime(55, t + 0.3);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
      o.start(t);
      o.stop(t + 0.3);
    } else {
      [523, 659, 784, 1046].forEach((f, i) => {
        const x = c.createOscillator();
        const y = c.createGain();
        x.type = 'square';
        x.frequency.setValueAtTime(f, t + i * 0.06);
        y.gain.setValueAtTime(0.09, t + i * 0.06);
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

/**
 * Synthesizes a realistic layered outdoor firework sound:
 * whistle launch swoosh -> deep sub-bass shell thump -> crackling ember pops.
 */
export function playFireworkSound(panNormalized = 0, big = false) {
  const nowMs = performance.now();
  if (nowMs - lastFireworkTime < 90) return;
  lastFireworkTime = nowMs;

  try {
    const c = getCtx();
    const t = c.currentTime;
    const buffer = getNoiseBuffer(c);

    // Optional stereo pan based on burst X coordinate (-1..1)
    let master: AudioNode = c.destination;
    if (typeof c.createStereoPanner === 'function') {
      const panner = c.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panNormalized)), t);
      panner.connect(c.destination);
      master = panner;
    }

    // 1. Short whistling air swoosh right before the burst
    const whoosh = c.createBufferSource();
    whoosh.buffer = buffer;
    const wFilter = c.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(1200 + Math.random() * 500, t);
    wFilter.frequency.exponentialRampToValueAtTime(2800 + Math.random() * 700, t + 0.14);
    wFilter.Q.setValueAtTime(3.2, t);
    const wGain = c.createGain();
    wGain.gain.setValueAtTime(0.001, t);
    wGain.gain.linearRampToValueAtTime(0.045, t + 0.05);
    wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    whoosh.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(master);
    whoosh.start(t);
    whoosh.stop(t + 0.17);

    const burstAt = t + 0.04;

    // 2. Deep low-end mortar thump (sub-bass pitch drop)
    const sub = c.createOscillator();
    sub.type = 'sine';
    const startHz = big ? 115 : 130 + Math.random() * 35;
    sub.frequency.setValueAtTime(startHz, burstAt);
    sub.frequency.exponentialRampToValueAtTime(26, burstAt + (big ? 0.55 : 0.36));
    const subGain = c.createGain();
    subGain.gain.setValueAtTime(0.001, burstAt);
    subGain.gain.linearRampToValueAtTime(big ? 0.42 : 0.3, burstAt + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.001, burstAt + (big ? 0.62 : 0.42));
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(burstAt);
    sub.stop(burstAt + 0.65);

    // 3. Initial explosive air blast (low-pass filtered noise)
    const blast = c.createBufferSource();
    blast.buffer = buffer;
    const bFilter = c.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.setValueAtTime(big ? 1900 : 1500 + Math.random() * 500, burstAt);
    bFilter.frequency.exponentialRampToValueAtTime(140, burstAt + (big ? 0.78 : 0.52));
    const bGain = c.createGain();
    bGain.gain.setValueAtTime(0.001, burstAt);
    bGain.gain.linearRampToValueAtTime(big ? 0.36 : 0.26, burstAt + 0.008);
    bGain.gain.exponentialRampToValueAtTime(0.001, burstAt + (big ? 0.85 : 0.58));
    blast.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(master);
    blast.start(burstAt, Math.random() * 0.4);
    blast.stop(burstAt + 0.9);

    // 4. Mid-air crisp crack / snap transient
    const snap = c.createBufferSource();
    snap.buffer = buffer;
    const sFilter = c.createBiquadFilter();
    sFilter.type = 'highpass';
    sFilter.frequency.setValueAtTime(2200, burstAt);
    const sGain = c.createGain();
    sGain.gain.setValueAtTime(0.22, burstAt);
    sGain.gain.exponentialRampToValueAtTime(0.001, burstAt + 0.065);
    snap.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(master);
    snap.start(burstAt, Math.random() * 0.5);
    snap.stop(burstAt + 0.08);

    // 5. Shimmering crackle & sparkling tail pops
    const crackleCount = big ? 18 : 11;
    for (let i = 0; i < crackleCount; i++) {
      const delay = burstAt + 0.08 + Math.pow(Math.random(), 1.35) * (big ? 1.05 : 0.72);
      const dur = 0.02 + Math.random() * 0.045;
      const pop = c.createBufferSource();
      pop.buffer = buffer;

      const pFilter = c.createBiquadFilter();
      pFilter.type = 'bandpass';
      pFilter.frequency.setValueAtTime(2400 + Math.random() * 4800, delay);
      pFilter.Q.setValueAtTime(2.5 + Math.random() * 3, delay);

      const pGain = c.createGain();
      const vol = (0.04 + Math.random() * 0.09) * (1 - (delay - burstAt) / 1.4);
      pGain.gain.setValueAtTime(0.001, delay);
      pGain.gain.linearRampToValueAtTime(Math.max(0.01, vol), delay + 0.004);
      pGain.gain.exponentialRampToValueAtTime(0.001, delay + dur);

      pop.connect(pFilter);
      pFilter.connect(pGain);
      pGain.connect(master);
      pop.start(delay, Math.random() * 0.9);
      pop.stop(delay + dur + 0.01);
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
