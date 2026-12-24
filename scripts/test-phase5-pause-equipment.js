// Fase 5.7: equipo visible también fuera de combate.
// El botón de pausa abre la ficha del jugador con sus artefactos,
// reliquias demoníacas, equipo base y bendición.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
const tokens = fs.readFileSync(path.join(root, 'css', 'tokens.css'), 'utf8');
const improvements = fs.readFileSync(path.join(root, 'js', 'improvements.js'), 'utf8');
const game = fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8');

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

console.log('== Fase 5.7: equipo fuera de combate ==');
assert(html.includes('id="pause-btn-equipo"'), 'La pausa tiene un botón para ver el equipo');
assert(html.includes("onclick=\"openFighterInspect('player')\""), 'El botón abre la ficha del jugador');
assert(game.includes('window.openFighterInspect = openFighterInspect'), 'openFighterInspect queda expuesto globalmente');
assert(game.includes('const artifacts = Array.isArray(p.artifacts) ? p.artifacts : [];'), 'La ficha lista los artefactos activos');
assert(game.includes('const demonRelics = Array.isArray(p.demonRelics) ? p.demonRelics : [];'), 'La ficha lista las reliquias demoníacas');
assert(game.includes('function openEquipPicker(slot, triggerEl)'), 'Existe un selector de equipo dentro de la ficha');
assert(game.includes('function equipBaseItem(slot, itemId)'), 'Existe la acción de equipar desde la bóveda');
assert(game.includes('function unequipBaseItem(slot)'), 'Existe la acción de desequipar');
assert(game.includes('window.openEquipPicker = openEquipPicker'), 'El selector queda expuesto globalmente');
assert(game.includes('function openEquipPicker(slot, triggerEl)'), 'El selector guarda el botón que lo abrió');
assert(game.includes('_lastEquipTrigger'), 'Recuerda el foco original para volver a él');
assert(game.includes('_lastEquipSlot'), 'Recuerda la ranura de equipo activa');
assert(game.includes('function refreshInspectEquipment(slot)'), 'El refresh puede devolver el foco a la ranura');
assert(game.includes('function setupEquipPickerKeyboard(container)'), 'Existe navegación táctil por flechas en el selector');
assert(game.includes('dataset.equipKeyboard'), 'El teclado no se registra dos veces');
assert(game.includes("ArrowDown"), 'La flecha abajo recorre los ítems');
assert(game.includes("ArrowUp"), 'La flecha arriba recorre los ítems');
assert(game.includes("Home") && game.includes("End"), 'Home y End saltan al primero y último ítem');
assert(game.includes("slot: \"weapon\""), 'La ranura de arma se puede cambiar');
assert(game.includes("slot: \"accessory\""), 'La ranura de accesorio se puede cambiar');
assert(game.includes('getEquipPickerItems(slot)'), 'El selector lee la bóveda permanente');
assert(game.includes('recalculatePlayerStats(p)'), 'Equipar o desequipar recalibra las estadísticas');
assert(game.includes('saveMidRunState()'), 'El cambio se guarda en la run');
assert(game.includes('aria-label="${escHtml(currentMeta.name)}. Equipo actual. Toca para desequipar."'), 'El ítem equipado tiene etiqueta accesible');
assert(game.includes('aria-label="${escHtml(it.name)}. Toca para equipar."'), 'Cada ítem de la bóveda tiene etiqueta accesible');
assert(game.includes('aria-current="${isCurrent ? "true" : "false"}"'), 'El ítem actual marca aria-current');
assert(game.includes('data-equip-slot="${b.slot || \'\'}"' ), 'Las ranuras base identifican su slot');
assert(game.includes('firstItem.focus()'), 'El selector enfoca el primer ítem al abrirse');
assert(game.includes('refreshInspectEquipment(_lastEquipSlot)'), 'Cerrar el selector devuelve el foco a la ranura');
assert(html.includes('id="screen-inspect"') && html.includes('role="dialog"') && html.includes('aria-modal="true"'),
  'La ficha se presenta como diálogo modal');
assert((html.match(/scope="col"/g) || []).length === 4,
  'La tabla de atributos tiene una cabecera por columna');
