/* ============================================================
   scripts/build-sprites.js
   Generador Pixel Art 16-bit Gótico-Vibrante (Blasphemous/Loop Hero
   + Balatro/Shovel Knight) para Black Jack: La Torre del 21.
   Emite los 80 archivos SVG en grilla pixelada con shape-rendering="crispEdges"
   y compresión RLE horizontal (0 NaN, 0 undefined, nitidez perfecta).
   ============================================================ */
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.resolve(__dirname, '..', 'assets', 'svg');
const CARDS_DIR = path.join(OUT_DIR, 'cards');
const UI_DIR = path.join(OUT_DIR, 'ui');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(CARDS_DIR, { recursive: true });
fs.mkdirSync(UI_DIR, { recursive: true });

/* ===== MOTOR DE LIENZO PIXEL ART (CON RLE HORIZONTAL) ===== */
class PixelCanvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.grid = Array.from({ length: h }, () => Array(w).fill(null));
  }
  px(x, y, col) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.grid[iy][ix] = col;
  }
  rect(x, y, w, h, col) {
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, col);
    }
  }
  ditherRect(x, y, w, h, colA, colB, mode = 'checker') {
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        let pickA;
        if (mode === 'checker') pickA = ((xx + yy) & 1) === 0;
        else if (mode === 'sparse') pickA = ((xx % 3 === 0) && (yy % 2 === 0));
        else pickA = (yy % 2 === 0);
        this.px(xx, yy, pickA ? colA : colB);
      }
    }
  }
  ellipse(cx, cy, rx, ry, col) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / Math.max(0.5, rx);
        const dy = (y - cy) / Math.max(0.5, ry);
        if (dx * dx + dy * dy <= 1.0) this.px(x, y, col);
      }
    }
  }
  line(x0, y0, x1, y1, col, thick = 1) {
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      if (thick > 1) this.rect(ix0, iy0, thick, thick, col);
      else this.px(ix0, iy0, col);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx) { err += dx; iy0 += sy; }
    }
  }
  // Traza contorno 1px alrededor de píxeles no vacíos (estilo 16-bit clásico)
  outline(col = '#0b0710') {
    const out = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.grid[y][x]) continue;
        const adj =
          (y > 0 && this.grid[y - 1][x]) ||
          (y < this.h - 1 && this.grid[y + 1][x]) ||
          (x > 0 && this.grid[y][x - 1]) ||
          (x < this.w - 1 && this.grid[y][x + 1]);
        if (adj) out.push([x, y]);
      }
    }
    for (const [x, y] of out) this.grid[y][x] = col;
  }
  // Dibuja una matriz ASCII en (ox, oy)
  stamp(rows, palette, ox = 0, oy = 0, flipX = false) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        const col = palette[ch];
        if (!col) continue;
        const x = flipX ? ox + (row.length - 1 - c) : ox + c;
        this.px(x, oy + r, col);
      }
    }
  }
  toSVG(extraMarkup = '') {
    const rects = [];
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      while (x < this.w) {
        const col = this.grid[y][x];
        if (!col) { x++; continue; }
        let run = 1;
        while (x + run < this.w && this.grid[y][x + run] === col) run++;
        rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${col}"/>`);
        x += run;
      }
    }
    let outW = this.w * 5;
    let outH = this.h * 5;
    let par = 'xMidYMid meet';
    if (this.w === 160 && this.h === 100) { outW = 640; outH = 400; par = 'xMidYMid slice'; }
    else if (this.w === 16 && this.h === 16) { outW = 48; outH = 48; }
    else if (this.w === 24 && this.h === 34) { outW = 120; outH = 170; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${outW}" height="${outH}" preserveAspectRatio="${par}" shape-rendering="crispEdges">${rects.join('')}${extraMarkup}</svg>`;
  }
}

/* ===== PALETAS DARK FANTASY ARCADE 16-BIT ===== */
const INK = '#0b0710';
const SHADOW_GROUND = '#140c1f';

const HERO_PALETTES = {
  knight_classic: { a: '#6c7a9c', b: '#94a3c4', h: '#dce6f7', d: '#353e59', c: '#c1121f', c2: '#ff4d6d', g: '#ffd166', g2: '#f4a261', e: '#66fcf1', w: '#e2e8f0', s: '#1e293b' },
  knight_golden:  { a: '#d49a2a', b: '#f4c44e', h: '#fff3b0', d: '#7a4b12', c: '#9b111e', c2: '#ff4d6d', g: '#66fcf1', g2: '#38bdf8', e: '#fff3b0', w: '#fff8d6', s: '#3b1d0b' },
  knight_shadow:  { a: '#33284a', b: '#57427d', h: '#a78bfa', d: '#191126', c: '#7b2cbf', c2: '#e879f9', g: '#ff4d6d', g2: '#c1121f', e: '#ff4d6d', w: '#c084fc', s: '#0f0918' },

  rogue_classic:  { a: '#2b2d42', b: '#4a4e69', h: '#8d99ae', d: '#161724', c: '#d90429', c2: '#ff4d6d', g: '#ffd166', g2: '#f4a261', e: '#4ade80', w: '#e2e8f0', s: '#f1c27d' },
  rogue_golden:   { a: '#4a3519', b: '#7c5826', h: '#ffd166', d: '#261a0b', c: '#f4a261', c2: '#fff3b0', g: '#66fcf1', g2: '#38bdf8', e: '#ffd166', w: '#fff3b0', s: '#f1c27d' },
  rogue_phantom:  { a: '#1b263b', b: '#335c67', h: '#66fcf1', d: '#0d1b2a', c: '#5a189a', c2: '#c77dff', g: '#66fcf1', g2: '#48cae4', e: '#66fcf1', w: '#bae6fd', s: '#cbd5e1' },

  monk_classic:   { a: '#b5651d', b: '#e08e36', h: '#ffd166', d: '#6b3410', c: '#2a9d8f', c2: '#66fcf1', g: '#ffd166', g2: '#fff3b0', e: '#66fcf1', w: '#66fcf1', s: '#e0ac69' },
  monk_lotus:     { a: '#831843', b: '#db2777', h: '#f9a8d4', d: '#4c0519', c: '#ffd166', c2: '#fff3b0', g: '#f472b6', g2: '#fbcfe8', e: '#ffd166', w: '#f472b6', s: '#f1c27d' },
  monk_zen:       { a: '#1e3a5f', b: '#3b82f6', h: '#93c5fd', d: '#0f172a', c: '#66fcf1', c2: '#e0f2fe', g: '#ffd166', g2: '#fff3b0', e: '#66fcf1', w: '#93c5fd', s: '#e0ac69' },

  necro_classic:  { a: '#2e1a47', b: '#5a2e8a', h: '#9d4edd', d: '#160b24', c: '#1b4332', c2: '#4ade80', g: '#d8f3dc', g2: '#95d5b2', e: '#4ade80', w: '#4ade80', s: '#e2e8f0' },
  necro_lich:     { a: '#1d3557', b: '#457b9d', h: '#a8dadc', d: '#0d1b2a', c: '#b8860b', c2: '#ffd166', g: '#ffd166', g2: '#fff3b0', e: '#66fcf1', w: '#66fcf1', s: '#f1faee' },
  necro_void:     { a: '#1b1128', b: '#3c1e5c', h: '#e879f9', d: '#0b0612', c: '#800f2f', c2: '#ff4d6d', g: '#ff4d6d', g2: '#f472b6', e: '#e879f9', w: '#ff4d6d', s: '#cbd5e1' }
};

