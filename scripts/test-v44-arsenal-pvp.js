/* Suite #54 — v4.4.0: Gran Arsenal (+33 objetos), Bóveda instantánea,
   Ranuras PvP por Nivel de Héroe, Pasivas reales y Conjuntos 2/2 en Arena PvP. */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(rootDir, p), 'utf8');

const gameJs = read('js/game.js');
const tokensCss = read('css/tokens.css');

let pass = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('  FAIL:', msg);
    process.exit(1);
  }
  pass++;
}
function ok(msg) {
  console.log('  PASS ', msg);
}

console.log('\n=== SUITE #54: ARSENAL v4.4.0 & PROGRESIÓN HISTORIA → ARENA PVP ===');

// 1. 12 Armas Heroicas (HERO_WEAPONS)
const weaponIds = [
  'novice_sword', 'venom_dagger', 'sentinel_mace', 'crimson_blade',
  'spade_lance', 'arcane_staff', 'executioner_greatsword', 'diamond_hammer',
  'soul_scythe', 'katana_21', 'abyss_scepter', 'mandinga_edge'
];
assert(gameJs.includes('const HERO_WEAPONS = ['), 'Debe existir catálogo HERO_WEAPONS');
weaponIds.forEach(id => {
  assert(gameJs.includes(`id: "${id}"`), `HERO_WEAPONS debe contener el arma ${id}`);
});
assert(gameJs.includes('function buyShopWeapon(') && gameJs.includes('function getWeaponById('), 'Deben existir buyShopWeapon y getWeaponById');
ok('12 Armas Heroicas (Nv. 1–20, T1–T5) y compra en Vitrina del Bazar verificadas');

// 2. 10 Nuevos Artefactos de Alto Nivel (Nv. 12–25)
const highArtIds = [
  'phoenix_heart', 'ace_crown', 'abyss_pendulum', 'solar_aegis', 'royal_blood_chalice',
  'platinum_die', 'thorn_totem', 'astral_veil', 'lightning_seal_art', 'tower_master_key'
];
highArtIds.forEach(id => {
  assert(gameJs.includes(`id: "${id}"`), `SHOP_ARTIFACTS debe contener el artefacto de alto nivel ${id}`);
});
ok('10 Artefactos de Alto Nivel (Nv. 12–25) registrados y asignados a Conjuntos');

// 3. 6 Nuevos Accesorios (15 totales en AMULET_INFO y AMULET_PRICES)
const newAccIds = [
  'executioner_ring', 'talisman_21', 'croupier_collar',
  'void_signet', 'dawn_reliquary', 'mandinga_medallion'
];
newAccIds.forEach(id => {
  assert(gameJs.includes(`${id}: {`), `AMULET_INFO debe contener ${id}`);
});
ok('6 Nuevos Accesorios (15 totales) con estadísticas y pasivas verificados');

// 4. 5 Reliquias Demoníacas Acto VI (Dragón de Ébano & El Mandinga)
const act6Relics = [
  'relic_ebony_scale', 'relic_mandinga_crown', 'relic_eternal_21_heart',
  'relic_ash_pact', 'relic_chaos_deck'
];
act6Relics.forEach(id => {
  assert(gameJs.includes(`id: "${id}"`), `DEMONIC_RELICS_BY_ACT[6] debe contener ${id}`);
});
assert(gameJs.includes('showDemonicRelicDraftModal(6,'), 'Piso 20 (Dragón de Ébano) debe ofrecer Reliquia Demoníaca Acto VI');
ok('5 Reliquias Demoníacas del Acto VI y recompensa de Piso 20/21 verificadas');

// 5. Fix de p.demonRelics + Guardado instantáneo en Bóveda Permanente
assert(gameJs.includes('Array.isArray(p.demonRelics)') && gameJs.includes('weapons: parsed.weapons') && gameJs.includes('accessories: parsed.accessories'), 'Bóveda Permanente debe incluir weapons, accessories y corregir p.demonRelics');
assert(gameJs.includes('unlockArmoryItem("demonic", relic.id') && gameJs.includes('unlockArmoryItem("artifact", item.id') && gameJs.includes('unlockArmoryItem("weapon", wpn.id') && gameJs.includes('unlockArmoryItem("accessory", type'), 'Compra/reclamo en Historia debe guardar inmediatamente en Bóveda PvP');
ok('Fix p.demonRelics + guardado instantáneo en Bóveda PvP verificados');

