// Fase 3: regresión de los flujos abiertos en Fase 2.
// Cubre apuesta de vida, recompensa post-combate y salida de la crónica.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const game = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');
const improvements = fs.readFileSync(path.join(root, 'js', 'improvements.js'), 'utf8');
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

function sliceFn(source, name, nextName) {
  const start = source.indexOf(`function ${name}`);
  if (start < 0) return '';
  const end = nextName ? source.indexOf(`function ${nextName}`, start) : source.length;
  return source.slice(start, end > start ? end : start + 12000);
}

console.log('== Fase 3: barra de dificultad/riesgo al inicio de batalla ==');
const betBlock = html.slice(html.indexOf('id="screen-bet"'), html.indexOf('id="screen-fate-wheel"'));

assert(betBlock.includes('id="bet-risk-slider"') && betBlock.includes('confirmBattleRisk()'), '#screen-bet ofrece barra selectora de dificultad y recompensa de batalla');
assert(betBlock.includes('min="1" max="4" step="0.01"') && betBlock.includes('updateBattleRiskPreview(this.value)'), '#screen-bet ofrece barra continua de riesgo de 1 a 4 sin bloques');
assert(!betBlock.includes('placeBet(1)') && !betBlock.includes('1 Poder'), '#screen-bet ya no usa tarjetas de Apuesta de Poder');
assert(game.includes('if (!forceModal || gameState.battleBetPlaced)'), 'El selector de dificultad solo aparece una vez al inicio de la batalla');
assert(game.includes('p.betAmount = 0;') && game.includes('gameState.battleRiskLevel = lvl;'), 'placeBet aplica el nivel de riesgo sin inflar oro infinito ni romper daño');
assert(html.includes('class="active-synergies-shelf player-side-perks hidden"'), 'Los perks tácticos se ubican en miniatura al lado del personaje');

console.log('== Fase 3B: video de introducción y tirachinas único sin regreso ==');
assert(html.includes('id="screen-intro-video"') && html.includes('assets/video/intro_torre21.mp4') && !html.includes('id="btn-intro-video-skip"') && !html.includes('id="btn-quick-story"'), 'index.html reproduce el video intro sin botones de saltar/silenciar ni botón Historia en inicio');
assert(html.includes('id="ft-dungeon-canvas"') && game.includes('function rollDungeonCorridorFind'), 'La transición de piso incluye animación de laberinto Pixel Art con hallazgo raro');
assert(!html.includes('id="btn-quick-minigame"'), 'El menú principal ya no permite regresar al minijuego del Tirachinas');
assert(game.includes('_introMinigameConsumed = true') && game.includes('if (_introMinigameConsumed)'), 'El Tirachinas se bloquea tras el arranque inicial sin posibilidad de regreso');
assert(game.includes('openIntroVideo(false)') && game.includes('function finishIntroVideo'), 'El splash arranca el video de introducción y al terminar abre el Tirachinas');

console.log('== Fase 3C: globos cómic, habilidades en STATS y Ruleta de Casino ==');
const styleCss = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
assert(game.includes('window.spawnComicBubble = spawnComicBubble') && game.includes('comic-bubble-${bubbleVariant}') && styleCss.includes('.comic-bubble-normal') && styleCss.includes('.comic-bubble-block') && styleCss.includes('.comic-bubble-crit'), 'Globos estilo cómic diferenciados para normal, bloqueo y crítico');
assert(html.includes('id="inspect-ability-box"') && game.includes('HABILIDAD ACTIVA:') && game.includes('HABILIDAD DEL RIVAL:'), 'El menú STATS explica la habilidad del héroe y la del rival');
assert(html.includes('id="casino-crypt-balance"') && html.includes('selectCasinoDirectNumber(0)') && html.includes('selectCasinoBetType') && game.includes('CASINO_ROULETTE_SLOTS'), 'La Ruleta del Destino (hito) ofrece mini tablero táctil de Casino con Criptas');
assert(html.includes('id="screen-rewarded-ad"') && html.includes('z-index:100500'), 'El modal de anuncio recompensado (Tier 4) queda siempre encima de los demás modales');
assert(game.split('HABILIDAD DEL RIVAL:').length === 2, 'openFighterInspect solo renderiza HABILIDAD DEL RIVAL en el bloque del enemigo y no pisa la del jugador');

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

