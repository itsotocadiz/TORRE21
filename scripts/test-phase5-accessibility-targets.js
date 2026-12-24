// Fase 5.5: accesibilidad y ergonomía táctil.
// Verifica que el viewport permite zoom y que los botones de acción
// alcanzan el mínimo de 44x44 (o 32 para la insignia flotante).
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');

let pass = 0;
let fail = 0;

function assert(condition, desc) {
  if (condition) {
    console.log(`  PASS: ${desc}`);
    pass++;
  } else {
    console.error(`  FAIL: ${desc}`);
    fail++;
  }
}

function blocks(selector) {
  const re = new RegExp(`${selector.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\s*\\{([\\s\\S]*?)\\}`, 'g');
  return [...css.matchAll(re)].map(m => m[0]);
}

console.log('== Fase 5.5: viewport y zoom ==');
assert(!html.includes('maximum-scale=1.0') && !html.includes('user-scalable=no'),
  'El viewport permite zoom del navegador/lectura a 200%');
assert(html.includes('viewport-fit=cover'), 'Se mantiene el manejo de áreas seguras (viewport-fit=cover)');

console.log('== Fase 5.5: zonas de toque ==');
const compactBlocks = blocks('\\.combat-compact-icon-btn');
assert(compactBlocks.some(b => b.includes('width: 44px !important') && b.includes('min-height: 44px !important')),
  '.combat-compact-icon-btn mide 44x44 (mochila y log de combate)');

const inspectBlocks = blocks('\\.fighter-inspect-pill-btn');
assert(inspectBlocks.some(b => b.includes('min-height: 44px !important') && b.includes('min-width: 44px !important')),
  '.fighter-inspect-pill-btn mide 44x44 (ficha del guerrero)');

const streakBlocks = blocks('\\.player-streak-badge');
assert(streakBlocks.some(b => b.includes('min-height: 32px !important') && b.includes('min-width: 32px !important')),
  '.player-streak-badge mide 32x32 (insignia de racha, aún visible y táctil)');

console.log('== Fase 5.5: diálogos y formularios accesibles ==');

  function openingTag(id) {
    const m = html.match(new RegExp(`<div id="${id}"[^>]*>`));
    return m ? m[0] : "";
  }

  const nicknameTag = openingTag("screen-nickname-modal");
  assert(/role="dialog"/.test(nicknameTag) && /aria-modal="true"/.test(nicknameTag) && /aria-labelledby="nickname-title"/.test(nicknameTag),
    'El modal de apodo es un diálogo con nombre y modal');

  assert(html.includes('id="nickname-title"') &&
    /aria-label="Apodo para el Ranking Global"/.test(html) &&
    /aria-describedby="nickname-status-hint nickname-error"/.test(html) &&
    html.includes('id="nickname-error"') &&
    /role="alert"/.test(html),
    'El campo de apodo tiene etiqueta, descripción y error en vivo');

  const arenaTag = openingTag("screen-arena-pvp-modal");
  assert(/role="dialog"/.test(arenaTag) && /aria-modal="true"/.test(arenaTag) && /aria-labelledby="arena-rank-title"/.test(arenaTag),
    'El modal de Arena es un diálogo con nombre y modal');

  assert(/aria-label="Cerrar Arena"/.test(html) && /aria-label="Cerrar"/.test(html),
    'Los botones de cierre tienen nombre accesible (✕ no se anuncia como signo de multiplicación)');

  const gameJs = fs.readFileSync(path.join(root, "js", "game.js"), "utf8");
  assert(gameJs.includes('rememberModalFocus("screen-inspect")') && gameJs.includes('.inspect-close-btn'),
    'La ficha de combate mueve el foco al abrirse y al cerrar');

  const improvementsJs = fs.readFileSync(path.join(root, "js", "improvements.js"), "utf8");
  assert(improvementsJs.includes('game-confirm-title') &&
    improvementsJs.includes('aria-modal') &&
    improvementsJs.includes("initial.focus()"),
    'La confirmación dinámica tiene título, aria-modal y foco inicial');

  assert(improvementsJs.includes('if (text && /[a-zA-Z0-9]/.test(text)) return;') &&
    improvementsJs.includes('"Cerrar registro de combate"') &&
    improvementsJs.includes('"Cerrar Arena"'),
    'Los iconos sin texto reciben etiqueta accesible');

  assert(/\.ach-status-badge\.locked\s*\{[\s\S]*?color: #94a3b8/.test(css) &&
    /\.gear-slot-icon\s*\{[\s\S]*?color: #cbd5e1/.test(css),
    'Los estados bloqueados y los iconos de equipo usan texto con contraste suficiente');

  console.log('== Fase 5.5: reducción de movimiento ==');
assert(css.includes('scroll-behavior: auto !important'),
  'Existe un reset global de movimiento para prefers-reduced-motion');
assert(css.includes('animation-duration: 0.01ms !important') && css.includes('transition-duration: 0.01ms !important'),
  'Animaciones y transiciones quedan casi instantáneas bajo la preferencia');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);