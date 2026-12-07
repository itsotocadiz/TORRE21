/* ============================================================
   scripts/build-comic-panels.js
   Generador de los 7 paneles verticales del prólogo en Pixel Art
   16-bit Gótico-Vibrante (84x112 con shape-rendering="crispEdges").
   ============================================================ */
const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');
const INK = '#0b0710';

class Px {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.g = Array.from({ length: h }, () => Array(w).fill(null));
  }
  px(x, y, c) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix >= 0 && iy >= 0 && ix < this.w && iy < this.h) this.g[iy][ix] = c;
  }
  rect(x, y, w, h, c) {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++)
      for (let xx = Math.round(x); xx < Math.round(x + w); xx++) this.px(xx, yy, c);
  }
  dither(x, y, w, h, a, b) {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++)
      for (let xx = Math.round(x); xx < Math.round(x + w); xx++)
        this.px(xx, yy, ((xx + yy) & 1) ? b : a);
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, c);
  }
  frame(accent) {
    this.rect(0, 0, this.w, 2, accent);
    this.rect(0, this.h - 2, this.w, 2, accent);
    this.rect(0, 0, 2, this.h, accent);
    this.rect(this.w - 2, 0, 2, this.h, accent);
  }
  toSVG() {
    const out = [];
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      while (x < this.w) {
        const c = this.g[y][x];
        if (!c) { x++; continue; }
        let r = 1;
        while (x + r < this.w && this.g[y][x + r] === c) r++;
        out.push(`<rect x="${x}" y="${y}" width="${r}" height="1" fill="${c}"/>`);
        x += r;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="340" height="460" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges">${out.join('')}</svg>`;
  }
}

function stars(cv, col) {
  for (let i = 0; i < 20; i++) cv.px((i * 19 + 7) % 78 + 3, (i * 11 + 5) % 44 + 3, i % 3 === 0 ? col : '#cbd5e1');
}