/* ===== CONSTRUCTORES DE LOS 4 HÉROES EN 32x32 CON POSES ===== */
function drawHero(role, palKey, pose = 'idle') {
  const pal = HERO_PALETTES[palKey];
  const cv = new PixelCanvas(32, 32);

  // Sombra base pixelada
  if (pose !== 'dead') {
    cv.ellipse(15, 29, 9, 2, SHADOW_GROUND);
  } else {
    cv.ellipse(16, 28, 11, 2, SHADOW_GROUND);
  }

  // Pose muerto: arma/yelmo/restos en el suelo
  if (pose === 'dead') {
    cv.rect(7, 24, 18, 4, pal.d);
    cv.rect(9, 23, 14, 3, pal.a);
    cv.rect(11, 22, 6, 2, pal.c);
    // Calavera/yelmo caído
    cv.rect(8, 20, 6, 5, pal.b);
    cv.rect(9, 21, 4, 2, pal.h);
    cv.px(10, 22, INK); cv.px(12, 22, INK);
    // Arma clavada
    cv.line(21, 14, 21, 27, pal.w);
    cv.line(19, 17, 23, 17, pal.g);
    cv.outline(INK);
    return cv.toSVG();
  }

  const dx = pose === 'attack' ? 2 : (pose === 'hurt' ? -2 : 0);
  const dy = pose === 'hurt' ? 1 : 0;

  if (role === 'knight') {
    // Capa ondeante detrás
    cv.rect(6 + dx, 14 + dy, 6, 11, pal.c);
    cv.rect(5 + dx, 18 + dy, 4, 8, pal.c2);
    // Piernas acorazadas
    cv.rect(11 + dx, 22 + dy, 4, 6, pal.d);
    cv.rect(16 + dx, 22 + dy, 4, 6, pal.d);
    cv.rect(11 + dx, 23 + dy, 3, 2, pal.b);
    cv.rect(16 + dx, 23 + dy, 3, 2, pal.b);
    // Torso con coraza
    cv.rect(10 + dx, 13 + dy, 11, 10, pal.a);
    cv.rect(11 + dx, 14 + dy, 9, 7, pal.b);
    cv.rect(12 + dx, 14 + dy, 4, 3, pal.h);
    // Cinturón dorado
    cv.rect(10 + dx, 20 + dy, 11, 2, pal.g2);
    cv.rect(14 + dx, 20 + dy, 3, 2, pal.g);
    // Hombreras
    cv.rect(8 + dx, 13 + dy, 4, 4, pal.b);
    cv.rect(9 + dx, 13 + dy, 2, 2, pal.h);
    cv.rect(19 + dx, 13 + dy, 4, 4, pal.b);
    // Yelmo gótico + penacho
    cv.rect(11 + dx, 5 + dy, 9, 8, pal.a);
    cv.rect(12 + dx, 6 + dy, 7, 6, pal.b);
    cv.rect(13 + dx, 6 + dy, 4, 2, pal.h);
    // Penacho vibrante
    cv.rect(13 + dx, 2 + dy, 5, 3, pal.c);
    cv.rect(11 + dx, 3 + dy, 3, 2, pal.c2);
    // Visor y ojos brillantes
    cv.rect(12 + dx, 9 + dy, 7, 2, pal.s);
    cv.px(14 + dx, 9 + dy, pal.e);
    cv.px(17 + dx, 9 + dy, pal.e);
    // Escudo con emblema dorado
    cv.rect(6 + dx, 15 + dy, 6, 8, pal.d);
    cv.rect(7 + dx, 16 + dy, 4, 6, pal.a);
    cv.rect(8 + dx, 17 + dy, 2, 4, pal.g);
    // Mandoble
    if (pose === 'attack') {
      // Espada extendida con arco energético
      cv.rect(20 + dx, 14 + dy, 9, 2, pal.w);
      cv.rect(21 + dx, 13 + dy, 7, 1, '#ffffff');
      cv.rect(20 + dx, 12 + dy, 2, 6, pal.g);
      // Estela de corte
      cv.line(25, 6, 30, 14, pal.e);
      cv.line(26, 7, 30, 18, '#ffffff');
      cv.line(24, 22, 29, 17, pal.e);
    } else {
      cv.rect(22 + dx, 6 + dy, 2, 12, pal.w);
      cv.rect(22 + dx, 6 + dy, 1, 10, '#ffffff');
      cv.rect(20 + dx, 16 + dy, 6, 2, pal.g);
      cv.rect(22 + dx, 18 + dy, 2, 3, pal.g2);
    }
  } else if (role === 'rogue') {
    // Capa bufanda ondeante
    cv.rect(5 + dx, 12 + dy, 7, 4, pal.c);
    cv.rect(4 + dx, 14 + dy, 5, 6, pal.c2);
    // Piernas ágiles
    cv.rect(11 + dx, 22 + dy, 3, 6, pal.d);
    cv.rect(17 + dx, 22 + dy, 3, 6, pal.d);
    cv.rect(11 + dx, 26 + dy, 4, 2, pal.a);
    cv.rect(17 + dx, 26 + dy, 4, 2, pal.a);
    // Chaleco táctico
    cv.rect(11 + dx, 14 + dy, 9, 9, pal.a);
    cv.rect(12 + dx, 15 + dy, 7, 6, pal.b);
    cv.line(11 + dx, 15 + dy, 19 + dx, 21 + dy, pal.g);
    // Capucha puntiaguda
    cv.rect(10 + dx, 5 + dy, 10, 9, pal.a);
    cv.rect(11 + dx, 4 + dy, 7, 3, pal.b);
    cv.rect(9 + dx, 6 + dy, 2, 4, pal.d);
    // Rostro sombreado + antifaz + ojos verdes/dorados
    cv.rect(12 + dx, 8 + dy, 7, 4, pal.d);
    cv.px(14 + dx, 9 + dy, pal.e);
    cv.px(17 + dx, 9 + dy, pal.e);
    cv.rect(11 + dx, 12 + dy, 9, 2, pal.c2);
    // Dagas gemelas
    if (pose === 'attack') {
      cv.line(19 + dx, 15 + dy, 29, 10, pal.w, 2);
      cv.line(20 + dx, 19 + dy, 28, 22, pal.e, 1);
      cv.line(25, 6, 30, 16, pal.c2);
    } else {
      cv.line(7 + dx, 18 + dy, 4 + dx, 23 + dy, pal.w);
      cv.px(6 + dx, 19 + dy, pal.g);
      cv.line(21 + dx, 17 + dy, 26 + dx, 13 + dy, pal.w);
      cv.px(22 + dx, 17 + dy, pal.g);
      cv.px(25 + dx, 14 + dy, pal.e);
    }
  } else if (role === 'monk') {
    // Aura mística flotante
    cv.px(7 + dx, 10 + dy, pal.e);
    cv.px(24 + dx, 9 + dy, pal.e);
    cv.px(6 + dx, 19 + dy, pal.g);
    // Piernas túnica
    cv.rect(11 + dx, 22 + dy, 4, 6, pal.d);
    cv.rect(16 + dx, 22 + dy, 4, 6, pal.d);
    cv.rect(10 + dx, 26 + dy, 5, 2, pal.b);
    cv.rect(16 + dx, 26 + dy, 5, 2, pal.b);
    // Túnica marcial + faja
    cv.rect(10 + dx, 13 + dy, 11, 10, pal.a);
    cv.rect(11 + dx, 14 + dy, 9, 7, pal.b);
    cv.rect(10 + dx, 19 + dy, 11, 2, pal.c);
    cv.rect(14 + dx, 20 + dy, 3, 4, pal.c2);
    // Rosario de cuentas doradas
    cv.px(12 + dx, 14 + dy, pal.g); cv.px(14 + dx, 15 + dy, pal.g);
    cv.px(16 + dx, 15 + dy, pal.g); cv.px(18 + dx, 14 + dy, pal.g);
    // Cabeza con diadema rúnica
    cv.rect(12 + dx, 6 + dy, 7, 7, pal.s);
    cv.rect(11 + dx, 7 + dy, 9, 2, pal.c);
    cv.px(15 + dx, 7 + dy, pal.g);
    cv.px(13 + dx, 10 + dy, pal.e);
    cv.px(17 + dx, 10 + dy, pal.e);
    // Puños con energía ki
    if (pose === 'attack') {
      cv.rect(19 + dx, 14 + dy, 6, 4, pal.s);
      cv.ellipse(26, 16, 4, 4, pal.w);
      cv.ellipse(26, 16, 2, 2, '#ffffff');
    } else {
      cv.rect(7 + dx, 16 + dy, 4, 4, pal.w);
      cv.rect(20 + dx, 15 + dy, 4, 4, pal.w);
      cv.px(8 + dx, 17 + dy, '#ffffff');
      cv.px(21 + dx, 16 + dy, '#ffffff');
    }
  } else {
    // Nigromante
    // Túnica espectral flotante (sin pies tocando el suelo)
    cv.rect(9 + dx, 14 + dy, 12, 13, pal.d);
    cv.rect(10 + dx, 14 + dy, 10, 11, pal.a);
    cv.rect(12 + dx, 15 + dy, 6, 9, pal.b);
    // Jirones inferiores
    cv.px(9 + dx, 27 + dy, pal.a); cv.px(13 + dx, 27 + dy, pal.c2); cv.px(18 + dx, 27 + dy, pal.a);
    // Hombreras de hueso
    cv.rect(8 + dx, 13 + dy, 4, 3, pal.s);
    cv.rect(19 + dx, 13 + dy, 4, 3, pal.s);
    // Capucha gótica profunda
    cv.rect(10 + dx, 4 + dy, 10, 10, pal.a);
    cv.rect(12 + dx, 3 + dy, 6, 2, pal.b);
    cv.rect(12 + dx, 7 + dy, 6, 6, INK);
    // Ojos de fuego espectral
    cv.px(13 + dx, 9 + dy, pal.e);
    cv.px(16 + dx, 9 + dy, pal.e);
    // Báculo nigromántico + llama
    cv.rect(23 + dx, 8 + dy, 2, 18, pal.d);
    cv.rect(23 + dx, 9 + dy, 1, 16, pal.h);
    cv.rect(22 + dx, 5 + dy, 4, 4, pal.s);
    cv.px(23 + dx, 6 + dy, INK); cv.px(25 + dx, 6 + dy, INK);
    if (pose === 'attack') {
      cv.ellipse(27, 8, 4, 4, pal.w);
      cv.ellipse(27, 8, 2, 2, '#ffffff');
      cv.line(24, 12, 30, 16, pal.c2);
    } else {
      cv.rect(22 + dx, 2 + dy, 4, 3, pal.w);
      cv.px(23 + dx, 1 + dy, '#ffffff');
    }
    // Grimorio flotante a la izquierda
    cv.rect(4 + dx, 15 + dy, 4, 5, pal.c);
    cv.rect(5 + dx, 16 + dy, 2, 3, pal.g);
  }

  // Efecto de daño (chispas carmesí en pose hurt)
  if (pose === 'hurt') {
    cv.px(6, 8, '#ff4d6d'); cv.px(24, 10, '#ff4d6d');
    cv.px(5, 16, '#ffd166'); cv.px(26, 18, '#ff4d6d');
  }

  cv.outline(INK);
  return cv.toSVG();
}

