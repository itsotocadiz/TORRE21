/* Auditoría de integridad del proyecto.
   Detecta: IDs de DOM referenciados inexistentes, assets rotos,
   dependencias de localStorage sin try/catch y globals huérfanos.
   Uso: node scripts/check-integrity.js */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(rootDir, p), 'utf8');

/* Oculta el contenido de comentarios y de elementos de texto plano (script,
   style, textarea, title) sin alterar los saltos de línea, para que el
   balanceo DOM no cuente etiquetas dentro de JavaScript o CSS. */
function maskHtmlContent(html) {
  const withComments = html.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  return withComments.replace(
    /<(script|style|textarea|title)(\b[^>]*)>([\s\S]*?)(<\/\1>)/gi,
    (m, name, attrs, content, close) => `<${name}${attrs}>${content.replace(/[^\n]/g, ' ')}${close}`
  );
}

const gameSrc = read('js/game.js');
const impSrc = read('js/improvements.js');
const htmlSrc = read('index.html');
const jsSrc = gameSrc + '\n' + impSrc;

let errors = 0;
let warnings = 0;
const fail = (m) => { errors++; console.log('  ✗ ' + m); };
const warn = (m) => { warnings++; console.log('  ! ' + m); };
const ok = (m) => console.log('  ✓ ' + m);