console.log('== Fase 4A: estado, copia y documentación ==');
assert(game.includes('function getShopPurchasesThisFloor'), 'El límite de compras lee el contador guardado en el jugador al reanudar');
assert(game.includes('p.shopPurchasesThisFloor = nextCount'), 'Registrar la compra actualiza el contador del jugador y del estado');
assert(game.includes('p.shopPurchasesThisFloor = 0'), 'Cambiar de piso reinicia el contador del jugador');
assert(game.includes('shopPurchasesThisFloor: (gameState.player'), 'El guardado incluye el contador de compras del jugador');
assert(game.includes('gameState.shopPurchasesThisFloor = (p && typeof p.shopPurchasesThisFloor'), 'La reanudación restaura el contador en gameState');
assert(improvements.includes('gs.player && typeof gs.player.shopPurchasesThisFloor'), 'La tienda de mejoras usa el contador guardado del jugador');
const shopHelper = sliceFn(improvements, '_getShopPurchases', '_setShopPurchases');
assert(shopHelper.length > 0, 'Se puede leer la función de límite de la tienda de mejoras');
const makeShopHelper = new Function('window', `return ${shopHelper};`);
assert(makeShopHelper({ gameState: { player: { shopPurchasesThisFloor: 2 }, shopPurchasesThisFloor: 0 } })() === 2, 'La tienda de mejoras respeta el contador del jugador si gameState aún está en 0');
assert(makeShopHelper({ gameState: { player: null, shopPurchasesThisFloor: 2 } })() === 2, 'La tienda de mejoras usa gameState cuando no hay jugador');
const exitMenu = fnSlice('exitToMainMenu', 'toggleSoundFromPause');
assert(exitMenu.includes('goPlayStep("home")'), 'Salir al menú vuelve al paso Inicio para mostrar la reanudación');
assert(improvements.includes('✓ RECLAMADO HOY'), 'La recompensa diaria marcada cambia la etiqueta del botón');
assert(improvements.includes('daily-btn-lbl">✓ RECLAMADO HOY') && improvements.includes('daily-btn-lbl">RECLAMAR RECOMPENSA DE HOY'),
  'El botón de recompensa diaria se reescribe con la etiqueta correcta según el estado');
assert(improvements.includes('Ya reclamaste hoy'), 'El modal de recompensa diaria ya reclamada usa el mensaje correcto');
assert(html.includes('DESAFÍO DE BATALLA') && betBlock.includes('bet-risk-slider'), 'La pantalla previa muestra el selector horizontal de dificultad de batalla');
assert(!betBlock.includes('suicida'), 'La pantalla de desafío ya no usa la etiqueta "suicida"');
assert(game.includes('Elige el nivel de riesgo de combate para mejorar tu botín.'), 'La pantalla explica el riesgo-recompensa sin regalar oro');
assert(html.includes('El juego no muestra anuncios interesantes'), 'La política de privacidad corrige la contradicción de anuncios');
assert(html.includes('Sin iniciar sesión no se envía nada a servidores'), 'La política aclara el envío solo con Google/Firebase');
assert(game.includes('Tus jugadas principales'), 'El tutorial ya no dice "Tus 3 Jugadas" como si fuera el total');
assert(game.includes('También tienes POCIÓN, REROLL y HABILIDAD'), 'El tutorial avisa de las acciones adicionales');
assert(game.includes('AJUSTE RÁPIDO DE HP DEL RIVAL'), 'Los ajustes renombra el cambio limitado de HP del rival');
assert(game.includes('Solo cambia la vida del rival en la partida actual'), 'Los ajustes aclara que no cambia la dificultad de la ascensión');

console.log('== Fase 5: revives por video y sincronización ==');
assert(game.includes('videoRevivesUsed:'), 'El guardado incluye el contador de revives por video');
assert(game.includes('adUsedThisRun:'), 'El guardado incluye qué videos se ya usaron en la run');
assert(game.includes('window._restoreAdUsageThisRun'), 'La reanudación restaura el consumo de videos');
assert(improvements.includes('_snapshotAdUsageThisRun') && improvements.includes('_restoreAdUsageThisRun') && improvements.includes('_setVideoRevivesUsed'),
  'Se añadieron helpers de snapshot/restauración del límite de 2 revives por video');