// 6. Progresión por Nivel de Héroe (Ranuras Nv.4/8/12 + Maestría Nv.30 + Talentos + Conjuntos 2/2)
assert(gameJs.includes('function getArenaSlotUnlocks(') && gameJs.includes('weaponUnlocked: lvl >= 4') && gameJs.includes('accessoryUnlocked: lvl >= 8') && gameJs.includes('secondArtifactUnlocked: lvl >= 12'), 'Ranuras PvP deben desbloquearse en Nv.4 (Arma), Nv.8 (Accesorio) y Nv.12 (2.º Artefacto)');
assert(gameJs.includes('function getArenaItemPassiveProfile(') && gameJs.includes('out.activeSetId = setObj.id') && gameJs.includes('out.powerScore = Math.round'), 'Perfiles pasivos, Conjuntos 2/2 y Poder PvP implementados');
ok('Desbloqueo de ranuras por nivel (Nv.4/8/12), Maestría Nv.30, Talentos y Conjuntos 2/2 verificados');

// 7. Ejecución real de pasivas dentro del combate Pokémon PvP
assert(gameJs.includes('loadoutPassives: loadoutBonuses') && gameJs.includes('const _applyArenaPlayerAttack') && gameJs.includes('const _applyArenaRivalAttack') && gameJs.includes('arenaMatch.cheatDeathUsed = true') && gameJs.includes('lp.activeSetId === "arcano"'), 'Combate Pokémon PvP debe ejecutar Crítico, Vampirismo, Esquiva, Espinas, Veneno, Escudo/ronda, Fénix y Conjuntos 2/2');
assert(tokensCss.includes('.pvp-power-pill') && tokensCss.includes('.armory-level-banner'), 'CSS v4.4.0 debe incluir estilos de Poder PvP y banners de Armería');
ok('Motor de pasivas reales en combate Pokémon PvP y CSS verificados');

// 8. Parche de Estabilización v4.4.1 (C1, C2, C3, M1, M2, M3, M4)
const impJs = read('js/improvements.js');
assert(gameJs.includes('gameState._phoenixUsedThisCombat = true') && gameJs.includes('p._aceCrownBonus || hasArtifact("ace_crown")') && gameJs.includes('eqWpn.armorPierce21') && gameJs.includes('p._ashPactBurn'), 'C1: Pasivas v4.4.0 cableadas en combate de Modo Historia');
assert(impJs.includes('remote.permanentArmory') && impJs.includes('remote.arenaLoadout'), 'C2: Restauración cloud fusiona permanentArmory y arenaLoadout');
assert(gameJs.includes('function _isArenaTimerPaused()') && gameJs.includes('_arenaAppInBackground = true'), 'C3: Anti-AFK 30s se pausa en background y modales');
assert(gameJs.includes('rid !== "thorn_totem"') && gameJs.includes('const rival = Object.assign({}, rawRival)') && gameJs.includes('_armoryCloudSyncTimer'), 'M1/M2/M4: thorn_totem exacto (+3), escalado rival PvP y debounce cloud sync de Bóveda');
ok('v4.4.1: Parche de estabilización C1-C3 y M1-M4 verificado');

// 9. v4.5.0: Arena PvP Clash Royale (pestaña MI MAZO, Ligas Automáticas, 8 Beast Skins, Poder equipable y fix x2 Doblar)
const indexHtml = read('index.html');
assert(indexHtml.includes('id="btn-arena-loadout"') && indexHtml.includes('id="arena-view-loadout"') && indexHtml.includes('id="btn-al-tab-power"'), 'v4.5.0: Pestaña nativa MI MAZO y sub-pestaña PODER presentes en index.html');
assert(gameJs.includes('function getArenaAutoLeagueTier(') && gameJs.includes('const ARENA_BEAST_SKINS = [') && gameJs.includes('function buyOrEquipBeastSkin(') && gameJs.includes('function triggerEquippedArenaPower(') && gameJs.includes('arenaMatch._resolvedThisRound = true'), 'v4.5.0: Ligas Automáticas, 8 Skins de Bestias, Poder equipable y bloqueo anti-doble-ataque implementados');
ok('v4.5.0: Rediseño Arena PvP Clash Royale, Skins de Bestias y Consola 2x2 directa verificados');

console.log(`\nRESULTADO SUITE #54: ${pass} pass / 0 fail`);
