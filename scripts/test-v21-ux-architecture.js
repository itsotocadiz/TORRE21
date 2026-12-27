/* ============================================================
   scripts/test-v21-ux-architecture.js
   Suite #50: Valida Design System (tokens.css), UIRouter,
   InputManager, FXEngine, Inicio Rápido, Data JSON y Sandbox.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) { console.log('  PASS ' + msg); pass++; }
  else { console.error('  FAIL ' + msg); fail++; }
}

console.log('== 1. Design System (css/tokens.css) ==');
const tokensCss = read('css/tokens.css');
ok(tokensCss.includes('--z-fx:') && tokensCss.includes('--z-modal:'), 'Escala semántica de z-index definida');
ok(tokensCss.includes(':root[data-act="6"]') && tokensCss.includes(':root[data-act="endless"]'), 'Paletas por Acto (1..6 y Endless) definidas');
ok(tokensCss.includes(':focus-visible'), 'Estilos :focus-visible presentes para accesibilidad/teclado');
ok(tokensCss.includes('prefers-reduced-motion') && tokensCss.includes('body.reduced-motion'), 'Soporte completo de reducción de movimiento');
ok(tokensCss.includes('@media (min-width: 768px)'), 'Layout adaptativo para tablet/escritorio definido');
ok(tokensCss.includes('.quick-launch-bar') && tokensCss.includes('.kbd-hint'), 'Estilos de Inicio Rápido y etiquetas de teclado presentes');

console.log('\n== 2. UIRouter (js/core/state-router.js) en ejecución ==');
const routerSrc = read('js/core/state-router.js');
const storage = {};
const classListFactory = (initial = []) => {
  const set = new Set(initial);
  return {
    add: (...c) => c.forEach(x => set.add(x)),
    remove: (...c) => c.forEach(x => set.delete(x)),
    contains: (c) => set.has(c),
    toggle: (c, force) => { if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); } else if (force) set.add(c); else set.delete(c); }
  };
};
const attrs = {};
const mockBody = { classList: classListFactory() };
const mockModal = { id: 'screen-config', classList: classListFactory(['overlay', 'hidden']), style: {} };
let statusBarCalls = 0;
const routerSandbox = {
  localStorage: {
    getItem: (k) => Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null,
    setItem: (k, v) => { storage[k] = String(v); }
  },
  document: {
    readyState: 'complete',
    body: mockBody,
    documentElement: { setAttribute: (k, v) => { attrs[k] = v; } },
    getElementById: (id) => id === 'screen-config' ? mockModal : null,
    querySelector: () => ({ setAttribute: () => {} }),
    querySelectorAll: () => []
  },
  Capacitor: {
    Plugins: {
      StatusBar: {
        setBackgroundColor: () => { statusBarCalls++; return Promise.resolve(); },
        setStyle: () => Promise.resolve(),
        setOverlaysWebView: () => Promise.resolve()
      }
    }
  }
};
routerSandbox.window = routerSandbox;
vm.runInNewContext(routerSrc, routerSandbox);

ok(Boolean(routerSandbox.UIRouter), 'UIRouter expuesto en window');
ok(routerSandbox.UIRouter.setActTheme(4, false) === '4' && attrs['data-act'] === '4', 'setActTheme aplica data-act correctamente');
ok(routerSandbox.UIRouter.setActTheme(6, true) === 'endless' && attrs['data-act'] === 'endless', 'setActTheme soporta modo Endless');
ok(statusBarCalls >= 2, 'StatusBar de Capacitor sincronizado al cambiar de Acto');
ok(routerSandbox.UIRouter.saveSpeed(1.5) === 1.5 && routerSandbox.UIRouter.getSavedSpeed() === 1.5, 'Persistencia de velocidad (1x/1.5x/2x) operativa');
routerSandbox.UIRouter.applyReducedMotion(true);
ok(routerSandbox.UIRouter.isReducedMotion() && mockBody.classList.contains('reduced-motion'), 'Reducir movimiento se persiste y aplica a body');
routerSandbox.UIRouter.applyReducedMotion(false);
routerSandbox.UIRouter.open('screen-config');
ok(!mockModal.classList.contains('hidden') && routerSandbox.UIRouter.getStack().includes('screen-config'), 'UIRouter.open gestiona visibilidad y pila');
routerSandbox.UIRouter.close('screen-config');
ok(mockModal.classList.contains('hidden') && routerSandbox.UIRouter.getStack().length === 0, 'UIRouter.close limpia visibilidad y pila');

console.log('\n== 3. InputManager (js/core/input-manager.js) en ejecución ==');
const inputSrc = read('js/core/input-manager.js');
const clicked = [];
const makeBtn = (id, disabled = false) => ({
  id,
  disabled,
  classList: classListFactory(),
  style: {},
  click: () => clicked.push(id)
});
const inputElements = {
  'btn-hit': makeBtn('btn-hit'),
  'btn-stand': makeBtn('btn-stand'),
  'btn-double': makeBtn('btn-double', true),
  'btn-next-round': makeBtn('btn-next-round'),
  'next-round-container': { classList: classListFactory(['hidden']), style: {} }
};
let keyListener = null;
const inputSandbox = {
  gamePaused: false,
  UIRouter: { isAnyModalOpen: () => false },
  document: { getElementById: (id) => inputElements[id] || null },
  addEventListener: (ev, fn) => { if (ev === 'keydown') keyListener = fn; }
};
inputSandbox.window = inputSandbox;
vm.runInNewContext(inputSrc, inputSandbox);

ok(Boolean(inputSandbox.InputManager) && typeof keyListener === 'function', 'InputManager registrado en window.keydown');
keyListener({ key: 'h', preventDefault: () => {} });
ok(clicked.includes('btn-hit'), 'Tecla H dispara Pedir Carta (#btn-hit)');
keyListener({ key: 'd', preventDefault: () => {} });
ok(!clicked.includes('btn-double'), 'Tecla D respeta botón deshabilitado (#btn-double)');
keyListener({ key: 's', target: { tagName: 'INPUT' }, preventDefault: () => {} });
ok(!clicked.includes('btn-stand'), 'Atajos bloqueados cuando el foco está en un INPUT');

console.log('\n== 4. FXEngine (js/core/fx-engine.js) en ejecución ==');
const fxSrc = read('js/core/fx-engine.js');
const fxCanvas = {
  width: 440,
  height: 800,
  parentElement: { clientWidth: 440, clientHeight: 800 },
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 440, height: 800 }),
  getContext: () => ({
    clearRect: () => {}, save: () => {}, restore: () => {}, translate: () => {},
    rotate: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {},
    closePath: () => {}, fill: () => {}, fillRect: () => {}, arc: () => {}
  })
};
const fxSandbox = {
  UIRouter: { isReducedMotion: () => false, isVfxEnabled: () => true },
  document: { getElementById: (id) => id === 'fx-canvas' ? fxCanvas : null },
  requestAnimationFrame: () => 1,
  setTimeout: () => {}
};
fxSandbox.window = fxSandbox;
vm.runInNewContext(fxSrc, fxSandbox);

ok(Boolean(fxSandbox.FXEngine) && Object.keys(fxSandbox.FXEngine.PRESETS).length >= 9, 'FXEngine expone los 9 presets temáticos');
ok(fxSandbox.FXEngine.burst('blackjack') > 0 && fxSandbox.FXEngine.getActiveCount() > 0, 'FXEngine.burst genera partículas en canvas');
ok(fxSandbox.FXEngine.emitSuitBurst([{ suit: '♦' }, { suit: '♦' }, { suit: '♠' }]) > 0, 'FXEngine.emitSuitBurst emite según palo dominante');
fxSandbox.UIRouter.isVfxEnabled = () => false;
ok(fxSandbox.FXEngine.burst('crit') === 0, 'FXEngine respeta preferencia VFX OFF');

console.log('\n== 5. Integración en index.html, game.js, data/*.json y sandbox/ ==');
const htmlSrc = read('index.html');
const gameSrc = read('js/game.js');
ok(htmlSrc.includes('href="css/tokens.css"') && htmlSrc.includes('id="fx-canvas"'), 'index.html carga tokens.css y capa #fx-canvas');
ok(htmlSrc.includes('id="play-step-home"') && htmlSrc.includes('id="play-step-hero"') && htmlSrc.includes('id="play-step-tower"'), 'index.html implementa menú guiado en 3 pasos (Inicio -> Héroe -> Torre)');
ok(htmlSrc.includes('js/core/state-router.js') && htmlSrc.includes('js/core/input-manager.js') && htmlSrc.includes('js/core/fx-engine.js') && htmlSrc.includes('js/core/midwest-emo-synth.js'), 'index.html carga los 4 módulos core (incluyendo MidwestEmoSynth)');
ok(gameSrc.includes('window.goPlayStep = goPlayStep') && gameSrc.includes('window.toggleMusicStyle = toggleMusicStyle') && gameSrc.includes('window.cycleGameSpeed = cycleGameSpeed'), 'game.js expone goPlayStep, toggleMusicStyle y cycleGameSpeed');
ok(gameSrc.includes('RITMO, EFECTOS Y ACCESIBILIDAD'), 'showConfig() incluye controles de velocidad, VFX y accesibilidad');

console.log('\n== 5b. Sintetizador Midwest Emo × Gótico (8 pistas largas) ==');
const emoSrc = read('js/core/midwest-emo-synth.js');
const emoSandbox = { localStorage: { getItem: () => null, setItem: () => {} }, setInterval: () => 1, clearInterval: () => {} };
emoSandbox.window = emoSandbox;
vm.runInNewContext(emoSrc, emoSandbox);
ok(Boolean(emoSandbox.MidwestEmoSynth) && emoSandbox.MidwestEmoSynth.getStyle() === 'midwest_emo', 'MidwestEmoSynth activo por defecto en estilo midwest_emo');
ok(Boolean(emoSandbox.MidwestEmoSynth.SCENES.title && emoSandbox.MidwestEmoSynth.SCENES.combat && emoSandbox.MidwestEmoSynth.SCENES.campfire), 'MidwestEmoSynth define patrones FACGCE para title, combat y campfire');
ok(Array.isArray(emoSandbox.MidwestEmoSynth.TRACKS) && emoSandbox.MidwestEmoSynth.TRACKS.length >= 8, 'Álbum Midwest Emo × Gótico contiene al menos 8 pistas distintas');
ok(emoSandbox.MidwestEmoSynth.TRACKS.every(t => t.durationSec >= 65), 'Todas las 8 pistas duran al menos 65 segundos antes de repetir');
ok(
  emoSandbox.MidwestEmoSynth.resolveTrackForScene('combat', { act: 1 }) === 'act1_crypt' &&
  emoSandbox.MidwestEmoSynth.resolveTrackForScene('combat', { act: 2 }) === 'act2_diamond' &&
  emoSandbox.MidwestEmoSynth.resolveTrackForScene('combat', { act: 3 }) === 'act3_swamp' &&
  emoSandbox.MidwestEmoSynth.resolveTrackForScene('combat', { act: 4 }) === 'act4_void' &&
  emoSandbox.MidwestEmoSynth.resolveTrackForScene('boss', { act: 6 }) === 'boss_mandinga',
  'Resolución contextual asigna pistas alegres y góticas distintas según Acto/Jefe'
);
ok(gameSrc.includes('case "tie":') && gameSrc.includes('sprite-tie-player') && gameSrc.includes('sprite-tie-enemy'), 'game.js implementa animaciones diferenciadas de empate (tie) en ambos sprites');
ok(tokensCss.includes('@keyframes spriteTiePlayer') && tokensCss.includes('@keyframes spriteStrikePlayerV2') && tokensCss.includes('@keyframes spriteHurtPlayerV2'), 'tokens.css define movimientos distintos para ataque, empate y daño');
ok(tokensCss.includes('#fighter-clash-icon') && tokensCss.includes('opacity: 0 !important'), 'Centro de batalla oculta el icono de choque en reposo');
ok(!htmlSrc.includes('class="hero-progression-bar"') && gameSrc.includes('class="hero-card-tools-row"'), 'Selección de héroe elimina botones duplicados dejando una sola barra limpia');

const themeJson = JSON.parse(read('data/theme-tokens.json'));
const balanceJson = JSON.parse(read('data/balance.json'));
const presetsJson = JSON.parse(read('sandbox/presets.json'));
ok(themeJson.acts && Object.keys(themeJson.acts).length === 7, 'data/theme-tokens.json contiene 6 Actos + Endless');
ok(balanceJson.tower && balanceJson.tower.maxDemonicRelics === 5, 'data/balance.json coherente con reliquias y tienda');
ok(Array.isArray(presetsJson.presets) && presetsJson.presets.length >= 5, 'sandbox/presets.json define al menos 5 presets de prueba');
ok(fs.existsSync(path.join(root, 'sandbox', 'lab.html')), 'sandbox/lab.html existe para prototipado local');
ok(!fs.existsSync(path.join(root, 'www', 'sandbox')), 'sandbox/ NO se empaqueta en www/ ni en el APK');

console.log('\n== 6. Arte Mixto (Pixel Art 16-bit + Acuarela Gótica), Cómic Épico, Minijuego y HUD Limpio ==');
const knightSvg = read('assets/svg/knight_idle.svg');
const danteSvg = read('assets/svg/enemy_dante_spades.svg');
const bgArenaSvg = read('assets/svg/bg_arena.svg');
const comic1Svg = read('assets/comic_panel_1.svg');
const baritaSvg = read('assets/barita_logo.svg');
const itemSwordSvg = read('assets/svg/items/item_sword.svg');
ok(knightSvg.includes('shape-rendering="crispEdges"'), 'Héroes generados en Pixel Art 16-bit (crispEdges)');
ok(danteSvg.includes('shape-rendering="crispEdges"'), 'Jefes y enemigos generados en Pixel Art 16-bit');
ok(baritaSvg.includes('shape-rendering="crispEdges"'), 'Logo BARITA convertido a Pixel Art 16-bit');
ok(itemSwordSvg.includes('shape-rendering="crispEdges"'), 'Atlas de objetos/artefactos generado en Pixel Art 16x16');
ok(bgArenaSvg.includes('data-art-style="watercolor-gothic"'), 'Fondos de mapas generados en Acuarela Oscura/Gótica Atmosférica');
ok(comic1Svg.includes('shape-rendering="crispEdges"'), 'Paneles de cómic generados en Pixel Art 16-bit');
ok(emoSandbox.MidwestEmoSynth.TRACKS_BY_ID && Boolean(emoSandbox.MidwestEmoSynth.TRACKS_BY_ID.prologue_epic), 'Pista épica dedicada prologue_epic disponible para el cómic');
ok(!htmlSrc.includes('📖 HISTORIA DEL 21') && !htmlSrc.includes('comic-footer'), 'Cómic elimina rótulo superior y barra inferior de avance');
ok(!htmlSrc.includes('id="btn-quick-minigame"') && htmlSrc.includes('id="intro-goal-val"') && htmlSrc.includes('id="screen-intro-video"') && gameSrc.includes('window.openIntroMinigame = openIntroMinigame'), 'Video de introducción seguido de Tirachinas único al inicio sin botón de regreso en el menú');
ok(tokensCss.includes('image-rendering: pixelated') && tokensCss.includes('#score-meter-21-wrap') && tokensCss.includes('data-hint'), 'CSS aplica UI Pixel Art, oculta el termómetro y muestra sugerencias sutiles en botones');
ok(htmlSrc.includes('id="score-meter-21-fill"') && htmlSrc.includes('id="score-risk-pill"') && htmlSrc.includes('id="enemy-intent-badge"'), 'index.html preserva compatibilidad de IDs de combate');
ok(!htmlSrc.includes('id="btn-quick-story"'), 'index.html ya no muestra botón Historia en Inicio Rápido (solo al iniciar el juego)');
ok(gameSrc.includes('window.updateVisualCombatHints = updateVisualCombatHints') && gameSrc.includes('window.renderPixelItemIcon = renderPixelItemIcon'), 'game.js expone updateVisualCombatHints y renderPixelItemIcon');
ok(gameSrc.includes('localStorage.setItem("torre21_prologue_seen", "1")'), 'Prólogo se guarda como visto para no bloquear arranques posteriores');
ok(gameSrc.includes('pixel-hit-flash'), 'Hit-flash blanco arcade integrado en impactos');

console.log('\n== 7. v2.4.0: Tirachinas táctil, Árbol SVG de Ramas, 24 Sprites Pixel Art y Layout Móvil ==');
const itemFiles = fs.readdirSync(path.join(root, 'assets', 'svg', 'items')).filter(f => f.endsWith('.svg'));
ok(itemFiles.length >= 24, `Atlas Pixel Art contiene al menos 24 sprites en assets/svg/items/ (actual: ${itemFiles.length})`);
ok(gameSrc.includes('introMinigameState._resizeFn = resizeCanvas') && gameSrc.includes('distVisual') && tokensCss.includes('touch-action: none !important'), 'Tirachinas implementa reflow al abrir, hit-test visual real y touch-action: none');
ok(gameSrc.includes('classList.toggle("play-substep"') && tokensCss.includes('#screen-title.play-substep .title-nav-tabs'), 'Las 5 pestañas se ocultan en Selección de Héroe y Torre (exclusivas de Portada)');
ok(htmlSrc.includes('action-grid-compact') && tokensCss.includes('grid-template-columns: repeat(4, 1fr)') && tokensCss.includes('max-height: none !important'), 'Controles de batalla en 2 filas abajo + pantalla completa 100dvh en móvil');
ok(tokensCss.includes('grid-template-columns: 44px 1fr 44px'), 'Cómic inicial alinea los 7 puntos centrados y la X en grid simétrico');
ok(gameSrc.includes('TALENT_TREE_EDGES') && gameSrc.includes('window.selectTalentBranch = selectTalentBranch') && gameSrc.includes('tt-branches-svg'), 'Árbol de Talentos rediseñado como árbol interactivo con ramas SVG y nodos Pixel Art');

console.log('\n== 8. v2.5.0: Banner Central de Ronda/Muerte Súbita, Habilidad 100% y Cartas Pixel Art ==');
ok(htmlSrc.includes('id="round-transition-banner"') && tokensCss.includes('@keyframes roundSlashPop') && tokensCss.includes('@keyframes suddenDeathBurst'), 'Banner central cinematográfico de Siguiente Ronda y Muerte Súbita implementado');
ok(htmlSrc.includes('action-grid-v25') && tokensCss.includes('grid-template-columns: repeat(6, 1fr)') && tokensCss.includes('#btn-hero-skill'), 'Controles en grid simétrico de 6 columnas con Habilidad al 100% y 0 huecos');
ok(htmlSrc.includes('battle-top-hud-row') && tokensCss.includes('.battle-top-hud-row'), 'Franja táctica superior unificada en 1 fila horizontal');
ok(gameSrc.includes('window.renderPixelSuitIcon = renderPixelSuitIcon') && tokensCss.includes('.card-cosmetic-bg') && tokensCss.includes('pixel-suit-icon'), 'Cartas mejoradas, palos y cosméticos renderizados en 100% Pixel Art');

console.log('\n== 9. v2.6.0: Logo BARITA Mágico, Tipografía/Paleta Unificada y Arena PvP Competitivo ==');
ok(htmlSrc.includes('splash-rune-circle') && htmlSrc.includes('splash-wand-sparks') && tokensCss.includes('@keyframes wandSparkOrbit'), 'Splash BARITA implementa animación mágica con círculo rúnico, barrido y chispas de varita');
ok(tokensCss.includes('--font-pixel:   var(--font-display)') && tokensCss.includes('--bg-obsidian:'), 'Tipografía (Fredoka + Nunito) y paleta Gótica × Pixel unificadas globalmente');
ok(tokensCss.includes('#btn-hero-skill.skill-btn-locked') && tokensCss.includes('justify-content: center !important'), 'Botón de Habilidad bloqueada centra icono y texto');
ok(gameSrc.includes('window.getArenaLeagueInfo = getArenaLeagueInfo') && gameSrc.includes('window.arenaQuickRematch = arenaQuickRematch') && (htmlSrc.includes('id="arena-forged-deck-summary"') || htmlSrc.includes('id="arena-view-loadout"')), 'Arena PvP integra ligas con barra de puntos, Mazo Forjado de la Torre y revancha en 1 toque');

console.log(`\nRESULTADO: ${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);
