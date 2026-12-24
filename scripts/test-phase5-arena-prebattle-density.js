// Fase 5.9: la ruleta pre-batalla de Arena debe cuadrar en pantallas pequeñas
// sin recortar el texto ni el botón CONTINUAR.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'css', 'tokens.css'), 'utf8');
const game = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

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

console.log('== Fase 5.9: ruleta pre-batalla de Arena ==');
assert(html.includes('id="arena-condition-overlay"') && html.includes('acw-compact'),
  'El overlay pre-batalla usa la clase compacta');
assert(html.includes('role="dialog"') && html.includes('aria-modal="true"'),
  'El overlay avisa a lectores de pantalla que es un diálogo modal');
assert(html.includes('aria-hidden="true"') && html.includes('aria-live="polite"'),
  'El overlay empieza oculto para lectores de pantalla y anuncia cambios');
assert(html.includes('id="arena-condition-overlay"') && html.includes('tabindex="-1"'),
  'El overlay recibe el foco programático al abrirse');
assert(css.includes('.acw-card-compact') && css.includes('overflow-y: auto !important'),
  'La tarjeta compacta permite scroll vertical si el contenido es alto');
assert(css.includes('overscroll-behavior: contain'),
  'El scroll de la tarjeta no arrastra el scroll de la página');
assert(css.includes('.arena-condition-overlay:focus-visible') && css.includes('outline: 3px solid #ffd166'),
  'La ruleta muestra un contorno de foco visible al recibir foco');
assert(css.includes('.acw-btn-start:focus-visible'),
  'El botón CONTINUAR muestra foco visible');
assert(css.includes('max-height: min(86dvh, 640px) !important'),
  'La tarjeta respeta el viewport móvil y limita su altura');
assert(css.includes('.acw-wheel-slim .acw-wheel-disc') && css.includes('width: 86px !important'),
  'La ruleta se reduce a 86 px para dejar espacio al texto');
assert(css.includes('.acw-reveal-slim .acw-cond-desc') && css.includes('font-size: 11px !important'),
  'La descripción de la condición usa una lectura compacta de 11 px');
assert(game.includes('if (actionsEl) actionsEl.classList.remove("hidden");'),
  'El botón CONTINUAR se muestra después de girar la ruleta');
assert(game.includes('if (countWrap) countWrap.classList.add("hidden");'),
  'No hay cuenta regresiva agresiva: el jugador decide cuándo continuar');
assert(game.includes('_arenaConditionReturnFocus'), 'El overlay recuerda el foco anterior');
assert(game.includes('overlay.setAttribute("aria-hidden", "false");'),
  'Al abrir el overlay se anuncia como visible');
assert(game.includes('overlay.setAttribute("aria-hidden", "true");'),
  'Al cerrar el overlay se vuelve a ocultar para lectores de pantalla');
assert(game.includes('.acw-btn-start'), 'El botón CONTINUAR tiene clase propia para enfocarlo');
assert(game.includes('startBtn.focus()'), 'El foco se mueve a CONTINUAR al revelar la condición');
assert(game.includes('overlay.focus()'), 'El foco entra a la ruleta al abrirse');
assert(game.includes('prefers-reduced-motion: reduce'), 'Se respeta la preferencia de movimiento reducido');
assert(game.includes('const finish = (chosen) =>'), 'El resultado se calcula en una sola función');
assert(game.includes('finish(ARENA_MUTATORS'), 'Al terminar se aplica la condición elegida');
assert(game.includes('function trapArenaConditionFocus(e)'), 'Existe una trampa de foco para la ruleta');
assert(game.includes('document.addEventListener("keydown", trapArenaConditionFocus)'), 'La trampa de foco se registra una sola vez');
assert(game.includes('overlay.getAttribute("aria-hidden") === "true"'), 'La trampa se desactiva cuando la ruleta está oculta');
assert(game.includes('e.shiftKey && document.activeElement === first'), 'Shift+Tab vuelve al último botón');
assert(game.includes('!e.shiftKey && document.activeElement === last'), 'Tab vuelve al primer botón');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);