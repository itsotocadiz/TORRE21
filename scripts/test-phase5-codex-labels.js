// Fase 5.6: el Códice ya no depende solo de emoji.
// Cada pestaña debe tener icono + etiqueta corta legible.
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

console.log('== Fase 5.6: etiquetas del Códice ==');
const buttons = [...html.matchAll(/<button\b[^>]*id="(codex-tab-[^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
assert(buttons.length === 6, 'El Códice tiene 6 pestañas');

const labels = buttons.map(m => {
  const label = m[2].match(/<span class="codex-tab-label">([^<]*)<\/span>/);
  return { id: m[1], label: label ? label[1].trim() : '' };
});

assert(labels.every(l => l.label.length > 0), 'Todas las pestañas tienen texto de etiqueta');
assert(new Set(labels.map(l => l.label)).size === 6, 'Las 6 etiquetas son distintas');
assert(labels.some(l => l.id === 'codex-tab-skills' && l.label === 'HABILIDADES'), 'Habilidades muestra "HABILIDADES"');
assert(labels.some(l => l.id === 'codex-tab-enemies' && l.label === 'BESTIARIO'), 'Bestiario muestra "BESTIARIO"');

assert(css.includes('.codex-tab-ico') && css.includes('font-size: 14px !important'),
  'El icono mantiene su tamaño propio dentro de la pestaña');
assert(css.includes('.codex-tab-label') && css.includes('font-size: 11px !important'),
  'La etiqueta usa 11 px, el mínimo de texto legible del proyecto');
assert(css.includes('.codex-tab-btn') && css.includes('flex-direction: column !important'),
  'La pestaña apila icono y etiqueta verticalmente');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);