/* ---------- 1. Assets referenciados que no existen ---------- */
console.log('\n== 1. Assets referenciados ==');
const assetRefs = new Set();
for (const m of jsSrc.matchAll(/["'(](assets\/[\w\-./]+\.(?:jpg|jpeg|png|webp|gif|svg))/g)) assetRefs.add(m[1]);
for (const m of htmlSrc.matchAll(/["'(](assets\/[\w\-./]+\.(?:jpg|jpeg|png|webp|gif|svg))/g)) assetRefs.add(m[1]);
let missingAssets = 0;
for (const a of [...assetRefs].sort()) {
  if (!fs.existsSync(path.join(rootDir, a))) { fail(`Asset inexistente: ${a}`); missingAssets++; }
}
if (!missingAssets) ok(`${assetRefs.size} assets referenciados existen todos`);

/* ---------- 2. IDs de DOM referenciados inexistentes ---------- */
console.log('\n== 2. IDs de DOM (getElementById vs index.html) ==');
const htmlIdMatches = [...htmlSrc.matchAll(/id="([^"]+)"/g)];
const htmlIds = new Set(htmlIdMatches.map((m) => m[1]));
const idCounts = new Map();
for (const m of htmlIdMatches) idCounts.set(m[1], (idCounts.get(m[1]) || 0) + 1);
const duplicateIds = [...idCounts.entries()].filter(([, count]) => count > 1).sort((a, b) => a[0].localeCompare(b[0]));
const dynamicIds = new Set([...jsSrc.matchAll(/\bid\s*=\s*["']([^"'\s]+)["']/g)].map((m) => m[1]));
// IDs que JS construye en tiempo de ejecución (plantillas / argumentos de render)
for (const m of jsSrc.matchAll(/\brenderHandDeckFan\s*\([^,]+,\s*["']([\w-]+)["']/g)) dynamicIds.add(m[1]);
for (const id of dynamicIds) htmlIds.add(id);
const referencedIds = new Set([...jsSrc.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]));
const missingIds = [...referencedIds].filter((id) => !htmlIds.has(id)).sort();
if (missingIds.length) {
  for (const id of missingIds) warn(`ID referenciado sin nodo en index.html ni en JS: #${id}`);
} else ok(`Todos los ${referencedIds.size} IDs referenciados existen (HTML o creados en JS)`);

if (duplicateIds.length) {
  for (const [id, count] of duplicateIds) fail(`ID duplicado en index.html: #${id} (${count} veces)`);
} else ok(`Sin IDs duplicados en index.html (${idCounts.size} únicos)`);

/* ---------- 3. querySelector a IDs inexistentes ---------- */
console.log('\n== 3. querySelector("#...") ==');
const qsIds = new Set([...jsSrc.matchAll(/querySelector\(\s*["']#([\w-]+)["']\s*\)/g)].map((m) => m[1]));
const missingQs = [...qsIds].filter((id) => !htmlIds.has(id)).sort();
if (missingQs.length) for (const id of missingQs) warn(`querySelector a ID inexistente: #${id}`);
else ok('Todos los querySelector(#) existen');

/* ---------- 4. JSON.parse sin protección ---------- */
console.log('\n== 4. JSON.parse sin try/catch ==');
const unprotected = [];
for (const [file, src] of [['js/game.js', gameSrc], ['js/improvements.js', impSrc]]) {
  const srcLines = src.split('\n');
  let inBlockComment = false;
  srcLines.forEach((line, i) => {
    let code = line;
    if (inBlockComment) {
      const end = code.indexOf('*/');
      if (end === -1) return;
      code = code.slice(end + 2);
      inBlockComment = false;
    }
    const open = code.indexOf('/*');
    if (open !== -1 && code.indexOf('*/', open) === -1) {
      inBlockComment = true;
      code = code.slice(0, open);
    }
    if (!/JSON\.parse\(/.test(code)) return;
    if (/\btry\b/.test(code)) return;
    // Mira hacia atrás: si hay un 'try {' abierto sin 'catch' intermedio, está protegido.
    let protectedLine = null;
    for (let j = i - 1; j >= Math.max(0, i - 60); j--) {
      const prev = srcLines[j];
      if (/\b(catch|finally)\b/.test(prev)) break;
      if (/\btry\b/.test(prev)) { protectedLine = j + 1; break; }
    }
    if (protectedLine === null) unprotected.push(`${file}:${i + 1}`);
  });
}
if (unprotected.length) {
  warn(`${unprotected.length} JSON.parse aparentemente sin try`);
  for (const loc of unprotected) console.log(`      ${loc}`);
} else ok('Todo JSON.parse está dentro de un bloque try');

/* ---------- 5. console.log/debug en producción ---------- */
console.log('\n== 5. Depuración ==');
const debugCalls = [...jsSrc.matchAll(/\bconsole\.(log|debug|dir)\(/g)].length;
if (debugCalls) warn(`${debugCalls} console.log/debug presentes`);
else ok('Sin console.log/debug');

/* ---------- 6. Alert / confirm nativos ---------- */
console.log('\n== 6. Diálogos nativos bloqueantes ==');
const alerts = [...jsSrc.matchAll(/\balert\(/g)].length;
const confirms = [...jsSrc.matchAll(/\bconfirm\(/g)].length;
if (alerts || confirms) warn(`${alerts} alert() y ${confirms} confirm() nativos`);
else ok('Sin alert/confirm nativos');

/* ---------- 7. Precios en UI sin Billing ---------- */
console.log('\n== 7. Monetización ==');
const billing = /play[-_]?billing|BillingClient|capacitor-billing/i.test(
  (fs.existsSync(path.join(rootDir, 'package.json')) ? fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8') : '')
);
if (!billing) warn('Sin plugin de Google Play Billing en package.json');
const hasPrivacy = /privacy|privacidad|politica-de-privacidad/i.test(htmlSrc + jsSrc);
if (!hasPrivacy) fail('Sin política de privacidad referenciada en la app');
const promoCode = /TALO123/.test(htmlSrc);
if (promoCode) fail('Código promocional TALO123 visible en index.html (UI pública)');

/* ---------- 8. Integridad estructural y balanceo DOM (index.html) ---------- */
console.log('\n== 8. Balanceo de etiquetas HTML (index.html) ==');
const htmlLines = maskHtmlContent(htmlSrc).split('\n');
const domStack = [];
const voidElements = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
let domMismatchCount = 0;

for (let i = 0; i < htmlLines.length; i++) {
  const line = htmlLines[i];
  const tagRegex = /<\/?([a-zA-Z0-9\-]+)(?:\s+[^>]*)?>/g;
  let match;
  while ((match = tagRegex.exec(line)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    if (voidElements.has(tagName) || fullTag.endsWith('/>')) continue;
    const isClosing = fullTag.startsWith('</');
    if (isClosing) {
      if (domStack.length === 0) {
        fail(`Cierre huérfano </${tagName}> en index.html:${i + 1}`);
        domMismatchCount++;
      } else {
        const top = domStack.pop();
        if (top.tagName !== tagName) {
          fail(`Etiqueta desbalanceada en index.html:${i + 1}: esperaba </${top.tagName}> (abierta en línea ${top.line} #${top.id || ''}), pero encontró </${tagName}>`);
          domMismatchCount++;
        }
      }
    } else {
      const idMatch = fullTag.match(/id=["']([^"']+)["']/);
      domStack.push({ tagName, line: i + 1, id: idMatch ? idMatch[1] : '' });
    }
  }
}
if (domStack.length > 0) {
  for (const s of domStack) {
    fail(`Etiqueta sin cerrar en index.html: <${s.tagName} id="${s.id}"> abierta en línea ${s.line}`);
  }
} else if (domMismatchCount === 0) {
  ok('Estructura DOM de index.html 100% balanceada (0 etiquetas desfasadas ni huérfanas)');
}

/* ---------- 9. Sincronización de copias ---------- */
console.log('\n== 9. Copias sincronizadas ==');
const crypto = require('crypto');
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
for (const rel of ['index.html', 'js/game.js', 'js/improvements.js', 'css/style.css', 'css/tokens.css', 'js/core/state-router.js', 'js/core/input-manager.js', 'js/core/fx-engine.js', 'js/core/midwest-emo-synth.js', 'data/theme-tokens.json', 'data/balance.json']) {
  const src = path.join(rootDir, rel);
  for (const base of [path.join(rootDir, 'www'), path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'public')]) {
    const dest = path.join(base, rel);
    const label = path.relative(rootDir, dest).replace(/\\/g, '/');
    if (!fs.existsSync(dest)) fail(`Copia ausente: ${label}`);
    else if (md5(dest) !== md5(src)) fail(`Copia desfasada: ${label}`);
  }
}
console.log('');

console.log(`RESULTADO: ${errors} error(es), ${warnings} advertencia(s)`);
process.exit(errors || warnings ? 1 : 0);
