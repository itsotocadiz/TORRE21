/* ============================================================
   scripts/build-watercolor-bgs.js
   Dirección de Arte Mixta (v2.3.0):
   1) 12 Fondos de mapas/escenarios en ACUARELA OSCURA/GÓTICA
      ATMOSFÉRICA (tinta lavada, índigo, burdeos, esmeralda apagado,
      oro viejo, papel prensado en frío — 60 FPS sin filtros pesados).
   2) Logo de estudio assets/barita_logo.svg en PIXEL ART 16-bit.
   3) Atlas de 16 iconos de objetos/artefactos/reliquias en
      PIXEL ART 16x16 puro (assets/svg/items/*.svg).
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const svgDir = path.join(root, 'assets', 'svg');
const itemsDir = path.join(svgDir, 'items');
fs.mkdirSync(itemsDir, { recursive: true });

// PRNG determinístico para pinceladas y salpicaduras reproducibles
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Genera un contorno orgánico tipo mancha de acuarela (lavado húmedo con bordes irregulares)
function watercolorBlobPath(cx, cy, rx, ry, points, jitter, rng) {
  const pts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rMod = 1 + (rng() - 0.5) * jitter;
    pts.push([
      +(cx + Math.cos(a) * rx * rMod).toFixed(1),
      +(cy + Math.sin(a) * ry * rMod).toFixed(1)
    ]);
  }
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const mx1 = +((p0[0] + p1[0]) / 2).toFixed(1);
    const my1 = +((p0[1] + p1[1]) / 2).toFixed(1);
    const mx2 = +((p1[0] + p2[0]) / 2).toFixed(1);
    const my2 = +((p1[1] + p2[1]) / 2).toFixed(1);
    if (i === 0) d += `M ${mx1} ${my1}`;
    d += ` Q ${p1[0]} ${p1[1]} ${mx2} ${my2}`;
  }
  return d + ' Z';
}

// Textura sutil de papel de acuarela prensado en frío + salpicaduras de pigmento
function buildPaperAndSplatters(rng, accent, warm) {
  const parts = [];
  // Líneas suaves horizontales/verticales simulando grano de papel de algodón
  for (let y = 12; y < 400; y += 18) {
    const op = (0.018 + rng() * 0.022).toFixed(3);
    parts.push(`<rect x="0" y="${y}" width="640" height="2" fill="#e8dfd1" opacity="${op}"/>`);
  }
  // Pequeñas motas / gotas de aguada orgánica
  for (let i = 0; i < 38; i++) {
    const x = +(rng() * 640).toFixed(1);
    const y = +(rng() * 380).toFixed(1);
    const r = +(1.2 + rng() * 5.5).toFixed(1);
    const col = i % 3 === 0 ? warm : accent;
    const op = (0.06 + rng() * 0.14).toFixed(2);
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${op}"/>`);
  }
  return parts.join('\n    ');
}

// Construye un fondo completo 640x400 en Acuarela Oscura/Gótica
function buildWatercolorBg(cfg) {
  const rng = makeRng(cfg.seed);
  const washes = [];

  // 7 lavados principales con borde de pigmento ("bloom" de acuarela)
  for (let i = 0; i < 7; i++) {
    const cx = 60 + rng() * 520;
    const cy = 40 + rng() * 290;
    const rx = 95 + rng() * 145;
    const ry = 65 + rng() * 110;
    const col = cfg.washColors[i % cfg.washColors.length];
    const op = (0.18 + rng() * 0.16).toFixed(2);
    const p = watercolorBlobPath(cx, cy, rx, ry, 12, 0.34, rng);
    washes.push(`<path d="${p}" fill="${col}" opacity="${op}" stroke="${col}" stroke-width="2.5" stroke-opacity="0.22"/>`);
  }

  // Halo atmosférico focal (luna, hoguera, vitral o trono)
  const haloX = cfg.focalX || 320;
  const haloY = cfg.focalY || 135;

  // Siluetas arquitectónicas pintadas en tinta lavada
  const motif = cfg.motif(rng);
  const texture = buildPaperAndSplatters(rng, cfg.accent, cfg.warm);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" preserveAspectRatio="xMidYMid slice" data-art-style="watercolor-gothic">
  <defs>
    <linearGradient id="skyWash" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${cfg.skyTop}"/>
      <stop offset="52%" stop-color="${cfg.skyMid}"/>
      <stop offset="100%" stop-color="${cfg.skyBot}"/>
    </linearGradient>
    <radialGradient id="focalGlow" cx="${Math.round((haloX / 640) * 100)}%" cy="${Math.round((haloY / 400) * 100)}%" r="58%">
      <stop offset="0%" stop-color="${cfg.warm}" stop-opacity="0.46"/>
      <stop offset="42%" stop-color="${cfg.accent}" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="${cfg.skyBot}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="inkVignette" cx="50%" cy="48%" r="72%">
      <stop offset="55%" stop-color="#05060b" stop-opacity="0"/>
      <stop offset="100%" stop-color="#04050a" stop-opacity="0.72"/>
    </radialGradient>
  </defs>

  <!-- Capa 1: Papel teñido en aguada base -->
  <rect width="640" height="400" fill="url(#skyWash)"/>

  <!-- Capa 2: Lavados orgánicos de pigmento acuarela -->
  <g id="watercolor-washes">
    ${washes.join('\n    ')}
  </g>

  <!-- Capa 3: Resplandor atmosférico -->
  <rect width="640" height="400" fill="url(#focalGlow)"/>

  <!-- Capa 4: Motivo arquitectónico pintado en tinta lavada -->
  <g id="watercolor-scene">
    ${motif}
  </g>

  <!-- Capa 5: Suelo en pincelada oscura de apoyo para sprites Pixel Art -->
  <path d="M 0 322 Q 160 308 320 318 T 640 312 L 640 400 L 0 400 Z" fill="${cfg.floorWash}" opacity="0.88"/>
  <path d="M 0 338 Q 210 326 420 336 T 640 330 L 640 400 L 0 400 Z" fill="${cfg.floorDeep}" opacity="0.92"/>

  <!-- Capa 6: Grano de papel de acuarela, salpicaduras y viñeta gótica -->
  <g id="paper-grain">
    ${texture}
  </g>
  <rect width="640" height="400" fill="url(#inkVignette)"/>
</svg>`;
}

// Helpers de motivos góticos pintados en aguada
function gothicArches(color, stroke, count = 4) {
  let out = '';
  const w = 640 / count;
  for (let i = 0; i < count; i++) {
    const x0 = i * w + 16;
    const xm = x0 + (w - 32) / 2;
    const x1 = x0 + w - 32;
    out += `<path d="M ${x0} 330 L ${x0} 150 Q ${x0} 82 ${xm} 54 Q ${x1} 82 ${x1} 150 L ${x1} 330 Z" fill="${color}" opacity="0.34" stroke="${stroke}" stroke-width="2" stroke-opacity="0.35"/>`;
  }
  return out;
}

const BACKGROUNDS = [
  {
    file: 'bg_tower.svg',
    seed: 101,
    skyTop: '#0b0e1e', skyMid: '#181933', skyBot: '#120d1f',
    washColors: ['#2a2356', '#3d1e42', '#1c3a56', '#5a3b2c', '#20183a'],
    accent: '#7c6fa8', warm: '#d4a656',
    floorWash: '#12101e', floorDeep: '#090811',
    focalX: 320, focalY: 118,
    motif: (rng) => `
      <circle cx="320" cy="116" r="56" fill="#e6c478" opacity="0.22"/>
      <circle cx="320" cy="116" r="34" fill="#f3dfb0" opacity="0.34"/>
      <path d="M 278 330 L 292 142 L 320 56 L 348 142 L 362 330 Z" fill="#0d0b1a" opacity="0.82"/>
      <path d="M 250 330 L 266 196 L 288 184 L 292 330 Z" fill="#131026" opacity="0.72"/>
      <path d="M 390 330 L 374 196 L 352 184 L 348 330 Z" fill="#131026" opacity="0.72"/>
      <rect x="314" y="138" width="12" height="28" rx="6" fill="#e6b963" opacity="0.58"/>
      <path d="${watercolorBlobPath(120, 290, 140, 42, 10, 0.3, rng)}" fill="#26284a" opacity="0.45"/>
      <path d="${watercolorBlobPath(520, 295, 145, 45, 10, 0.3, rng)}" fill="#311c3a" opacity="0.45"/>
    `
  },
  {
    file: 'bg_zone_1_dungeon.svg',
    seed: 202,
    skyTop: '#0c111d', skyMid: '#172032', skyBot: '#0f131f',
    washColors: ['#1e2f4a', '#263850', '#382a3b', '#1a2738', '#4a3525'],
    accent: '#5b82a6', warm: '#d9984a',
    floorWash: '#121824', floorDeep: '#090d14',
    focalX: 320, focalY: 165,
    motif: () => `
      ${gothicArches('#0b101b', '#5b82a6', 4)}
      <circle cx="152" cy="182" r="34" fill="#e8a54a" opacity="0.22"/>
      <circle cx="152" cy="182" r="10" fill="#ffd98a" opacity="0.55"/>
      <circle cx="488" cy="182" r="34" fill="#e8a54a" opacity="0.22"/>
      <circle cx="488" cy="182" r="10" fill="#ffd98a" opacity="0.55"/>
      <path d="M 296 150 L 320 116 L 344 150 L 320 174 Z" fill="#7da0c4" opacity="0.18"/>
    `
  },
  {
    file: 'bg_zone_2_catacombs.svg',
    seed: 303,
    skyTop: '#1b1412', skyMid: '#2f2119', skyBot: '#1c130f',
    washColors: ['#6e4826', '#8a5d2e', '#4b2d22', '#3a2c38', '#a3773c'],
    accent: '#c48d46', warm: '#f0c470',
    floorWash: '#241812', floorDeep: '#140d09',
    focalX: 320, focalY: 135,
    motif: () => `
      <circle cx="320" cy="126" r="64" fill="#f0c470" opacity="0.20"/>
      <path d="M 0 278 Q 140 218 280 264 T 640 250 L 640 340 L 0 340 Z" fill="#4f3320" opacity="0.52"/>
      <path d="M 80 330 L 116 146 L 152 330 Z" fill="#2c1b13" opacity="0.64"/>
      <path d="M 486 330 L 522 132 L 558 330 Z" fill="#2c1b13" opacity="0.64"/>
      <path d="M 320 102 L 352 152 L 320 202 L 288 152 Z" fill="#f0c470" opacity="0.16" stroke="#f0c470" stroke-opacity="0.32" stroke-width="2"/>
    `
  },
  {
    file: 'bg_zone_3_barracks.svg',
    seed: 404,
    skyTop: '#0a1816', skyMid: '#132a26', skyBot: '#0b1917',
    washColors: ['#1b4d42', '#265c4a', '#16383a', '#354f3c', '#203642'],
    accent: '#4da88c', warm: '#9ad9a8',
    floorWash: '#0e221e', floorDeep: '#071310',
    focalX: 320, focalY: 150,
    motif: (rng) => `
      <path d="M 70 330 Q 86 190 54 90 Q 98 150 112 330 Z" fill="#0b1d19" opacity="0.72"/>
      <path d="M 570 330 Q 554 190 586 84 Q 542 148 528 330 Z" fill="#0b1d19" opacity="0.72"/>
      <path d="${watercolorBlobPath(210, 275, 165, 34, 10, 0.35, rng)}" fill="#5bb89a" opacity="0.16"/>
      <path d="${watercolorBlobPath(430, 285, 175, 36, 10, 0.35, rng)}" fill="#3d8f79" opacity="0.18"/>
      <circle cx="290" cy="186" r="14" fill="#9ad9a8" opacity="0.18"/>
      <circle cx="356" cy="166" r="9" fill="#9ad9a8" opacity="0.22"/>
    `
  },
  {
    file: 'bg_zone_4_palace.svg',
    seed: 505,
    skyTop: '#120b22', skyMid: '#21133b', skyBot: '#120a21',
    washColors: ['#43226e', '#59287a', '#26245e', '#692a54', '#2c174a'],
    accent: '#9d76d6', warm: '#d8b4fe',
    floorWash: '#170e2b', floorDeep: '#0c0717',
    focalX: 320, focalY: 130,
    motif: () => `
      ${gothicArches('#110924', '#a78bfa', 3)}
      <circle cx="320" cy="128" r="52" fill="#c4b5fd" opacity="0.15" stroke="#d8b4fe" stroke-width="2" stroke-opacity="0.3"/>
      <circle cx="320" cy="128" r="28" fill="#a78bfa" opacity="0.18"/>
    `
  },
  {
    file: 'bg_zone_5_peak.svg',
    seed: 606,
    skyTop: '#0d101b', skyMid: '#1d2236', skyBot: '#131424',
    washColors: ['#313959', '#4a3556', '#232c45', '#524c6b', '#1c1d30'],
    accent: '#8c9ec4', warm: '#c4b8e8',
    floorWash: '#141726', floorDeep: '#0a0b14',
    focalX: 320, focalY: 120,
    motif: () => `
      <path d="M 0 330 L 128 148 L 240 278 L 348 118 L 468 264 L 560 156 L 640 330 Z" fill="#101322" opacity="0.72"/>
      <path d="M 348 118 L 372 152 L 330 162 Z" fill="#cbd5e1" opacity="0.22"/>
      <path d="M 128 148 L 146 176 L 114 182 Z" fill="#cbd5e1" opacity="0.18"/>
    `
  },
  {
    file: 'bg_zone_6_throne.svg',
    seed: 707,
    skyTop: '#19070d', skyMid: '#330d19', skyBot: '#1b070e',
    washColors: ['#6e1428', '#8a1c30', '#451126', '#7d461d', '#4d0e1c'],
    accent: '#d6495c', warm: '#e8b454',
    floorWash: '#210910', floorDeep: '#120408',
    focalX: 320, focalY: 145,
    motif: () => `
      ${gothicArches('#1b060d', '#e8b454', 3)}
      <path d="M 278 320 L 290 152 L 320 116 L 350 152 L 362 320 Z" fill="#140409" opacity="0.82" stroke="#e8b454" stroke-opacity="0.34" stroke-width="2"/>
      <circle cx="320" cy="148" r="46" fill="#e8b454" opacity="0.18"/>
    `
  },
  {
    file: 'bg_zone_endless_astral.svg',
    seed: 808,
    skyTop: '#081024', skyMid: '#13244a', skyBot: '#0a1229',
    washColors: ['#1d4678', '#422c7a', '#1b5a6e', '#6e4c2e', '#283675'],
    accent: '#63b8e8', warm: '#f2d080',
    floorWash: '#0e1730', floorDeep: '#070c1c',
    focalX: 320, focalY: 135,
    motif: () => `
      <ellipse cx="320" cy="140" rx="185" ry="52" fill="none" stroke="#f2d080" stroke-opacity="0.22" stroke-width="3" transform="rotate(-11 320 140)"/>
      <circle cx="320" cy="140" r="42" fill="#63b8e8" opacity="0.20"/>
      <circle cx="320" cy="140" r="18" fill="#f2d080" opacity="0.32"/>
    `
  },
  {
    file: 'bg_zone_endless_void.svg',
    seed: 909,
    skyTop: '#090612', skyMid: '#190c2c', skyBot: '#0c0517',
    washColors: ['#4a1563', '#6b1a56', '#211547', '#781d46', '#2c0f42'],
    accent: '#c06be8', warm: '#ff85b3',
    floorWash: '#120821', floorDeep: '#080312',
    focalX: 320, focalY: 145,
    motif: () => `
      <circle cx="320" cy="145" r="78" fill="#07030e" opacity="0.72" stroke="#c06be8" stroke-opacity="0.35" stroke-width="3"/>
      <circle cx="320" cy="145" r="52" fill="none" stroke="#ff85b3" stroke-opacity="0.28" stroke-width="2"/>
    `
  },
  {
    file: 'bg_arena.svg',
    seed: 1010,
    skyTop: '#1a0d14', skyMid: '#301720', skyBot: '#1c0f15',
    washColors: ['#6e2832', '#7d4b26', '#4a1c2e', '#593728', '#8f5d32'],
    accent: '#d4746a', warm: '#f0be6b',
    floorWash: '#291a16', floorDeep: '#170e0c',
    focalX: 320, focalY: 140,
    motif: () => `
      ${gothicArches('#1f0e14', '#f0be6b', 5)}
      <path d="M 102 108 L 122 108 L 122 210 L 112 196 L 102 210 Z" fill="#9c2230" opacity="0.65"/>
      <path d="M 518 108 L 538 108 L 538 210 L 528 196 L 518 210 Z" fill="#9c2230" opacity="0.65"/>
    `
  },
  {
    file: 'bg_campfire.svg',
    seed: 1111,
    skyTop: '#0b1021', skyMid: '#18213a', skyBot: '#1b1414',
    washColors: ['#213254', '#5c311c', '#8a4822', '#26384a', '#b86c2c'],
    accent: '#d98a4a', warm: '#ffcb73',
    floorWash: '#1c1514', floorDeep: '#0f0b0a',
    focalX: 320, focalY: 255,
    motif: () => `
      <circle cx="320" cy="258" r="88" fill="#ff9e44" opacity="0.24"/>
      <circle cx="320" cy="264" r="42" fill="#ffd98a" opacity="0.34"/>
      <path d="M 294 318 L 320 232 L 346 318 Z" fill="#ff9442" opacity="0.48"/>
      <path d="M 306 318 L 320 256 L 334 318 Z" fill="#ffe19c" opacity="0.62"/>
      <path d="M 40 330 L 95 160 L 150 330 Z" fill="#0d1324" opacity="0.72"/>
      <path d="M 490 330 L 545 155 L 600 330 Z" fill="#0d1324" opacity="0.72"/>
    `
  },
  {
    file: 'bg_shop.svg',
    seed: 1212,
    skyTop: '#160f14', skyMid: '#291a20', skyBot: '#171012',
    washColors: ['#5c2a32', '#6b4724', '#382236', '#7d572a', '#452028'],
    accent: '#c98a4b', warm: '#f5d282',
    floorWash: '#1e1414', floorDeep: '#100a0a',
    focalX: 320, focalY: 165,
    motif: () => `
      <path d="M 0 0 Q 160 72 320 28 Q 480 72 640 0 L 640 88 Q 480 124 320 82 Q 160 124 0 88 Z" fill="#4f1622" opacity="0.74"/>
      <circle cx="170" cy="204" r="32" fill="#f5d282" opacity="0.24"/>
      <circle cx="470" cy="204" r="32" fill="#f5d282" opacity="0.24"/>
      <rect x="120" y="274" width="400" height="44" rx="4" fill="#2c1914" opacity="0.78" stroke="#c98a4b" stroke-opacity="0.32" stroke-width="2"/>
    `
  }
];

let bgCount = 0;
for (const cfg of BACKGROUNDS) {
  fs.writeFileSync(path.join(svgDir, cfg.file), buildWatercolorBg(cfg), 'utf8');
  bgCount++;
}

/* ============================================================
   2) LOGO DE ESTUDIO BARITA EN PIXEL ART 16-BIT (crispEdges)
   ============================================================ */