assert(tokens.includes('.modal-subtab-btn:focus-visible') && tokens.includes('.inspect-close-btn:focus-visible'),
  'Las pestañas y los botones de cerrar muestran foco visible');
assert(game.includes('function trapInspectFocus(e)'), 'Existe un trampa de foco para la ficha');
assert(game.includes('document.addEventListener("keydown", trapInspectFocus)'), 'La trampa de foco se registra una sola vez');
assert(game.includes('modal.setAttribute("aria-hidden", "false");'), 'Al abrir la ficha se anuncia como visible');
assert(game.includes('modal.setAttribute("aria-hidden", "true");'), 'Al cerrar la ficha se vuelve a ocultar');
assert(game.includes('e.shiftKey && document.activeElement === first'), 'Shift+Tab vuelve al último ítem');
assert(game.includes('!e.shiftKey && document.activeElement === last'), 'Tab vuelve al primer ítem');
assert(game.includes('function handleEscapeKey(e)'), 'Existe una tecla Escape para cerrar la ficha');
assert(game.includes('document.addEventListener("keydown", handleEscapeKey)'), 'La tecla Escape se registra una sola vez');
assert(game.includes('pickerOpen'), 'La tecla Escape cierra primero el selector de equipo');
assert(game.includes('closeEquipPicker();'), 'La tecla Escape cierra el selector de equipo');
assert(game.includes('closeFighterInspect();'), 'La tecla Escape cierra la ficha del rival o del jugador');
assert(game.includes('let _inspectReturnFocus = null'), 'La ficha recuerda el foco original');
assert(game.includes('_inspectReturnFocus = document.activeElement;'), 'Al abrir la ficha guarda el foco anterior');
assert(game.includes('const returnFocus = _inspectReturnFocus;'), 'Al cerrar se recupera el foco original');
assert(game.includes('!modal.classList.contains("hidden")'), 'El foco se devuelve solo si la ficha estaba abierta');
assert(game.includes('setTimeout(() => returnFocus.focus(), 0)'), 'El foco se devuelve tras cerrar la ficha');
assert(improvements.includes('_gameToastEl.setAttribute("role", "status");'), 'El aviso se anuncia como estado');
assert(improvements.includes('_gameToastEl.setAttribute("aria-live", "polite");'), 'El aviso se anuncia de forma amable');
assert(improvements.includes('_gameToastEl.textContent = message;'), 'El aviso muestra el mensaje real');
assert(improvements.includes('pointer-events:none'), 'El aviso no bloquea los toques');
assert(tokens.includes('@media (prefers-reduced-motion: reduce)'), 'Se respeta la preferencia de movimiento reducido');
assert(tokens.includes('animation-duration: 0.01ms') && tokens.includes('transition-duration: 0.01ms'),
  'Las animaciones y transiciones se reducen al mínimo');
assert(tokens.includes('@media (prefers-contrast: more)') && tokens.includes('--text-primary: #ffffff'),
  'El contraste alto refuerza texto y fondos');
assert(html.includes('class="skip-link"') && html.includes('href="#game-container"'),
  'Existe un salto de contenido para teclado');
assert(tokens.includes('.skip-link') && tokens.includes('transform: translateY(-200%)') && tokens.includes('.skip-link:focus-visible'),
  'El salto queda fuera de pantalla hasta recibir foco');
assert(tokens.includes('outline: 3px solid var(--color-gold)') && tokens.includes('box-shadow: 0 0 0 4px rgba(255, 209, 102, 0.25)'),
  'El foco teclado muestra un contorno ancho y una sombra de aviso');
assert(game.includes('const pauseModal = document.getElementById("screen-ingame-pause");'), 'El Esc cierra el menú de pausa');
assert(game.includes('const pauseConfirm = document.getElementById("pause-confirm-box");'), 'El Esc respeta una confirmación abierta');
assert(game.includes('closeInGamePauseMenu();'), 'El Esc cierra el menú de pausa');
assert(game.includes('function trapPauseMenuFocus(e)'), 'El menú de pausa tiene trampa de foco');
assert(game.includes('modal.contains(document.activeElement)'), 'El foco no sale del menú de pausa');
assert(game.includes('document.addEventListener("keydown", trapPauseMenuFocus)'), 'La trampa de foco se registra una sola vez');
assert(html.includes('id="screen-ingame-pause" class="overlay hidden" role="dialog" aria-modal="true" aria-labelledby="pause-title"'),
  'El menú de pausa se presenta como diálogo modal');
