export interface TweenslopCharacter {
  e: string;
  n: string;
  s: string;
  o: string[];
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (c: string, b: string) =>
  `<svg viewBox="0 0 200 200" xmlns="${NS}"><circle cx="100" cy="100" r="100" fill="${c}"/>${b}</svg>`;

const santaAkimSVG = svg(
  '#31102f',
  '<rect x="64" y="68" width="66" height="66" rx="22" fill="#a794e0"/><circle cx="96" cy="48" r="22" fill="#263d33"/><path d="M70 40 C70 10 124 10 124 40 Z" fill="#ef4444"/><rect x="68" y="34" width="58" height="11" rx="5" fill="#fff"/><circle cx="128" cy="36" r="7" fill="#fff"/><circle cx="92" cy="48" r="8" fill="#facc15"/><text x="100" y="176" text-anchor="middle" fill="#facc15" font-size="24" font-weight="bold">2027</text>'
);
const kislinkaSVG = svg(
  '#ecfccb',
  '<circle cx="100" cy="105" r="55" fill="#a3e635" stroke="#4d7c0f" stroke-width="4"/><circle cx="100" cy="105" r="44" fill="#fef08a"/><ellipse cx="84" cy="96" rx="7" ry="10" fill="#09090b"/><ellipse cx="116" cy="96" rx="7" ry="10" fill="#09090b"/><path d="M82 118 Q91 126 100 118 Q109 126 118 118" stroke="#09090b" stroke-width="4" fill="none"/>'
);
const catSVG = svg(
  '#cbd5e1',
  '<circle cx="100" cy="110" r="42" fill="#fff"/><path d="M62 95 C62 70 100 70 100 92 Z" fill="#18181b"/><path d="M100 92 C100 70 138 70 138 95 Z" fill="#f97316"/><circle cx="86" cy="105" r="7" fill="#18181b"/><circle cx="114" cy="105" r="7" fill="#18181b"/><polygon points="96,116 104,116 100,121" fill="#f472b6"/>'
);
const glassSVG = svg(
  '#fff',
  '<polygon points="56,34 144,34 132,168 68,168" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/><ellipse cx="83" cy="98" rx="17" ry="25" fill="#fff" stroke="#64748b" stroke-width="2"/><circle cx="86" cy="102" r="8" fill="#78350f"/><ellipse cx="118" cy="98" rx="17" ry="25" fill="#fff" stroke="#64748b" stroke-width="2"/><circle cx="115" cy="102" r="8" fill="#78350f"/>'
);
const cabbageSVG = svg(
  '#451a03',
  '<circle cx="100" cy="128" r="44" fill="#22c55e" stroke="#14532d" stroke-width="3"/><path d="M58 98 C55 58 125 55 140 94 Z" fill="#dc2626"/><rect x="54" y="90" width="88" height="16" rx="8" fill="#fff"/><circle cx="48" cy="110" r="11" fill="#fff"/>'
);
const akimSVG = svg(
  '#9c7c70',
  '<rect x="64" y="64" width="66" height="68" rx="22" fill="#a794e0"/><circle cx="96" cy="44" r="22" fill="#263d33"/><path d="M72 42 C72 18 120 18 120 42 Z" fill="#a794e0"/><circle cx="92" cy="44" r="8" fill="#38bdf8"/><circle cx="90" cy="42" r="2.5" fill="#fff"/>'
);
const rookSVG = svg(
  '#bae6fd',
  '<path d="M88 35 L104 35 L104 45 L118 45 L118 35 L134 35 L134 45 L146 45 L144 165 L78 165 Z" fill="#18181b"/><ellipse cx="100" cy="65" rx="11" ry="15" fill="#fff"/><ellipse cx="126" cy="65" rx="11" ry="15" fill="#fff"/><path d="M98 92 Q115 102 132 92" stroke="#fff" stroke-width="5" fill="none"/>'
);
const redpenSVG = svg(
  '#09090b',
  '<ellipse cx="100" cy="95" rx="42" ry="36" fill="#f3a69b"/><path d="M52 88 L56 50 L100 32 L144 50 L148 90 L125 75 L100 85 L75 75 Z" fill="#ef0000"/><ellipse cx="88" cy="88" rx="6" ry="14" fill="#fff"/><ellipse cx="116" cy="88" rx="6" ry="14" fill="#fff"/>'
);
const danyaSVG = svg(
  '#fff',
  '<ellipse cx="100" cy="90" rx="32" ry="26" fill="#ffe4e6" stroke="#18181b" stroke-width="2"/><path d="M66 64 L64 30 L94 46 Z M134 64 L136 30 L106 46 Z" fill="#27272a"/><rect x="64" y="116" width="72" height="58" rx="10" fill="#849685" stroke="#18181b" stroke-width="2"/>'
);
const denchikSVG = svg(
  '#fff',
  '<path d="M100 28 C105 72 128 95 172 100 C128 105 105 128 100 172 C95 128 72 105 28 100 C72 95 95 72 100 28 Z" fill="#3b82f6"/>'
);
const kryzhSVG = svg(
  '#fff',
  '<rect x="52" y="52" width="96" height="96" rx="12" fill="#2dd4bf" stroke="#09090b" stroke-width="5"/><rect x="82" y="82" width="36" height="36" fill="#0d9488" stroke="#09090b" stroke-width="4"/>'
);
const kirieshkiSVG = svg(
  '#fef3c7',
  '<rect x="40" y="55" width="120" height="95" rx="16" fill="#84cc16"/><rect x="44" y="68" width="112" height="26" rx="12" fill="#dc2626"/><text x="100" y="86" text-anchor="middle" fill="#fff" font-size="14">КИРИЕШКИ</text>'
);
const earthSVG = svg(
  '#7dd3fc',
  '<circle cx="100" cy="112" r="46" fill="#1e3a8a" stroke="#09090b" stroke-width="4"/><circle cx="92" cy="108" r="16" fill="#65a30d"/><path d="M60 80 C65 45 115 45 130 76 Z" fill="#ef4444"/><rect x="60" y="74" width="72" height="12" rx="6" fill="#fff"/>'
);
const v1SVG = svg(
  '#7c2d12',
  '<polygon points="60,80 15,20 45,70" fill="#facc15"/><polygon points="140,80 185,20 155,70" fill="#facc15"/><ellipse cx="82" cy="46" rx="10" ry="26" fill="#f5f5f4"/><ellipse cx="114" cy="46" rx="10" ry="26" fill="#f5f5f4"/><circle cx="98" cy="86" r="30" fill="#f5f5f4"/><circle cx="98" cy="68" r="9" fill="#facc15" stroke="#09090b" stroke-width="2"/>'
);
const glinaSVG = svg(
  '#78350f',
  '<polygon points="72,65 68,20 88,24 86,62" fill="#71717a"/><polygon points="104,62 108,20 128,24 120,65" fill="#71717a"/><rect x="62" y="62" width="72" height="52" rx="12" fill="#71717a"/><circle cx="84" cy="84" r="5" fill="#09090b"/><circle cx="112" cy="84" r="5" fill="#09090b"/>'
);
const burmSVG = svg(
  '#e0f2fe',
  '<circle cx="100" cy="95" r="34" fill="#fde047"/><path d="M66 80 C66 46 134 46 134 80 Z" fill="#1e3a8a"/><rect x="70" y="118" width="60" height="16" rx="8" fill="#1e3a8a"/><circle cx="90" cy="92" r="4" fill="#09090b"/><circle cx="110" cy="92" r="4" fill="#09090b"/>'
);
const chessSVG = svg(
  '#fff',
  '<ellipse cx="100" cy="95" rx="44" ry="30" fill="#84cc16" stroke="#09090b" stroke-width="4"/><circle cx="78" cy="60" r="20" fill="#fff" stroke="#09090b" stroke-width="4"/><circle cx="122" cy="60" r="20" fill="#fff" stroke="#09090b" stroke-width="4"/><circle cx="80" cy="62" r="6" fill="#09090b"/><circle cx="120" cy="62" r="6" fill="#09090b"/>'
);
const gooseSVG = svg(
  '#785c52',
  '<path d="M74 155 L72 78 C72 52 118 52 122 76 L158 88 L120 100 L118 155 Z" fill="#93c5fd"/><rect x="74" y="68" width="44" height="14" fill="#09090b"/><path d="M64 60 C60 28 136 28 132 60 Z" fill="#ef4444"/><rect x="64" y="54" width="68" height="12" rx="6" fill="#fff"/>'
);

export const CHARACTERS: TweenslopCharacter[] = [
  { e: '🎅🎧👑🔥', n: 'САНТА DJ AKIM [2027]', s: santaAkimSVG, o: ['САНТА DJ AKIM [2027]', 'ded_moroz', 'DJ AKIM'] },
  { e: '🍋🍏😝✨', n: 'кiслiнка [50+]', s: kislinkaSVG, o: ['кiслiнка [50+]', 'Кириешки', 'DJ AKIM'] },
  { e: '🐱❄️✂️🎵', n: 'dj kotost [+200]', s: catSVG, o: ['dj kotost [+200]', 'DJ AKIM', 'Кириешки'] },
  { e: '🥛👀🥤', n: 'Стакан [300 +]', s: glassSVG, o: ['Стакан [300 +]', 'Rook', 'Chessediblez'] },
  { e: '🥬🎅🎄🎁', n: 'ded_moroz', s: cabbageSVG, o: ['ded_moroz', 'Earth EFilms (Eflims)', 'Бурмалдон'] },
  { e: '🎶😎👀', n: 'DJ AKIM', s: akimSVG, o: ['DJ AKIM', 'Rook', 'MrDenchik'] },
  { e: '👀😁🧥♟', n: 'Rook', s: rookSVG, o: ['Rook', 'Ред пен', 'Даня Танк'] },
  { e: '🌹🖍📌✂', n: 'Ред пен', s: redpenSVG, o: ['Ред пен', 'DJ AKIM', 'Dj govnoed (Крыжовник)'] },
  { e: '💟😑😺😸', n: 'Даня Танк', s: danyaSVG, o: ['Даня Танк', 'MrDenchik', 'Chessediblez'] },
  { e: '🤖🎇🎨✨', n: 'MrDenchik', s: denchikSVG, o: ['MrDenchik', 'DJ AKIM', 'Бурмалдон'] },
  { e: '😶😈🧱🍈', n: 'Dj govnoed (Крыжовник)', s: kryzhSVG, o: ['Dj govnoed (Крыжовник)', 'Глиномес', 'Rook'] },
  { e: '🥖🌿👑🥣', n: 'Кириешки', s: kirieshkiSVG, o: ['Кириешки', 'Бурмалдон', 'Даня Танк'] },
  { e: '🌍🎅✌️❄️', n: 'Earth EFilms (Eflims)', s: earthSVG, o: ['Earth EFilms (Eflims)', 'DJ AKIM', 'v1 twenslop'] },
  { e: '🐰🤖🪽⚡', n: 'v1 twenslop', s: v1SVG, o: ['v1 twenslop', 'Глиномес', 'MrDenchik'] },
  { e: '🐰🗿🧱🩶', n: 'Глиномес', s: glinaSVG, o: ['Глиномес', 'v1 twenslop', 'Кириешки'] },
  { e: '🐤🧣⛄❄️', n: 'Бурмалдон', s: burmSVG, o: ['Бурмалдон', 'Гусь Твинслоп', 'Earth EFilms (Eflims)'] },
  { e: '🐸👀❤️🤍', n: 'Chessediblez', s: chessSVG, o: ['Chessediblez', 'Rook', 'Ред пен'] },
  { e: '🪿🕶️👑❄️', n: 'Гусь Твинслоп', s: gooseSVG, o: ['Гусь Твинслоп', 'Бурмалдон', 'Dj govnoed (Крыжовник)'] },
];
