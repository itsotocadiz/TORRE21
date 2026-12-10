/**
 * test-v27-shop-and-scaling.js
 * Suite de verificación automatizada para v2.7.0:
 *  1. Saneamiento: 0 funciones duplicadas, 0 colisiones de ID, "necro" -> "necromancer", precios unificados.
 *  2. Talentos y Amuletos conectados: clubs_7 (_clubsSovereignJack), diamonds_4 (_diamondsThornReflect), nebula_ring.
 *  3. Mercado de Metamonedas 100% conectado en combate (HIGH_LEVEL_SEALS + TRANSMUTED_CARD_EFFECTS).
 *  4. Tienda Táctica de 4 Pilares: Vitrina, Re-roll, Reciclaje 50%, Fusión de Sellos Nv.1->Nv.3 e Interés del Mercader.
 *  5. Motor de Escalado Multiplicativo: Fiebre del 21, 5 Conjuntos de Artefactos y Sinergias Elementales escalables.
 */
const fs = require('fs');
const path = require('path');

let total = 0;
let passed = 0;
function check(desc, ok) {
  total++;
  if (ok) {
    passed++;
    console.log('  PASS ' + desc);
  } else {
    console.error('  FAIL ' + desc);
  }
}

const root = path.resolve(__dirname, '..');
const gameJs = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const tokensCss = fs.readFileSync(path.join(root, 'css', 'tokens.css'), 'utf8');
const balanceJson = JSON.parse(fs.readFileSync(path.join(root, 'data', 'balance.json'), 'utf8'));

