// Test: activación y recompensas del catálogo de 25 logros (Fase 5.1)
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log("Iniciando test: Logros activos y sus recompensas...");

const gameSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
const impSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'improvements.js'), 'utf8');

// 1. Tabla de recompensas con una entrada por logro
assert(gameSrc.includes('const ACHIEVEMENT_REWARDS = {'), 'Debe existir la tabla ACHIEVEMENT_REWARDS');

const rewardsMatch = gameSrc.match(/const\s+ACHIEVEMENT_REWARDS\s*=\s*\{([\s\S]*?)\n  \};/);
assert(rewardsMatch, 'No se pudo leer el objeto ACHIEVEMENT_REWARDS');

const rewards = [];
const rewardRe = /^\s*([a-z0-9_]+):\s*(\d+),?/gm;
let match;
while ((match = rewardRe.exec(rewardsMatch[1])) !== null) {
  rewards.push({ id: match[1], amount: Number(match[2]) });
}
assert.strictEqual(rewards.length, 25, `Debe haber 25 recompensas (encontradas: ${rewards.length})`);
assert(rewards.every(r => r.amount > 0), 'Toda recompensa de logro debe ser mayor que cero');

const rewardMap = Object.fromEntries(rewards.map(r => [r.id, r.amount]));

// 2. El catálogo tiene 25 logros y todos tienen recompensa
const catalogStart = gameSrc.indexOf('const ACHIEVEMENTS_CATALOG = [');
assert(catalogStart >= 0, 'Debe existir ACHIEVEMENTS_CATALOG');
const catalogEnd = gameSrc.indexOf('];', catalogStart);
assert(catalogEnd > catalogStart, 'No se pudo cerrar el catálogo de logros');
const catalogBlock = gameSrc.slice(catalogStart, catalogEnd);
const catalogIds = [...catalogBlock.matchAll(/id:\s*"([^"]+)",\s*family:/g)].map(m => m[1]);
assert.strictEqual(catalogIds.length, 25, `El catálogo debe tener 25 logros (encontrados: ${catalogIds.length})`);
catalogIds.forEach(id => {
  assert(rewardMap[id] > 0, `Falta la recompensa del logro ${id}`);
});

// 3. Los disparadores de los cinco ámbitos existen en el motor
const hooks = [
  'unlockAchievement("combat_overkill")',
  'unlockAchievement("combat_first_bj")',
  'unlockAchievement("combat_five_card")',
  'unlockAchievement("combat_perfect_21")',
  'unlockAchievement("combat_untouchable")',
  'unlockAchievement("tower_first_step")',
  'unlockAchievement("tower_midway")',
  'unlockAchievement("tower_conqueror")',
  'unlockAchievement("tower_nightmare")',
  'unlockAchievement("tower_dragon_slayer")',
  'unlockAchievement("eco_big_spender")',
  'unlockAchievement("col_first_loot_card")',
  'unlockAchievement("col_full_loot_deck")',
  'unlockAchievement("col_relic_collector")',
  'unlockAchievement("arena_first_win")',
  'unlockAchievement("arena_sudden_death")',
  'unlockAchievement("arena_trophy_1500")',
  'unlockAchievement("daily_first_login")',
  'unlockAchievement("daily_streak_3")'
];
hooks.forEach(hook => {
  assert(gameSrc.includes(hook) || impSrc.includes(hook), `Falta el gancho de logro: ${hook}`);
});

// 4. Contadores y comprobaciones específicas
assert(gameSrc.includes('function checkAchievements()'), 'Debe existir checkAchievements()');
assert(gameSrc.includes('window.checkAchievements = checkAchievements;'), 'checkAchievements() debe exponerse en window');
assert(gameSrc.includes('function checkFloorAchievements'), 'Debe existir checkFloorAchievements()');
assert(gameSrc.includes('function checkTowerCompletionAchievements'), 'Debe existir checkTowerCompletionAchievements()');
assert(gameSrc.includes('gameState._assaultDamageDealt'), 'Debe contar el daño de cada asalto');
assert(gameSrc.includes('gameState._floorDamageTaken'), 'Debe contar el daño recibido del piso');
assert(gameSrc.includes('gameState._cardsDrawnThisHand'), 'Debe contar las cartas pedidas en la mano');
assert(gameSrc.includes('gameState._hasBoughtShopItem'), 'Debe marcar la compra del Bazar');
assert(gameSrc.includes('ACHIEVEMENT_REWARDS[ach.id]'), 'El desbloqueo debe consultar la recompensa');
assert(gameSrc.includes('if (unlocked[achId]) return;'), 'Un logro no debe otorgarse dos veces');

// 5. El login diario activa sus dos logros y pasa por el mismo motor de logros
assert(impSrc.includes('window.checkAchievements()'), 'El login diario debe revisar logros');
assert(impSrc.includes('window.unlockAchievement("daily_first_login")'), 'El login diario debe desbloquear daily_first_login');
assert(impSrc.includes('window.unlockAchievement("daily_streak_3")'), 'El login diario debe desbloquear daily_streak_3');

console.log("PASS: 25 logros con recompensas, disparadores y deduplicación verificados.");