/* ===== CONSTRUCTORES DE ENEMIGOS (32x32) Y JEFES DE ACTO (40x40) ===== */
function drawEnemy(kind) {
  const isBoss = ['dante_spades', 'valkyrie_diamonds', 'archmage_clubs', 'necro_void', 'black', 'mandinga', 'dragon', 'void_titan'].includes(kind);
  const size = isBoss ? 40 : 32;
  const cv = new PixelCanvas(size, size);
  const cx = Math.floor(size / 2);

  cv.ellipse(cx, size - 3, Math.floor(size * 0.32), 2, SHADOW_GROUND);

  switch (kind) {
    case 'dante_spades': {
      // JEFE ACTO I: Dante de Picas (40x40)
      cv.rect(9, 15, 22, 18, '#3b0a1a'); // capa carmesí oscura
      cv.rect(13, 14, 14, 16, '#2b3248'); // armadura
      cv.rect(15, 16, 10, 10, '#475569');
      cv.rect(17, 17, 6, 4, '#66fcf1'); // símbolo pica pecho
      cv.rect(15, 6, 10, 8, '#1e293b'); // yelmo
      // Corona de espinas metálicas
      cv.px(14, 4, '#ffd166'); cv.px(17, 3, '#ffd166'); cv.px(20, 2, '#ffd166'); cv.px(23, 3, '#ffd166'); cv.px(25, 4, '#ffd166');
      cv.rect(15, 5, 10, 2, '#f4a261');
      // Ojos neón cian
      cv.rect(17, 9, 2, 2, '#66fcf1'); cv.rect(21, 9, 2, 2, '#66fcf1');
      // Lanza de Picas gigante
      cv.rect(30, 5, 2, 29, '#cbd5e1');
      cv.ellipse(31, 6, 4, 4, '#66fcf1');
      cv.rect(29, 3, 4, 3, '#ffffff');
      cv.rect(13, 29, 5, 7, '#1e293b'); cv.rect(22, 29, 5, 7, '#1e293b');
      break;
    }
    case 'valkyrie_diamonds': {
      // JEFA ACTO II: Valquiria de Diamantes (40x40)
      // Alas cristal/oro
      cv.rect(3, 9, 10, 12, '#38bdf8'); cv.rect(5, 11, 8, 8, '#bae6fd');
      cv.rect(27, 9, 10, 12, '#38bdf8'); cv.rect(27, 11, 8, 8, '#bae6fd');
      // Cuerpo acorazado oro
      cv.rect(14, 15, 12, 14, '#d49a2a');
      cv.rect(16, 16, 8, 10, '#ffd166');
      cv.ellipse(20, 20, 3, 4, '#66fcf1'); // núcleo diamante
      // Cabeza + aureola
      cv.rect(16, 7, 8, 8, '#f1c27d');
      cv.rect(15, 6, 10, 3, '#ffd166');
      cv.rect(15, 3, 10, 1, '#fff3b0'); // halo
      cv.px(18, 10, '#38bdf8'); cv.px(22, 10, '#38bdf8');
      // Lanza radiante
      cv.rect(32, 4, 2, 30, '#ffd166');
      cv.ellipse(33, 6, 3, 5, '#66fcf1');
      cv.rect(15, 29, 4, 7, '#b5651d'); cv.rect(21, 29, 4, 7, '#b5651d');
      break;
    }
    case 'archmage_clubs': {
      // JEFE ACTO III: Archimago del Trébol (40x40)
      cv.rect(12, 16, 16, 19, '#1b4332');
      cv.rect(14, 17, 12, 16, '#2d6a4f');
      cv.rect(18, 17, 4, 15, '#ffd166');
      // Sombrero de brujo gigante
      cv.rect(10, 11, 20, 3, '#081c15');
      cv.rect(14, 6, 12, 5, '#1b4332');
      cv.rect(17, 2, 6, 4, '#2d6a4f');
      cv.rect(13, 10, 14, 2, '#4ade80');
      // Ojos brillantes + barba rúnica
      cv.rect(15, 13, 10, 4, '#0b0710');
      cv.px(17, 14, '#4ade80'); cv.px(22, 14, '#4ade80');
      cv.rect(16, 17, 8, 5, '#cbd5e1');
      // Orbes venenosos flotando
      cv.ellipse(7, 15, 3, 3, '#4ade80'); cv.px(6, 14, '#ffffff');
      cv.ellipse(33, 13, 3, 3, '#4ade80'); cv.px(32, 12, '#ffffff');
      cv.rect(32, 16, 2, 18, '#6b3410');
      break;
    }
    case 'necro_void': {
      // JEFE ACTO IV: Malfas del Vacío (40x40)
      cv.ellipse(20, 18, 13, 11, '#240046'); // aura abisal
      cv.rect(12, 15, 16, 19, '#10002b');
      cv.rect(14, 16, 12, 15, '#3c096c');
      cv.rect(17, 18, 6, 6, '#e879f9'); // grieta pecho
      // Cuernos cósmicos
      cv.line(13, 8, 7, 2, '#9d4edd', 2);
      cv.line(26, 8, 32, 2, '#9d4edd', 2);
      cv.rect(15, 7, 10, 9, '#10002b');
      cv.rect(17, 10, 2, 2, '#ff4d6d'); cv.rect(21, 10, 2, 2, '#ff4d6d');
      cv.px(8, 18, '#e879f9'); cv.px(32, 20, '#66fcf1');
      break;
    }
    case 'black': {
      // JEFE ACTO V: Sombra del 21 (BLACK) (40x40)
      cv.rect(10, 13, 20, 22, '#0f0a16');
      cv.rect(13, 15, 14, 17, '#1f162e');
      // Corona dorada rota
      cv.rect(14, 5, 12, 3, '#ffd166');
      cv.px(14, 3, '#ffd166'); cv.px(19, 2, '#ff4d6d'); cv.px(25, 3, '#ffd166');
      // Rostro sombrío + sonrisa neón + ojos carmesí
      cv.rect(14, 8, 12, 8, '#07040a');
      cv.rect(16, 10, 2, 2, '#ff4d6d'); cv.rect(22, 10, 2, 2, '#ff4d6d');
      cv.rect(16, 14, 8, 1, '#ffd166');
      // Cartas flotantes a ambos lados
      cv.rect(4, 14, 5, 7, '#f8fafc'); cv.px(6, 17, '#e63946');
      cv.rect(31, 14, 5, 7, '#f8fafc'); cv.px(33, 17, '#0b0710');
      break;
    }
    case 'mandinga': {
      // JEFE FINAL ACTO VI: El Mandinga, Señor del 21 (40x40)
      // Grandes alas demoníacas carmesí
      cv.rect(2, 10, 11, 16, '#800f2f'); cv.rect(4, 12, 8, 12, '#c9184a');
      cv.rect(27, 10, 11, 16, '#800f2f'); cv.rect(28, 12, 8, 12, '#c9184a');
      // Torso real infernal
      cv.rect(13, 14, 14, 18, '#590d22');
      cv.rect(15, 16, 10, 13, '#a4133c');
      cv.rect(17, 18, 6, 5, '#ffd166'); // sello 21 dorado
      // Cabeza + cuernos gigantes dorados/negros
      cv.line(14, 7, 7, 1, '#ffd166', 2);
      cv.line(25, 7, 32, 1, '#ffd166', 2);
      cv.rect(15, 6, 10, 9, '#800f2f');
      cv.rect(17, 9, 2, 2, '#ffbe0b'); cv.rect(21, 9, 2, 2, '#ffbe0b');
      cv.rect(16, 13, 8, 1, '#fff3b0');
      // Fuego en pies
      cv.rect(13, 32, 5, 4, '#ff9f1c'); cv.rect(22, 32, 5, 4, '#ff9f1c');
      break;
    }
    case 'dragon': {
      // Dragón de Ébano (40x40)
      cv.rect(3, 10, 12, 14, '#2b2d42'); cv.rect(5, 12, 8, 10, '#e63946');
      cv.rect(25, 10, 12, 14, '#2b2d42'); cv.rect(27, 12, 8, 10, '#e63946');
      cv.rect(14, 14, 12, 18, '#1b1d2b');
      cv.rect(16, 16, 8, 14, '#ff9f1c'); // escamas pecho
      cv.rect(15, 5, 10, 10, '#2b2d42');
      cv.line(15, 5, 11, 1, '#ffd166', 2); cv.line(24, 5, 28, 1, '#ffd166', 2);
      cv.rect(17, 8, 2, 2, '#ff4d6d'); cv.rect(21, 8, 2, 2, '#ff4d6d');
      cv.rect(17, 12, 6, 2, '#ffbe0b');
      break;
    }
    case 'void_titan': {
      // Titán del Vacío (40x40)
      cv.rect(9, 11, 22, 18, '#1e1b4b');
      cv.rect(12, 13, 16, 14, '#312e81');
      cv.ellipse(20, 20, 5, 5, '#38bdf8');
      cv.ellipse(20, 20, 2, 2, '#ffffff');
      cv.rect(16, 5, 8, 6, '#312e81');
      cv.rect(18, 7, 4, 2, '#e879f9');
      cv.rect(12, 29, 6, 7, '#1e1b4b'); cv.rect(22, 29, 6, 7, '#1e1b4b');
      break;
    }
    case 'goblin': {
      // Duende Pilluelo (32x32)
      cv.rect(11, 15, 10, 9, '#6b3410');
      cv.rect(12, 16, 8, 7, '#9c5221');
      cv.rect(10, 8, 12, 8, '#38b000'); // cabeza verde
      cv.rect(6, 10, 4, 3, '#38b000'); cv.rect(22, 10, 4, 3, '#38b000'); // orejas
      cv.px(13, 11, '#ffd166'); cv.px(18, 11, '#ffd166'); // ojos amarillos
      cv.rect(14, 14, 4, 1, '#ffffff');
      cv.line(22, 17, 27, 12, '#cbd5e1', 2); // daga
      cv.rect(12, 24, 3, 4, '#2d6a4f'); cv.rect(17, 24, 3, 4, '#2d6a4f');
      break;
    }
    case 'plague_rat': {
      // Alimaña / Rata de Cripta
      cv.ellipse(16, 20, 9, 6, '#5c5470');
      cv.ellipse(16, 19, 7, 4, '#7d7494');
      cv.rect(8, 16, 6, 5, '#5c5470');
      cv.px(10, 17, '#ff4d6d'); // ojo rojo
      cv.rect(11, 13, 3, 3, '#fda4af'); // oreja
      cv.line(24, 21, 29, 17, '#fda4af'); // cola
      break;
    }
    case 'skeleton': {
      // Esqueleto Maldito
      cv.rect(11, 6, 10, 8, '#e2e8f0');
      cv.rect(13, 9, 2, 2, '#0b0710'); cv.rect(17, 9, 2, 2, '#0b0710');
      cv.px(13, 9, '#66fcf1'); cv.px(17, 9, '#66fcf1');
      cv.rect(13, 14, 6, 9, '#cbd5e1');
      cv.rect(12, 16, 8, 1, '#0b0710'); cv.rect(12, 19, 8, 1, '#0b0710');
      cv.rect(22, 8, 2, 14, '#94a3b8'); // espada oxidada
      cv.rect(7, 15, 4, 7, '#6b3410'); // escudo roto
      cv.rect(13, 23, 2, 6, '#e2e8f0'); cv.rect(17, 23, 2, 6, '#e2e8f0');
      break;
    }
    case 'sand_beetle': {
      // Escarabajo de Arena
      cv.ellipse(16, 19, 10, 7, '#b5651d');
      cv.ellipse(16, 18, 8, 5, '#ffd166');
      cv.rect(15, 12, 2, 12, '#6b3410');
      cv.line(12, 13, 9, 8, '#ffd166', 2); cv.line(19, 13, 22, 8, '#ffd166', 2);
      cv.px(13, 15, '#ff4d6d'); cv.px(18, 15, '#ff4d6d');
      break;
    }
    case 'orc': {
      // Orco Berserker
      cv.rect(9, 13, 14, 12, '#386641');
      cv.rect(10, 15, 12, 7, '#6a994e');
      cv.rect(10, 18, 12, 3, '#6b3410');
      cv.rect(11, 6, 10, 8, '#6a994e');
      cv.px(13, 9, '#ff4d6d'); cv.px(18, 9, '#ff4d6d');
      cv.px(13, 12, '#ffffff'); cv.px(18, 12, '#ffffff'); // colmillos
      cv.rect(24, 6, 2, 18, '#6b3410'); cv.rect(22, 6, 6, 6, '#cbd5e1'); // hacha
      cv.rect(11, 25, 4, 4, '#386641'); cv.rect(17, 25, 4, 4, '#386641');
      break;
    }
    case 'gargoyle': {
      // Gárgola Pétrea
      cv.rect(4, 10, 7, 10, '#475569'); cv.rect(21, 10, 7, 10, '#475569');
      cv.rect(11, 12, 10, 13, '#64748b');
      cv.rect(12, 7, 8, 6, '#94a3b8');
      cv.px(12, 5, '#94a3b8'); cv.px(19, 5, '#94a3b8');
      cv.px(14, 9, '#ffd166'); cv.px(17, 9, '#ffd166');
      cv.rect(11, 25, 4, 4, '#475569'); cv.rect(17, 25, 4, 4, '#475569');
      break;
    }
    case 'viper': {
      // Víbora Alquímica
      cv.ellipse(16, 22, 9, 5, '#1b4332');
      cv.ellipse(16, 21, 7, 3, '#40916c');
      cv.rect(13, 9, 6, 12, '#2d6a4f');
      cv.rect(11, 7, 10, 5, '#4ade80');
      cv.px(13, 9, '#ff4d6d'); cv.px(18, 9, '#ff4d6d');
      cv.line(16, 12, 16, 15, '#ff4d6d');
      break;
    }
    case 'frost_assassin': {
      // Asesino Gélido
      cv.rect(11, 13, 10, 11, '#1e3a5f');
      cv.rect(12, 14, 8, 8, '#38bdf8');
      cv.rect(11, 6, 10, 7, '#0f172a');
      cv.px(14, 9, '#66fcf1'); cv.px(17, 9, '#66fcf1');
      cv.line(6, 15, 10, 21, '#bae6fd', 2); cv.line(21, 15, 26, 21, '#bae6fd', 2);
      cv.rect(12, 24, 3, 5, '#0f172a'); cv.rect(17, 24, 3, 5, '#0f172a');
      break;
    }
    case 'shadowbeast': {
      // Bestia de las Sombras
      cv.ellipse(16, 17, 10, 9, '#191126');
      cv.ellipse(16, 16, 8, 7, '#3c1e5c');
      cv.px(12, 14, '#ff4d6d'); cv.px(19, 14, '#ff4d6d');
      cv.rect(13, 18, 6, 2, '#e879f9');
      cv.line(8, 22, 6, 27, '#c084fc', 2); cv.line(23, 22, 25, 27, '#c084fc', 2);
      break;
    }
    case 'centurion': {
      // Centurión Espectral
      cv.rect(11, 13, 10, 11, '#264653');
      cv.rect(12, 14, 8, 8, '#2a9d8f');
      cv.rect(12, 7, 8, 6, '#66fcf1');
      cv.rect(13, 3, 6, 4, '#e63946'); // penacho
      cv.px(14, 9, '#0b0710'); cv.px(17, 9, '#0b0710');
      cv.rect(23, 5, 2, 22, '#ffd166');
      cv.rect(12, 24, 3, 5, '#264653'); cv.rect(17, 24, 3, 5, '#264653');
      break;
    }
    case 'obsidian': {
      // Guardián de Obsidiana
      cv.rect(8, 10, 16, 16, '#1f162e');
      cv.rect(10, 12, 12, 12, '#33284a');
      cv.line(10, 14, 21, 21, '#ff4d6d'); // grieta lava
      cv.line(20, 13, 12, 22, '#ff9f1c');
      cv.rect(13, 13, 2, 2, '#ffd166'); cv.rect(17, 13, 2, 2, '#ffd166');
      cv.rect(10, 26, 4, 3, '#1f162e'); cv.rect(18, 26, 4, 3, '#1f162e');
      break;
    }
    case 'chronos_specter': {
      // Espectro del Tiempo
      cv.rect(10, 8, 12, 16, '#1e293b');
      cv.rect(12, 10, 8, 12, '#ffd166');
      cv.rect(14, 14, 4, 4, '#66fcf1');
      cv.px(13, 11, '#0b0710'); cv.px(18, 11, '#0b0710');
      break;
    }
    case 'chaos_chimera': {
      // Quimera del Caos
      cv.rect(9, 13, 14, 11, '#7f1d1d');
      cv.rect(8, 7, 7, 7, '#ff4d6d'); // cabeza fuego
      cv.rect(17, 7, 7, 7, '#38bdf8'); // cabeza hielo
      cv.px(10, 9, '#ffd166'); cv.px(20, 9, '#ffffff');
      cv.rect(11, 24, 4, 5, '#590d22'); cv.rect(17, 24, 4, 5, '#1e3a5f');
      break;
    }
    default: {
      // Heraldo Astral
      cv.ellipse(16, 16, 10, 10, '#1e1b4b');
      cv.ellipse(16, 16, 6, 6, '#38bdf8');
      cv.ellipse(16, 16, 3, 3, '#ffd166');
      cv.line(4, 16, 28, 16, '#e879f9');
      break;
    }
  }

  cv.outline(INK);
  return cv.toSVG();
}