assert(improvements.includes('remote.achievements') && improvements.includes('bj_achievements_v1'),
  'Los logros de la nube se fusionan con los locales');
assert(improvements.includes('syncProgressToCloudAsync') && improvements.includes('No se pudo sincronizar con la nube'),
  'La sincronización manual espera la nube y avisa si falla sin perder el respaldo local');
assert(improvements.includes('safeAccountLabel') && improvements.includes('&amp;'),
  'El diálogo de eliminación escapa email/nombre antes de insertarlos en HTML');
assert(game.includes('tab_lore: "CÓDICE"'), 'La pestaña CÓDICE en español ya no dice LORE');
assert(game.includes('Apuesta: ${p.betAmount} poder'), 'El log de apuesta dice poder y no HP');
assert(game.includes('TU DESTINO ES TUYO') && html.includes('TU DESTINO ES TUYO'),
  'El banner del Destino está en español en HTML y JS');
assert(game.includes('EN_TRANSLATION_INCOMPLETE') && game.includes('La traducción al inglés está incompleta'),
  'El idioma inglés queda bloqueado hasta completar su cableado, sin simular una UI EN entera');
assert(html.includes("object-src 'none'") && !html.includes("'unsafe-eval'"),
  'El CSP quita unsafe-eval y añade object-src/base-uri');

console.log('== Fase 6: motor de ataque, Muerte Súbita, stats y estados breves ==');
const multDeclIdx = game.indexOf('const multCard = p.playerHand && p.playerHand.find(c => c && c.operator === "mult");');
const multUseIdx = game.indexOf('const totalAtkMult = Number(');
assert(multDeclIdx > 0 && multUseIdx > multDeclIdx,
  'resolveHandResult declara const multCard antes de usarlo en totalAtkMult (sin TDZ)');
assert(game.includes('function getSuddenDeathContext(') && game.includes('suddenMult') &&
  game.includes('Math.round(rawPlayerAtk * buffMultiplier * activeStreakMult * critMultiplier * activeSuddenMult)'),
  'El ataque del jugador y el HUD comparten getSuddenDeathContext y aplican suddenMult antes de DEF');
assert(game.includes('p._tranceGainBonus = 0;') && !game.includes('baseDodge += Math.floor(extraDex * 1.0);'),
  'recalculatePlayerStats resetea acumuladores derivados y no triplica DEX en Esquiva');
assert(game.includes('const intBonusMult = 1 + ((p.arcaneBonusPct || 0) / 100);'),
  'El atributo INT (arcaneBonusPct) escala bonos de cartas y afinidades en combate');
assert(game.includes('const addEndlessBuff = (pl, key, val) =>') && game.includes('pl._runBuffs[key]'),
  'Los cofres y mejoras de Endless persisten sus bonos en _runBuffs al recalcular stats');
assert(game.includes('case "stun":') && game.includes('explainCombatStatus(\'stun\', true)') && game.includes('case "open_wound":'),
  'updateStatusBadges y explainCombatStatus explican brevemente parálisis/aturdimiento y estados de combate');

console.log('== Fase F1: escala z-index y bloqueo FX/burbujas en modales ==');
const tokensCss = fs.readFileSync(path.join(root, 'css', 'tokens.css'), 'utf8');
assert(tokensCss.includes('--z-hud: 50') && tokensCss.includes('--z-fx: 450') && tokensCss.includes('--z-overlay: 900') &&
  tokensCss.includes('--z-modal: 5000') && tokensCss.includes('--z-toast: 20000') &&
  tokensCss.includes('body[data-fx-blocked="true"] #fx-canvas'),
  'tokens.css define escala única de z-index y regla data-fx-blocked');
assert(styleCss.includes('z-index: 5000 !important;') && styleCss.includes('z-index: 900 !important;') &&
  improvements.includes('z-index:20000;'),
  'style.css e improvements.js respetan escala z-index (burbujas 900, modales 5000, toast 20000)');
