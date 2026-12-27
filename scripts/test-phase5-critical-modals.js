// Fase 5.46: modales críticos como diálogos con foco inicial, trampa y retorno.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const game = fs.readFileSync(path.join(root, "js", "game.js"), "utf8");
const improvements = fs.readFileSync(path.join(root, "js", "improvements.js"), "utf8");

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

const modals = [
  { id: "screen-codex-detail-modal", label: "cdd-name", name: "Detalle del Códice", focus: ".cdd-close-btn" },
  { id: "screen-achievements-modal", label: "ach-title", name: "Salón de Logros", focus: ".achievements-close-btn" },
  { id: "screen-hero-market-modal", label: "hero-market-title", name: "Mercado de Héroes", focus: ".inspect-close-btn" },
  { id: "screen-prestige-modal", label: "prestige-modal-title", name: "Altar de Prestigio", focus: ".prestige-modal-header .inspect-close-btn" },
  { id: "screen-backup-modal", label: "backup-modal-title", name: "Respaldo de Progreso", focus: ".backup-modal-card .inspect-close-btn" },
  { id: "screen-support-store", label: "support-store-title", name: "Tienda de Apoyo", focus: ".support-store-card .inspect-close-btn" },
  { id: "screen-hero-sheet", label: "hero-sheet-title", name: "Ficha del Héroe", focus: ".hero-sheet-close-btn" },
  { id: "screen-daily-login", label: "daily-login-title", name: "Recompensas Diarias", focus: ".daily-login-close-btn" },
  { id: "screen-lore-chapter", label: "lore-chapter-title", name: "Crónica", focus: ".hero-sheet-close-btn" },
  { id: "screen-gamble-forge", label: "gamble-forge-title", name: "El Yunque de la Fragua", focus: ".gamble-forge-leave-btn" },
  { id: "screen-deck-viewer", label: "deck-viewer-title", name: "Visor de Baraja", focus: ".deck-close-action" },
  { id: "screen-card-detail", label: "card-detail-name", name: "Detalle de Carta", focus: ".card-detail-close-btn" },
  { id: "screen-shortcuts", label: "shortcuts-title", name: "Atajos de Teclado", focus: ".shortcuts-close-btn" },
  { id: "screen-hero-skin-modal", label: "smc-hero-title", name: "Aspectos de Héroe", focus: ".inspect-close-btn" },
  { id: "modal-hero-talents", label: "talents-modal-title", name: "Árbol de Talentos", focus: ".inspect-close-btn" },
  { id: "screen-config", label: "config-title", name: "Configuración", focus: ".config-btn-back" },
  { id: "screen-privacy", label: "privacy-title", name: "Política de Privacidad", focus: ".inspect-close-btn" },
  { id: "screen-abyss-pact-modal", label: "abyss-pact-title", name: "Pacto del Abismo", focus: ".abyss-reject-btn" },
  { id: "screen-rewarded-ad", label: "rewarded-ad-title", name: "Anuncio Recompensado", focus: ".rad-btn-skip" },
  { id: "screen-levelup", label: "levelup-title", name: "Subida de Nivel", focus: "" },
  { id: "screen-ascension-upgrade", label: "ascension-upgrade-title", name: "Mejora de Ascenso", focus: "" },
  { id: "screen-event", label: "event-title", name: "Evento", focus: "" },
  { id: "screen-combat-loot", label: "combat-loot-title", name: "Botín de Combate", focus: "" },
  { id: "screen-starter-blessing", label: "starter-blessing-title", name: "Bendición Inicial", focus: "" },
  { id: "screen-bet", label: "bet-title", name: "Apuesta de Poder", focus: "" },
  { id: "screen-fate-wheel", label: "wheel-title", name: "Rueda del Destino", focus: "" },
  { id: "screen-campfire-modal", label: "campfire-title", name: "Hoguera Ancestral", focus: "" }
];

console.log("== Fase 5.46: modales críticos accesibles ==");
for (const m of modals) {
  assert(
    html.includes(`id="${m.id}"`) &&
    html.includes('role="dialog"') &&
    html.includes('aria-modal="true"') &&
    html.includes(`aria-labelledby="${m.label}"`) &&
    html.includes('tabindex="-1"'),
    `${m.name} se declara como diálogo modal`
  );
  assert(html.includes(`id="${m.label}"`), `${m.name} tiene un título identificado`);
}