/* ===== FONDOS PIXEL ART 16-BIT (160x100) ===== */
function drawBackground(theme) {
  const cv = new PixelCanvas(160, 100);
  const palettes = {
    arena:          { sky1: '#0a0714', sky2: '#1a1230', wall: '#161124', wall2: '#231b38', floor: '#110d1c', accent: '#66fcf1', torch: '#ff9f1c' },
    tower:          { sky1: '#080512', sky2: '#1f1035', wall: '#140c24', wall2: '#24183b', floor: '#0e0918', accent: '#ffd166', torch: '#ff4d6d' },
    campfire:       { sky1: '#070a16', sky2: '#141b33', wall: '#111622', wall2: '#1e2638', floor: '#1b1312', accent: '#ff9f1c', torch: '#ffd166' },
    shop:           { sky1: '#140c08', sky2: '#2b1810', wall: '#1f120c', wall2: '#331e14', floor: '#170e0a', accent: '#ffd166', torch: '#ff9f1c' },
    zone_1_dungeon: { sky1: '#070d14', sky2: '#10202e', wall: '#111c26', wall2: '#1d2f3f', floor: '#0b1218', accent: '#66fcf1', torch: '#4cc9f0' },
    zone_2_catacombs:{ sky1: '#140d07', sky2: '#2e1d0f', wall: '#24170c', wall2: '#3b2514', floor: '#1a1109', accent: '#ffd166', torch: '#f4a261' },
    zone_3_barracks:{ sky1: '#06120e', sky2: '#0f2b21', wall: '#0d211a', wall2: '#18382c', floor: '#091712', accent: '#4ade80', torch: '#2ec4b6' },
    zone_4_palace:  { sky1: '#0e061a', sky2: '#240f40', wall: '#1b0c30', wall2: '#2f1652', floor: '#120821', accent: '#c084fc', torch: '#e879f9' },
    zone_5_peak:    { sky1: '#16060a', sky2: '#330c15', wall: '#240910', wall2: '#3d121d', floor: '#18070b', accent: '#ff4d6d', torch: '#ff9f1c' },
    zone_6_throne:  { sky1: '#1a0a06', sky2: '#3d180a', wall: '#291108', wall2: '#471e0e', floor: '#1c0c06', accent: '#ffbe0b', torch: '#ff4d6d' },
    endless_astral: { sky1: '#06091a', sky2: '#161b47', wall: '#0e1333', wall2: '#1e275e', floor: '#090c21', accent: '#38bdf8', torch: '#e879f9' },
    endless_void:   { sky1: '#090412', sky2: '#220b38', wall: '#140824', wall2: '#2b124a', floor: '#0c0517', accent: '#e879f9', torch: '#66fcf1' }
  };
  const p = palettes[theme] || palettes.arena;

  // Cielo con dithering pixel art
  cv.rect(0, 0, 160, 42, p.sky1);
  cv.ditherRect(0, 32, 160, 16, p.sky1, p.sky2, 'checker');
  cv.rect(0, 46, 160, 24, p.sky2);

  // Estrellas / cenizas
  for (let i = 0; i < 24; i++) {
    const sx = (i * 29 + 11) % 156;
    const sy = (i * 13 + 5) % 38;
    cv.px(sx, sy, i % 3 === 0 ? p.accent : '#cbd5e1');
  }

  // Luna o Vitral Gótico central
  cv.ellipse(80, 24, 14, 14, p.accent);
  cv.ellipse(80, 24, 11, 11, p.sky2);
  cv.ellipse(80, 24, 8, 8, p.torch);
  cv.ellipse(83, 22, 6, 6, p.sky1);

  // Columnas góticas laterales con ladrillos pixelados
  for (const colX of [6, 138]) {
    cv.rect(colX, 14, 16, 60, p.wall);
    cv.rect(colX + 2, 14, 4, 60, p.wall2);
    for (let y = 18; y < 72; y += 8) {
      cv.rect(colX, y, 16, 1, INK);
    }
    // Antorchas vibrantes en columnas
    const tx = colX === 6 ? 24 : 132;
    cv.rect(tx, 34, 4, 8, '#475569');
    cv.ellipse(tx + 2, 31, 3, 4, p.torch);
    cv.rect(tx + 1, 29, 2, 3, '#fff3b0');
  }

  // Arcada de fondo
  cv.rect(28, 48, 104, 24, p.wall);
  for (let ax = 36; ax < 120; ax += 26) {
    cv.rect(ax, 52, 16, 20, p.sky1);
    cv.rect(ax + 2, 50, 12, 2, p.sky1);
    cv.rect(ax + 7, 52, 2, 20, p.wall2);
  }

  // Suelo de losas pixeladas con perspectiva
  cv.rect(0, 72, 160, 28, p.floor);
  cv.rect(0, 72, 160, 2, p.accent);
  for (let y = 76; y < 100; y += 6) {
    cv.rect(0, y, 160, 1, p.wall);
    for (let x = ((y % 12 === 0) ? 0 : 12); x < 160; x += 24) {
      cv.rect(x, y, 1, 6, p.wall);
    }
  }

  // Detalle especial para fogata o tienda
  if (theme === 'campfire') {
    cv.rect(72, 82, 16, 4, '#6b3410');
    cv.ellipse(80, 76, 7, 7, '#ff4d6d');
    cv.ellipse(80, 77, 5, 5, '#ff9f1c');
    cv.ellipse(80, 78, 3, 3, '#fff3b0');
  } else if (theme === 'shop') {
    for (let sx = 0; sx < 160; sx += 16) {
      cv.rect(sx, 0, 8, 12, '#9b111e');
      cv.rect(sx + 8, 0, 8, 12, '#ffd166');
    }
  }

  return cv.toSVG();
}