assert(game.includes('function syncModalFxBlocking(') && game.includes('MutationObserver') &&
  game.includes('if (syncModalFxBlocking()) return;'),
  'game.js pausa/limpia FX y burbujas al abrir cualquier modal mediante MutationObserver y syncModalFxBlocking');

console.log('== Fase F2: copy y flujos (Nivel, Talento, Bazar, Habilidad Nv.6, Piso/Acto, Caparazón) ==');
assert(html.includes('Crecimiento automático aplicado (+Atributos y 1 Talento).') && !html.includes('¡Elige una bendición permanente!'),
  'index.html #screen-levelup alinea copy sin prometer bendición falsa');
assert(!game.includes('meta[heroKey].talentPoints = (meta[heroKey].talentPoints || 0) + 1;'),
  'gainExp no duplica puntos de talento en heroMeta (1 punto real por nivel)');
assert(game.includes('_justUnlockedSkill') && !game.includes('VER / COMPARAR EN STATS'),
  'Desbloqueo de habilidad Nv.6 muestra nombre y descripción sin botón interno redundante');
assert(game.includes('🏰 PISO ${curFloor} · ACTO ${curAct}') && (game.includes('RIESGO ${lvl} · ${cfg.name}') || game.includes('RIESGO ${cfg.raw.toFixed(1)} · ${cfg.name}')),
  '#screen-bet muestra Piso/Acto y etiqueta RIESGO en lugar de NIVEL');
assert(game.includes('RASGO · ${') && improvements.includes('las 💀 no cuentan'),
  'Caparazón se etiqueta con RASGO y el Bazar aclara límite de oro vs Criptas');

console.log('== Fase F3: árbol de talentos (layout sin solape, zoom/pan foto y accesibilidad) ==');
assert(html.includes('id="modal-hero-talents"') && html.includes('aria-labelledby="talents-modal-title"') &&
  html.includes('id="tt-inspector-slot"') && html.includes('aria-live="polite"'),
  'index.html declara #modal-hero-talents accesible con inspector externo y aria-live');
assert(!html.includes('user-scalable=no') && !html.includes('maximum-scale=1'),
  'viewport meta no bloquea el zoom global de página');
assert(game.includes('preserveAspectRatio="xMidYMid meet"') && game.includes('POE_STAGE_W = 640') &&
  game.includes('adjustTalentTreeZoom') && game.includes('resetTalentTreeTransform') &&
  game.includes('bindTalentTreeViewportHandlers'),
  'game.js implementa grafo 640x720 sin deformar y zoom/pan estilo foto con botones 44px');
assert(tokensCss.includes('aspect-ratio: 640 / 720') && tokensCss.includes('.tt-poe-viewport[data-zoomed="true"]') &&
  tokensCss.includes('touch-action: pan-y') && tokensCss.includes('touch-action: none'),
  'tokens.css define aspect-ratio proporcional, touch-action condicional e inspector fuera del lienzo');

console.log('== Módulo A: combate limpio, crítico balanceado, escudo/void_shatter y dificultad ==');
assert(game.includes('inCombat: false') && game.includes('gameState.inCombat = true') && game.includes('gameState.inCombat = false'),
  'gameState.inCombat se inicializa y alterna correctamente en combate');
assert(game.includes('!/BUST/i.test(txtStr)') && (game.includes('comic-bubble-bust') || game.includes('bubbleVariant = "bust"')),
  'BUST no se clasifica como crítico por contener "21" ni genera doble globo');
assert(game.includes('triggerMysteriousEnemyResurrection') && game.includes('void_shatter'),
  'Resurrección misteriosa y rasgo void_shatter implementados');
assert(game.includes('capDamage(dmg)') && game.includes('floorSoftCap') && !game.includes('dmg = Math.round(dmg * 1.30); // doble'),
  'Crítico equilibrado sin doble-dip de berserker/vorpal y conectado con capDamage por piso');
assert(game.includes('difficulty === "hard"') && game.includes('difficulty === "hell"'),
  'buildEnemyDeck reconoce claves reales de dificultad hard y hell');

console.log('== Módulo B: economía táctica, barra continua de riesgo, elixir Nv.7, mejoras de equipo, tirachinas y tiers ==');
assert(game.includes('getShopPurchaseSurchargeMult') && game.includes('1.75') &&
  game.includes('getEffectiveGoldPrice'),
  'Bazar cobra 1.ª compra a precio normal y 2.ª compra con recargo +75%');
