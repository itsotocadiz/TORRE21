/* Smoke de DOM: verifica que el markup de Arena tenga los IDs críticos
   y que no haya IDs duplicados. No ejecuta la interfaz; es una red
   barata para detectar que un bloque se borre o se duplique. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) { console.log('  PASS ' + msg); pass++; }
  else { console.log('  FAIL ' + msg); fail++; }
}

const requiredIds = [
  'screen-arena-pvp-modal',
  'arena-pkmn-dialog',
  'arena-pkmn-dialog-sub',
  'arena-rank-title',
  'arena-league-next-label',
  'arena-league-bar-fill',
  'arena-trophies-val',
  'arena-skulls-val',
  'arena-stage-battle',
  'arena-condition-overlay',
  'arena-lobby-loadout-card',
  'arena-colosseum-chest-bar',
  'arena-lobby-loadout-summary',
  'arena-chest-progress-text',
  'btn-arena-chest-claim',
  'btn-arena-pkmn-tutorial'
];

const idMatches = [...html.matchAll(/id="([^"]+)"/g)];
const counts = new Map();
for (const m of idMatches) counts.set(m[1], (counts.get(m[1]) || 0) + 1);

for (const id of requiredIds) {
  const count = counts.get(id) || 0;
  ok(count === 1, `#${id} existe una vez (${count})`);
}

const duplicates = [...counts.entries()]
  .filter(([, count]) => count > 1)
  .sort((a, b) => a[0].localeCompare(b[0]));
ok(duplicates.length === 0, 'sin IDs duplicados' + (duplicates.length ? ` (${duplicates.length})` : ''));
for (const [id, count] of duplicates) console.log(`      #${id} x${count}`);

const modalOpen = (html.match(/id="screen-arena-pvp-modal"/g) || []).length;
const modalCloseComment = (html.match(/<!-- FIN DE #screen-arena-pvp-modal -->/g) || []).length;
ok(modalOpen === 1, `#screen-arena-pvp-modal tiene una apertura (${modalOpen})`);
ok(modalCloseComment === 1, `El cierre del modal de Arena está presente (${modalCloseComment})`);

console.log(`\nRESULTADO SMOKE DOM: ${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);