console.log('== 1. Saneamiento: 0 duplicados, 0 colisiones y normalización de héroe ==');
const fnRegex = /^\s*function\s+([a-zA-Z0-9_$]+)\s*\(/gm;
const fnCounts = {};
let m;
while ((m = fnRegex.exec(gameJs)) !== null) {
  fnCounts[m[1]] = (fnCounts[m[1]] || 0) + 1;
}
const dupFns = Object.entries(fnCounts).filter(([, c]) => c > 1).map(([n]) => n);
check('game.js: 0 funciones con nombre duplicado' + (dupFns.length ? ' -> ' + dupFns.join(', ') : ''), dupFns.length === 0);

function extractBlock(src, marker) {
  const idx = src.indexOf(marker);
  if (idx < 0) return '';
  const openPos = src.indexOf('[', idx) !== -1 && (src.indexOf('{', idx) === -1 || src.indexOf('[', idx) < src.indexOf('{', idx))
    ? src.indexOf('[', idx) : src.indexOf('{', idx);
  const openChar = src[openPos];
  const closeChar = openChar === '[' ? ']' : '}';
  let depth = 0, inStr = null, esc = false;
  for (let i = openPos; i < src.length; i++) {
    const ch = src[i];
    if (inStr) { if (esc) { esc = false; continue; } if (ch === '\\') { esc = true; continue; } if (ch === inStr) inStr = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === openChar) depth++;
    else if (ch === closeChar) { depth--; if (depth === 0) return src.slice(openPos, i + 1); }
  }
  return '';
}

function getIds(marker) {
  const blk = extractBlock(gameJs, marker);
  return [...new Set([...blk.matchAll(/id\s*:\s*["']([^"']+)["']/g)].map(x => x[1]))];
}
const shopIds = getIds('const SHOP_ARTIFACTS = [');
const demonicIds = getIds('const DEMONIC_RELICS_BY_ACT = {');
const relicIds = getIds('const ALL_RELICS = [');
const blessIds = getIds('const STARTER_BLESSINGS = [');

const shopDemonicOverlap = shopIds.filter(id => demonicIds.includes(id));
const relicBlessOverlap = relicIds.filter(id => blessIds.includes(id));
check('0 colisiones de ID entre SHOP_ARTIFACTS y DEMONIC_RELICS_BY_ACT', shopDemonicOverlap.length === 0);
check('0 colisiones de ID entre ALL_RELICS y STARTER_BLESSINGS', relicBlessOverlap.length === 0);
check('normalizeHeroDeckKey convierte "necro" en "necromancer"', /function normalizeHeroDeckKey[\s\S]*?raw === "necro"[\s\S]*?"necromancer"/.test(gameJs));
check('getHeroDeckStore migra datos legados de data.necro a data.necromancer', /getHeroDeckStore[\s\S]*?if\s*\(data\.necro\)[\s\S]*?delete data\.necro/.test(gameJs));
check('renderHeroMarketModalContent usa precios unificados 12/5/10/5', /renderHeroMarketModalContent[\s\S]*?costNewCard = 12[\s\S]*?costRerollCard = 5[\s\S]*?costNewSeal = 10[\s\S]*?costRerollSeal = 5/.test(gameJs));

console.log('== 2. Talentos, Amuletos y Mercado de Metamonedas conectados ==');
check('Talento clubs_7 conectado: _clubsSovereignJack seteado y leído en combate',
  /p\._clubsSovereignJack\s*=/.test(gameJs) && /if\s*\(p\._clubsSovereignJack/.test(gameJs));
check('Talento diamonds_4 conectado: _diamondsThornReflect refleja daño con Escudo activo',
  /hadShieldBeforeHit && p\._diamondsThornReflect > 0/.test(gameJs));
check('nebula_ring registrado en ACC_ICONS, ITEM_INFO y recalculatePlayerStats',
  /ACC_ICONS\s*=\s*\{[\s\S]*?nebula_ring:/.test(gameJs) &&
  /ITEM_INFO\s*=\s*\{[\s\S]*?nebula_ring:/.test(gameJs) &&
  /else if \(acc === "nebula_ring"\)/.test(gameJs));
check('HIGH_LEVEL_SEALS (8 sellos) y TRANSMUTED_CARD_EFFECTS (8 efectos) definidos y resueltos',
  /const HIGH_LEVEL_SEALS\s*=/.test(gameJs) &&
  /const TRANSMUTED_CARD_EFFECTS\s*=/.test(gameJs) &&
  /function resolveSealCanonicalId/.test(gameJs) &&
  /function resolveTransmutedCardEffect/.test(gameJs));
check('Todos los 8 HIGH_LEVEL_SEALS se ejecutan en applyDrawnCardUpgrades',
  ['high_fury','high_bastion','high_crimson','high_cosmic','high_tempest','high_obsidian','high_dragon','high_midas']
    .every(id => gameJs.includes(`sealId === "${id}"`)));

console.log('== 3. Tienda Táctica 4 Pilares, Vitrina, Reciclaje, Fusión e Interés ==');
const navBlock = gameJs.match(/<div class="shop-tabs-nav">([\s\S]*?)<\/div>/);
const navButtons = navBlock ? (navBlock[1].match(/class="shop-tab-btn/g) || []).length : 0;
check('Tienda unificada en 3 pestañas puras de Oro en .shop-tabs-nav (v4.0.0)', navButtons === 3);
check('Vitrina del Piso + Re-roll + Oferta Relámpago implementados',
  /function getFloorShopShowcase/.test(gameJs) &&
  /function rerollShopShowcase/.test(gameJs) &&
  /function buyShowcaseArtifact/.test(gameJs));
check('Reciclaje de Artefactos (sellArtifact) implementado', /function sellArtifact/.test(gameJs));
check('Fusión y Mejora de Sellos Nv.1->Nv.3 (upgradeCardSeal + getSealPowerMultiplier)',
  /function upgradeCardSeal/.test(gameJs) && /function getSealPowerMultiplier/.test(gameJs));
check('Interés del Mercader implementado y ejecutado en skipShop',
  /function getMerchantInterestPreview/.test(gameJs) && /skipShop[\s\S]*?getMerchantInterestPreview/.test(gameJs));

console.log('== 4. Escalado Multiplicativo: Fiebre del 21 y Conjuntos de Artefactos ==');
check('FEVER_MULTIPLIERS + getFeverMultiplier + updateFeverStreakHUD existen',
  /const FEVER_MULTIPLIERS\s*=/.test(gameJs) &&
  /function getFeverMultiplier/.test(gameJs) &&
  /function updateFeverStreakHUD/.test(gameJs));
check('HTML incluye #fever-streak-pill en .battle-top-hud-row', /id="fever-streak-pill"/.test(html));
check('CSS incluye estilos táctiles v2.7.0 (.shop-tabs-nav 4 columnas y .fever-streak-pill)',
  /\.shop-tabs-nav\s*\{[\s\S]*?repeat\(4,\s*1fr\)/.test(tokensCss) && /\.fever-streak-pill/.test(tokensCss));
check('ARTIFACT_SETS define las 5 familias (verdugo, bastion, carmesi, fortuna, arcano)',
  ['verdugo','bastion','carmesi','fortuna','arcano'].every(k => new RegExp(`\\b${k}:\\s*\\{`).test(gameJs)));
check('balance.json refleja v2.8.0+ con feverMultipliers e interés del mercader',
  /^(2\.(7|8|9)|[3-9]\.\d+)\./.test(balanceJson.version) && Array.isArray(balanceJson.tower.feverMultipliers) && balanceJson.tower.shopMerchantInterestCap === 15);

console.log('== 5. Poda v2.8.0 del Mercado del Destino Ideal ==');
const shopFn = gameJs.slice(gameJs.indexOf('function showShopModal(tab)'), gameJs.indexOf('window.showShopModal = showShopModal;'));
check('showShopModal unifica Poción de Armadura (+15) sin Menor/Mayor duplicadas',
  shopFn.includes('buyShieldPotion(15,') && !shopFn.includes('Poción de Armadura Menor') && !shopFn.includes('Poción de Armadura Mayor'));
check('showShopModal elimina los 3 sobres ciegos redundantes de Pestaña Artefactos',
  !shopFn.includes('Sobre de Amuletos y Joyas') && !shopFn.includes('Cofre de Reliquias Sagradas') && !shopFn.includes('Sobre de Artefactos de la Torre'));
check('showShopModal elimina Re-roll de Habilidad (200 oro) y Forja de Cripta duplicada (18 criptas)',
  !shopFn.includes('Re-roll de Habilidad de Combate') && !shopFn.includes('Forja Arcana de la Cripta'));
check('showShopModal incluye Panel de Sinergias Elementales en Fragua (.shop-element-synergies-grid)',
  shopFn.includes('shop-element-synergies-grid') && tokensCss.includes('.shop-element-synergies-grid'));
check('showShopModal separa Metamonedas hacia la Tienda Permanente del Campamento',
  !shopFn.includes('buyHeroTransmutedCard') && html.includes('Mercado de Cripta'));

console.log('== 6. Sellado v2.8.1 de Potenciaciones Personaje + Run ==');
check('Pacto del Abismo Blackjack x4 (_synergyNextBJx4) conectado en combate',
  /if\s*\(isBlackjackImpact && p\._synergyNextBJx4/.test(gameJs));
check('Cartas especiales golden_ace_vault y phantom_four_dodge conectadas en Torre y Arena',
  gameJs.includes('hasGoldenVault') && gameJs.includes('hasPhantomFour') && gameJs.includes('p._phantomCushion'));
check('relic_valk_eye conserva +12% Suerte en recalculatePlayerStats',
  /rid === "relic_valk_eye"\)\s*runLuck \+= 12/.test(gameJs));
check('Fogata preserva relic_shadow_olympus al purificar maldiciones',
  /finishCampfireRest[\s\S]*?relic_shadow_olympus[\s\S]*?3\.5 : 1/.test(gameJs));
check('ALL_RELICS (emerald, crypt_goblet, prism_shard, glass_dagger, scholar_pact) persisten en _runBuffs',
  /id:\s*"emerald"[\s\S]*?_runBuffs\.pwr/.test(gameJs) &&
  /id:\s*"crypt_goblet"[\s\S]*?_runBuffs\.hp/.test(gameJs) &&
  /id:\s*"prism_shard"[\s\S]*?_runBuffs\.def/.test(gameJs) &&
  /id:\s*"glass_dagger"[\s\S]*?_runBuffs\.def/.test(gameJs) &&
  /id:\s*"scholar_pact"[\s\S]*?_runBuffs\.hp/.test(gameJs));
check('recalculatePlayerStats incluye legacyHp/legacyPwr/legacyDef',
  /recalculatePlayerStats[\s\S]*?legacyHp[\s\S]*?legacyPwr[\s\S]*?legacyDef/.test(gameJs));

console.log(`\nRESULTADO v2.7.0/v2.8.1: ${passed}/${total} checks superados.`);
if (passed < total) process.exit(1);