assert(html.includes('id="pause-title"'), 'El menú de pausa tiene un título identificado');
assert(html.includes('aria-labelledby="pause-title"'), 'El título nombra el diálogo de pausa');
assert(game.includes('const resumeBtn = modal.querySelector(".pause-grid-btn.resume");'), 'Al abrir la pausa el foco va a Continuar');
assert(game.includes('setTimeout(() => resumeBtn.focus(), 0)'), 'El foco se coloca al abrir el menú');
assert(game.includes('else if (typeof modal.focus === "function") modal.focus();'), 'Si no hay Continuar, el foco va al contenedor');
assert(game.includes('let _pauseReturnFocus = null;'), 'El menú recuerda dónde estaba el foco antes de abrirlo');
assert(game.includes('_pauseReturnFocus = document.activeElement;'), 'Guarda el elemento que abrió el menú');
assert(game.includes('const returnFocus = _pauseReturnFocus;'), 'Recuerda el foco original al cerrar');
assert(game.includes('setTimeout(() => returnFocus.focus(), 0);'), 'Devuelve el foco al abrir la pausa');
assert(html.includes('aria-controls="screen-ingame-pause"') && html.includes('aria-expanded="false"'),
  'El botón de pausa referencia el menú y arranca colapsado');
assert(game.includes('function setPauseMenuExpanded(open)'), 'El estado de apertura se actualiza desde el código');
assert(game.includes('setPauseMenuExpanded(true);') && game.includes('setPauseMenuExpanded(false);'),
  'Abre y cierra el estado expandido del botón');
assert(html.includes('id="pause-confirm-box" class="pause-confirm-box hidden" tabindex="-1"'),
  'La confirmación acepta foco como contenedor');
assert(game.includes('function focusPauseConfirm()'), 'Al abrir la confirmación se coloca el foco en VOLVER');
assert(game.includes('const cancelBtn = box.querySelector(".pause-conf-btn.cancel");'), 'El foco va primero al botón de cancelar');
assert(game.includes('else setTimeout(() => box.focus(), 0);'), 'Si no hay botón, el foco va al cuadro de confirmación');
assert(game.includes('if (pauseConfirm && !pauseConfirm.classList.contains("hidden")) {'), 'El primer Esc cierra la confirmación');
assert(game.includes('if (typeof cancelPauseConfirm === "function") cancelPauseConfirm();') && game.includes('e.preventDefault();'),
  'El primer Esc cancela la confirmación sin cerrar el menú');
assert(game.includes('closeInGamePauseMenu();\n    e.preventDefault();'), 'El segundo Esc cierra el menú');
assert(game.includes('let _pauseConfirmReturnFocus = null;'), 'La confirmación recuerda el botón que la abrió');
assert(game.includes('_pauseConfirmReturnFocus = document.activeElement;'), 'Guarda el foco al pedir reiniciar o salir');
assert(game.includes('const returnFocus = _pauseConfirmReturnFocus;'), 'Recuerda el foco al cancelar la confirmación');
assert(html.includes('id="pause-confirm-msg" aria-live="polite" aria-atomic="true"'),
  'El mensaje de confirmación se anuncia sin interrumpir');
assert(html.includes('aria-atomic="true"'), 'Se lee todo el mensaje, no solo un fragmento');
assert(html.includes('onclick="closeInGamePauseMenu()" aria-label="Cerrar menú de pausa"'),
  'El botón de cerrar la pausa anuncia su acción');
assert(html.includes('aria-label="Cerrar menú de pausa"'), 'El botón de cerrar tiene etiqueta accesible');
assert(html.includes('id="pause-music-slider"') && html.includes('aria-label="Volumen de música"'),
  'El control de música tiene etiqueta accesible');
