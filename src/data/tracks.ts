export interface TrackItem {
  t: string;
  short: string;
  f: string;
  s: number;
  y: OscillatorType;
  n: number[];
}

export const PLAYLIST: TrackItem[] = [
  {
    t: '1/4: Алла Эдуардовна твинслоп',
    short: '1. Алла Эдуардовна',
    f: '/audio/alla-eduardovna.mp3',
    s: 155,
    y: 'sawtooth',
    n: [146.8, 293.7, 174.6, 349.2, 130.8, 261.6],
  },
  {
    t: '2/4: Залипание клавиш твинслоп',
    short: '2. Залипание клавиш',
    f: '/audio/zalipanie-klavish.mp3',
    s: 145,
    y: 'square',
    n: [880, 1760, 440, 1760, 660, 1320],
  },
  {
    t: '3/4: Оукей твинслоп',
    short: '3. Оукей',
    f: '/audio/okey.mp3',
    s: 185,
    y: 'triangle',
    n: [587.3, 698.5, 587.3, 880, 784, 523.3],
  },
  {
    t: '4/4: Гипопотам твинслоп',
    short: '4. Гипопотам',
    f: '/audio/gipopotam.mp3',
    s: 170,
    y: 'sawtooth',
    n: [65.4, 98, 65.4, 110, 82.4, 55],
  },
];