assert(game.includes('gold: Math.min(25, Math.floor(bonusLvl / 2) * 5)'),
  'getMasteryBonuses acota el oro inicial por maestría para evitar inflación temprana');
assert(game.includes('buyFullElixirPotion') && game.includes('upgradeEquippedGear') &&
  game.includes('p.gearUpgradeLevels'),
  'Elixir Completo Nv.7+ y mejora de equipo en run conectados al Bazar y recalculatePlayerStats');
assert(betBlock.includes('step="0.01"') && !betBlock.includes('bet-risk-tick') &&
  game.includes('resolveBattleRiskConfig') && game.includes('goldMult: 2.10'),
  'Barra de riesgo continua (sin bloques fijos) con multiplicador de oro en BATTLE_RISK_TIERS');
assert(game.includes('radius: 27') && game.includes('window._frenzyTowerBenefit = false;\n          if (introSceneEl)'),
  'Tirachinas ajusta hitbox real (27px) y caduca _frenzyTowerBenefit al terminar los 10s');
assert(game.includes('getCardTierMinFloor') && game.includes('if (rarity === "rare") return 5;') &&
  game.includes('if (rarity === "epic") return 10;') && game.includes('if (rarity === "legendary") return 15;'),
  'Tiers de cartas y sellos escalan estrictamente cada 5 pisos (P.5 / P.10 / P.15)');

console.log('== Módulo C: Mesa del Crupier Oscuro escalada por nivel, Juramento claro, Ruleta 1 tiro + x3 y Altar 5 cartas grande ==');
assert(game.includes('getAltarScaledOffer') && game.includes('LA MANO DEL CRUPIER OSCURO'),
  'Mesa Sacrificial usa temática de casino y escala apuestas/premios por nivel del héroe');
assert(game.includes('Si usas ¡DOBLAR! y ganas: +8 HP y +6 🪙.'),
  'Juramento del Tahúr tiene explicación breve y clara de 1 línea');
assert(game.includes('_casinoSpinsUsedThisVisit') && game.includes('requestCasinoAdRetryTriple') && game.includes('adX3Boost'),
  'Ruleta de Casino permite 1 tiro base y repetición opcional ×3 tras ver video');
assert(tokensCss.includes('flex-wrap: wrap') && tokensCss.includes('min-height: 118px;') &&
  tokensCss.includes('max-width: 96px;'),
  'Altar de 5 Cartas (revivir gratis) optimizado a tarjetas grandes en móvil sin perder cartas');

console.log('== Módulo D: UX, continuidad de run, gema central de talentos, mochila y skip tras 1.ª intro ==');
assert(game.includes('function explainFeverPill(') && html.includes('explainFeverPill()'),
  'Píldora de Fiebre es interactiva y explica su multiplicador al tocarla');
assert(game.includes('CORE_GEM_NODE') && game.includes('isTalentCoreActivated') && game.includes('core_gem'),
  'Árbol de talentos requiere activar la Gema del Heraldo central con el 1.er punto');
assert(!game.includes('ESCUDO LIMPIO') && game.includes('ESCUDO · PURIFICA'),
  'Habilidad Baluarte Inmortal elimina el texto confuso LIMPIO');
assert(game.includes('wave-continuity-btn') && game.includes('intro-video-skip-dynamic') &&
  !html.includes('id="btn-intro-video-skip"'),
  'Oleadas marcan continuidad en la misma mesa y video intro permite saltar solo desde 2.ª vez');
assert(html.includes('id="ui-weapon-pill"') && game.includes('_phantomPurchases') &&
  !game.includes('Bóveda PvP') && game.includes('Bóveda del Héroe'),
  'Mochila e Inspección muestran Arma + Mercader Fantasma y renombran Bóveda PvP a Bóveda del Héroe');
assert(game.includes('!isTowerVictoryForge && isMidRun') && improvements.includes('window.saveMidRunState'),
  'CONTINUAR RUN persiste tras Forja de Maestría intermedia y tras usar Ficha de Continuar');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);