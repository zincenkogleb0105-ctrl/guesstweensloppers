export interface TrackItem {
  t: string;
  f: string;
  s: number;
  y: OscillatorType;
  n: number[];
}

export const PLAYLIST: TrackItem[] = [
  { t: '1/4: Алла Эдуардовна твинслоп', f: '1.mp3', s: 155, y: 'sawtooth', n: [146.8, 293.7, 174.6, 349.2, 130.8, 261.6] },
  { t: '2/4: Прилипание клавиш твинслоп', f: '2.mp3', s: 145, y: 'square', n: [880, 1760, 440, 1760, 660, 1320] },
  { t: '3/4: Оукей твинслоп', f: '3.mp3', s: 185, y: 'triangle', n: [587.3, 698.5, 587.3, 880, 784, 523.3] },
  { t: '4/4: Слонопотам твинслоп', f: '4.mp3', s: 170, y: 'sawtooth', n: [65.4, 98, 65.4, 110, 82.4, 55] },
];