/* ===== CARTAS, PALOS E ICONOS UI PIXEL ART 16x16 / 24x32 ===== */
function drawSuit(suit) {
  const cv = new PixelCanvas(16, 16);
  const patterns = {
    spades: {
      col: '#66fcf1', hi: '#ffffff',
      rows: [
        '.......xx.......',
        '......xxxx......',
        '.....xxhhxx.....',
        '....xxhhhhxx....',
        '...xxxxxxxxxx...',
        '..xxxxxxxxxxxx..',
        '..xxxxxxxxxxxx..',
        '..xxxxxxxxxxxx..',
        '...xxxx..xxxx...',
        '......xxxx......',
        '......xxxx......',
        '.....xxxxxx.....',
        '....xxxxxxxx....'
      ]
    },
    hearts: {
      col: '#ff4d6d', hi: '#ffb3c1',
      rows: [
        '................',
        '...xxxx..xxxx...',
        '..xxhhxxxxhhxx..',
        '.xxhhxxxxxxxxxx.',
        '.xxxxxxxxxxxxxx.',
        '.xxxxxxxxxxxxxx.',
        '..xxxxxxxxxxxx..',
        '...xxxxxxxxxx...',
        '....xxxxxxxx....',
        '.....xxxxxx.....',
        '......xxxx......',
        '.......xx.......'
      ]
    },
    diamonds: {
      col: '#38bdf8', hi: '#e0f2fe',
      rows: [
        '.......xx.......',
        '......xxxx......',
        '.....xxhhxx.....',
        '....xxhhhhxx....',
        '...xxhhhhhxx....',
        '..xxxxxxxxxxxx..',
        '...xxxxxxxxxx...',
        '....xxxxxxxx....',
        '.....xxxxxx.....',
        '......xxxx......',
        '.......xx.......'
      ]
    },
    clubs: {
      col: '#4ade80', hi: '#dcfce7',
      rows: [
        '.....xxxxxx.....',
        '....xxhhhhxx....',
        '....xxxxxxxx....',
        '.....xxxxxx.....',
        '..xxxx.xx.xxxx..',
        '.xxhhxxxxxxhhxx.',
        '.xxxxxxxxxxxxxx.',
        '..xxxx.xx.xxxx..',
        '.......xx.......',
        '......xxxx......',
        '.....xxxxxx.....',
        '....xxxxxxxx....'
      ]
    }
  };
  const cfg = patterns[suit];
  cv.stamp(cfg.rows, { x: cfg.col, h: cfg.hi }, 0, 1);
  cv.outline(INK);
  return cv.toSVG();
}

