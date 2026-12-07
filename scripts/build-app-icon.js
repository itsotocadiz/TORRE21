/* ============================================================
   scripts/build-app-icon.js
   Genera los 15 PNG nativos de Android (mipmap-mdpi..xxxhdpi:
   ic_launcher, ic_launcher_round, ic_launcher_foreground) en
   Pixel Art 16-bit puro (nearest-neighbor) — Opción 1:
   "El Naipe 21 en Llamas" (Balatro + Gótico).
   ============================================================ */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RES_DIR = path.resolve(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

/* ===== CODIFICADOR PNG RGBA PURO (NODE ZLIB) ===== */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function hexToRgba(hex, alpha = 255) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    alpha
  ];
}

/* ===== ARTE PIXEL ART 32x32: OPCIÓN 1 — "EL NAIPE 21 EN LLAMAS" ===== */
function buildIconGrid(transparentBg) {
  const W = 32, H = 32;
  const grid = Array.from({ length: H }, () => Array(W).fill(null));

  const px = (x, y, col) => {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix >= 0 && iy >= 0 && ix < W && iy < H) grid[iy][ix] = col;
  };
  const rect = (x, y, w, h, col) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) px(xx, yy, col);
  };
  const ellipse = (cx, cy, rx, ry, col) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) px(x, y, col);
  };

  if (!transparentBg) {
    // Fondo gótico oscuro con dithering púrpura y borde sutil dorado
    rect(0, 0, 32, 32, '#0e081a');
    for (let y = 17; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (((x + y) & 1) === 0) px(x, y, '#1d0d2e');
      }
    }
    // Borde sutil de marco 1px
    rect(0, 0, 32, 1, '#2b1642'); rect(0, 31, 32, 1, '#2b1642');
    rect(0, 0, 1, 32, '#2b1642'); rect(31, 0, 1, 32, '#2b1642');
  }

  // Aura de llamas carmesí -> naranja -> oro detrás del naipe
  ellipse(16, 15, 13, 12, '#800f2f');
  ellipse(16, 14, 11, 10, '#d90429');
  ellipse(16, 12, 9, 8, '#ff7b00');
  ellipse(16, 10, 6, 5, '#ffd166');

  // Lenguas de fuego pixeladas arriba y a los lados
  rect(9, 4, 2, 5, '#e63946'); px(10, 3, '#ff9f1c');
  rect(13, 2, 2, 5, '#ff9f1c'); px(14, 1, '#fff3b0');
  rect(17, 1, 2, 6, '#ffd166'); px(18, 0, '#ffffff');
  rect(21, 3, 2, 5, '#ff4d6d'); px(22, 2, '#ffd166');
  rect(4, 13, 3, 2, '#ff4d6d'); px(3, 12, '#ffd166');
  rect(25, 12, 3, 2, '#ff9f1c'); px(28, 11, '#fff3b0');

  // Destellos píxel
  px(4, 6, '#ffd166'); px(27, 6, '#66fcf1');
  px(3, 23, '#ff4d6d'); px(28, 24, '#ffd166');
  px(5, 27, '#66fcf1'); px(26, 28, '#ff9f1c');

  // Sombra proyectada del naipe
  rect(9, 8, 18, 22, '#07040d');

  // Naipe de obsidiana con borde pixelado oro
  rect(7, 5, 18, 24, '#0b0710');
  rect(8, 6, 16, 22, '#ffd166');
  rect(9, 7, 14, 20, '#d49a2a');
  rect(9, 7, 13, 1, '#fff3b0'); // brillo superior oro
  rect(10, 8, 12, 18, '#140b24');
  rect(11, 9, 10, 16, '#1c1033');

  // Esquinas interiores del naipe
  px(10, 8, '#ff4d6d'); px(21, 8, '#ff4d6d');
  px(10, 25, '#66fcf1'); px(21, 25, '#66fcf1');

  // Número "21" en fuego dorado/blanco (muy legible en tamaño pequeño)
  // Dígito "2" (x: 11..15, y: 10..16)
  rect(11, 10, 5, 1, '#fff3b0');
  rect(15, 11, 1, 2, '#ffd166');
  rect(11, 13, 5, 1, '#ff9f1c');
  rect(11, 14, 1, 2, '#ff4d6d');
  rect(11, 16, 5, 1, '#ffd166');

  // Dígito "1" (x: 18..20, y: 10..16)
  rect(18, 10, 2, 7, '#fff3b0');
  px(17, 11, '#ffd166');
  rect(17, 16, 4, 1, '#ffd166');

  // Gran Pica ♠ neón cian brillante en la mitad inferior del naipe
  px(16, 18, '#ffffff');
  rect(15, 19, 3, 1, '#e0f2fe');
  rect(14, 20, 5, 1, '#66fcf1');
  rect(13, 21, 7, 2, '#66fcf1');
  rect(14, 21, 2, 1, '#ffffff');
  rect(14, 23, 2, 1, '#38bdf8'); rect(17, 23, 2, 1, '#38bdf8');
  rect(16, 23, 1, 2, '#66fcf1');
  rect(15, 25, 3, 1, '#38bdf8');

  return grid;
}