function buildPanel(num) {
  const cv = new Px(84, 112);
  if (num === 1) {
    // 1. La Torre bajo la Luna Sangrienta
    cv.rect(0, 0, 84, 58, '#0b0614');
    cv.dither(0, 46, 84, 18, '#0b0614', '#260b1c');
    cv.rect(0, 62, 84, 50, '#140814');
    stars(cv, '#ffd166');
    cv.ellipse(58, 28, 16, 16, '#9b111e');
    cv.ellipse(58, 28, 12, 12, '#ff4d6d');
    cv.ellipse(54, 24, 5, 5, '#ffb3c1');
    // Silueta Torre Gótica
    cv.rect(28, 26, 28, 84, '#111624');
    cv.rect(31, 26, 8, 84, '#1e293b');
    cv.rect(25, 20, 7, 7, '#1e293b'); cv.rect(38, 16, 8, 11, '#1e293b'); cv.rect(52, 20, 7, 7, '#1e293b');
    // Ventanas encendidas
    cv.rect(39, 36, 6, 8, '#ffd166');
    cv.rect(39, 54, 6, 8, '#66fcf1');
    cv.rect(36, 86, 12, 24, '#0b0710');
    cv.rect(39, 90, 6, 20, '#ff4d6d');
    cv.frame('#ff4d6d');
  } else if (num === 2) {
    // 2. Los Cuatro Heraldos
    cv.rect(0, 0, 84, 70, '#091020');
    cv.dither(0, 56, 84, 18, '#091020', '#18243d');
    cv.rect(0, 74, 84, 38, '#101524');
    stars(cv, '#66fcf1');
    const heroes = [
      { x: 10, body: '#6c7a9c', cape: '#c1121f', eye: '#66fcf1' },
      { x: 28, body: '#2b2d42', cape: '#ff4d6d', eye: '#4ade80' },
      { x: 46, body: '#e08e36', cape: '#2a9d8f', eye: '#ffd166' },
      { x: 64, body: '#5a2e8a', cape: '#4ade80', eye: '#e879f9' }
    ];
    for (const h of heroes) {
      cv.rect(h.x - 1, 62, 12, 24, h.cape);
      cv.rect(h.x, 60, 10, 26, h.body);
      cv.rect(h.x + 1, 50, 8, 10, h.body);
      cv.rect(h.x + 2, 54, 2, 2, h.eye); cv.rect(h.x + 6, 54, 2, 2, h.eye);
      cv.rect(h.x + 2, 42, 6, 4, h.eye);
    }
    cv.frame('#66fcf1');
  } else if (num === 3) {
    // 3. Los Cuatro Sellos Arcanos (♠ ♥ ♦ ♣)
    cv.rect(0, 0, 84, 112, '#0e081a');
    cv.dither(4, 4, 76, 104, '#0e081a', '#19102e');
    const cards = [
      { x: 10, y: 16, col: '#66fcf1' },
      { x: 46, y: 16, col: '#ff4d6d' },
      { x: 10, y: 60, col: '#38bdf8' },
      { x: 46, y: 60, col: '#4ade80' }
    ];
    for (const c of cards) {
      cv.rect(c.x, c.y, 28, 36, '#1e1633');
      cv.rect(c.x + 2, c.y + 2, 24, 32, '#0b0710');
      cv.rect(c.x + 1, c.y + 1, 26, 1, c.col); cv.rect(c.x + 1, c.y + 34, 26, 1, c.col);
      cv.ellipse(c.x + 14, c.y + 18, 7, 7, c.col);
      cv.ellipse(c.x + 14, c.y + 18, 3, 3, '#ffffff');
    }
    cv.frame('#ffd166');
  } else if (num === 4) {
    // 4. Guardianes del Abismo (ojos brillantes en la oscuridad)
    cv.rect(0, 0, 84, 112, '#07040c');
    cv.dither(0, 68, 84, 44, '#07040c', '#1a0a24');
    // Silueta gigante de jefe
    cv.rect(18, 22, 48, 74, '#160d24');
    cv.rect(24, 14, 36, 20, '#1f1233');
    // Cuernos
    cv.rect(14, 8, 8, 12, '#3c1e5c'); cv.rect(62, 8, 8, 12, '#3c1e5c');
    // Ojos neón gigantes
    cv.rect(28, 26, 9, 4, '#ff4d6d'); cv.rect(47, 26, 9, 4, '#ff4d6d');
    cv.rect(31, 27, 3, 2, '#fff3b0'); cv.rect(50, 27, 3, 2, '#fff3b0');
    // Ojos de esbirros abajo
    cv.rect(10, 74, 4, 2, '#4ade80'); cv.rect(18, 74, 4, 2, '#4ade80');
    cv.rect(62, 78, 4, 2, '#66fcf1'); cv.rect(70, 78, 4, 2, '#66fcf1');
    cv.frame('#c084fc');
  } else if (num === 5) {
    // 5. El Filo del 21
    cv.rect(0, 0, 84, 112, '#14080e');
    cv.ellipse(42, 56, 34, 34, '#3d0c1a');
    cv.ellipse(42, 56, 24, 24, '#e63946');
    cv.ellipse(42, 56, 16, 16, '#ffd166');
    // "21" en píxeles grandes
    // 2
    cv.rect(22, 44, 16, 4, '#0b0710'); cv.rect(34, 48, 4, 8, '#0b0710');
    cv.rect(22, 54, 16, 4, '#0b0710'); cv.rect(22, 58, 4, 8, '#0b0710');
    cv.rect(22, 64, 16, 4, '#0b0710');
    // 1
    cv.rect(48, 44, 6, 24, '#0b0710'); cv.rect(44, 48, 4, 4, '#0b0710'); cv.rect(44, 64, 14, 4, '#0b0710');
    cv.frame('#ffd166');
  } else if (num === 6) {
    // 6. Reliquias Demoníacas y Pactos
    cv.rect(0, 0, 84, 112, '#120614');
    cv.dither(0, 64, 84, 48, '#120614', '#2e0a1e');
    // Pedestal de obsidiana
    cv.rect(22, 74, 40, 34, '#1f162e');
    cv.rect(26, 70, 32, 6, '#33284a');
    // Reliquia flotante carmesí-oro
    cv.ellipse(42, 46, 18, 18, '#800f2f');
    cv.ellipse(42, 46, 12, 12, '#ff4d6d');
    cv.ellipse(42, 46, 6, 6, '#ffd166');
    cv.rect(40, 42, 4, 8, '#ffffff');
    cv.frame('#ff4d6d');
  } else {
    // 7. El Trono del Mandinga
    cv.rect(0, 0, 84, 112, '#1a0806');
    cv.dither(0, 52, 84, 60, '#1a0806', '#3b1208');
    // Trono dorado/obsidiana
    cv.rect(20, 20, 44, 84, '#240b0e');
    cv.rect(18, 16, 6, 88, '#d49a2a'); cv.rect(60, 16, 6, 88, '#d49a2a');
    // Corona del Mandinga en llamas
    cv.rect(28, 34, 28, 8, '#ffd166');
    cv.rect(28, 24, 6, 10, '#ffbe0b'); cv.rect(39, 20, 6, 14, '#ff4d6d'); cv.rect(50, 24, 6, 10, '#ffbe0b');
    // Ojos del trono
    cv.rect(32, 52, 6, 4, '#ffbe0b'); cv.rect(46, 52, 6, 4, '#ffbe0b');
    cv.frame('#ffbe0b');
  }
  return cv.toSVG();
}

for (let i = 1; i <= 7; i++) {
  fs.writeFileSync(path.join(ASSETS_DIR, `comic_panel_${i}.svg`), buildPanel(i), 'utf8');
}
console.log('[PIXEL-COMIC] 7 paneles pixel art generados en assets/comic_panel_1..7.svg');