function drawCardBack() {
  const cv = new PixelCanvas(24, 34);
  cv.rect(1, 1, 22, 32, '#1a102b');
  cv.rect(2, 2, 20, 30, '#2c194a');
  cv.rect(3, 3, 18, 28, '#140a24');
  // Marco dorado pixelado
  cv.rect(2, 2, 20, 1, '#ffd166'); cv.rect(2, 31, 20, 1, '#ffd166');
  cv.rect(2, 2, 1, 30, '#ffd166'); cv.rect(21, 2, 1, 30, '#ffd166');
  // Esquinas
  cv.rect(4, 4, 2, 2, '#ff4d6d'); cv.rect(18, 4, 2, 2, '#ff4d6d');
  cv.rect(4, 28, 2, 2, '#ff4d6d'); cv.rect(18, 28, 2, 2, '#ff4d6d');
  // Rombo arcano central
  cv.ellipse(12, 17, 5, 7, '#66fcf1');
  cv.ellipse(12, 17, 3, 5, '#1a102b');
  cv.rect(11, 15, 2, 4, '#ffd166');
  cv.outline(INK);
  return cv.toSVG();
}

function drawUIIcon(name) {
  const cv = new PixelCanvas(16, 16);
  const icons = {
    icon_gold: [
      { rows: ['.....xxxxxx.....','...xxhhhhhhxx...','..xxhhyyyyhhxx..','..xhyyxxxxhhxx..','..xhyx....xhxx..','..xhyx....xhxx..','..xhyyxxxxhhxx..','..xxhhyyyyhhxx..','...xxhhhhhhxx...','.....xxxxxx.....'], pal: { x: '#d49a2a', h: '#ffd166', y: '#fff3b0' }, ox: 0, oy: 3 }
    ],
    icon_crypt: [
      { rows: ['....xxxxxxxx....','...xxxxxxxxxx...','..xxhhxxxxhhxx..','..xx..xxxx..xx..','..xxxxxxxxxxxx..','...xxxx..xxxx...','....xxxxxxxx....','.....x.xx.x.....'], pal: { x: '#c084fc', h: '#f3e8ff' }, ox: 0, oy: 4 }
    ],
    icon_hp: [
      { rows: ['..xxxx....xxxx..','.xxhhxx..xxhhxx.','.xhhhhxxxxhhxxx.','.xxxxxxxxxxxxxx.','..xxxxxxxxxxxx..','...xxxxxxxxxx...','....xxxxxxxx....','.....xxxxxx.....','......xxxx......','.......xx.......'], pal: { x: '#e63946', h: '#ff8fa3' }, ox: 0, oy: 3 }
    ],
    icon_shield: [
      { rows: ['..xxxxxxxxxxxx..','..xhhhhhhhhhhx..','..xhxxxxxxxxhx..','..xhxxggggxxhx..','..xhxxggggxxhx..','...xhxxxxxxhx...','....xhxxxxhx....','.....xhxxhx.....','......xxxx......','.......xx.......'], pal: { x: '#0284c7', h: '#7dd3fc', g: '#ffd166' }, ox: 0, oy: 3 }
    ],
    icon_card_draw: [
      { rows: ['....xxxxxxxx....','....xhhhhhhx....','....xhxxxxhx....','....xhxrrxhx....','....xhxxxxhx....','....xhhhhhhx....','....xxxxxxxx....','.......gg.......','......gggg......','.......gg.......'], pal: { x: '#94a3b8', h: '#f8fafc', r: '#e63946', g: '#66fcf1' }, ox: 0, oy: 3 }
    ],
    icon_stand: [
      { rows: ['....xx.xx.xx....','...xxxxxxxxxx...','...xhhhhhhhhx...','...xxxxxxxxxx...','...xxxxxxxxxx...','....xxxxxxxx....','.....xxxxxx.....','.....xxxxxx.....'], pal: { x: '#f4a261', h: '#ffd166' }, ox: 0, oy: 4 }
    ],
    icon_potion: [
      { rows: ['......xxxx......','......xbbx......','.......xx.......','.....xxxxxx.....','....xxrrrrxx....','...xxhrrrrrxx...','...xxhrrrrrxx...','...xxrrrrrrxx...','....xxxxxxxx....'], pal: { x: '#cbd5e1', b: '#ffd166', r: '#e63946', h: '#ff8fa3' }, ox: 0, oy: 3 }
    ],
    icon_reroll: [
      { rows: ['...xxxxxxxxxx...','..xxhhhhhhhhxx..','..xhxxhhhhxxhx..','..xhxhhhhhhxhx..','..xhxxhhhhxxhx..','..xxhhhhhhhhxx..','...xxxxxxxxxx...'], pal: { x: '#d49a2a', h: '#fff3b0' }, ox: 0, oy: 4 }
    ]
  };
  for (const part of (icons[name] || icons.icon_gold)) {
    cv.stamp(part.rows, part.pal, part.ox, part.oy);
  }
  cv.outline(INK);
  return cv.toSVG();
}

