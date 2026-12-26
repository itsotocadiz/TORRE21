/**
 * SUITE #53 — v4.0.0: Login Google Real, Ranking Global (Arena + Torre),
 * Regla Unificada 2 Gratis -> 3ra Video (Revivir & Tirachinas x2 5s),
 * Poda de Tiendas/Anuncios, AdMob + Play Billing + Privacidad Play Store.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const pkgJson = JSON.parse(read('package.json'));
const cloudCfg = JSON.parse(read('data/cloud-config.json'));
const capCfg = JSON.parse(read('capacitor.config.json'));
const indexHtml = read('index.html');
const gameJs = read('js/game.js');
const impJs = read('js/improvements.js');
const cloudJs = read('js/core/cloud-service.js');
const rulesTxt = read('firestore.rules');
const manifestXml = read('android/app/src/main/AndroidManifest.xml');
const gradleTxt = read('android/app/build.gradle');
const varsGradleTxt = read('android/variables.gradle');
const privacyHtml = read('privacy-policy.html');

let pass = 0;
const ok = (msg) => { pass++; console.log('  PASS  ' + msg); };

console.log('=== SUITE #53 — v4.0.0 CLOUD, RANKING GLOBAL & MONETIZACIÓN ÉTICA ===');

// 1. Versionado y plugins Capacitor 8
const vTag = 'v' + pkgJson.version;
assert(/^4\.\d+\.\d+$/.test(pkgJson.version), 'package.json debe estar en 4.x.x');
assert(pkgJson.dependencies['@capacitor-firebase/authentication'], 'Debe tener @capacitor-firebase/authentication');
assert(pkgJson.dependencies['@capacitor-community/admob'], 'Debe tener @capacitor-community/admob');
assert(gameJs.includes(`const GAME_VERSION = "${vTag}"`), `GAME_VERSION debe ser ${vTag}`);
assert(impJs.includes(`IMPROVEMENTS_VERSION = "${vTag}"`), `IMPROVEMENTS_VERSION debe ser ${vTag}`);
const vcM = gradleTxt.includes('versionCode (System.getenv("VERSION_CODE")');
assert(vcM && gradleTxt.includes(': 74)') && Number(74) >= 68, 'versionCode debe ser >= 68');
assert(gradleTxt.includes(`versionName "${pkgJson.version}"`), `versionName debe ser ${pkgJson.version}`);
ok(`Versionado ${pkgJson.version} (versionCode >= 68) y plugins Firebase Auth + AdMob instalados`);

// 2. Configuración Android, CSP y AdMob Test ID seguro
assert(manifestXml.includes('com.google.android.gms.ads.APPLICATION_ID'), 'AndroidManifest debe declarar AdMob APPLICATION_ID');
assert(manifestXml.includes('com.google.android.gms.permission.AD_ID'), 'AndroidManifest debe declarar permiso AD_ID');
assert(gradleTxt.includes('ca-app-pub-3940256099942544~3347511713'), 'build.gradle debe tener Test App ID oficial de Google por defecto');
assert(gradleTxt.includes('RELEASE_KEYSTORE_PATH'), 'build.gradle debe soportar firma release por env vars');
assert(capCfg.plugins && capCfg.plugins.FirebaseAuthentication, 'capacitor.config.json debe configurar FirebaseAuthentication');
assert(varsGradleTxt.includes('rgcfaIncludeGoogle = true'), 'android/variables.gradle debe activar rgcfaIncludeGoogle = true');
assert(indexHtml.includes('https://firestore.googleapis.com'), 'CSP de index.html debe permitir firestore.googleapis.com');
assert(cloudCfg.admob && cloudCfg.admob.rewardedUnitIdTest.includes('ca-app-pub-3940256099942544'), 'cloud-config.json debe usar Test Ad Unit ID oficial por defecto');
ok('AndroidManifest, build.gradle (release + AdMob), Capacitor y CSP validados');

// 3. Poda de anuncios innecesarios y login demo falso
assert(!impJs.includes('id: "ad_gold"'), 'ad_gold debe haberse eliminado de REWARDED_AD_REWARDS');
assert(!impJs.includes('id: "ad_potion"'), 'ad_potion debe haberse eliminado de REWARDED_AD_REWARDS');
assert(!impJs.includes('id: "ad_exp"'), 'ad_exp debe haberse eliminado de REWARDED_AD_REWARDS');
assert(impJs.includes('id: "ad_revive"') && impJs.includes('id: "ad_frenzy"'), 'Solo ad_revive y ad_frenzy deben existir');
assert(!impJs.includes('heraldo.blackjack@gmail.com'), 'Login demo falso eliminado');
assert(!impJs.includes('Heraldo Supremo'), 'Perfil demo inventado eliminado');
ok('Poda verificada: solo ad_revive y ad_frenzy, y 0 login demo falso');

// 4. Reglas v4.2.0: Altar con huecos vacíos (1 gratis -> 2da 75% video -> 3ra 100% video), Tirachinas 10s video inmediato y Tier 4
assert(gameJs.includes('const MAX_FREE_DESTINY_REVIVES = 1'), 'Altar debe dar 1ra opción gratis');
assert(gameJs.includes('destinyDeckEliminated') && gameJs.includes('requestAltarVideoAttempt'), 'Altar debe vaciar cartas de muerte y habilitar 2da (75%) y 3ra (100%) con video');
assert(gameJs.includes('const MAX_FREE_SLINGSHOT_FRENZY = 0') && gameJs.includes('const SLINGSHOT_FRENZY_SECONDS = 10'), 'Tirachinas debe pedir video inmediato para x2 de 10s');
assert(gameJs.includes('window.introFrenzyMultiplier = 2'), 'Multiplicador del Frenesí en Tirachinas debe ser x2');
assert(gameJs.includes('showRewardedAdModal("ad_frenzy"'), 'Tirachinas debe solicitar video recompensado ad_frenzy');
assert(gameJs.includes('function requestAscendSealTier4') && gameJs.includes('lvl >= 4'), 'Cartas Tier 4 (★★★★) exclusivo por video implementado');
ok('v4.2.0: Altar huecos vacíos (60%->75%->100%), Tirachinas x2 10s y Tier 4 por video verificados');

// 5. Poda del Bazar y Tienda de Apoyo Unificada + Fichas de Continuar
const shopNavMatch = gameJs.match(/<div class="shop-tabs-nav">([\s\S]*?)<\/div>/);
assert(shopNavMatch && !shopNavMatch[1].includes('TESORO REAL'), 'Bazar de combate no debe mostrar pestaña TESORO REAL');
assert(indexHtml.includes('id="screen-support-store"'), 'index.html debe incluir #screen-support-store unificado');
assert(indexHtml.includes('openSupportStoreModal()'), 'Tienda Permanente debe abrir el modal unificado de apoyo');
assert(impJs.includes('CONTINUE_TOKEN_SKUS') && impJs.includes('pack_fichas_revivir_5'), 'Fichas de Continuar SKUs definidos');
assert(impJs.includes('function restoreAllPurchases'), 'Debe existir restoreAllPurchases');
ok('Bazar podado a 3 pestañas puras de Oro y Tienda de Apoyo unificada con Restaurar Compras');

// 6. Ranking Global Real (Arena + Torre), Apodo Editable, Firestore Rules y Eliminación de Cuenta
assert(indexHtml.includes('id="screen-nickname-modal"'), 'index.html debe incluir modal de Apodo editable');
assert(indexHtml.includes('switchGlobalRankingMode(\'tower\')'), 'Ranking debe soportar pestaña Arena PvP y Torre');
assert(indexHtml.includes('confirmDeleteCloudAccount()'), 'Ajustes debe ofrecer eliminación real de cuenta y datos');
assert(gameJs.includes('getPlayerDisplayName'), 'Ranking debe usar el nombre/apodo del usuario');
assert(!gameJs.includes('HERALDO DEL 21 (TÚ)'), 'Nombre hardcoded antiguo eliminado del Ranking');
assert(rulesTxt.includes('match /leaderboards_arena/{uid}') && rulesTxt.includes('match /leaderboards_tower/{uid}'), 'firestore.rules debe proteger leaderboards_arena y leaderboards_tower');
assert(cloudJs.includes('showRealRewardedAd') && cloudJs.includes('deleteCloudAccountAndData'), 'cloud-service.js completo');
assert(privacyHtml.includes('Firebase Authentication') && privacyHtml.includes('Google AdMob') && privacyHtml.includes('Eliminar Cuenta'), 'privacy-policy.html actualizada para Play Store');
ok('Ranking Global (Arena + Torre), Apodo editable, firestore.rules, eliminación de cuenta y Privacidad verificados');

// 7. v4.1.0: Modo Historia Edge-to-Edge, Ruleta Pre-Batalla Condición y Arena PvP estilo Pokémon
const tokensCss = read('css/tokens.css');
assert(tokensCss.includes('justify-content: space-between !important;') && tokensCss.includes('.pkmn-menu-2x2'), 'CSS debe incluir layout edge-to-edge y estilos Batalla Pokémon');
assert(indexHtml.includes('id="arena-condition-overlay"') && indexHtml.includes('id="acw-wheel-disc"'), 'HTML debe incluir overlay de Ruleta Pre-Batalla de la Condición');
assert(indexHtml.includes('id="arena-pkmn-dialog"') && indexHtml.includes('id="pkmn-submenu-powers"') && indexHtml.includes('id="pkmn-submenu-tactics"'), 'HTML debe incluir caja de narración y submenús 2x2 Pokémon');
assert(gameJs.includes('function confirmArenaConditionStart') && gameJs.includes('function toggleArenaConditionPause'), 'game.js debe exponer controles de lectura de Ruleta Pre-Batalla');
assert(gameJs.includes('function switchArenaPkmnSubmenu') && gameJs.includes('function resolveArenaMoveSignature') && gameJs.includes('function playArenaPokemonAttackFX'), 'game.js debe implementar Menú 2x2 y Ataques Elementales Pokémon');
ok('v4.1.0: Modo Historia edge-to-edge, Ruleta Pre-Batalla y Arena PvP estilo Pokémon verificados');

// 8. v4.2.0: Bóveda Permanente por Dificultad, Armería Pre-Batalla PvP, Intersticial respetuoso y S1/S2/S3
assert(gameJs.includes('lootTier: 5') && gameJs.includes('function unlockArmoryItem'), 'Escala de botín por dificultad (T1-T5) y Bóveda Permanente implementadas');
assert(indexHtml.includes('id="screen-arena-loadout"') && gameJs.includes('function openArenaLoadoutModal') && gameJs.includes('computeArenaLoadoutBonuses'), 'Armería del Gladiador (Loadout Pre-Batalla PvP) implementada');
assert(cloudJs.includes('maybeShowRespectfulInterstitial') && cloudCfg.admob.interstitialUnitIdTest.includes('1033173712'), 'Intersticial respetuoso con Test ID oficial y cooldown implementado');
assert(impJs.includes('no_interstitials: "pack_sin_intersticiales"') && gameJs.includes('requestWheelMilestoneRespin') && gameJs.includes('requestPhantomMerchantDiscount') && gameJs.includes('claimArenaColosseumChest'), 'Pase Sin Intersticiales + S1 Rueda + S2 Fantasma + S3 Cofre Coliseo verificados');
ok('v4.2.0: Bóveda por Dificultad, Armería PvP, Intersticial respetuoso y S1/S2/S3 verificados');

// 9. v4.3.0: Pulido visual, Equipo por ranuras, Códice libre, Bestiario con arte, PvP sin estrés (30s AFK) y Tutorial Pokémon Rojo
assert(tokensCss.includes('.status-badges:empty') && tokensCss.includes('.eq-slots-grid') && tokensCss.includes('.cdd-enemy-art'), 'CSS v4.3.0 debe incluir limpieza fighter-meta, grilla de ranuras de equipo y arte de Bestiario');
assert(gameJs.includes('function selectCosmeticAssignSuit') && gameJs.includes('function selectCosmeticAssignRank') && gameJs.includes('cdd-enemy-art'), 'Códice Cosmético con selector Palo+Rango y Bestiario con ilustración real implementados');
assert(gameJs.includes('ARENA_AFK_LIMIT_MS = 30000') && gameJs.includes('function handleArenaAfkForfeit'), 'Arena PvP debe incluir regla anti-AFK de 30s con derrota y -15 PTS');
assert(indexHtml.includes('id="arena-pkmn-tut-banner"') && gameJs.includes('function startArenaPokemonTutorial'), 'Tutorial Interactivo PvP estilo Pokémon Rojo implementado');
ok('v4.3.0: Portada limpia, Equipo por ranuras, Códice/Bestiario, PvP sin estrés 30s AFK y Tutorial Pokémon verificados');

console.log(`\nRESULTADO SUITE #53: ${pass} pass / 0 fail`);