assert(game.includes("const _focusTrapModalIds = ["), "Existe la lista de modales con trampa de foco");
for (const m of modals) {
  assert(game.includes(`"${m.id}"`), `${m.name} está incluido en la trampa de foco`);
}
assert(game.includes("function trapCriticalModalFocus(e)"), "Hay una trampa de foco para los modales críticos");
assert(game.includes("function rememberModalFocus(id)"), "Se recuerda el foco original al abrir");
assert(game.includes("function showModalWithFocus(id, focusSelector)"), "Se coloca el foco inicial al abrir");
assert(game.includes("function hideModalWithFocus(id)"), "Se devuelve el foco al cerrar");
assert(game.includes("document.addEventListener(\"keydown\", trapCriticalModalFocus)"), "La trampa se registra una sola vez");

assert(game.includes('showModalWithFocus("screen-codex-detail-modal", ".cdd-close-btn")'), "El detalle del Códice enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-codex-detail-modal")'), "El detalle del Códice devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-achievements-modal", ".achievements-close-btn")'), "Logros enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-achievements-modal")'), "Logros devuelven el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-hero-market-modal", ".inspect-close-btn")'), "Mercado de héroes enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-hero-market-modal")'), "Mercado de héroes devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-prestige-modal", ".prestige-modal-header .inspect-close-btn")'), "Prestigio enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-prestige-modal")'), "Prestigio devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-backup-modal", ".backup-modal-card .inspect-close-btn")'), "Respaldo enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-backup-modal")'), "Respaldo devuelve el foco al cerrar");
assert(improvements.includes('window.showModalWithFocus("screen-support-store", ".support-store-card .inspect-close-btn")'), "Tienda de apoyo enfoca su botón de cerrar");
assert(improvements.includes('window.hideModalWithFocus("screen-support-store")'), "Tienda de apoyo devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-hero-sheet", ".hero-sheet-close-btn")'), "Ficha del héroe enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-hero-sheet")'), "Ficha del héroe devuelve el foco al cerrar");
assert(improvements.includes('window.showModalWithFocus("screen-daily-login", ".daily-login-close-btn")'), "Recompensas diarias enfoca su botón de cerrar");
assert(improvements.includes('window.hideModalWithFocus("screen-daily-login")'), "Recompensas diarias devuelven el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-lore-chapter", ".hero-sheet-close-btn")'), "Crónica enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-lore-chapter")'), "Crónica devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-gamble-forge", ".gamble-forge-leave-btn")'), "El Yunque enfoca su botón de volver");
assert(game.includes('hideModalWithFocus("screen-gamble-forge")'), "El Yunque devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-deck-viewer", ".deck-close-action")'), "Visor de baraja enfoca su botón de volver");
assert(game.includes('hideModalWithFocus("screen-deck-viewer")'), "Visor de baraja devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-card-detail", ".card-detail-close-btn")'), "Detalle de carta enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-card-detail")'), "Detalle de carta devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("screen-shortcuts", ".shortcuts-close-btn")'), "Ayuda de teclado enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("screen-shortcuts")'), "Ayuda de teclado devuelve el foco al cerrar");
assert(game.includes('showModalWithFocus("modal-hero-talents", ".inspect-close-btn")'), "Árbol de talentos enfoca su botón de cerrar");
assert(game.includes('hideModalWithFocus("modal-hero-talents")'), "Árbol de talentos devuelve el foco al cerrar");
assert(improvements.includes("window.announceStatus = announceStatus"), "Existe un anuncio de estado para acciones asíncronas");
assert(improvements.includes('Respaldo local guardado; la nube no se pudo sincronizar'), "Sincronización manual anuncia que el respaldo local quedó guardado y que la nube falló");
assert(improvements.includes('announceStatus("No se pudo completar el respaldo.", true)'), "Sincronización manual anuncia error de forma assertiva");
assert(improvements.includes("function ensureIconButtonLabels"), "Existe etiquetado automático para botones solo-icono");
assert(game.includes("if (!modal || modal.classList.contains(\"hidden\")) return;") && !/if \(!modal\.querySelector\("#inspect-active-items \.equip-picker-item"\) return;\)/.test(game), "La ficha de combate mantiene trampa de foco sin depender del selector de equipo");

console.log(`\nResultado: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);