function drawTowerAndMisc(name) {
  const cv = new PixelCanvas(32, 32);
  if (name === 'tower') {
    cv.ellipse(16, 10, 9, 9, '#ff4d6d');
    cv.rect(10, 8, 12, 21, '#1e293b');
    cv.rect(12, 8, 4, 21, '#334155');
    cv.rect(9, 6, 3, 3, '#475569'); cv.rect(14, 5, 4, 4, '#475569'); cv.rect(20, 6, 3, 3, '#475569');
    cv.rect(14, 12, 4, 4, '#ffd166');
    cv.rect(14, 21, 4, 8, '#0b0710');
  } else if (name === 'wheel_kneeling') {
    cv.ellipse(16, 28, 9, 2, SHADOW_GROUND);
    cv.rect(12, 14, 8, 12, '#475569');
    cv.rect(13, 8, 6, 6, '#94a3b8');
    cv.px(15, 10, '#66fcf1'); cv.px(17, 10, '#66fcf1');
    cv.rect(10, 22, 12, 4, '#c1121f');
    cv.outline(INK);
    return cv.toSVG().replace('viewBox="0 0 32 32"', 'viewBox="0 0 160 160"').replace('shape-rendering="crispEdges">', 'shape-rendering="crispEdges"><g transform="scale(5)">').replace('</svg>', '</g></svg>');
  } else if (name === 'wheel_tomb') {
    cv.ellipse(16, 28, 10, 2, SHADOW_GROUND);
    cv.rect(9, 10, 14, 17, '#475569');
    cv.rect(11, 8, 10, 3, '#64748b');
    cv.rect(15, 11, 2, 6, '#ffd166'); cv.rect(13, 13, 6, 2, '#ffd166');
    cv.outline(INK);
    const rip = '<text x="80" y="114" text-anchor="middle" font-family="monospace" font-weight="900" font-size="18" fill="#ffd166" stroke="#0b0710" stroke-width="2">R.I.P.</text>';
    return cv.toSVG().replace('viewBox="0 0 32 32"', 'viewBox="0 0 160 160"').replace('shape-rendering="crispEdges">', 'shape-rendering="crispEdges"><g transform="scale(5)">').replace('</svg>', `</g>${rip}</svg>`);
  } else {
    // app_icon / icon — Opción 1: "El Naipe 21 en Llamas" (Balatro + Gótico 16-bit)
    cv.rect(0, 0, 32, 32, '#0e081a');
    cv.ditherRect(0, 18, 32, 14, '#0e081a', '#1f0d2e', 'checker');
    // Llamas carmesí-naranja-oro detrás de la carta
    cv.ellipse(16, 13, 12, 11, '#9b111e');
    cv.ellipse(16, 12, 10, 9, '#e63946');
    cv.ellipse(16, 10, 7, 7, '#ff9f1c');
    cv.rect(12, 2, 2, 4, '#ffd166'); cv.rect(18, 1, 2, 5, '#ff4d6d'); cv.rect(22, 4, 2, 4, '#ff9f1c');
    // Chispas píxel
    cv.px(4, 6, '#ffd166'); cv.px(27, 7, '#66fcf1'); cv.px(3, 22, '#ff4d6d'); cv.px(28, 24, '#ffd166');
    // Naipe de obsidiana con borde dorado
    cv.rect(7, 5, 18, 24, '#0b0710');
    cv.rect(8, 6, 16, 22, '#ffd166');
    cv.rect(9, 7, 14, 20, '#160d26');
    cv.rect(10, 8, 12, 18, '#1f1335');
    // Número "21" en fuego dorado/blanco
    // "2"
    cv.rect(10, 9, 5, 1, '#fff3b0'); cv.rect(14, 10, 1, 2, '#ffd166');
    cv.rect(10, 12, 5, 1, '#ff9f1c'); cv.rect(10, 13, 1, 2, '#ff4d6d');
    cv.rect(10, 15, 5, 1, '#ffd166');
    // "1"
    cv.rect(18, 9, 2, 7, '#fff3b0'); cv.px(17, 10, '#ffd166'); cv.rect(17, 15, 4, 1, '#ffd166');
    // Pica ♠ neón cian abajo en el naipe
    cv.px(16, 18, '#ffffff');
    cv.rect(15, 19, 3, 1, '#66fcf1');
    cv.rect(14, 20, 5, 2, '#66fcf1');
    cv.rect(13, 21, 7, 1, '#38bdf8');
    cv.rect(15, 22, 3, 1, '#66fcf1');
    cv.rect(16, 23, 1, 1, '#66fcf1');
    cv.rect(15, 24, 3, 1, '#38bdf8');
    return cv.toSVG();
  }
  cv.outline(INK);
  return cv.toSVG();
}