function renderGridToRgba(grid, outSize, opts = {}) {
  const { roundMask = false, safePadRatio = 0 } = opts;
  const rgba = Buffer.alloc(outSize * outSize * 4);
  const gSize = grid.length;
  const pad = Math.round(outSize * safePadRatio);
  const drawSize = outSize - pad * 2;
  const cx = outSize / 2;
  const cy = outSize / 2;
  const r2 = (outSize / 2 - 0.5) ** 2;

  for (let y = 0; y < outSize; y++) {
    for (let x = 0; x < outSize; x++) {
      if (roundMask) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > r2) continue;
      }
      const lx = x - pad;
      const ly = y - pad;
      if (lx < 0 || ly < 0 || lx >= drawSize || ly >= drawSize) continue;
      const gx = Math.min(gSize - 1, Math.floor((lx / drawSize) * gSize));
      const gy = Math.min(gSize - 1, Math.floor((ly / drawSize) * gSize));
      const hex = grid[gy][gx];
      if (!hex) continue;
      const [r, g, b, a] = hexToRgba(hex, 255);
      const idx = (y * outSize + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }
  return rgba;
}

const fullGrid = buildIconGrid(false);
const fgGrid = buildIconGrid(true);

const DENSITIES = [
  { dir: 'mipmap-mdpi',    icon: 48,  fg: 108 },
  { dir: 'mipmap-hdpi',    icon: 72,  fg: 162 },
  { dir: 'mipmap-xhdpi',   icon: 96,  fg: 216 },
  { dir: 'mipmap-xxhdpi',  icon: 144, fg: 324 },
  { dir: 'mipmap-xxxhdpi', icon: 192, fg: 432 }
];

let generated = 0;
for (const d of DENSITIES) {
  const outDir = path.join(RES_DIR, d.dir);
  fs.mkdirSync(outDir, { recursive: true });

  // 1. ic_launcher.png (cuadrado completo)
  fs.writeFileSync(
    path.join(outDir, 'ic_launcher.png'),
    encodePNG(d.icon, d.icon, renderGridToRgba(fullGrid, d.icon))
  );
  // 2. ic_launcher_round.png (circular)
  fs.writeFileSync(
    path.join(outDir, 'ic_launcher_round.png'),
    encodePNG(d.icon, d.icon, renderGridToRgba(fullGrid, d.icon, { roundMask: true }))
  );
  // 3. ic_launcher_foreground.png (Adaptive Icon con 17% margen seguro)
  fs.writeFileSync(
    path.join(outDir, 'ic_launcher_foreground.png'),
    encodePNG(d.fg, d.fg, renderGridToRgba(fgGrid, d.fg, { safePadRatio: 0.17 }))
  );
  generated += 3;
}

// Actualizar color de fondo adaptativo de Android al púrpura noche gótico del icono
const bgXmlPath = path.join(RES_DIR, 'values', 'ic_launcher_background.xml');
fs.writeFileSync(
  bgXmlPath,
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0E081A</color>\n</resources>\n',
  'utf8'
);

console.log(`[APP-ICON] ${generated} PNGs Pixel Art (Opción 1: Naipe 21 en Llamas) generados en android/app/src/main/res/mipmap-*`);