function buildPixelBaritaLogo() {
  // Letras 5x7 para B A R I T A en cuadrícula pixelada limpia
  const FONT = {
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100']
  };
  const rects = [];
  const word = 'BARITA';
  const cell = 10;
  const startX = 46;
  const startY = 108;

  // Varita mágica pixelada diagonal arriba + chispas
  for (let i = 0; i < 20; i++) {
    const x = 96 + i * 11;
    const y = 92 - Math.round(i * 2.6);
    const col = i < 5 ? '#92400e' : (i < 16 ? '#d97706' : '#fef08a');
    rects.push(`<rect x="${x}" y="${y}" width="10" height="10" fill="#1a0d06"/>`);
    rects.push(`<rect x="${x + 1}" y="${y + 1}" width="8" height="8" fill="${col}"/>`);
  }
  // Estrella pixelada en la punta de la varita
  const starPts = [
    [324, 38, '#ffffff'], [324, 28, '#66fcf1'], [324, 48, '#66fcf1'],
    [314, 38, '#66fcf1'], [334, 38, '#66fcf1'],
    [314, 28, '#ffd166'], [334, 48, '#ffd166'], [348, 28, '#fef08a'], [300, 56, '#66fcf1']
  ];
  for (const [sx, sy, sc] of starPts) {
    rects.push(`<rect x="${sx}" y="${sy}" width="8" height="8" fill="${sc}"/>`);
  }

  // Letras BARITA con contorno negro + sombreado dorado 16-bit
  for (let wi = 0; wi < word.length; wi++) {
    const glyph = FONT[word[wi]];
    const gx = startX + wi * (6 * cell);
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          const px = gx + c * cell;
          const py = startY + r * cell;
          const fill = r <= 1 ? '#fff275' : (r <= 4 ? '#ffd166' : '#f59e0b');
          rects.push(`<rect x="${px + 3}" y="${py + 3}" width="${cell}" height="${cell}" fill="#140a1a"/>`);
          rects.push(`<rect x="${px}" y="${py}" width="${cell}" height="${cell}" fill="${fill}"/>`);
        }
      }
    }
  }
  // Sub-barra pixelada dorada
  rects.push('<rect x="46" y="188" width="352" height="6" fill="#140a1a"/>');
  rects.push('<rect x="46" y="186" width="352" height="4" fill="#66fcf1"/>');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 220" width="460" height="220" shape-rendering="crispEdges">
  ${rects.join('\n  ')}