assert(html.includes('id="pause-sfx-slider"') && html.includes('aria-label="Volumen de efectos"'),
  'El control de efectos tiene etiqueta accesible');
assert(html.includes('id="pause-volume-slider"') && html.includes('aria-label="Volumen general"'),
  'El control general tiene etiqueta accesible');
assert(html.includes('id="pause-vol-music-val"') && html.includes('aria-live="polite"'),
  'El valor de música se anuncia al cambiar');
assert(html.includes('id="pause-vol-sfx-val"') && html.includes('aria-live="polite"'),
  'El valor de efectos se anuncia al cambiar');
assert(html.includes('id="pause-vol-val"') && html.includes('aria-live="polite"'),
  'El valor general se anuncia al cambiar');
assert(html.includes('id="pause-btn-sound"') && html.includes('aria-pressed="true"'),
  'El botón de sonido arranca con estado expuesto');
assert(html.includes('id="pause-btn-haptic"') && html.includes('aria-pressed="true"'),
  'El botón de hápticos arranca con estado expuesto');
assert(html.includes('id="pause-lang-es"') && html.includes('aria-pressed="true"') && html.includes('id="pause-lang-en"') && html.includes('aria-pressed="false"'),
  'El selector de idioma marca el idioma activo');
assert(game.includes('soundBtn.setAttribute("aria-pressed", isSoundOn ? "true" : "false");'), 'El sonido actualiza su estado al cambiar');
assert(game.includes('btn.setAttribute("aria-pressed", hapticsActive ? "true" : "false");'), 'Los hápticos actualizan su estado al cambiar');
assert(game.includes('pLangEs.setAttribute("aria-pressed"') && game.includes('cfgLangEs.setAttribute("aria-pressed"'),
  'El idioma actualiza el estado en los botones de pausa y ajustes');
assert(html.includes('id="speed-btn-1"') && html.includes('aria-pressed="true"') && html.includes('id="speed-btn-15"') && html.includes('aria-pressed="false"'),
  'El selector de velocidad marca la opción activa');
assert(game.includes('const speedMap = { 1: "speed-btn-1", 1.5: "speed-btn-15", 2: "speed-btn-2" };'),
  'El cambio de velocidad actualiza el estado de los botones');
assert(game.includes('b.setAttribute("aria-pressed", "true")'), 'La opción activa se marca como presionada');
assert(html.includes('id="speed-indicator-badge"') && html.includes('aria-live="polite"'),
  'El valor de velocidad se anuncia al cambiar');
assert(html.includes('id="screen-codex" class="overlay hidden" role="dialog" aria-modal="true" aria-labelledby="codex-title"'),
  'El Códice se presenta como diálogo modal');
assert(html.includes('id="codex-title"'), 'El Códice tiene un título identificado');
assert(game.includes('let _codexReturnFocus = null;'), 'El Códice recuerda el foco original');
assert(game.includes('function trapCodexFocus(e)'), 'El Códice tiene trampa de foco');
assert(game.includes('m.contains(document.activeElement)'), 'El foco no sale del Códice');
assert(game.includes('const returnFocus = _codexReturnFocus;'), 'Al cerrar el Códice se devuelve el foco');

console.log('== Fase 5.7: objetivo táctil ==');
assert(css.includes('.ps-toggle-btn') && css.includes('min-height: 44px'),
  'Los botones de ajuste de pausa miden 44 px de alto');
assert(css.includes('padding: 8px 14px'), 'El botón de equipo tiene padding amplio para un pulgar cómodo');
assert(tokens.includes('.equip-picker-item') && tokens.includes('min-height: 48px'), 'Las filas de la bóveda miden 48 px de alto');
assert(tokens.includes('.equip-picker-back') && tokens.includes('min-height: 44px'), 'El botón de volver a la ficha mide 44 px de alto');
assert(tokens.includes('.equip-picker-item:focus-visible') && tokens.includes('outline: 3px solid #ffd166'),
  'El foco del selector de equipo tiene un contorno visible de 3 px');
assert(tokens.includes('.eq-base-card:focus-visible'), 'Las ranuras base también muestran foco visible');

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);