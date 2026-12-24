// Test: Fase 5.2 (onboarding) y 5.3 (claridad de eventos)
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Iniciando test: Onboarding y claridad de eventos (Fase 5.2–5.3)...');

const root = path.resolve(__dirname, '..');
const gameSrc = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
const readmeSrc = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

// 1. El tutorial de primera run tiene 4 pasos, incluyendo los cuatro caminos
const start = gameSrc.indexOf('const _TUTORIAL_STEPS = [');
assert(start >= 0, 'Debe existir _TUTORIAL_STEPS');
const end = gameSrc.indexOf('];', start);
assert(end > start, 'No se pudo cerrar _TUTORIAL_STEPS');
const stepsBlock = gameSrc.slice(start, end);
assert.strictEqual((stepsBlock.match(/icon:/g) || []).length, 4, 'El tutorial debe tener 4 pasos');
assert(stepsBlock.includes('Cuatro senderos para subir'), 'Falta el paso de los cuatro caminos');
assert(stepsBlock.includes('Altar:'), 'Falta el Altar como cuarto camino');
assert(stepsBlock.includes('2 objetos por piso'), 'Falta el límite de 2 compras en el tutorial');
assert(stepsBlock.includes('80 🪙 (25%)') || stepsBlock.includes('80 🪙'), 'Falta el coste/probabilidad del Yunque en el tutorial');

// 2. El botón del modal anuncia 4 pasos desde el inicio
assert(htmlSrc.includes('SIGUIENTE (1/4)'), 'El botón inicial debe indicar 4 pasos');

// 3. Estilos nuevos del tutorial
assert(cssSrc.includes('.frt-grid-list'), 'Faltan estilos .frt-grid-list');
assert(cssSrc.includes('.frt-list-row'), 'Faltan estilos .frt-list-row');

// 4. Las tarjetas de la recompensa post-combate explican costes y límites
assert(gameSrc.includes('sana el 30% de tu salud máxima') === false, 'No debe quedar la descripción ambigua antigua');
assert(gameSrc.includes('+15 HP y +10 Escudo'), 'Falta el detalle exacto de la Hoguera');
assert(gameSrc.includes('2 compras por piso'), 'Falta el límite de compras en la tarjeta del Bazar');
assert(gameSrc.includes('80 🪙 (25%)'), 'Falta la opción de Oro con su probabilidad');
assert(gameSrc.includes('100 🪙 + 15 💀 (45%)'), 'Falta la opción híbrida con su probabilidad');
assert(gameSrc.includes('30 💀 (60%)'), 'Falta la opción de Criptas con su probabilidad');
assert(gameSrc.includes('Si fallas, pierdes la apuesta'), 'Falta advertir la pérdida de la apuesta');

// 5. Documentación de la Fase 5
assert(readmeSrc.includes('Fase 5.2'), 'README debe documentar la Fase 5.2');
assert(readmeSrc.includes('Fase 5.3'), 'README debe documentar la Fase 5.3');
assert(readmeSrc.includes('Fase 5.4'), 'README debe documentar la Fase 5.4');

console.log('PASS: tutorial de 4 pasos, límites y costes de eventos verificados.');