</svg>`;
}

fs.writeFileSync(path.join(root, 'assets', 'barita_logo.svg'), buildPixelBaritaLogo(), 'utf8');

/* ============================================================
   3) ATLAS DE 16 SPRITES PIXEL ART 16x16 PARA OBJETOS/ARTEFACTOS
   ============================================================ */
function renderGrid16(rows, palette) {
  const rects = [];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.' || !palette[ch]) continue;
      rects.push(`<rect x="${x * 3}" y="${y * 3}" width="3" height="3" fill="${palette[ch]}"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" shape-rendering="crispEdges">\n  ${rects.join('\n  ')}\n</svg>`;
}

const ITEM_SPRITES = {
  item_sword: {
    pal: { K: '#0d0b14', S: '#cbd5e1', W: '#f8fafc', G: '#ffd166', B: '#92400e', R: '#e63946' },
    grid: [
      '............KK..',
      '...........KWWK.',
      '..........KWSWK.',
      '.........KWSWK..',
      '........KWSWK...',
      '.......KWSWK....',
      '......KWSWK.....',
      '.....KWSWK......',
      '..KKKWSWK.......',
      '.KGGKSSK........',
      '..KKGBGK........',
      '...KBBK.........',
      '..KBRK..........',
      '.KGGK...........',
      '..KK............',
      '................'
    ]
  },
  item_shield: {
    pal: { K: '#0d0b14', B: '#2563eb', C: '#60a5fa', G: '#ffd166', W: '#e0f2fe' },
    grid: [
      '....KKKKKKKK....',
      '..KKGGGGGGGGKK..',
      '.KGGBBBBBBBBGGK.',
      '.KGBCWBBBBBBBGK.',
      '.KGBCWBBBBBBBGK.',
      '.KGBBGGGGGGGBGK.',
      '.KGBBBGGGGGBBGK.',
      '.KGBBBBBBBBBBGK.',
      '..KGBBBBBBBBGK..',
      '..KGBBBBBBBBGK..',
      '...KGBBBBBBGK...',
      '....KGBBBBGK....',
      '.....KGBBGK.....',
      '......KGGK......',
      '.......KK.......',
      '................'
    ]
  },
  item_ring: {
    pal: { K: '#0d0b14', G: '#ffd166', O: '#d97706', C: '#66fcf1', W: '#ffffff' },
    grid: [
      '......KKKK......',
      '.....KCCCCK.....',
      '....KCWWCCCK....',
      '.....KCCCCK.....',
      '....KKGGGGKK....',
      '...KGGKKKKGGK...',
      '..KGGK....KGGK..',
      '..KGK......KGK..',
      '..KGK......KGK..',
      '..KGK......KGK..',
      '..KOGK....KGOK..',
      '...KOGK..KGOK...',
      '....KOOGGOOK....',
      '.....KKKKKK.....',
      '................',
      '................'
    ]
  },
  item_amulet: {
    pal: { K: '#0d0b14', G: '#ffd166', P: '#a855f7', L: '#e9d5ff', D: '#581c87' },
    grid: [
      '.....KKKKKK.....',
      '....KGG..GGK....',
      '...KGK....KGK...',
      '....KGK..KGK....',
      '.....KKGGKK.....',
      '....KGGGGGGK....',
      '...KGGPPPPGGK...',
      '..KGGPLPPPPGGK..',
      '..KGGPPPPDPGGK..',
      '..KGGPPPDDPGGK..',
      '...KGGDDDDGGK...',
      '....KGGGGGGK....',
      '.....KKGGKK.....',
      '.......KK.......',
      '................',
      '................'
    ]
  },
  item_crown: {
    pal: { K: '#0d0b14', G: '#ffd166', O: '#d97706', R: '#e63946', C: '#66fcf1' },
    grid: [
      '................',
      '.......KK.......',
      '..KK..KGGK..KK..',
      '.KGGK.KGGK.KGGK.',
      '.KGGKKGGGGKKGGK.',
      '.KGGGGGGGGGGGGK.',
      '.KGGRGGOOGGCGGK.',
      '.KGGGGGGGGGGGGK.',
      '.KOOOOOOOOOOOOK.',
      '.KGGGGGGGGGGGGK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_potion: {
    pal: { K: '#0d0b14', B: '#92400e', G: '#94a3b8', R: '#ef4444', L: '#fca5a5', D: '#991b1b' },
    grid: [
      '......KKKK......',
      '.....KBBBBK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '.....KGGGGK.....',
      '....KGRRRRGK....',
      '...KGRLRRRRGK...',
      '..KGRLRRRRRDGK..',
      '..KGRRRRRRRDGK..',
      '..KGRRRRRRDDGK..',
      '..KGRRRRRRDDGK..',
      '...KGRRRRDDGK...',
      '....KDDDDDDK....',
      '.....KKKKKK.....',
      '................',
      '................'
    ]
  },
  item_skull: {
    pal: { K: '#0d0b14', W: '#f1f5f9', S: '#94a3b8', R: '#e63946' },
    grid: [
      '....KKKKKKKK....',
      '...KWWWWWWWWK...',
      '..KWWWWWWWWWWK..',
      '..KWWWWWWWWWWK..',
      '..KWWKRRRRKWWK..',
      '..KWWKRRRRKWWK..',
      '..KWWWWKKWWWWK..',
      '...KWWKSSKWWK...',
      '...KWWWWWWWWK...',
      '....KWSWWSWK....',
      '....KWSWWSWK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_flame: {
    pal: { K: '#0d0b14', R: '#dc2626', O: '#f97316', Y: '#fde047', W: '#ffffff' },
    grid: [
      '.......KK.......',
      '......KRRK......',
      '.....KROORK.....',
      '....KROOORK.....',
      '....KROYYORK....',
      '...KROYYYYORK...',
      '..KROYYWWYYORK..',
      '..KROYYWWYYORK..',
      '..KROYYYYYYORK..',
      '..KROOYYYYOORK..',
      '...KROOOOOORK...',
      '....KRRRRRRK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................'
    ]
  },
  item_gem: {
    pal: { K: '#0d0b14', C: '#06b6d4', L: '#67e8f9', W: '#ffffff', D: '#0e7490' },
    grid: [
      '......KKKK......',
      '.....KCCCCK.....',
      '....KCLWCCCK....',
      '...KCLWWCCCCK...',
      '..KCLCCCCCCDCK..',
      '..KCCCCCCCCDCK..',
      '...KCCCCCCDCK...',
      '....KCCCCDCK....',
      '.....KCCDCK.....',
      '......KDDK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_scroll: {
    pal: { K: '#0d0b14', P: '#fde68a', S: '#d97706', R: '#e63946', I: '#334155' },
    grid: [
      '....KKKKKKKK....',
      '...KSSSSSSSSK...',
      '...KPPPPPPPPK...',
      '....KPIIIIPK....',
      '....KPPPPPPK....',
      '....KPIIIIPK....',
      '....KPPPPPPK....',
      '....KPPRRPPK....',
      '....KPPRRPPK....',
      '....KPPPPPPK....',
      '...KSSSSSSSSK...',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_hourglass: {
    pal: { K: '#0d0b14', G: '#ffd166', C: '#bae6fd', S: '#f59e0b' },
    grid: [
      '...KKKKKKKKKK...',
      '...KGGGGGGGGK...',
      '....KCCCCCCK....',
      '....KCSSSSCK....',
      '.....KCSSCK.....',
      '......KSSK......',
      '.......KK.......',
      '......KCSK......',
      '.....KCSSCK.....',
      '....KCSSSSCK....',
      '....KSSSSSSK....',
      '...KGGGGGGGGK...',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................'
    ]
  },
  item_dagger: {
    pal: { K: '#0d0b14', S: '#e2e8f0', D: '#64748b', G: '#ffd166', P: '#9333ea' },
    grid: [
      '...........KK...',
      '..........KSSK..',
      '.........KSSDK..',
      '........KSSDK...',
      '.......KSSDK....',
      '......KSSDK.....',
      '.....KGGDK......',
      '....KGPPK.......',
      '...KPPK.........',
      '..KGGK..........',
      '...KK...........',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_clover: {
    pal: { K: '#0d0b14', G: '#22c55e', L: '#86efac', D: '#15803d' },
    grid: [
      '.....KKKKKK.....',
      '....KGLGGLGK....',
      '....KGGGGGGK....',
      '..KKKGGDDGGKKK..',
      '.KGLGGGGGGGGLGK.',
      '.KGGGGDDDDGGGGK.',
      '..KKKGGDDGGKKK..',
      '....KGGDDGGK....',
      '.....KKDDKK.....',
      '.......KDK......',
      '......KDK.......',
      '.....KDK........',
      '......KK........',
      '................',
      '................',
      '................'
    ]
  },
  item_heart: {
    pal: { K: '#0d0b14', R: '#e63946', L: '#fda4af', D: '#9f1239' },
    grid: [
      '................',
      '...KKKK..KKKK...',
      '..KRRRRKKRRRRK..',
      '.KRLRRRRRRRRRDK.',
      '.KRLRRRRRRRRRDK.',
      '.KRRRRRRRRRRRDK.',
      '..KRRRRRRRRRDK..',
      '...KRRRRRRRDK...',
      '....KRRRRRDK....',
      '.....KRRRDK.....',
      '......KRDK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_coin: {
    pal: { K: '#0d0b14', G: '#ffd166', L: '#fef08a', O: '#d97706' },
    grid: [
      '.....KKKKKK.....',
      '...KKGGGGGGKK...',
      '..KGLGGGGGGOGK..',
      '..KGLGGLLGGOGK..',
      '.KGLGGLGGOGOGGK.',
      '.KGLGGLGGOGOGGK.',
      '.KGLGGLGGOGOGGK.',
      '.KGLGGLLLLGOGGK.',
      '..KGLGGGGGGOGK..',
      '..KGOOOOOOOOGK..',
      '...KKOOOOOOKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................'
    ]
  },
  item_relic_demon: {
    pal: { K: '#0d0b14', R: '#dc2626', F: '#ff2e55', G: '#ffd166', D: '#450a0a' },
    grid: [
      '..KK........KK..',
      '.KRRK......KRRK.',
      '.KRRRK....KRRRK.',
      '..KRRKKKKKKRRK..',
      '...KDDDDDDDDK...',
      '..KDDGFFFFGDDK..',
      '..KDDFFFFFFDDK..',
      '..KDDFFGGFFDDK..',
      '..KDDFFFFFFDDK..',
      '...KDDFFFFDDK...',
      '....KDDDDDDK....',
      '.....KKGGKK.....',
      '.......KK.......',
      '................',
      '................',
      '................'
    ]
  },
  item_dice: {
    pal: { K: '#0d0b14', W: '#f8fafc', S: '#cbd5e1', R: '#e63946', D: '#1e293b' },
    grid: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KWWWWWWWWWWWWK.',
      '.KWWDDWWWWDDWWK.',
      '.KWWDDWWWWDDWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWRRWWWWWK.',
      '.KWWWWWRRWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWDDWWWWDDWWK.',
      '.KWWDDWWWWDDWWK.',
      '.KSSSSSSSSSSSSK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................'
    ]
  },
  item_chest: {
    pal: { K: '#0d0b14', B: '#92400e', L: '#b45309', G: '#ffd166', D: '#451a03' },
    grid: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KGGGGGGGGGGGGK.',
      '.KGLLLLLLLLLLGK.',
      '.KGLBBBBBBBBLGK.',
      '.KGGGGGGGGGGGGK.',
      '.KGBBBGGGGGBBGK.',
      '.KGBBBGKKGGBBGK.',
      '.KGBBBGGGGGBBGK.',
      '.KGBBBBBBBBBBGK.',
      '.KGDDDDDDDDDDGK.',
      '.KGGGGGGGGGGGGK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................'
    ]
  },
  item_bolt: {
    pal: { K: '#0d0b14', Y: '#fde047', G: '#f59e0b', W: '#ffffff' },
    grid: [
      '.......KKKK.....',
      '......KYYYK.....',
      '.....KYYWYK.....',
      '....KYYWYK......',
      '...KYYWYK.......',
      '..KYYWYYYYKK....',
      '..KYYYYYYYYGK...',
      '.....KKYYGGK....',
      '......KYYGK.....',
      '.....KYYGK......',
      '....KYYGK.......',
      '...KYYGK........',
      '..KGGGK.........',
      '..KKKK..........',
      '................',
      '................'
    ]
  },
  item_star: {
    pal: { K: '#0d0b14', G: '#ffd166', Y: '#fef08a', O: '#d97706' },
    grid: [
      '.......KK.......',
      '......KYYK......',
      '......KGGK......',
      '.....KGGGGK.....',
      '.KKKKGGGGGGKKKK.',
      '.KYYGGGGGGGGGGK.',
      '..KGGGGGGGGGGK..',
      '...KGGGGGGGGK...',
      '....KGGGGGGK....',
      '...KGGGOOGGGK...',
      '...KGGK..KGGK...',
      '..KGGK....KGGK..',
      '..KKK......KKK..',
      '................',
      '................',
      '................'
    ]
  },
  item_book: {
    pal: { K: '#0d0b14', P: '#6d28d9', L: '#a78bfa', G: '#ffd166', W: '#f1f5f9' },
    grid: [
      '...KKKKKKKKKK...',
      '..KPPPPPPPPPPK..',
      '..KPLLLLLLLPPK..',
      '..KPLPPGGPPPWK..',
      '..KPLPGGGGPPWK..',
      '..KPLPPGGPPPWK..',
      '..KPLPPPPPPPWK..',
      '..KPLPPGGPPPWK..',
      '..KPLPPPPPPPWK..',
      '..KPPPPPPPPPWK..',
      '..KGGGGGGGGGGK..',
      '..KWWWWWWWWWWK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................'
    ]
  },
  item_boot: {
    pal: { K: '#0d0b14', B: '#78350f', L: '#b45309', G: '#ffd166', C: '#66fcf1' },
    grid: [
      '....KKKKKK......',
      '....KGGGGK......',
      '....KLLLLK......',
      '....KBBBBK......',
      '....KBBBBK..KK..',
      '....KBBBBK.KCCK.',
      '....KBBBBKKCCK..',
      '....KBBBBBBKK...',
      '....KBBBBBBBBK..',
      '...KBBBBBBBBBBK.',
      '...KBBBBBBBBBBK.',
      '...KGGGGGGGGGGK.',
      '...KKKKKKKKKKKK.',
      '................',
      '................',
      '................'
    ]
  },
  item_key: {
    pal: { K: '#0d0b14', G: '#ffd166', L: '#fef08a', O: '#d97706' },
    grid: [
      '................',
      '....KKKKKK......',
      '...KGLGGOGK.....',
      '..KGLK..KOGK....',
      '..KGK....KGK....',
      '..KGK....KGK....',
      '...KGGKKGGK.....',
      '....KKGGKK......',
      '......KGK.......',
      '......KGGGK.....',
      '......KGK.......',
      '......KGGGGK....',
      '......KGGGK.....',
      '.......KKK......',
      '................',
      '................'
    ]
  },
  item_moon: {
    pal: { K: '#0d0b14', Y: '#fef08a', G: '#ffd166', C: '#93c5fd' },
    grid: [
      '.....KKKKK......',
      '...KKYYYYGK.....',
      '..KYYYGGKK......',
      '.KYYGGKK........',
      '.KYGGK..........',
      '.KYGK...........',
      '.KYGK...........',
      '.KYGGK..........',
      '.KYYGGKK........',
      '..KYYYGGKK..KK..',
      '...KKYYYYGKKCCK.',
      '.....KKKKKKKKK..',
      '................',
      '................',
      '................',
      '................'
    ]
  }
};

let itemCount = 0;
for (const [name, spec] of Object.entries(ITEM_SPRITES)) {
  fs.writeFileSync(path.join(itemsDir, `${name}.svg`), renderGrid16(spec.grid, spec.pal), 'utf8');
  itemCount++;
}

console.log(`[WATERCOLOR+PIXEL] ${bgCount} fondos acuarela gótica, barita_logo.svg Pixel Art y ${itemCount} sprites Pixel Art en assets/svg/items/ generados.`);
