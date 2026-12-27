"use strict";
/**
 * Suite #52 — v3.0.0 Release Candidate (Plan Maestro Pre-Lanzamiento)
 * Verifica las 4 Fases:
 *  - Fase 1: Dragón de Ébano P.20, Infinito P.22+, reset Mutadores del Abismo,
 *            Normal P.7-9, Mythic/Nightmare P.5+, Velo de Almas (Nigromante), tope club_jack_thief.
 *  - Fase 2: Altar de Prestigio Infinito, 6 Títulos de Maestría, Liga Leyenda PvP (>2400 pts) y Temporadas.
 *  - Fase 3: Piso tipográfico móvil >=11px, Toggle Inicio Rápido de Piso, Exportar/Importar Respaldo JSON.
 *  - Fase 4: Gestor seguro de timers de escena, Pixel Art en Bazar/Campamento y versionado v3.0.0 / versionCode 62.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const gameJs = fs.readFileSync(path.join(root, "js/game.js"), "utf8");
const impJs = fs.readFileSync(path.join(root, "js/improvements.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
const tokensCss = fs.readFileSync(path.join(root, "css/tokens.css"), "utf8");
const pkgJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const gradleTxt = fs.readFileSync(path.join(root, "android/app/build.gradle"), "utf8");

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error("  [FAIL]", msg);
  }
}

function extractBlock(src, anchor) {
  const idx = src.indexOf(anchor);
  if (idx === -1) return "";
  let depth = 0, started = false, end = idx;
  for (let i = idx; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") { depth++; started = true; }
    else if (ch === "}") {
      depth--;
      if (started && depth === 0) { end = i + 1; break; }
    }
  }
  return src.slice(idx, end);
}

console.log("=== TEST SUITE #52: v3.0.0 RELEASE CANDIDATE ===");

// 1. Versionado sincronizado >= v3.0.0 / versionCode >= 62
const vTag = "v" + pkgJson.version;
const vcM = gradleTxt.includes('versionCode (System.getenv("VERSION_CODE")');
assert(/^[3-9]\.\d+\.\d+$/.test(pkgJson.version), `package.json debe estar en >=3.x.x (actual: ${pkgJson.version})`);
assert(gameJs.includes(`GAME_VERSION = "${vTag}"`), `js/game.js GAME_VERSION debe ser ${vTag}`);
assert(impJs.includes(`IMPROVEMENTS_VERSION = "${vTag}"`), `js/improvements.js IMPROVEMENTS_VERSION debe ser ${vTag}`);
assert(indexHtml.includes(`content="${vTag} (BUILD `), `index.html meta version debe reflejar ${vTag}`);
assert(Boolean(vcM && gradleTxt.includes(': 74)')) && gradleTxt.includes(`versionName "${pkgJson.version}"`), "build.gradle debe tener versionCode por defecto >= 62 y versionName sincronizado");

// 2. Fase 1: Dragón de Ébano P.20 y Modo Infinito P.22+
const dragonMatch = gameJs.match(/Dragón de Ébano[\s\S]{0,160}?hp:\s*(\d+),\s*pwr:\s*(\d+),\s*def:\s*(\d+)/);
assert(Boolean(dragonMatch), "Dragón de Ébano debe existir con hp/pwr/def");
if (dragonMatch) {
  assert(Number(dragonMatch[1]) >= 220, `Dragón de Ébano HP >= 220 (actual: ${dragonMatch[1]})`);
  assert(Number(dragonMatch[2]) >= 26, `Dragón de Ébano PWR >= 26 (actual: ${dragonMatch[2]})`);
  assert(Number(dragonMatch[3]) >= 8, `Dragón de Ébano DEF >= 8 (actual: ${dragonMatch[3]})`);
}
assert(gameJs.includes("endlessHpMult = 1 + (over * 0.085)"), "initEnemyForCombat debe aplicar escalado exponencial P.22+");
assert(gameJs.includes("highDiffPwr"), "initEnemyForCombat debe aplicar escalado Mythic/Nightmare desde P.5+");
assert(gameJs.includes('minFloorForShield = (diffKey === "normal") ? 10 : 4') && gameJs.includes("gameState.floor === 9"), "Curva Normal P.7-9 suavizada (escudo desde P.10, 2a oleada P.9 reducida)");

// 3. Reset de Mutadores del Abismo antes del check floor > 21
const initFloorStart = gameJs.indexOf("async function initFloor()");
const initFloorEnd = gameJs.indexOf("function showCombatStartPrompt()");
const initFloorCode = (initFloorStart > 0 && initFloorEnd > initFloorStart) ? gameJs.slice(initFloorStart, initFloorEnd) : "";
const idxReset = initFloorCode.indexOf("p._spadesEclipseBonus = 0;");
const idxFloor21Mut = initFloorCode.indexOf("if (gameState.floor > 21)", idxReset);
assert(idxReset > 0 && idxFloor21Mut > idxReset && (idxFloor21Mut - idxReset) < 120, "Mutadores del Abismo deben resetearse siempre justo antes de if (gameState.floor > 21)");

// 4. Pasiva Velo de Almas del Nigromante y tope de club_jack_thief
assert(initFloorCode.includes("Velo de Almas"), "Nigromante debe recibir +6 Escudo espectral (Velo de Almas) en initFloor");
assert(gameJs.includes("Velo de Almas (+3 HP/Escudo al ganar con 19-21)"), "Nigromante debe drenar +3 HP/Escudo en manos 19-21");
assert(gameJs.includes("_clubJackCryptsThisRun") && gameJs.includes("Math.min(3, Math.max(0, 30 - gainedSoFar))"), "club_jack_thief debe tener tope de +3 💀 por baja y máx +30 💀/run");

// 5. Fase 2: Altar de Prestigio Infinito & Liga Leyenda PvP (ejecución real en VM)
const store = {};
const mockStorage = {
  get length() { return Object.keys(store).length; },
  key(i) { return Object.keys(store)[i] || null; },
  getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
  setItem(k, v) { store[k] = String(v); },
  removeItem(k) { delete store[k]; }
};
let cryptBalance = 1000;
const toasts = [];
let confirmPayload = null;
const ctx = vm.createContext({
  window: {},
  document: {
    getElementById: () => null,
    addEventListener: () => {}
  },
  localStorage: mockStorage,
  GAME_VERSION: "v3.0.0",
  HERO_DATA: {
    knight: { name: "Caballero", img: "k.svg" },
    rogue: { name: "Pícaro", img: "r.svg" },
    monk: { name: "Monje", img: "m.svg" },
    necromancer: { name: "Nigromante", img: "n.svg" }
  },
  getPlayerCryptCoins: () => cryptBalance,
  addPlayerCryptCoins: (n) => { cryptBalance += n; },
  spendPlayerCryptCoins: (n) => { if (cryptBalance < n) return false; cryptBalance -= n; return true; },
  showGameToast: (msg, type) => toasts.push({ msg, type }),
  showGameConfirm: (opts) => { confirmPayload = opts; },
  renderPixelItemIcon: (i) => `[${i}]`,
  setTimeout, clearTimeout, console
});

// Extraer bloque Liga Leyenda + bloque final v3.0.0
const leagueStart = gameJs.indexOf("const ARENA_LEAGUES = [");
const leagueEnd = gameJs.indexOf("function openArenaPvpModal()");
const v3Start = gameJs.indexOf("/* ============================================================\n   v3.0.0 RC — GESTOR SEGURO");
assert(leagueStart > 0 && leagueEnd > leagueStart, "Bloque ARENA_LEAGUES / Liga Leyenda encontrado");
assert(v3Start > 0, "Bloque v3.0.0 RC encontrado en js/game.js");

vm.runInContext(gameJs.slice(leagueStart, leagueEnd), ctx);
vm.runInContext(gameJs.slice(v3Start), ctx);

// Probar Liga Leyenda infinita
const lg2399 = ctx.getArenaLeagueInfo(2399);
const lg2400 = ctx.getArenaLeagueInfo(2400);
const lg2700 = ctx.getArenaLeagueInfo(2700);
const lg3300 = ctx.getArenaLeagueInfo(3300);
assert(lg2399.current.id === "master", "2399 pts sigue siendo Liga Maestro");
assert(lg2400.isLegend === true && lg2400.current.name === "LIGA LEYENDA I" && lg2400.next.min === 2700, "2400 pts activa LIGA LEYENDA I -> siguiente 2700");
assert(lg2700.current.name === "LIGA LEYENDA II" && lg2700.next.min === 3000, "2700 pts activa LIGA LEYENDA II");
assert(lg3300.current.name === "LIGA LEYENDA IV", "3300 pts activa LIGA LEYENDA IV");

// Probar hitos Leyenda (+25 💀) y cierre de temporada
const bonus2700 = ctx.claimArenaLeagueMilestones(2700);
assert(bonus2700 >= 25, `Hito 2700 pts otorga al menos +25 💀 (otorgó ${bonus2700})`);
mockStorage.setItem("blackjack_arena_trophies", "2750");
ctx.closeArenaSeason();
assert(confirmPayload && typeof confirmPayload.onConfirm === "function", "closeArenaSeason usa showGameConfirm (sin confirm nativo)");
const cryptBeforeSeason = cryptBalance;
confirmPayload.onConfirm();
assert(mockStorage.getItem("blackjack_arena_trophies") === "1500", "Cerrar temporada reinicia trofeos a 1500 (Liga Oro)");
assert(cryptBalance === cryptBeforeSeason + 100, "Cerrar temporada otorga +100 💀");
assert(ctx.getArenaSeasonsHistory().length === 1, "Temporada cerrada se guarda en historial torre21_arena_seasons");

// Probar Altar de Prestigio Infinito y Títulos
assert(Array.isArray(ctx.window.PRESTIGE_TITLES) && ctx.window.PRESTIGE_TITLES.length === 6, "Deben existir exactamente 6 Títulos de Maestría de Cuenta");
assert(ctx.getPrestigeCostForRank(0) === 150 && ctx.getPrestigeCostForRank(1) === 300, "Coste de Prestigio crece 150 -> 300 -> 450...");
const cryptBeforeUp = cryptBalance;
const upOk = ctx.upgradeHeroPrestige("knight");
assert(upOk === true && cryptBalance === cryptBeforeUp - 150, "Ascender Prestigio ★1 cobra exactamente 150 💀");
const bon1 = ctx.getPrestigeBonuses("knight");
assert(bon1.rank === 1 && bon1.startGold === 5 && Math.abs(bon1.expMult - 1.02) < 1e-6 && bon1.luckBonus === 1, "Bonos Prestigio ★1: +5 Oro, +2% EXP, +1% Suerte");
const titleOk = ctx.unlockOrEquipAccountTitle("herald_dawn");
assert(titleOk === true && ctx.getHeroPrestigeData().equippedTitle === "herald_dawn", "Desbloquear y equipar Título cobra Criptas y equipa");
assert(gameJs.includes("prestigeGoldBonus") && gameJs.includes("pBon.expMult") && gameJs.includes("pBon.luckBonus"), "Prestigio conectado en startGame, addHeroPermanentExp y recalculatePlayerStats");

// 6. Fase 3: Inicio Rápido de Piso & Exportar/Importar Respaldo JSON
assert(ctx.isFastFloorStartEnabled() === false, "Inicio Rápido desactivado por defecto");
ctx.toggleFastFloorStart(true);
assert(ctx.isFastFloorStartEnabled() === true, "toggleFastFloorStart activa el modo");
assert(initFloorCode.includes("isFastFloorStartEnabled()") && initFloorCode.includes("!isBossFloorNow"), "initFloor salta prompt solo en pisos no-Jefe");

const backup = ctx.buildSaveBackupPayload();
assert(backup.app === "TORRE21" && backup.keysCount >= 3, `buildSaveBackupPayload exporta claves reales (${backup.keysCount})`);
const badImport = ctx.importSaveBackupFromText("{bad json");
assert(badImport.ok === false, "importSaveBackupFromText rechaza JSON inválido sin lanzar excepción");
const foreignImport = ctx.importSaveBackupFromText(JSON.stringify({ app: "OTRO", data: { bj_x: "1" } }));
assert(foreignImport.ok === false, "importSaveBackupFromText rechaza JSON de otra app");
const goodImport = ctx.importSaveBackupFromText(JSON.stringify(backup));
assert(goodImport.ok === true && goodImport.restored === backup.keysCount, "importSaveBackupFromText restaura todas las claves permitidas");

// 7. Fase 4: Timers seguros, Pixel Art, modales ocultos y piso tipográfico >=11px
let fired = false;
ctx.registerSceneTimer(() => { fired = true; }, 5000);
assert(ctx.window._sceneTimers.length === 1, "registerSceneTimer registra timer activo");
ctx.clearSceneTimers();
assert(ctx.window._sceneTimers.length === 0 && fired === false, "clearSceneTimers cancela timers pendientes");
assert(indexHtml.includes('id="screen-prestige-modal" class="overlay hidden'), "Modal Prestigio inicia oculto");
assert(indexHtml.includes('id="screen-backup-modal" class="overlay hidden'), "Modal Respaldo JSON inicia oculto");
assert(indexHtml.includes('id="btn-arena-close-season"') && indexHtml.includes('id="btn-fast-floor-toggle"'), "Botones de Temporada y Inicio Rápido presentes en HTML");
assert(tokensCss.includes("font-size: max(11px, 0.72rem) !important;"), "Piso tipográfico móvil >=11px definido en css/tokens.css");
assert(gameJs.includes("renderPixelItemIcon('potion'") && gameJs.includes("renderPixelItemIcon('chest'"), "Pestañas del Bazar usan iconos Pixel Art");

// 8. v3.1.0: Ataque simétrico, Derrota cinematográfica y 5 Cartas del Destino ("SHOW YOUR DESTINY")
assert(indexHtml.includes('id="player-intent-badge" class="player-intent-badge"'), "HTML incluye badge gemelo #player-intent-badge en columna del jugador");
assert(tokensCss.includes(".player-intent-badge") && tokensCss.includes("#dnd-tactical-odds-hud.dnd-tactical-odds-hud"), "CSS estiliza .player-intent-badge y oculta el bloque superior de ataque/crítico");
assert(gameJs.includes('document.getElementById("player-intent-badge")'), "updateTacticalOddsHUD actualiza #player-intent-badge");
assert(gameJs.includes('gameover-cinema-mode') && tokensCss.includes("#screen-event.gameover-cinema-mode"), "Pantalla de Derrota cinematográfica Gótica x Pixel Art activa");
assert(gameJs.includes("`${floor} / 21`") && !gameJs.includes("`${floor} / 13`"), "Resumen de Derrota muestra 21 pisos reales (sin 13 obsoleto)");
assert(indexHtml.includes('id="destiny-cards-stage"') && indexHtml.includes('id="destiny-banner-mk"'), "HTML incluye Altar de las 5 Cartas y banner SHOW YOUR DESTINY");
assert(gameJs.includes('playDestinyVoiceAnnouncer("SHOW YOUR DESTINY")') && gameJs.includes("window.pickDestinyCard = pickDestinyCard"), "Locutor SHOW YOUR DESTINY y pickDestinyCard integrados");

// Probar en VM buildDestinyDeck5 (exactamente 5 cartas: 3 live y 2 death)
const deckFnStart = gameJs.indexOf("function buildDestinyDeck5()");
const deckFnEnd = gameJs.indexOf("window.buildDestinyDeck5 = buildDestinyDeck5;");
const dCtx = vm.createContext({ window: {}, Math });
vm.runInContext(gameJs.slice(deckFnStart, deckFnEnd + 45), dCtx);
const sampleDeck = dCtx.window.buildDestinyDeck5();
assert(Array.isArray(sampleDeck) && sampleDeck.length === 5, "buildDestinyDeck5 genera exactamente 5 cartas");
assert(sampleDeck.filter(x => x === "live").length === 3, "buildDestinyDeck5 contiene exactamente 3 cartas VIVIR");
assert(sampleDeck.filter(x => x === "death").length === 2, "buildDestinyDeck5 contiene exactamente 2 cartas MUERTE");

// 9. v3.2.0: Escalado real de sellos Nv.1→3, mano blindada 5-9+ cartas, Muerte simple (1 consejo) y apuntes 10k
assert(gameJs.includes("window.getScaledSealDescription = getScaledSealDescription"), "getScaledSealDescription existe y está exportada");
assert(gameJs.includes("p._astralMult") && gameJs.includes("p._handDragonMult") && gameJs.includes("const rAdd = sealLvl;"), "Sellos astral, high_dragon y chronos escalan realmente con sealLvl");
assert(gameJs.includes("savePersistentDeckSeal(cid, seal)") && gameJs.includes("card-seal-lvl"), "upgradeCardSeal persiste sello mejorado y renderCards muestra ★2/★3");
assert(gameJs.includes("window.applyHandDensityClasses = applyHandDensityClasses") && tokensCss.includes(".cards-hand.hand-compact-7plus"), "Compresión dinámica de manos 4-9+ cartas activa en JS y CSS");
assert(gameJs.includes("go-single-tip") && gameJs.includes("go-stats-details"), "Pantalla de Muerte simplificada con 1 solo consejo y resumen colapsado");
assert(gameJs.includes("if (typeof gameState !== \"undefined\" && gameState.soundEnabled === false) return;"), "playDestinyVoiceAnnouncer respeta silencio total (Web Audio + voz)");
assert(gameJs.includes('document.querySelector("#title-nav-tabs, .title-nav-tabs")'), "applyGameLanguage corrige selector .title-nav-tabs para EN/ES");
assert(!indexHtml.includes("PISO 1 / 13") && !gameJs.includes("${gameState.floor}/13"), "Sin referencias residuales obsoletas a 13 pisos");
assert(indexHtml.includes("tut-quick-4-grid") && gameJs.includes("arena-tower-seal-tag"), "Tutorial resumen rápido 4 puntos y etiqueta ✨ TORRE en Arena PvP");

// Probar en VM getScaledSealDescription para Nv.1 vs Nv.2 vs Nv.3
const sealHelpersStart = gameJs.indexOf("function getSealLevel(seal)");
const sealHelpersEnd = gameJs.indexOf("window.getScaledSealDescription = getScaledSealDescription;");
const sCtx = vm.createContext({ window: {}, Math, resolveSealCanonicalId: (s) => s.id || s.type });
vm.runInContext(gameJs.slice(sealHelpersStart, sealHelpersEnd + 60), sCtx);
const dFury1 = sCtx.window.getScaledSealDescription({ id: "fury", level: 1 }, null);
const dFury2 = sCtx.window.getScaledSealDescription({ id: "fury", level: 2 }, null);
const dFury3 = sCtx.window.getScaledSealDescription({ id: "fury", level: 3 }, null);
const dMidas1 = sCtx.window.getScaledSealDescription({ id: "high_midas", level: 1 }, null);
const dMidas3 = sCtx.window.getScaledSealDescription({ id: "high_midas", level: 3 }, null);
assert(dFury1.includes("+5") && dFury2.includes("+8") && dFury3.includes("+12"), `Furia escala Nv.1->2->3 (${dFury1} | ${dFury2} | ${dFury3})`);
assert(dMidas1.includes("+20 Oro") && dMidas3.includes("+46 Oro"), `Midas escala Nv.1->3 (${dMidas1} | ${dMidas3})`);

// 10. v3.3.0: Arena PvP desbloqueada, pestañas Crónica/Inspect, timing Siguiente Mano, Crítico/Esquiva, Mercader Fantasma, Duende Ladrón y Apuesta del Destino
assert(tokensCss.includes(".arena-coin-box.hidden") && tokensCss.includes("display: none !important;"), "CSS corrige .arena-coin-box.hidden para desbloquear Arena PvP");
const ovIdx = indexHtml.indexOf('id="modal-overdrive-picker"');
const outIdx = indexHtml.indexOf('id="modal-arena-match-outcome"');
assert(ovIdx > 0 && outIdx > ovIdx && /<\/div>\s*<\/div>/.test(indexHtml.slice(ovIdx, outIdx)), "#modal-arena-match-outcome ya no está atrapado dentro de #modal-overdrive-picker");
assert(indexHtml.includes('id="inspect-tabs-nav"') && indexHtml.includes('id="chronicle-tabs-nav"') && indexHtml.includes('id="chronicle-cards-panel"'), "Pestañas limpias presentes en Inspección y Crónica");
assert(gameJs.includes("window.switchInspectTab = switchInspectTab") && gameJs.includes("window.switchChronicleTab = switchChronicleTab"), "Funciones switchInspectTab y switchChronicleTab exportadas");
assert(gameJs.includes("window.waitForCombatMessagesToFinish = waitForCombatMessagesToFinish") && gameJs.includes("await waitForCombatMessagesToFinish();"), "Timing sincronizado espera a terminar todos los mensajes de ataque");
assert(gameJs.includes("const isCrit = isNaturalBJ || Boolean(p.skillActive_vorpal)"), "Crítico 100% garantizado en Blackjack Natural y Ejecución Vorpal");
assert(gameJs.includes("const effectiveDodge = Math.min(50, Math.max(0, (p.dodgeChance || 0) + bonusTempDodge));"), "Esquivar unificado en 1 sola tirada honesta (cap 50%)");
assert(gameJs.includes("window.PHANTOM_MERCHANT_OFFERS = PHANTOM_MERCHANT_OFFERS") && indexHtml.includes('id="screen-phantom-merchant"'), "Mercader Fantasma integrado reemplazando Pacto del Abismo en la run");
assert(gameJs.includes("window.maybeInjectTreasureGoblin = maybeInjectTreasureGoblin") && gameJs.includes("if (e && e.isTreasureGoblin)"), "Duende Ladrón bonus sin riesgo de muerte integrado");
assert(gameJs.includes("window.WHEEL_BET_TIERS = WHEEL_BET_TIERS") && indexHtml.includes('id="wheel-bet-picker"'), "Apuesta del Destino (Prudente/Osada/Todo al 21) integrada en Rueda");
assert(gameJs.includes('eMap.set("stun"'), "Badge visual ⚡ ATURDIDO conectado para rivales stunneados");

console.log(`Resultado: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
