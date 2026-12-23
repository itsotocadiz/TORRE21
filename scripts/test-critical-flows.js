// Fase 3: regresión de los flujos abiertos en Fase 2.
// Cubre apuesta de vida, recompensa post-combate y salida de la crónica.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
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

function fnSlice(name, nextName) {
  const start = game.indexOf(`function ${name}`);
  if (start < 0) return '';
  const end = nextName ? game.indexOf(`function ${nextName}`, start) : game.length;
  return game.slice(start, end > start ? end : start + 12000);
}

console.log('== Fase 3: apuesta de vida ==');
assert(game.includes('const BET_OPTIONS = [1, 5, 10, 15, 25];'), 'BET_OPTIONS tiene exactamente 1/5/10/15/25');
assert(!game.includes('const BET_OPTIONS = [1, 5, 10, 15, 25, 0]'), 'No existe una opción 0 HP en BET_OPTIONS');
const betBlock = html.slice(html.indexOf('id="screen-bet"'), html.indexOf('id="screen-fate-wheel"'));

assert(betBlock.includes('placeBet(1)') && betBlock.includes('placeBet(5)') && betBlock.includes('placeBet(10)') && betBlock.includes('placeBet(15)') && betBlock.includes('placeBet(25)'), '#screen-bet tiene 5 botones de apuesta');
assert(betBlock.includes('placeBet(1)') && betBlock.includes('placeBet(25)'), 'El bloque de apuesta incluye 1 HP y 25 HP');
assert(!betBlock.includes('placeBet(0)'), 'No hay opción de apuesta 0 HP en el bloque de apuesta');
assert(game.includes('if (amount > p.hp)'), 'placeBet rechaza apuestas mayores que el HP del jugador');
assert(game.includes('p.betAmount = amount'), 'placeBet guarda la apuesta elegida');

console.log('== Fase 3: recompensa post-combate ==');
const reward = fnSlice('showRewardModal', 'continueAfterReward');
assert(reward.includes('CONTINUAR SIN RECOMPENSA'), 'showRewardModal incluye el botón Continuar sin recompensa');
assert(reward.includes('continueAfterReward'), 'El botón llama a continueAfterReward');
const continueFn = fnSlice('continueAfterReward', 'chooseForgeReward');
assert(continueFn.includes('screen-event') && continueFn.includes('classList.add("hidden")'), 'continueAfterReward oculta el modal de recompensa');
assert(continueFn.includes('advanceToNextFloor()'), 'continueAfterReward avanza al siguiente piso');
const advance = fnSlice('advanceToNextFloor', 'skipShop');
assert(advance.includes('gameState.floor++'), 'advanceToNextFloor incrementa el piso');
assert(advance.includes('saveMidRunState()'), 'advanceToNextFloor guarda la run antes de cambiar de piso');
assert(reward.includes('min-height:44px') && reward.includes('font-size:13px'), 'El botón Continuar sin recompensa tiene objetivo táctil de 44px y texto legible');

console.log('== Fase 3: salida de la crónica ==');
const chronicle = fnSlice('showChronicleModal', 'startTowerAscent');
assert(chronicle.includes('chronicleTextUnlocked = false'), 'La crónica exige leer/omitir antes de ascender');
assert(chronicle.includes('refreshChronicleButtons()'), 'La crónica actualiza los botones de ascenso');
const closeChronicle = fnSlice('closeChronicleModal', 'advanceToNextFloor');
assert(closeChronicle.includes('saveMidRunState()'), 'closeChronicleModal guarda la run antes de salir');
assert(closeChronicle.includes('showGameConfirm'), 'closeChronicleModal usa confirmación de la app, no confirm() nativo');
assert(closeChronicle.includes('screen-title'), 'closeChronicleModal regresa al título');
assert(closeChronicle.includes('screen-chronicle') && closeChronicle.includes('classList.add("hidden")'), 'closeChronicleModal cierra la crónica');
assert(!closeChronicle.includes('confirm('), 'closeChronicleModal no usa confirm() nativo');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);