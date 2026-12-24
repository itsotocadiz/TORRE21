// Test runtime: verifica que un logro real se desbloquea, entrega su recompensa
// y no se repite. Carga js/game.js con un entorno mínimo (como test-audio-integration).
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Iniciando test runtime: Logros y Criptas...');

const mockEl = () => ({
  classList: { add: () => {}, remove: () => {}, contains: () => true },
  innerHTML: '', innerText: '', className: '', dataset: {}, style: {}, value: '',
  children: [], firstChild: null, scrollTop: 0, scrollHeight: 0,
  appendChild: () => {}, removeChild: () => {}, addEventListener: () => {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 })
});

global.window = {
  addEventListener: () => {},
  AudioContext: function () {
    return {
      state: 'running', currentTime: 0, sampleRate: 44100, destination: {},
      createOscillator: () => ({ connect: () => {}, start: () => {}, stop: () => {}, frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, type: '' }),
      createGain: () => ({ gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {}, cancelScheduledValues: () => {} }, connect: () => {} }),
      createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
      createBufferSource: () => ({ connect: () => {}, start: () => {}, stop: () => {}, buffer: null, loop: false, onended: null }),
      createBiquadFilter: () => ({ connect: () => {}, frequency: { setValueAtTime: () => {} }, Q: { setValueAtTime: () => {} }, type: '' }),
      resume: () => Promise.resolve(), suspend: () => Promise.resolve(),
      decodeAudioData: (b, ok) => { if (ok) ok({ duration: 1 }); return Promise.resolve({ duration: 1 }); }
    };
  }
};
global.document = {
  getElementById: () => mockEl(),
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => mockEl(),
  body: { classList: { add: () => {}, remove: () => {} } },
  visibilityState: 'visible'
};
global.localStorage = { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
global.alert = () => {};

require('../js/improvements.js');
require('../js/game.js');
for (const [k, v] of Object.entries(global.window)) {
  if (typeof v === 'function' && global[k] === undefined) global[k] = v;
}

const api = global.window;
const gs = api.gameState;
assert(gs, 'game.js debe exponer window.gameState');
assert(typeof api.checkAchievements === 'function', 'Debe exponer window.checkAchievements');
assert(typeof api.unlockAchievement === 'function', 'Debe exponer window.unlockAchievement');

const storage = {
  clearAch() {
    localStorage.removeItem('bj_achievements_v1');
    localStorage.removeItem('bj_crypt_coins');
  },
  crypt() { return parseInt(localStorage.getItem('bj_crypt_coins') || '0', 10) || 0; },
  unlocked(id) {
    try { return !!(JSON.parse(localStorage.getItem('bj_achievements_v1') || '{}')[id]); }
    catch (_) { return false; }
  },
  all() { try { return JSON.parse(localStorage.getItem('bj_achievements_v1') || '{}'); } catch (_) { return {}; } }
};

// Reset del estado de run y de logros
gs.floor = 1;
gs.gold = 0;
gs.runStats = {};
gs._assaultDamageDealt = 0;
gs._floorDamageTaken = 0;
gs._cardsDrawnThisHand = 0;
gs._hasBoughtShopItem = false;
gs.player = gs.player || {};
gs.player.score = 0;
gs.player.bust = false;
gs.player.relics = [];
gs.player.blackjack = false;
storage.clearAch();
localStorage.setItem('bj_crypt_coins', '0');

// 1. Oro alto: desbloquea logros económicos y entrega sus Criptas
gs.gold = 50;
api.checkAchievements();
assert(storage.unlocked('eco_first_gold'), 'gold>=50 debe desbloquear eco_first_gold');
assert.strictEqual(storage.crypt(), 5, 'eco_first_gold debe entregar +5 Criptas');
gs.gold = 250;
api.checkAchievements();
assert(storage.unlocked('eco_hoarder'), 'gold>=200 debe desbloquear eco_hoarder');
assert.strictEqual(storage.crypt(), 25, '5 (oro) + 15 (hoarder) + 5 (primeras Criptas)');

// 2. Criptas: desbloquea los umbrales de Criptas
localStorage.setItem('bj_crypt_coins', '100');
api.checkAchievements();
assert(storage.unlocked('eco_first_crypt'), 'cripts>0 debe desbloquear eco_first_crypt');
assert(storage.unlocked('eco_crypt_rich'), 'cripts>=100 debe desbloquear eco_crypt_rich');

// 3. Recompensa de un logro concreto: 15 Criptas y deduplicación
const combo = api.ACHIEVEMENTS_CATALOG.find(a => a.id === 'combat_perfect_21');
assert(combo, 'combat_perfect_21 debe existir en el catálogo');
const cryptBefore = storage.crypt();
api.unlockAchievement(combo.id);
assert(storage.unlocked('combat_perfect_21'), 'combat_perfect_21 debe desbloquearse');
assert.strictEqual(storage.crypt(), cryptBefore + 15, 'combat_perfect_21 debe dar +15 Criptas');
api.unlockAchievement(combo.id);
assert.strictEqual(storage.crypt(), cryptBefore + 15, 'un logro ya desbloqueado no debe dar Criptas otra vez');

// 4. Mano de cinco cartas
gs._cardsDrawnThisHand = 5;
gs.player.bust = false;
api.checkAchievements();
assert(storage.unlocked('combat_five_card'), '5 cartas sin bust debe desbloquear combat_five_card');

// 5. Daño de asalto y blackjack
gs._assaultDamageDealt = 40;
api.checkAchievements();
assert(storage.unlocked('combat_overkill'), 'daño>=40 debe desbloquear combat_overkill');
gs.runStats.blackjacks = 1;
api.checkAchievements();
assert(storage.unlocked('combat_first_bj'), '1 blackjack debe desbloquear combat_first_bj');

// 6. Elazar del piso y progreso de la Torre
gs._floorDamageTaken = 0;
gs.floor = 1;
api.checkFloorAchievements(true);
assert(storage.unlocked('tower_first_step'), 'piso 1 sin daño debe desbloquear tower_first_step');
assert(storage.unlocked('combat_untouchable'), 'piso sin daño debe desbloquear combat_untouchable');
gs.floor = 7;
api.checkFloorAchievements(true);
assert(storage.unlocked('tower_midway'), 'piso 7 debe desbloquear tower_midway');

// 7. Completar la Torre
gs.floor = 21;
gs.diff = 'normal';
api.checkTowerCompletionAchievements();
assert(storage.unlocked('tower_conqueror'), 'piso 21 debe desbloquear tower_conqueror');
gs.diff = 'nightmare';
api.checkTowerCompletionAchievements();
assert(storage.unlocked('tower_nightmare'), 'dificultad Pesadilla debe desbloquear tower_nightmare');

// 8. Bazar y reliquias
gs._hasBoughtShopItem = true;
gs.player.relics = ['relic_test'];
api.checkAchievements();
assert(storage.unlocked('eco_big_spender'), 'compra en el Bazar debe desbloquear eco_big_spender');
assert(storage.unlocked('col_relic_collector'), 'tener reliquias debe desbloquear col_relic_collector');

// 9. Cartas de botín permanentes
const extraKey = 'blackjack_persistent_extra_cards';
const extra = JSON.parse(localStorage.getItem(extraKey) || '[]');
if (Array.isArray(extra) && extra.length < 6) {
  for (let i = extra.length; i < 6; i++) extra.push({ id: `test_card_${i}`, name: `Carta ${i}`, value: 5, cost: 1 });
  localStorage.setItem(extraKey, JSON.stringify(extra));
}
api.checkAchievements();
assert(storage.unlocked('col_full_loot_deck'), '6 cartas permanentes deben desbloquear col_full_loot_deck');

console.log('PASS runtime: desbloqueo, recompensas, deduplicación y disparadores reales OK.');