/* ===== GENERACIÓN COMPLETA DE LOS 80 ARCHIVOS ===== */
let count = 0;
function writeSvg(relPath, content) {
  const full = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  count++;
}

// 1. 16 poses de héroes
for (const [role, prefix] of [['knight', 'knight'], ['rogue', 'rogue'], ['monk', 'monk'], ['necro', 'necro']]) {
  for (const pose of ['idle', 'attack', 'hurt', 'dead']) {
    writeSvg(`${prefix}_${pose}.svg`, drawHero(role, `${prefix}_classic`, pose));
  }
}

// 2. 12 skins de héroes
const SKINS = [
  ['knight', 'knight_classic'], ['knight', 'knight_golden'], ['knight', 'knight_shadow'],
  ['rogue', 'rogue_classic'],   ['rogue', 'rogue_golden'],   ['rogue', 'rogue_phantom'],
  ['monk', 'monk_classic'],     ['monk', 'monk_lotus'],      ['monk', 'monk_zen'],
  ['necro', 'necro_classic'],   ['necro', 'necro_lich'],     ['necro', 'necro_void']
];
for (const [role, key] of SKINS) {
  writeSvg(`skin_${key}.svg`, drawHero(role, key, 'idle'));
}

// 3. 22 enemigos y jefes
const ENEMIES = [
  'archmage_clubs', 'astral_herald', 'black', 'centurion', 'chaos_chimera',
  'chronos_specter', 'dante_spades', 'dragon', 'frost_assassin', 'gargoyle',
  'goblin', 'mandinga', 'necro_void', 'obsidian', 'orc', 'plague_rat',
  'sand_beetle', 'shadowbeast', 'skeleton', 'valkyrie_diamonds', 'viper', 'void_titan'
];
for (const e of ENEMIES) {
  writeSvg(`enemy_${e}.svg`, drawEnemy(e));
}

// 4. 12 fondos
const BGS = [
  'arena', 'campfire', 'shop', 'tower',
  'zone_1_dungeon', 'zone_2_catacombs', 'zone_3_barracks', 'zone_4_palace',
  'zone_5_peak', 'zone_6_throne', 'zone_endless_astral', 'zone_endless_void'
];
for (const bg of BGS) {
  writeSvg(`bg_${bg}.svg`, drawBackground(bg));
}

// 5. 5 cartas y palos
writeSvg('cards/card_back.svg', drawCardBack());
for (const s of ['spades', 'hearts', 'diamonds', 'clubs']) {
  writeSvg(`cards/suit_${s}.svg`, drawSuit(s));
}

// 6. 8 iconos UI
for (const ic of ['icon_card_draw', 'icon_crypt', 'icon_gold', 'icon_hp', 'icon_potion', 'icon_reroll', 'icon_shield', 'icon_stand']) {
  writeSvg(`ui/${ic}.svg`, drawUIIcon(ic));
}

// 7. 5 extras
for (const m of ['tower', 'app_icon', 'icon', 'wheel_kneeling', 'wheel_tomb']) {
  writeSvg(`${m}.svg`, drawTowerAndMisc(m));
}

console.log(`[PIXEL-ART] ${count} sprites SVG 16-bit generados con éxito en assets/svg/`);
