/**
 * ============================================================
 *  improvements.js - Fases 2, 3, 5, 6 del Plan de Mejora (v1.9.3)
 *  Blackjack Tower: The Jack's Ascent
 *  Cargado DESPUES de game.js
 * ============================================================
 */
(function () {
  "use strict";
  window.IMPROVEMENTS_VERSION = "v4.5.1";

  // FIX CRÍTICO BLOQUEANTE (v1.9.0): Forzar cierre de modales de combate en el arranque
  try {
    const mg = document.getElementById("modal-combat-gear");
    if (mg) { mg.classList.add("hidden"); mg.style.display = "none"; }
    const ml = document.getElementById("modal-combat-log");
    if (ml) { ml.classList.add("hidden"); ml.style.display = "none"; }
  } catch (_) {}

  /* ============================================================
     TOAST GENÉRICO — sustituye a los diálogos nativos del navegador
     para avisos cortos (límites, errores de compra, avisos).
     ============================================================ */
  let _gameToastEl = null;
  let _gameToastTimer = null;

  function showGameToast(message, kind, durationMs) {
    try {
      // Podar avisos repetitivos de recordatorio en pisos avanzados sin ocultar alertas/logros/compras
      const gs = window.gameState;
      const msgStr = String(message || "");
      if (gs && (gs.floor || 1) >= 3 && (kind === "info" || !kind) && /CONSEJO|SUGERENCIA|RECUERDA|TOCA\s+PARA/i.test(msgStr)) {
        return;
      }
      const container = document.getElementById("game-container") || document.getElementById("stage") || document.body;
      if (!container) return;
      if (!_gameToastEl || !_gameToastEl.isConnected) {
        _gameToastEl = document.createElement("div");
        _gameToastEl.id = "game-toast";
        _gameToastEl.setAttribute("role", "status");
        _gameToastEl.setAttribute("aria-live", "polite");
        _gameToastEl.style.cssText = "position:absolute;left:50%;bottom:15%;transform:translateX(-50%);z-index:20000;background:rgba(11,12,16,0.97);border:1.5px solid #ffd166;border-radius:10px;padding:9px 14px;font-family:var(--font-pixel,monospace);font-size: 11px;line-height:1.5;color:#ffd166;box-shadow:0 8px 24px rgba(0,0,0,0.85);text-align:center;max-width:84%;pointer-events:none;display:none;animation:popInModal 0.25s ease;";
        container.appendChild(_gameToastEl);
      }
      const warn = (kind === "warn" || kind === "error");
      _gameToastEl.style.borderColor = warn ? "#e63946" : "#ffd166";
      _gameToastEl.style.color = warn ? "#ff758f" : "#ffd166";
      _gameToastEl.textContent = message;
      _gameToastEl.style.display = "block";
      clearTimeout(_gameToastTimer);
      const hideDelay = Math.max(900, Number(durationMs) || 1900);
      _gameToastTimer = setTimeout(function () {
        if (_gameToastEl) _gameToastEl.style.display = "none";
      }, hideDelay);
    } catch (_) {}
  }
  window.showGameToast = showGameToast;

  function announceStatus(message, assertive) {
    try {
      let status = document.getElementById("aria-status");
      if (!status) {
        status = document.createElement("div");
        status.id = "aria-status";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", assertive ? "assertive" : "polite");
        status.setAttribute("aria-atomic", "true");
        status.style.position = "absolute";
        status.style.left = "-9999px";
        status.style.width = "1px";
        status.style.height = "1px";
        status.style.overflow = "hidden";
        document.body.appendChild(status);
      }
      status.setAttribute("aria-live", assertive ? "assertive" : "polite");
      status.textContent = message;
    } catch (_) {}
  }
  window.announceStatus = announceStatus;

  function ensureIconButtonLabels() {
    const defaults = [
      [".inspect-close-btn", "Cerrar"],
      [".banner-close-btn", "Cerrar banner"],
      [".pack-close-mini-btn", "Cerrar"],
      [".shortcuts-close-btn", "Cerrar ayuda de teclado"],
      [".combat-modal-close", "Cerrar registro de combate"],
      [".arena-close-btn", "Cerrar Arena"]
    ];
    defaults.forEach(([selector, label]) => {
      document.querySelectorAll(selector).forEach(btn => {
        if (!btn || btn.getAttribute("aria-label") || btn.getAttribute("title")) return;
        const text = (btn.textContent || "").trim();
        // Un botón con letras/números es texto real, no un icono: no se etiqueta.
        if (text && /[a-zA-Z0-9]/.test(text)) return;
        btn.setAttribute("aria-label", label);
      });
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureIconButtonLabels);
  } else {
    ensureIconButtonLabels();
  }

  function showGameConfirm(opts, arg2, arg3, arg4, arg5, arg6) {
    let o = {};
    if (typeof opts === "string") {
      if (typeof arg2 === "function") {
        o = {
          title: "CONFIRMAR",
          message: opts,
          onConfirm: arg2,
          onCancel: typeof arg3 === "function" ? arg3 : null,
          okLabel: typeof arg4 === "string" ? arg4 : "SÍ",
          cancelLabel: typeof arg5 === "string" ? arg5 : "NO"
        };
      } else {
        o = {
          title: opts,
          message: typeof arg2 === "string" ? arg2 : "",
          onConfirm: typeof arg3 === "function" ? arg3 : null,
          onCancel: typeof arg4 === "function" ? arg4 : null,
          okLabel: typeof arg5 === "string" ? arg5 : "SÍ",
          cancelLabel: typeof arg6 === "string" ? arg6 : "NO"
        };
      }
    } else {
      o = opts || {};
    }
    const container = document.getElementById("game-container") || document.getElementById("stage") || document.body;
    if (!container) { if (typeof o.onCancel === "function") o.onCancel(); return; }
    const prev = document.getElementById("game-confirm");
    if (prev) prev.remove();
    const returnFocus = document.activeElement;
    const el = document.createElement("div");
    el.id = "game-confirm";
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "game-confirm-title");
    el.setAttribute("aria-describedby", "game-confirm-message");
    el.setAttribute("tabindex", "-1");
    el.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:500000;background:rgba(11,12,16,0.98);border:1.5px solid #ffd166;border-radius:12px;padding:14px 16px;max-width:86%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,0.9);animation:popInModal 0.2s ease;";
    const buttonsHtml = o.single
      ? '<button id="game-confirm-ok" style="width:100%;min-height:42px;background:linear-gradient(135deg,#2a9d8f,#1b6b62);border:1px solid #66fcf1;color:#fff;font-family:var(--font-pixel,monospace);font-size: 11px;border-radius:8px;cursor:pointer;">' + (o.okLabel || 'ACEPTAR') + '</button>'
      : '<div style="display:flex;gap:8px;justify-content:center;">' +
          '<button id="game-confirm-ok" style="flex:1;min-height:40px;background:linear-gradient(135deg,#2a9d8f,#1b6b62);border:1px solid #66fcf1;color:#fff;font-family:var(--font-pixel,monospace);font-size: 11px;border-radius:8px;cursor:pointer;">' + (o.okLabel || 'SÍ') + '</button>' +
          '<button id="game-confirm-cancel" style="flex:1;min-height:40px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.2);color:#c5c6c7;font-family:var(--font-pixel,monospace);font-size: 11px;border-radius:8px;cursor:pointer;">' + (o.cancelLabel || 'NO') + '</button>' +
        '</div>';
    el.innerHTML =
      '<div id="game-confirm-title" style="font-family:var(--font-pixel,monospace);font-size: 11px;color:#ffd166;margin-bottom:6px;">' + (o.title || 'CONFIRMAR') + '</div>' +
      '<div id="game-confirm-message" style="font-size: 11px;color:#c5c6c7;line-height:1.5;margin-bottom:12px;white-space:pre-line;">' + (o.message || '') + '</div>' +
      buttonsHtml;
    container.appendChild(el);
    const okBtn = el.querySelector("#game-confirm-ok");
    const cancelBtn = el.querySelector("#game-confirm-cancel");
    const focusableButtons = () => [...el.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetWidth > 0 || b.offsetHeight > 0);
    const trap = (e) => {
      if (e.key !== "Tab") return;
      const buttons = focusableButtons();
      if (buttons.length === 0) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!el.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const close = () => {
      el.removeEventListener("keydown", trap);
      if (el.parentNode) el.remove();
      if (returnFocus && typeof returnFocus.focus === "function" && document.contains(returnFocus)) {
        setTimeout(() => returnFocus.focus(), 0);
      }
    };
    el.addEventListener("keydown", trap);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        if (typeof o.onCancel === "function") o.onCancel();
      }
    });
    if (okBtn) okBtn.onclick = () => { close(); try { playButtonClickSound(); } catch (_) {} if (typeof o.onConfirm === "function") o.onConfirm(); };
    if (cancelBtn) cancelBtn.onclick = () => { close(); try { playButtonClickSound(); } catch (_) {} if (typeof o.onCancel === "function") o.onCancel(); };
    const initial = cancelBtn || okBtn || el;
    if (initial && typeof initial.focus === "function") initial.focus();
  }
  window.showGameConfirm = showGameConfirm;

  // Modal informativo de un solo botón: sustituye al diálogo nativo del navegador.
  function showGameAlert(message, title, onOk) {
    showGameConfirm({
      title: title || "AVISO",
      message: message || "",
      single: true,
      okLabel: "ACEPTAR",
      onConfirm: typeof onOk === "function" ? onOk : null
    });
  }
  window.showGameAlert = showGameAlert;

  /* ============================================================
     SPRINT 4 - PERKS TÁCTICOS (15 COMBOS DE CONDICIÓN)
     Antes "SYNERGY_COMBOS". Se renombran porque "Sinergia" está
     reservado para las combinaciones elementales de cartas
     (triggerHandSynergies en game.js). Cada perk es una condición
     de combate que se reevalúa en cada mano ganada.
     ============================================================ */
  const TACTICAL_PERKS = [
    { id: "iron_wall",      name: "MURALLA DE HIERRO",    icon: "🛡️",
      desc: "DEF 5 + Escudo 10 -> +3 DEF frente al próximo contraataque",
      check: (p, gs) => p.def >= 5 && (gs.status.playerShield || 0) >= 10,
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 0; p._synergyBonusDef = (p._synergyBonusDef || 0) + 3; }
    },
    { id: "assassin_edge",  name: "FILO DEL ASESINO",     icon: "🗡️",
      desc: "Picaro + Mano Par -> +3 PWR esta mano",
      check: (p) => p.class === "rogue" && p.playerScore % 2 === 0 && p.playerScore > 0,
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 3; }
    },
    { id: "plague_master",  name: "MAESTRO DE LA PLAGA",  icon: "☠️",
      desc: "Veneno 3 rival + Nigromante -> veneno x1.5",
      check: (p, gs) => p.class === "necromancer" && (gs.status.enemyPoison || 0) >= 3,
      apply: (p, e, gs) => { gs.status.enemyPoison = Math.floor((gs.status.enemyPoison || 0) * 1.5); }
    },
    { id: "diamond_heart",  name: "CORAZÓN DE DIAMANTE",  icon: "💎",
      desc: "HP>80% + Escudo>=8 -> +6 Ataque directo y +15% Crítico esta mano",
      check: (p, gs) => p.hp >= p.maxHp * 0.80 && (gs.status.playerShield || 0) >= 8,
      apply: (p) => { p._synergyDiamondHeartDirect = 6; p._synergyDiamondHeartCrit = 0.15; }
    },
    { id: "dark_harvest",   name: "COSECHA OSCURA",        icon: "💀",
      desc: "3+ rivales caídos + Nigromante -> +8 HP al vencer",
      check: (p, gs) => p.class === "necromancer" && (gs.killCount || 0) >= 3,
      apply: (p) => { p._synergyDarkHarvest = true; }
    },
    { id: "monks_clarity",  name: "CLARIDAD DEL MONJE",   icon: "🧘",
      desc: "Monje + Mano 18+ sin Bust -> revela cartas rival",
      check: (p) => p.class === "monk" && p.playerScore >= 18 && !p.bust,
      apply: (p, e) => { e.enemyRevealed = true; }
    },
    { id: "fire_and_ice",   name: "FUEGO Y HIELO",         icon: "🔥",
      desc: "Quemadura rival 2+ + Sello Ígneo en mano -> +4 daño",
      check: (p, gs) => (gs.status.enemyBurn || 0) >= 2 && p.playerHand && p.playerHand.some(c => c && c.enchantment && (c.enchantment.id === "ignite" || c.enchantment.element === "fire")),
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 4; }
    },
    { id: "golden_touch",   name: "TOQUE DE MIDAS",        icon: "🪙",
      desc: "Oro 50+ + Piso par -> +2 oro al vencer mano",
      check: (p, gs) => gs.gold >= 50 && gs.floor % 2 === 0,
      apply: (p) => { p._synergyGoldenTouch = true; }
    },
    { id: "survivor",       name: "SUPERVIVIENTE",          icon: "❤️‍🩹",
      desc: "HP 25% o menos -> +5 Escudo + +5 HP",
      check: (p) => p.hp <= p.maxHp * 0.25 && p.hp > 0,
      apply: (p, e, gs) => { gs.status.playerShield = (gs.status.playerShield || 0) + 5; p.hp = Math.min(p.maxHp, p.hp + 5); }
    },
    { id: "chain_lightning", name: "RAYO EN CADENA",       icon: "⚡",
      desc: "3+ manos ganadas seguidas -> +5 daño",
      check: (p) => (p._winStreak || 0) >= 3,
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 5; }
    },
    { id: "shield_bash",    name: "GOLPE DE ESCUDO",       icon: "🛡️",
      desc: "Caballero + Escudo 15+ -> +3 daño al atacar",
      check: (p, gs) => p.class === "knight" && (gs.status.playerShield || 0) >= 15,
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 3; }
    },
    { id: "vanishing_act",  name: "ACTO DE DESAPARICIÓN",  icon: "💨",
      desc: "Pícaro + turno impar -> 20% de esquivar el próximo contraataque",
      check: (p) => p.class === "rogue" && p.handNumber % 2 === 1,
      apply: (p) => { p._synergyExtraDodge = 0.20; }
    },
    { id: "last_stand",     name: "ÚLTIMA RESISTENCIA",     icon: "🏰",
      desc: "HP 15 o menos + DEF 3+ -> el próximo golpe rival a 1 daño",
      check: (p) => p.hp <= 15 && p.def >= 3,
      apply: (p) => { p._synergyLastStand = true; }
    },
    { id: "arcane_surge",   name: "OLEADA ARCANA",          icon: "🔮",
      desc: "3+ sellos en baraja -> +2 daño y +2 Escudo por mano",
      check: (p) => Object.keys(p.cardEnchantments || {}).length >= 3,
      apply: (p, e, gs) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 2; gs.status.playerShield = (gs.status.playerShield || 0) + 2; }
    },
    { id: "dragon_slayer",  name: "CAZADOR DE DRAGONES",    icon: "🐉",
      desc: "Rival es Dragón o BLACK + HP>50% -> +8 daño directo",
      check: (p, gs) => (gs.enemy.trait === "dragon" || gs.enemy.trait === "abyss") && p.hp > p.maxHp * 0.5,
      apply: (p) => { p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 8; }
    }
  ];
  window.TACTICAL_PERKS = TACTICAL_PERKS;
  // Compatibilidad con código previo a la migración
  window.SYNERGY_COMBOS = TACTICAL_PERKS;

  // Los perks son "por mano": sus flags se limpian antes de reevaluar
  // para que nunca se acumulen de una mano a otra.
  function resetTacticalPerkFlags(p) {
    if (!p) return;
    p._synergyBonusPwr = 0;
    p._synergyBonusDef = 0;
    p._synergyDarkHarvest = false;
    p._synergyGoldenTouch = false;
    p._synergyExtraDodge = 0;
    p._synergyLastStand = false;
    p._synergyDiamondHeartDirect = 0;
    p._synergyDiamondHeartCrit = 0;
  }
  window.resetTacticalPerkFlags = resetTacticalPerkFlags;

  function evaluateSynergies(p, e, gs) {
    if (!p) return [];
    resetTacticalPerkFlags(p);
    const activated = [];
    TACTICAL_PERKS.forEach(combo => {
      try { if (combo.check(p, gs)) { combo.apply(p, e, gs); activated.push(combo); } } catch (_) {}
    });
    return activated;
  }
  window.evaluateSynergies = evaluateSynergies;
  window.evaluateTacticalPerks = evaluateSynergies;

  function showSynergyPopups(activated) {
    if (!activated || !activated.length) return;

    // Desduplicar combos idénticos para no mostrar el mismo perk 2 o 3 veces
    const seen = new Set();
    const uniqueCombos = [];
    for (const c of activated) {
      const key = (c.id || c.name || "").trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueCombos.push(c);
      }
    }

    // Eliminar completamente cualquier banner grande de fondo cian
    try {
      const cb = document.getElementById("combat-banner");
      if (cb) cb.classList.add("hidden");
    } catch (_) {}

    window.dismissTacticalPerkToasts = function() {
      try {
        const cont = document.getElementById("tactical-perks-container");
        if (cont) cont.innerHTML = "";
        document.querySelectorAll(".tactical-perk-toast").forEach(t => t.remove());
      } catch (_) {}
    };

    const stage = document.getElementById("stage") || document.getElementById("game-container") || document.body;
    let container = document.getElementById("tactical-perks-container");
    if (!container && stage) {
      container = document.createElement("div");
      container.id = "tactical-perks-container";
      stage.appendChild(container);
    }

    uniqueCombos.forEach((combo, i) => {
      setTimeout(() => {
        if (typeof addLog === "function") addLog(`⚡ [PERK TÁCTICO] ${combo.icon} ${combo.name}: ${combo.desc}`, "critical");
        try {
          // ¡PERK TÁCTICO ACTIVADO! (Notificación individual en cascada descendente)
          const targetCont = document.getElementById("tactical-perks-container") || stage;
          const toast = document.createElement("div");
          toast.className = "tactical-perk-toast";
          toast.style.cursor = "pointer";
          toast.title = "Toca para ver detalles del Perk";
          toast.onclick = () => {
            if (typeof showGameAlert === "function") {
              showGameAlert(`⚡ [PERK TÁCTICO: ${combo.name}]\n\n${combo.desc}`, "¡PERK TÁCTICO ACTIVADO!");
            }
          };
          toast.innerHTML = `<div class="tpt-icon">${combo.icon}</div><div class="tpt-body"><div class="tpt-name">⚡ PERK: ${combo.name.toUpperCase()}</div><div class="tpt-desc">${combo.desc}</div></div>`;
          targetCont.appendChild(toast);
          setTimeout(() => { if (toast && toast.parentNode) toast.parentNode.removeChild(toast); }, 3000);
        } catch (_) {}
        if (i === 0 && typeof playSynergyComboSound === "function") { try { playSynergyComboSound(); } catch (_) {} }
      }, i * 180);
    });
  }
  window.showSynergyPopups = showSynergyPopups;

  /* ============================================================
     FASE 2.2 - CALOR DE LA TORRE (Tower Heat)
     +10% HP enemigo cada 3 niveles de Maestria (max x2.0)
     ============================================================ */
  function getTowerHeatMultiplier() {
    const gs = window.gameState;
    if (!gs || !gs.player) return 1;
    const diff = gs.diff || (typeof window.getGameDifficulty === "function" ? window.getGameDifficulty() : "normal");
    if (diff === "normal") return 1.0;
    const ml = gs.player.masteryLevel || 1;
    const stacks = Math.floor((ml - 1) / 3);
    return Math.min(1 + stacks * 0.10, 2.0);
  }
  window.getTowerHeatMultiplier = getTowerHeatMultiplier;

  function getTowerHeatLabel() {
    const mult = getTowerHeatMultiplier();
    const pct = Math.round((mult - 1) * 100);
    if (pct === 0) return null;
    const ml = ((window.gameState || {}).player || {}).masteryLevel || 1;
    const stacks = Math.floor((ml - 1) / 3);
    const tier = stacks >= 4 ? "INFERNAL" : stacks >= 2 ? "ARDIENTE" : "TEMPLADO";
    return tier + " +" + pct + "% HP enemigo (Maestria " + ml + ")";
  }
  window.getTowerHeatLabel = getTowerHeatLabel;

  /* ============================================================
     FASE 2.3 - TIENDA: LIMITE DE 2 COMPRAS POR VISITA
     ============================================================ */
  let _shopPurchasesThisVisit = 0;
  const SHOP_MAX_PURCHASES = 2;

  /* BLOQUE 3: usar el contador guardado en el jugador como fuente de verdad */
  function _getShopPurchases() {
    const gs = (typeof window !== "undefined" && window.gameState) || {};
    if (gs.player && typeof gs.player.shopPurchasesThisFloor === "number") {
      return gs.player.shopPurchasesThisFloor;
    }
    if (typeof gs.shopPurchasesThisFloor === "number") return gs.shopPurchasesThisFloor;
    return _shopPurchasesThisVisit;
  }
  function _setShopPurchases(n) {
    _shopPurchasesThisVisit = n;
    const gs = (typeof window !== "undefined" && window.gameState) || {};
    gs.shopPurchasesThisFloor = n;
    if (gs.player) gs.player.shopPurchasesThisFloor = n;
  }

  function resetShopPurchaseCount() { _setShopPurchases(0); }
  window.resetShopPurchaseCount = resetShopPurchaseCount;

  function canMakeShopPurchase() { return _getShopPurchases() < SHOP_MAX_PURCHASES; }
  window.canMakeShopPurchase = canMakeShopPurchase;

  function recordShopPurchase() {
    _setShopPurchases(_getShopPurchases() + 1);
    updateShopPurchaseBadge();
    if (_getShopPurchases() >= SHOP_MAX_PURCHASES && typeof addLog === "function") {
      addLog("Límite de compras con oro alcanzado en este piso (las 💀 no cuentan).", "warning");
    }
  }
  window.recordShopPurchase = recordShopPurchase;

  function getShopPurchasesRemaining() { return Math.max(0, SHOP_MAX_PURCHASES - _getShopPurchases()); }
  window.getShopPurchasesRemaining = getShopPurchasesRemaining;

  function updateShopPurchaseBadge() {
    const badge = document.getElementById("shop-purchase-badge");
    const rem = getShopPurchasesRemaining();
    if (badge) {
      badge.textContent = rem > 0 ? rem + " compra" + (rem !== 1 ? "s" : "") + " restante" + (rem !== 1 ? "s" : "") : "0 compras restantes (Límite alcanzado)";
      badge.style.color = rem > 0 ? "#ffd166" : "#ff758f";
    }
    if (rem <= 0) {
      document.querySelectorAll(".shop-action-btn.buy").forEach(btn => {
        const text = (btn.innerText || btn.textContent || "").toUpperCase();
        const isGold = text.includes("🪙") || text.includes("ORO") || btn.classList.contains("gold-purchase") || btn.classList.contains("gold-relic");
        const isCrypt = text.includes("💀") || text.includes("CRIPTA") || text.includes("METAMONEDAS");
        if (isGold && !isCrypt) {
          btn.disabled = true;
          btn.classList.add("shop-locked");
          btn.setAttribute("title", "Límite de compras de oro alcanzado en este bazar (2/2)");
        }
      });
    }
  }
  window.updateShopPurchaseBadge = updateShopPurchaseBadge;

  /* ============================================================
     BLOQUE 4: Catálogo y aplicación de Mejoras de Ascenso
     ============================================================ */
  const ASCENSION_UPGRADES = [
    { id: "hp",        icon: "💖", title: "VITALIDAD DE JACK",   desc: "+20 Salud Máxima y curación inmediata de +30 HP.",          category: "buff" },
    { id: "pwr",       icon: "⚔️", title: "FURIA DE JACK",       desc: "+2 PWR de ataque durante esta ascensión.",                 category: "buff" },
    { id: "def",       icon: "🛡️", title: "BASTIÓN DE JACK",      desc: "+1 DEF y +8 Escudo azul protector para esta run.",          category: "buff" },
    { id: "crit",      icon: "⚡", title: "OJO CERTERO",           desc: "+5% Probabilidad de Golpe Crítico en esta ascensión.",       category: "buff" },
    { id: "dodge",     icon: "💨", title: "PASO FANTASMAL",       desc: "+5% Probabilidad de Esquivar contragolpes enemigos.",      category: "buff" },
    { id: "thorns",    icon: "🌵", title: "CORAZÓN ESPINADO",     desc: "+1 Daño de Espinas reflejado al recibir impactos.",         category: "buff" },
    { id: "lifesteal", icon: "🩸", title: "SED CARMESÍ",          desc: "+6% Vampirismo (curación en base al daño asestado).",       category: "buff" },
    { id: "luck",      icon: "🍀", title: "FORTUNA ASTRAL",       desc: "+8% Suerte en tiradas, drops y dados de esta ascensión.",     category: "buff" }
  ];
  window.ASCENSION_UPGRADES_LOCAL = ASCENSION_UPGRADES;

  function generateAscensionUpgrades() {
    return [...ASCENSION_UPGRADES];
  }
  window.generateAscensionUpgrades = generateAscensionUpgrades;

  function applyAscensionUpgrade(p, type) {
    if (!p) return false;
    if (!p.runAscensionUpgrades) p.runAscensionUpgrades = [];
    if (!p._runBuffs) p._runBuffs = {};
    const opt = ASCENSION_UPGRADES.find(u => u.id === type);
    if (!opt) return false;
    switch (type) {
      case "hp":        p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 30); p._runBuffs.hp = (p._runBuffs.hp || 0) + 20; break;
      case "pwr":       p.pwr += 2; p._runBuffs.pwr = (p._runBuffs.pwr || 0) + 2; break;
      case "def":       p.def += 1; if (!window.gameState) window.gameState = {}; if (!window.gameState.status) window.gameState.status = {}; window.gameState.status.playerShield = (window.gameState.status.playerShield || 0) + 8; p._runBuffs.def = (p._runBuffs.def || 0) + 1; break;
      case "crit":      p._runBuffs.crit = (p._runBuffs.crit || 0) + 5; break;
      case "dodge":     p._runBuffs.dodge = (p._runBuffs.dodge || 0) + 5; break;
      case "thorns":    p._runBuffs.thorns = (p._runBuffs.thorns || 0) + 1; break;
      case "lifesteal": p._runBuffs.lifesteal = (p._runBuffs.lifesteal || 0) + 6; break;
      case "luck":      p._runBuffs.luck = (p._runBuffs.luck || 0) + 8; break;
      default: return false;
    }
    if (typeof window.recalculatePlayerStats === "function") window.recalculatePlayerStats(p);
    if (typeof window.updateHud === "function") window.updateHud();
    return true;
  }
  window.applyAscensionUpgrade = applyAscensionUpgrade;

  /* ============================================================
     FASE 2.5 - CAP DE MULTIPLICADORES DE DANO
     ============================================================ */
  const PLAYER_DMG_CAP_PER_HAND = 350;

  function capDamage(dmg) {
    if (dmg > PLAYER_DMG_CAP_PER_HAND) {
      if (typeof addLog === "function") addLog("[CAP] Dano limitado a " + PLAYER_DMG_CAP_PER_HAND + " (era " + dmg + ")", "warning");
      return PLAYER_DMG_CAP_PER_HAND;
    }
    return dmg;
  }
  window.capDamage = capDamage;

  /* ============================================================
     FASE 5 — REDISEÑO DEL PACTO DEL ABISMO (ALTAR OSCURO)
     ============================================================ */
  const ABYSS_PACTS = [
    // --- TRAMO 1: BÁSICOS (Pisos 1-4) ---
    { id: "pact_blood", tier: "basic", name: "Pacto de Sangre", curse: "Pierdes 10 HP ahora", reward: "+35 de Oro de la Torre",
      apply: (p, gs) => { p.hp = Math.max(1, p.hp - 10); gs.gold += 35; } },
    { id: "pact_glass", tier: "basic", name: "Pacto de Cristal", curse: "-1 DEF de armadura permanente", reward: "+25 HP inmediatos y +15 de Oro",
      apply: (p, gs) => { p.def = Math.max(0, p.def - 1); p.hp = Math.min(p.maxHp, p.hp + 25); gs.gold += 15; } },
    { id: "pact_greed", tier: "basic", name: "Pacto de la Codicia", curse: "Los rivales tienen +15% HP", reward: "+60% de Oro al limpiar un piso",
      apply: (p, gs) => { p._pactGreedGold = true; } },
    { id: "pact_darkness", tier: "basic", name: "Pacto de las Tinieblas", curse: "Sin pociones durante este piso", reward: "+25 Oro y +10 HP inmediatos",
      apply: (p, gs) => { p._pactNoPotions = true; gs.gold += 25; p.hp = Math.min(p.maxHp, p.hp + 10); } },
    { id: "pact_time", tier: "basic", name: "Pacto del Tiempo", curse: "No puedes usar Reroll durante este piso", reward: "+2 pociones y +15 Oro",
      apply: (p, gs) => { p._pactNoReroll = true; p.potions = (p.potions || 0) + 2; gs.gold += 15; } },
    { id: "pact_thorn", tier: "basic", name: "Pacto de la Espina", curse: "Recibes 3 de daño al pedir carta extra", reward: "+1 PWR permanente (más daño en cada golpe)",
      apply: (p) => { p._pactThornPedir = true; p.pwr += 1; } },
    { id: "pact_gamble", tier: "basic", name: "Pacto del Azar", curse: "Prohibido plantarse con 14 o menos", reward: "+1 Reroll de dados y +20 de Oro",
      apply: (p, gs) => { p._pactNoStandMax = 14; p.rerollsAvailable = (p.rerollsAvailable || 0) + 1; gs.gold += 20; } },
    { id: "pact_leech", tier: "basic", name: "Pacto del Parásito", curse: "Pierdes 4 HP de inmediato", reward: "+8 HP al eliminar a un rival",
      apply: (p) => { p.hp = Math.max(1, p.hp - 4); p._pactDarkHarvest = true; } },

    // --- TRAMO 2: INTERMEDIOS (Pisos 5-8) ---
    { id: "pact_seer", tier: "intermediate", name: "Ojo del Vidente", curse: "-10% HP máximo de run", reward: "La carta oculta rival queda visible para siempre",
      apply: (p, gs) => { p.maxHp = Math.max(20, Math.floor(p.maxHp * 0.9)); p.hp = Math.min(p.hp, p.maxHp); p._pactAlwaysReveal = true; if (gs.enemy) gs.enemy.enemyRevealed = true; } },
    { id: "pact_ghost", tier: "intermediate", name: "Mano Fantasma", curse: "El rival recibe 1 carta extra al repartir (solo si no se pasa de 21)", reward: "Tú recibes 1 carta extra al repartir (solo si no te pasas de 21)",
      apply: (p) => { p._pactExtraStartingCard = true; p._pactEnemyExtraCard = true; } },
    { id: "pact_gold_blood", tier: "intermediate", name: "Sangre por Oro", curse: "Al iniciar cada mano pierdes 3 HP (mínimo 1)", reward: "Ganar una mano te da +2 de Oro adicional",
      apply: (p) => { p._pactGoldBlood = true; p._pactHandBloodLoss = true; } },
    { id: "pact_fury", tier: "intermediate", name: "Furia Ciega", curse: "-2 DEF permanente de run", reward: "+3 PWR de ataque permanente (+18% daño)",
      apply: (p) => { p.def = Math.max(0, p.def - 2); p.pwr += 3; } },
    { id: "pact_ash", tier: "intermediate", name: "Pacto de Ceniza", curse: "Inicias cada combate con 2 de Veneno", reward: "El rival inicia quemado con 4 de Fuego",
      apply: (p, gs) => { if (!gs.status) gs.status = {}; gs.status.enemyBurn = 4; gs.status.playerPoison = 2; } },
    { id: "pact_monolith", tier: "intermediate", name: "Pacto del Monolito", curse: "Pierdes 20 de Oro ahora (mínimo 0)", reward: "+20 Escudo inicial garantizado",
      apply: (p, gs) => { gs.gold = Math.max(0, (gs.gold || 0) - 20); if (!gs.status) gs.status = {}; gs.status.playerShield = (gs.status.playerShield || 0) + 20; } },
    { id: "pact_martyr", tier: "intermediate", name: "Pacto del Mártir", curse: "Pierdes 15% de tu salud actual", reward: "Bajo 30% de HP infliges +4 de daño por mano",
      apply: (p) => { p.hp = Math.max(1, Math.floor(p.hp * 0.85)); p._pactMartyrBuff = true; } },

    // --- TRAMO 3: LEGENDARIOS (Pisos 9-13) ---
    { id: "pact_abyss_crown", tier: "legendary", name: "Corona del Abismo", curse: "Prohibido plantarse con 16 o menos", reward: "Tus Blackjack infligen daño crítico x4",
      apply: (p) => { p._pactBlackjackBuff = true; p._pactNoStandMax = 16; } },
    { id: "pact_split_soul", tier: "legendary", name: "Alma Partida", curse: "-25% HP máximo de run", reward: "+3 PWR permanentes y +30 de Oro",
      apply: (p, gs) => { p.maxHp = Math.max(20, Math.floor(p.maxHp * 0.75)); p.hp = Math.min(p.hp, p.maxHp); p.pwr += 3; gs.gold = (gs.gold || 0) + 30; } },
    { id: "pact_crypt_master", tier: "legendary", name: "Pacto de la Cripta Suprema", curse: "Pierdes 20 HP de inmediato", reward: "+15 Monedas de Cripta permanentes",
      apply: (p, gs) => {
        p.hp = Math.max(1, p.hp - 20);
        const curCrypt = getPlayerCryptCoins();
        localStorage.setItem("bj_crypt_coins", String(curCrypt + 15));
      } },
    { id: "pact_chaos", tier: "legendary", name: "Pacto del Caos Total", curse: "El rival actual obtiene +25 HP de armadura", reward: "+3 PWR permanentes",
      apply: (p, gs) => { if (gs.enemy) { gs.enemy.maxHp += 25; gs.enemy.hp += 25; } p.pwr += 3; } },
    { id: "pact_arcane_void", tier: "legendary", name: "Trascendencia Oscura", curse: "La próxima hoguera no podrá curarte", reward: "+1 Sobre de Artefactos gratis",
      apply: (p, gs) => {
        p._pactCampfireNoHeal = true;
        setTimeout(() => {
          if (typeof openBoosterPackBySource === "function") {
            openBoosterPackBySource("arcane", { free: true, source: "postCombat" });
          }
        }, 400);
      } }
  ];
  window.ABYSS_PACTS = ABYSS_PACTS;

  const ABYSS_PACT_FLOORS = [5, 9, 13, 17];
  function checkAbyssPactEvent(gs) {
    if (!gs) return false;
    const f = gs.floor || 1;
    if (!ABYSS_PACT_FLOORS.includes(f)) return false;
    if (gs._pactOfferedThisFloor) return false;
    if (typeof isEventModalOpen === "function" && isEventModalOpen()) return false;
    return true;
  }
  window.checkAbyssPactEvent = checkAbyssPactEvent;

  function showAbyssPactModal() {
    const gs = window.gameState;
    if (!gs) return;
    const floor = gs.floor || 1;
    if (!ABYSS_PACT_FLOORS.includes(floor)) return;

    // Blindaje contra superposición: si hay modales críticos activos o mesa sacrificial, esperar o cancelar
    const blockingIds = [
      "screen-event", "screen-combat-loot", "screen-reward",
      "screen-starter-blessing", "screen-chronicle", "screen-first-run-tutorial",
      "screen-pack-open", "screen-campfire-modal", "screen-fate-wheel", "screen-card-detail"
    ];
    const isBlocked = blockingIds.some(id => {
      const el = document.getElementById(id);
      return el && !el.classList.contains("hidden");
    }) || (typeof isEventModalOpen === "function" && isEventModalOpen());

    if (isBlocked) {
      setTimeout(showAbyssPactModal, 1500);
      return;
    }

    gs._pactOfferedThisFloor = true;

    // Filtrar pactos disponibles según la profundidad de la Torre
    let eligible = ABYSS_PACTS.filter(p => {
      if (floor <= 4) return p.tier === "basic";
      if (floor <= 8) return p.tier === "basic" || p.tier === "intermediate";
      return true; // En pisos 9-13 están todos, con prioridad legendaria
    });

    // Barajar y tomar 3 pactos únicos
    const shuffled = eligible.slice().sort(() => 0.5 - Math.random());
    const choices = shuffled.slice(0, 3);

    const modal = document.getElementById("screen-abyss-pact-modal");
    const listEl = document.getElementById("abyss-pacts-list");
    if (!modal || !listEl) {
      // Fallback si no está el modal nuevo
      showAbyssPactModalFallback();
      return;
    }

    listEl.innerHTML = choices.map(pact => {
      const tierLabel = pact.tier === "basic" ? "BÁSICO" : (pact.tier === "intermediate" ? "INTERMEDIO" : "LEGENDARIO");
      return `
        <div class="abyss-pact-card" onclick="acceptAbyssPact('${pact.id}')">
          <div class="abyss-pact-top">
            <span class="abyss-pact-name-txt">${pact.name.toUpperCase()}</span>
            <span class="abyss-pact-tier-tag ${pact.tier}">${tierLabel}</span>
          </div>
          <div class="abyss-pact-split">
            <div class="abyss-pact-gain-side">
              <div class="abyss-pact-side-label">🎁 GANANCIA</div>
              <div class="abyss-pact-side-desc">${pact.reward}</div>
            </div>
            <div class="abyss-pact-curse-side">
              <div class="abyss-pact-side-label">💀 SACRIFICIO</div>
              <div class="abyss-pact-side-desc">${pact.curse}</div>
            </div>
          </div>
        </div>
      `;
    }).join("");

    if (typeof window.rememberModalFocus === "function") window.rememberModalFocus("screen-abyss-pact-modal");
    if (typeof window.showModalWithFocus === "function") {
      window.showModalWithFocus("screen-abyss-pact-modal", ".abyss-reject-btn");
    } else {
      modal.classList.remove("hidden");
    }
    try {
      if (typeof startAbyssMusic === "function") startAbyssMusic();
      if (typeof playCurseSound === "function") playCurseSound();
      if (typeof triggerHaptic === "function") triggerHaptic("heavy");
    } catch (_) {}
  }
  window.showAbyssPactModal = showAbyssPactModal;

  function showAbyssPactModalFallback() {
    const pact = ABYSS_PACTS[Math.floor(Math.random() * ABYSS_PACTS.length)];
    const modal = document.getElementById("screen-event");
    if (!modal) return;
    const titleEl = document.getElementById("event-title");
    const descEl  = document.getElementById("event-desc");
    const optsEl  = document.getElementById("event-options");
    if (titleEl) titleEl.innerText = "PACTO DEL ABISMO";
    if (descEl) descEl.innerHTML = '<div class="abyss-pact-box"><div class="abyss-pact-name">' + pact.name + '</div>' +
      '<div class="abyss-pact-row curse"><span class="abyss-badge curse">MALDICION</span><span>' + pact.curse + '</span></div>' +
      '<div class="abyss-pact-row reward"><span class="abyss-badge reward">RECOMPENSA</span><span>' + pact.reward + '</span></div>' +
      '<div class="abyss-pact-lore">El Abismo te observa. ¿Cuál es tu precio, Jack?</div></div>';
    if (optsEl) optsEl.innerHTML =
      '<div class="card" onclick="acceptAbyssPact(\'' + pact.id + '\')" style="border-color:#c77dff;color:#c77dff;text-align:center;">ACEPTAR EL PACTO</div>' +
      '<div class="card" onclick="rejectAbyssPact()" style="border-color:#c5c6c7;text-align:center;">RECHAZAR Y SEGUIR</div>';
    modal.classList.remove("hidden");
    try {
      if (typeof startAbyssMusic === "function") startAbyssMusic();
    } catch (_) {}
  }

  window.acceptAbyssPact = function (pactId) {
    const pact = ABYSS_PACTS.find(p => p.id === pactId);
    if (!pact) return;
    const gs = window.gameState;
    if (!gs || !gs.player) return;
    const p = gs.player;
    if (!p.activePacts) p.activePacts = [];
    p.activePacts.push({
      id: pact.id,
      name: pact.name,
      tier: pact.tier,
      reward: pact.reward,
      curse: pact.curse
    });
    pact.apply(p, gs);
    if (typeof recalculatePlayerStats === "function") recalculatePlayerStats(p);
    if (typeof addLog === "function") addLog(`👁️ Pactaste con el Abismo [${pact.name}]: ${pact.reward} a cambio de ${pact.curse}.`, "critical");
    if (typeof spawnFloatingText === "function") spawnFloatingText("player-sprite", "👁️ PACTO ACEPTADO", "crit");
    try {
      if (typeof playEnchantChimeSound === "function") playEnchantChimeSound();
      if (typeof triggerHaptic === "function") triggerHaptic("blackjack");
    } catch (_) {}
    if (typeof updateStatusBadges === "function") updateStatusBadges();
    if (typeof updateHud === "function") updateHud();
    if (typeof saveMidRunState === "function") saveMidRunState();

    const abyssModal = document.getElementById("screen-abyss-pact-modal");
    if (abyssModal) abyssModal.classList.add("hidden");
    const ev = document.getElementById("screen-event");
    if (ev) ev.classList.add("hidden");
    try {
      if (typeof stopAbyssMusic === "function") stopAbyssMusic();
    } catch (_) {}

    // Si el combate no ha iniciado y el rival existe, mostrar inicio
    const csModal = document.getElementById("screen-combat-start");
    const betModal = document.getElementById("screen-bet");
    const inCombat = gs.player && gs.player.playerHand && gs.player.playerHand.length > 0;
    if (!inCombat && (!csModal || csModal.classList.contains("hidden")) && (!betModal || betModal.classList.contains("hidden"))) {
      if (typeof showCombatStartModal === "function") showCombatStartModal();
      else if (typeof showBetScreen === "function") showBetScreen(true);
    }
  };

  window.rejectAbyssPact = function () {
    if (typeof addLog === "function") addLog("Rechazaste las tentaciones del Abismo. Tu alma permanece intacta.", "info");
    const abyssModal = document.getElementById("screen-abyss-pact-modal");
    if (abyssModal) abyssModal.classList.add("hidden");
    const ev = document.getElementById("screen-event");
    if (ev) ev.classList.add("hidden");
    try {
      if (typeof stopAbyssMusic === "function") stopAbyssMusic();
    } catch (_) {}

    const gs = window.gameState || {};
    const csModal = document.getElementById("screen-combat-start");
    const betModal = document.getElementById("screen-bet");
    const inCombat = gs.player && gs.player.playerHand && gs.player.playerHand.length > 0;
    if (!inCombat && (!csModal || csModal.classList.contains("hidden")) && (!betModal || betModal.classList.contains("hidden"))) {
      if (typeof showCombatStartModal === "function") showCombatStartModal();
      else if (typeof showBetScreen === "function") showBetScreen(true);
    }
  };

  /* ============================================================
     FASE 3.1 - LORE DEL DRAGON (parches de narrativa)
     ============================================================ */
  const LORE_PATCHES = {
    5:  { extra: "\n\n[El suelo vibra. Un rugido lejano resuena en las vigas de hierro. Los guardias murmuran temblorosos: El Dragón Guardián está despierto...]" },
    9:  { extra: "\n\n[En las paredes de piedra negra: grabados de un dragón encadenado. 'Quien quebrante el sello del Piso 9, despertará al guardián que BLACK encadenó hace tres siglos.']" },
    11: { extra: "\n\n[El calor abrasa el aire y el olor a azufre nubla la vista. El Dragón Guardián aguarda en las alturas, último bastión antes del trono de BLACK.]" },
    13: { extra: "\n\n[BLACK te mira desde su trono de marfil y sangre. 'Has llegado más lejos de lo que esperaba, Jack. Pero esta es la última mano que jamás jugarás.']" }
  };
  window.LORE_PATCHES = LORE_PATCHES;

  function applyLorePatch(floor, storyText) {
    const patch = LORE_PATCHES[floor];
    return patch ? storyText + patch.extra : storyText;
  }
  window.applyLorePatch = applyLorePatch;

  /* ============================================================
     FASE 3.2 - LORE DE ENEMIGOS (BESTIARIO DE LA TORRE)
     ============================================================ */
  const ENEMY_LORE = {
    // Nombres exactos de ENEMIES en game.js
    "Duende Pilluelo":             "Alimaña voraz del fango que sobrevive hurtando oro a los caídos.",
    "Esqueleto Maldito":           "Guerrero atado por un juramento antiguo que reensambla sus huesos al caer.",
    "Orco Berserker":              "Belicista implacable cuyo frenesí sanguíneo aumenta con cada herida.",
    "Gárgola Pétrea":              "Centinela de roca encantada que vigila los salientes, deflectando con desdén golpes leves.",
    "Bestia de las Sombras":       "Engendro del vacío que oculta sus naipes entre las tinieblas de la mesa.",
    "Centurión Espectral":         "Comandante pretoriano disciplinado que jamás cede antes del 18.",
    "Guardián de Obsidiana":       "Monolito de roca volcánica cuyas espinas devuelven cada golpe sufrido.",
    "Dragón Guardián":             "Soberano ígneo cuyo ardiente aliento calcina las barajas desafiantes.",
    "👑 BLACK (El Jack Supremo)": "Tirano corrompido que empuña el Mazo Primigenio, apostando las almas desafiantes.",

    // Rivales y Jefes de Campaña por Actos (Diablo II / 21 Pisos)
    "Alimaña de Cripta":           "Roedor infectado cuya mordedura ponzoñosa drena la vida lentamente.",
    "Dante de Picas":              "Comandante aristócrata cuyas estocadas de Picas perforan toda defensa.",
    "Escarabajo de Arena":         "Coloso quitinoso que transforma las dunas en un baluarte impenetrable.",
    "Valquiria de Diamantes":      "Guardiana celestial que erige muros sagrados al comenzar cada mano.",
    "Víbora del Pantano":          "Serpiente colosal que destila venenos corrosivos sobre la concentración rival.",
    "Archimago del Trébol":        "Amo de la alquimia que manipula el flujo de naipes y drena el destino.",
    "Malfas del Vacío":            "Nigromante que cosecha las almas de cada carta para saciar su vitalidad.",
    "Asesino de la Escarcha":      "Sombra glacial cuyas dagas de escarcha congelan el ímpetu enemigo.",
    "Sombra del 21":               "Eco espectral que oculta sus valores para desatar impactos devastadores.",
    "Dragón de Ébano (Guardián del Sagrario)": "Coloso titánico que custodia el umbral final hacia el salón del trono.",
    "👑 El Mandinga (Señor del 21)": "Señor absoluto del destino que somete las almas al Juicio del 21.",
    "El Mandinga (Señor del 21)":  "Señor absoluto del destino que somete las almas al Juicio del 21.",
    "El Mandinga":                 "Señor absoluto del destino que somete las almas al Juicio del 21.",

    // Claves históricas / sin acentos ni emojis para retrocompatibilidad
    "Gargola Petrea":              "Centinela de roca encantada que vigila los salientes, deflectando con desdén golpes leves.",
    "Centurion Espectral":         "Comandante pretoriano disciplinado que jamás cede antes del 18.",
    "Guardian de Obsidiana":       "Monolito de roca volcánica cuyas espinas devuelven cada golpe sufrido.",
    "Dragon Guardian":             "Soberano ígneo cuyo ardiente aliento calcina las barajas desafiantes.",
    "BLACK (El Jack Supremo)":     "Tirano corrompido que empuña el Mazo Primigenio, apostando las almas desafiantes.",
    "BLACK":                       "Tirano corrompido que empuña el Mazo Primigenio, apostando las almas desafiantes."
  };
  window.ENEMY_LORE = ENEMY_LORE;

  function getEnemyLore(name) {
    if (!name) return "Habitante ancestral de los dominios de la Torre del 21.";
    if (ENEMY_LORE[name]) return ENEMY_LORE[name];
    const clean = String(name).replace(/^👑\s*/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    for (const [k, v] of Object.entries(ENEMY_LORE)) {
      const kClean = k.replace(/^👑\s*/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
      if (kClean === clean || kClean.includes(clean) || clean.includes(kClean)) {
        return v;
      }
    }
    return "Habitante ancestral de los dominios de la Torre del 21.";
  }
  window.getEnemyLore = getEnemyLore;

  /* ============================================================
     FASE 5.1 (v4.2.0) - ANUNCIOS RECOMPENSADOS (MODELO GRATIS ADMOB)
     ------------------------------------------------------------
     8 espacios 100% voluntarios de alto valor (cero banners fijos):
     1) ad_revive: 2ª (75%) y 3ª (100%) opción del Altar con huecos vacíos
     2) ad_frenzy: Tirachinas x2 (10s) inmediato con video
     3) ad_card_tier4: Ascensión exclusiva de carta Nv.3 -> Tier 4 (★★★★)
     4) ad_double_reward: Duplicar Criptas x2 (Diario / Torre / Arena)
     5) ad_shop_reroll: Re-roll gratis de Vitrina en Bazar (1 por piso)
     6) ad_wheel_respin: Re-girar Rueda de Hito (S1, 1 por rueda)
     7) ad_phantom_discount: -40% en Criptas con Mercader Fantasma (S2)
     8) ad_arena_chest: Cofre del Coliseo cada 3 duelos PvP (S3, máx 2/día)
     Regla dura: jamás concede nada sin evento nativo Rewarded real.
     ============================================================ */
  const REWARDED_AD_REWARDS = [
    { id: "ad_revive",           label: "REVIVIR EN EL ALTAR",       desc: "Desbloquea tu siguiente oportunidad sobre las cartas restantes del Altar", icon: "❤️" },
    { id: "ad_frenzy",           label: "TIRACHINAS x2 (10s)",       desc: "Mira 1 video para activar Oro x2 durante 10 segundos", icon: "⚡" },
    { id: "ad_card_tier4",       label: "ASCENDER A TIER 4 (★★★★)",  desc: "Lleva tu carta Nv.3 al poder máximo Tier 4 (×3.0) viendo 1 video", icon: "✨" },
    { id: "ad_double_reward",    label: "DUPLICAR BOTÍN (×2 💀)",    desc: "Duplica las Monedas de Cripta obtenidas viendo 1 video", icon: "💰" },
    { id: "ad_shop_reroll",      label: "NUEVA VITRINA GRATIS",      desc: "Renueva toda la vitrina del Bazar sin gastar oro (1 vez por piso)", icon: "🔄" },
    { id: "ad_wheel_respin",     label: "RE-GIRAR RUEDA",            desc: "Vuelve a girar la Rueda del Destino gratis para mejorar tu premio", icon: "🎡" },
    { id: "ad_phantom_discount", label: "-40% MERCADER FANTASMA",    desc: "Aplica 40% de descuento en Criptas a la oferta actual", icon: "👻" },
    { id: "ad_arena_chest",      label: "COFRE DEL COLISEO (+15 💀)", desc: "Abre tu Cofre PvP con +15 Criptas y una carta sellada", icon: "🎁" }
  ];
  window.REWARDED_AD_REWARDS = REWARDED_AD_REWARDS;
  let _adUsedThisRun = {};
  let _videoRevivesUsed = 0;
  const MAX_VIDEO_REVIVES_PER_RUN = 2;

  function canWatchAd(id) {
    if (!id) return false;
    if (["ad_frenzy", "ad_card_tier4", "ad_double_reward", "ad_shop_reroll", "ad_wheel_respin", "ad_phantom_discount", "ad_arena_chest"].includes(id)) {
      return true;
    }
    if (id === "ad_revive") {
      if (_videoRevivesUsed >= MAX_VIDEO_REVIVES_PER_RUN) return false;
      const altarStage = (typeof window.getDestinyAltarStage === "function") ? window.getDestinyAltarStage() : 0;
      const freeRevives = (window.gameState && typeof window.gameState.revivesUsed === "number")
        ? window.gameState.revivesUsed : 0;
      return altarStage >= 1 || (freeRevives >= 1 && !_adUsedThisRun[id]);
    }
    return false;
  }
  window.canWatchAd = canWatchAd;

  function resetAdUsageThisRun() { _adUsedThisRun = {}; _videoRevivesUsed = 0; }
  window.resetAdUsageThisRun = resetAdUsageThisRun;
  window.getVideoRevivesUsed = () => _videoRevivesUsed;
  function _resetAdUsageThisRun() { resetAdUsageThisRun(); }

  // Snapshot/restauración para que el límite de 2 revives por video sobreviva
  // a una reanudación de partida (antes vivían solo en memoria).
  function _snapshotAdUsageThisRun() { return Object.assign({}, _adUsedThisRun); }
  function _restoreAdUsageThisRun(obj) {
    _adUsedThisRun = (obj && typeof obj === "object") ? Object.assign({}, obj) : {};
  }
  function _setVideoRevivesUsed(n) { _videoRevivesUsed = Math.max(0, Number(n) || 0); }
  window._snapshotAdUsageThisRun = _snapshotAdUsageThisRun;
  window._restoreAdUsageThisRun = _restoreAdUsageThisRun;
  window._setVideoRevivesUsed = _setVideoRevivesUsed;

  function _patchRunStartAdReset() {
    if (typeof window.startGame !== "function" || window.startGame.__adReset) return;
    const _orig = window.startGame;
    const wrapped = function () {
      resetAdUsageThisRun();
      return _orig.apply(this, arguments);
    };
    wrapped.__adReset = true;
    window.startGame = wrapped;
  }

  function showRewardedAdModal(rewardId, customCallback) {
    const reward = REWARDED_AD_REWARDS.find(r => r.id === rewardId);
    if (!reward || !canWatchAd(rewardId)) return;
    if (typeof customCallback === "function") {
      window._onRewardedAdSuccess = customCallback;
    }
    const modal = document.getElementById("screen-rewarded-ad");
    if (!modal) return;
    const iconEl  = modal.querySelector(".rad-icon");
    const labelEl = modal.querySelector(".rad-label");
    const descEl  = modal.querySelector(".rad-desc");
    const watchBtn = modal.querySelector(".rad-btn-watch");
    const skipBtn  = modal.querySelector(".rad-btn-skip");
    if (iconEl)  iconEl.textContent  = reward.icon;
    if (labelEl) labelEl.textContent = reward.label;
    if (descEl)  descEl.textContent  = reward.desc;
    if (watchBtn) {
      watchBtn.textContent = "🎬 VER VIDEO OPCIONAL";
      watchBtn.disabled = false;
      watchBtn.onclick = () => _launchRealRewardedAd(rewardId, reward, modal, watchBtn);
    }
    if (skipBtn) skipBtn.onclick = () => {
      window._onRewardedAdSuccess = null;
      if (typeof window.hideModalWithFocus === "function") window.hideModalWithFocus("screen-rewarded-ad");
      else modal.classList.add("hidden");
    };
    if (typeof window.rememberModalFocus === "function") window.rememberModalFocus("screen-rewarded-ad");
    if (typeof window.showModalWithFocus === "function") {
      window.showModalWithFocus("screen-rewarded-ad", ".rad-btn-skip");
    } else {
      modal.classList.remove("hidden");
    }
  }
  window.showRewardedAdModal = showRewardedAdModal;

  async function _launchRealRewardedAd(rewardId, reward, modal, btn) {
    const cloud = window.TorreCloudService;
    if (!cloud || typeof cloud.showRealRewardedAd !== "function" || !cloud.isAdMobNativeAvailable()) {
      if (btn) btn.disabled = false;
      if (modal) modal.classList.add("hidden");
      window._onRewardedAdSuccess = null;
      if (typeof showGameToast === "function") {
        showGameToast("Video disponible solo en la app Android con conexión.", "warn");
      }
      return;
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Cargando video...";
    }
    const res = await cloud.showRealRewardedAd(
      () => {
        if (modal) modal.classList.add("hidden");
        if (btn) { btn.disabled = false; btn.textContent = "🎬 VER VIDEO OPCIONAL"; }
        _grantAdReward(rewardId, reward);
      },
      () => {
        if (modal) modal.classList.add("hidden");
        if (btn) { btn.disabled = false; btn.textContent = "🎬 VER VIDEO OPCIONAL"; }
        window._onRewardedAdSuccess = null;
        if (typeof showGameToast === "function") {
          showGameToast("Debes completar el video para recibir la recompensa.", "warn");
        }
      }
    );
    if (!res || !res.ok) {
      if (btn) { btn.disabled = false; btn.textContent = "🎬 VER VIDEO OPCIONAL"; }
      if (modal) modal.classList.add("hidden");
      window._onRewardedAdSuccess = null;
      if (typeof showGameToast === "function") {
        showGameToast("No se pudo cargar el video ahora. Verifica tu conexión.", "warn");
      }
    }
  }

  function _grantAdReward(rewardId, reward) {
    if (typeof window._onRewardedAdSuccess === "function") {
      const cb = window._onRewardedAdSuccess;
      window._onRewardedAdSuccess = null;
      cb();
      return;
    }
    if (rewardId === "ad_frenzy") {
      if (typeof window._onFrenzyAdReward === "function") {
        const cb = window._onFrenzyAdReward;
        window._onFrenzyAdReward = null;
        cb();
      }
      return;
    }
    if (rewardId === "ad_revive") {
      _adUsedThisRun[rewardId] = true;
      _videoRevivesUsed = Math.min(MAX_VIDEO_REVIVES_PER_RUN, _videoRevivesUsed + 1);
      const gs = window.gameState;
      const p = gs && gs.player;
      if (!p) return;
      p.hp = Math.min(p.maxHp, Math.max(35, Math.floor(p.maxHp * 0.40)));
      const ev = document.getElementById("screen-event");
      if (ev) {
        ev.classList.remove("gameover-cinema-mode");
        ev.classList.add("hidden");
      }
      try { if (typeof stopDeathMusic === "function") stopDeathMusic(); } catch (_) {}
      try { if (typeof startCombatMusic === "function") startCombatMusic(); } catch (_) {}
      if (typeof setPlayerSpriteState === "function") setPlayerSpriteState("idle");
      if (typeof addLog === "function") addLog("🎬 ¡Has revivido con " + p.hp + " HP gracias al video recompensado!", "heal");
      if (typeof updateHud === "function") updateHud();
      if (typeof spawnFloatingText === "function") spawnFloatingText("player-sprite", "🎬 +" + p.hp + " HP", "heal");
      if (typeof showBetScreen === "function") showBetScreen(true);
    }
  }

  /* ============================================================
     FASE 5.2 - IAP (DESHABILITADO HASTA GOOGLE PLAY BILLING)
     ------------------------------------------------------------
     Antes había aquí un showIAPModal que otorgaba oro/pociones al
     pulsar "COMPRAR AHORA" sin pasar por caja. Eso viola la
     política de pagos de Google Play y provocaría rechazo.
     El modal canónico es el de game.js (showIAPModal), que muestra
     "Las compras estarán disponibles pronto" y no concede nada.
     Al integrar Play Billing aquí se sustituirá por la compra real.
     ============================================================ */

  /* ============================================================
     FASE 1.1 - MIGRACIÓN DE MONEDAS DE CRIPTA
     Clave canónica: bj_crypt_coins.
     Migración única desde la clave legada "blackjack_crypt_coins".
     ============================================================ */
  const CRYPT_KEY_CANONICAL = "bj_crypt_coins";
  const CRYPT_KEY_LEGACY = "blackjack" + "_crypt_coins";
  let _cryptMigrated = false;

  function migrateCryptCoins() {
    if (_cryptMigrated) return;
    _cryptMigrated = true;
    try {
      if (typeof window.readCryptCoins === "function") { window.readCryptCoins(); return; }
      const legacyRaw = localStorage.getItem(CRYPT_KEY_LEGACY);
      if (legacyRaw === null) return;
      const legacy = parseInt(legacyRaw, 10) || 0;
      const current = parseInt(localStorage.getItem(CRYPT_KEY_CANONICAL) || "0", 10) || 0;
      const merged = Math.max(legacy, current);
      localStorage.setItem(CRYPT_KEY_CANONICAL, String(merged));
      localStorage.removeItem(CRYPT_KEY_LEGACY);
      if (merged !== current && typeof window.updateCryptCoinUI === "function") {
        window.updateCryptCoinUI();
      }
    } catch (_) {}
  }
  window.migrateCryptCoins = migrateCryptCoins;
  migrateCryptCoins();

  /* ============================================================
     FASE 5.5 - MONEDAS DE LA CRIPTA (API canónica única)
     Delega en game.js:readCryptCoins(), que además migra la
     clave legada "blackjack_crypt_coins" si existe.
     ============================================================ */
  function getCryptCoins() {
    if (typeof window.readCryptCoins === "function") return window.readCryptCoins();
    return parseInt(localStorage.getItem(CRYPT_KEY_CANONICAL) || "0", 10) || 0;
  }
  window.getCryptCoins = getCryptCoins;

  function addCryptCoins(amount) {
    if (typeof window.addPlayerCryptCoins === "function") return window.addPlayerCryptCoins(amount);
    localStorage.setItem(CRYPT_KEY_CANONICAL, String(getCryptCoins() + amount));
    updateCryptCoinUI();
    return getCryptCoins();
  }
  window.addCryptCoins = addCryptCoins;

  function spendCryptCoins(amount) {
    if (typeof window.spendPlayerCryptCoins === "function") return window.spendPlayerCryptCoins(amount);
    if (getCryptCoins() < amount) return false;
    localStorage.setItem(CRYPT_KEY_CANONICAL, String(getCryptCoins() - amount));
    updateCryptCoinUI();
    return true;
  }
  window.spendCryptCoins = spendCryptCoins;

  function updateCryptCoinUI() { const el = document.getElementById("ui-crypt-coins"); if (el) el.textContent = getCryptCoins(); }
  window.updateCryptCoinUI = updateCryptCoinUI;

  /* ============================================================
     FASE 4.1 - RECOMPENSA DIARIA DE CONEXIÓN (LOGIN DIARIO)
     ------------------------------------------------------------
     - Una sola recompensa por día calendario (zona horaria local),
       así que no se puede farmear abriendo la app varias veces.
     - Racha de 7 días que se reinicia si se salta un día.
     - Otorga EXCLUSIVAMENTE Monedas de Cripta: la misma moneda que
       ya se gana jugando (100 por completar la Torre, 15 por el
       Pacto de la Cripta Suprema). NUNCA desbloquea perks, héroes
       ni vestiduras: eso sigue exigiendo Billing o anuncio.
     ============================================================ */
  const DAILY_LOGIN_KEY = "bj_daily_login";
  const DAILY_LOGIN_REWARDS = [2, 3, 4, 5, 6, 8, 10];
  const DAILY_LOGIN_MAX_STREAK = DAILY_LOGIN_REWARDS.length;

  function _dailyPad(n) { return (n < 10 ? "0" : "") + n; }
  function _dailyStamp(d) { return d.getFullYear() + "-" + _dailyPad(d.getMonth() + 1) + "-" + _dailyPad(d.getDate()); }

  function readDailyLoginState() {
    try {
      const raw = localStorage.getItem(DAILY_LOGIN_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === "object") {
        return {
          last: (typeof obj.last === "string" ? obj.last : null),
          streak: (parseInt(obj.streak, 10) || 0)
        };
      }
    } catch (_) {}
    return { last: null, streak: 0 };
  }
  window.readDailyLoginState = readDailyLoginState;

  function claimDailyLoginReward() {
    try {
      const today = _dailyStamp(new Date());
      const state = readDailyLoginState();
      if (state.last === today) return null;
      const yesterday = _dailyStamp(new Date(Date.now() - 86400000));
      const streak = (state.last === yesterday)
        ? Math.min(DAILY_LOGIN_MAX_STREAK, state.streak + 1)
        : 1;
      const amount = DAILY_LOGIN_REWARDS[streak - 1] || DAILY_LOGIN_REWARDS[DAILY_LOGIN_MAX_STREAK - 1];
      localStorage.setItem(DAILY_LOGIN_KEY, JSON.stringify({ last: today, streak: streak }));
      addCryptCoins(amount);
      if (typeof window.checkAchievements === "function") window.checkAchievements();
      if (typeof window.unlockAchievement === "function") {
        window.unlockAchievement("daily_first_login");
        if (streak >= 3) window.unlockAchievement("daily_streak_3");
      }
      return { amount: amount, streak: streak };
    } catch (_) { return null; }
  }
  window.claimDailyLoginReward = claimDailyLoginReward;

  let _dailyLoginNotified = false;
  function notifyDailyLoginReward() {
    if (_dailyLoginNotified) return;
    _dailyLoginNotified = true;
    const reward = claimDailyLoginReward();
    if (!reward) return;
    const message = "+" + reward.amount + " \u{1F480} Criptas \u2022 Racha " + reward.streak + "/" + DAILY_LOGIN_MAX_STREAK;
    const tryNotify = function (intentos) {
      const title = document.getElementById("screen-title");
      const intro = document.getElementById("screen-intro");
      const inMainMenu = title && !title.classList.contains("hidden") && (!intro || intro.classList.contains("hidden"));
      if (inMainMenu) { showGameAlert(message, "\u{1F381} RECOMPENSA DIARIA"); return; }
      if (intentos > 0) { setTimeout(function () { tryNotify(intentos - 1); }, 500); return; }
      if (title && !title.classList.contains("hidden")) {
        showGameToast("\u{1F381} " + message);
      }
    };
    setTimeout(function () { tryNotify(600); }, 1000);
  }
  window.notifyDailyLoginReward = notifyDailyLoginReward;

  /* ============================================================
     INTERFAZ Y MODAL DE RECOMPENSA DIARIA (R-07)
     ============================================================ */
  let _dailyCountdownTimer = null;

  function getTimeUntilTomorrow() {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, tomorrow.getTime() - now.getTime());
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return _dailyPad(h) + ":" + _dailyPad(m) + ":" + _dailyPad(s);
  }

  function updateDailyLoginQuickbar() {
    try {
      const state = readDailyLoginState();
      const today = _dailyStamp(new Date());
      const claimedToday = (state.last === today);
      const tag = document.getElementById("daily-login-status-tag");
      const btn = document.getElementById("btn-daily-login");

      if (tag) {
        if (claimedToday) {
          tag.className = "daily-status-tag claimed";
          tag.textContent = "DÍA " + state.streak + "/7 ✓";
        } else {
          tag.className = "daily-status-tag ready";
          tag.textContent = "¡LISTA!";
        }
      }
      if (btn) {
        if (claimedToday) {
          btn.classList.add("daily-btn-claimed");
          btn.classList.remove("daily-btn-ready");
          btn.innerHTML = '<span class="daily-btn-ico">🎁</span> <span class="daily-btn-lbl">✓ RECLAMADO HOY</span>';
          btn.title = "Ver recompensa de hoy";
        } else {
          btn.classList.add("daily-btn-ready");
          btn.classList.remove("daily-btn-claimed");
          btn.innerHTML = '<span class="daily-btn-ico">🎁</span> <span class="daily-btn-lbl">RECLAMAR RECOMPENSA DE HOY</span>';
          btn.title = "Reclamar Recompensa Diaria";
        }
      }
    } catch (_) {}
  }
  window.updateDailyLoginQuickbar = updateDailyLoginQuickbar;

  function renderDailyLoginUI() {
    updateDailyLoginQuickbar();
    const body = document.getElementById("daily-login-body");
    if (!body) return;

    const state = readDailyLoginState();
    const today = _dailyStamp(new Date());
    const claimedToday = (state.last === today);
    const yesterday = _dailyStamp(new Date(Date.now() - 86400000));

    let currentDayIndex;
    if (claimedToday) {
      currentDayIndex = state.streak;
    } else {
      currentDayIndex = (state.last === yesterday)
        ? Math.min(DAILY_LOGIN_MAX_STREAK, state.streak + 1)
        : 1;
    }

    const cardsHtml = DAILY_LOGIN_REWARDS.map(function (amt, idx) {
      const dayNum = idx + 1;
      const isPast = claimedToday ? (dayNum <= state.streak) : (dayNum < currentDayIndex);
      const isToday = claimedToday ? (dayNum === state.streak) : (dayNum === currentDayIndex);
      const isDay7 = (dayNum === 7);

      let cardClass = "daily-card";
      let statusBadge = "";

      if (claimedToday && isToday) {
        cardClass += " today-claimed";
        statusBadge = '<span class="dc-badge done">✓ RECLAMADO</span>';
      } else if (!claimedToday && isToday) {
        cardClass += " today-ready pulse";
        statusBadge = '<span class="dc-badge ready">¡HOY!</span>';
      } else if (isPast) {
        cardClass += " claimed";
        statusBadge = '<span class="dc-badge done">✓ RECLAMADO</span>';
      } else {
        cardClass += " locked";
        statusBadge = '<span class="dc-badge lock">🔒</span>';
      }

      if (isDay7) cardClass += " epic-day7";

      return `
        <div class="${cardClass}">
          <div class="dc-header">
            <span class="dc-day-title">DÍA ${dayNum}</span>
            ${isDay7 ? '<span class="dc-epic-star">★ COFRE SUPREMO</span>' : ''}
          </div>
          <div class="dc-icon">${isDay7 ? '👑' : '💀'}</div>
          <div class="dc-amount">+${amt} CRIPTAS</div>
          <div class="dc-footer">${statusBadge}</div>
        </div>
      `;
    }).join("");

    const actionHtml = claimedToday
      ? `
        <div class="daily-action-claimed-box">
          <div class="dac-title">✓ Ya reclamaste hoy</div>
          <div class="dac-streak">Racha activa: <b>${state.streak} de 7 días consecutivos</b></div>
          <div style="margin-top:4px;font-size:12px;color:#c5c6c7;">Vuelve mañana para la siguiente recompensa.</div>
          <div class="dac-countdown-label">Próxima recompensa disponible en:</div>
          <div class="dac-countdown-val" id="daily-countdown-display">${getTimeUntilTomorrow()}</div>
        </div>
      `
      : `
        <div class="daily-action-ready-box">
          <div class="dar-info">Día <b>${currentDayIndex}</b> de 7 en racha • Recompensa disponible:</div>
          <button id="btn-claim-daily-now" class="daily-claim-btn" onclick="claimDailyRewardFromModal()">
            🎁 RECLAMAR +${DAILY_LOGIN_REWARDS[currentDayIndex - 1]} MONEDAS DE CRIPTA
          </button>
        </div>
      `;

    body.innerHTML = `
      <div class="daily-login-info-banner">
        Conéctate cada día a la Torre para acumular <b>Monedas de Cripta</b> para el Códice.
        Si dejas de jugar un día, la racha volverá al Día 1.
      </div>
      <div class="daily-cards-container">
        ${cardsHtml}
      </div>
      <div class="daily-action-container">
        ${actionHtml}
      </div>
    `;

    if (_dailyCountdownTimer) clearInterval(_dailyCountdownTimer);
    if (claimedToday) {
      _dailyCountdownTimer = setInterval(function () {
        const el = document.getElementById("daily-countdown-display");
        if (el) {
          el.textContent = getTimeUntilTomorrow();
        } else {
          clearInterval(_dailyCountdownTimer);
        }
      }, 1000);
    }
  }
  window.renderDailyLoginUI = renderDailyLoginUI;

  function openDailyLoginModal() {
    const modal = document.getElementById("screen-daily-login");
    if (!modal) return;
    renderDailyLoginUI();
    if (typeof window.rememberModalFocus === "function") window.rememberModalFocus("screen-daily-login");
    modal.classList.remove("hidden");
    if (typeof window.showModalWithFocus === "function") window.showModalWithFocus("screen-daily-login", ".daily-login-close-btn");
    try { if (typeof playButtonClickSound === "function") playButtonClickSound(); } catch (_) {}
  }
  window.openDailyLoginModal = openDailyLoginModal;

  function closeDailyLoginModal() {
    const modal = document.getElementById("screen-daily-login");
    if (!modal) return;
    if (typeof window.hideModalWithFocus === "function") {
      window.hideModalWithFocus("screen-daily-login");
    } else {
      modal.classList.add("hidden");
    }
    if (_dailyCountdownTimer) {
      clearInterval(_dailyCountdownTimer);
      _dailyCountdownTimer = null;
    }
  }
  window.closeDailyLoginModal = closeDailyLoginModal;

  function claimDailyRewardFromModal() {
    const reward = claimDailyLoginReward();
    if (reward) {
      showGameToast("🎉 ¡Reclamaste +" + reward.amount + " Monedas de Cripta! (Racha: " + reward.streak + "/7)");
      try { if (typeof playVictoryFanfareSound === "function") playVictoryFanfareSound(); } catch (_) {}
      renderDailyLoginUI();
      const ccEl = document.getElementById("ui-crypt-coins");
      if (ccEl && typeof getPlayerCryptCoins === "function") ccEl.innerText = String(getPlayerCryptCoins());
      const accEl = document.getElementById("arena-skulls-val");
      if (accEl && typeof getPlayerCryptCoins === "function") accEl.innerText = String(getPlayerCryptCoins());
    } else {
      showGameToast("Ya reclamaste la recompensa de hoy.");
      renderDailyLoginUI();
    }
  }
  window.claimDailyRewardFromModal = claimDailyRewardFromModal;

  /* ============================================================
     FASE 5.6 - EVENTOS SEMANALES
     ============================================================ */
  const WEEKLY_EVENTS = [
    { id: "double_gold",       name: "SEMANA DEL ORO",        desc: "Todo el oro ganado esta semana se duplica.",      icon: "🪙", color: "#ffd166", bonus: (gs) => { gs._weeklyGoldMult = 2; } },
    { id: "exp_rush",          name: "FIEBRE DE MAESTRÍA",    desc: "EXP de Maestría x1.5 esta semana.",               icon: "📈", color: "#66fcf1", bonus: (gs) => { gs._weeklyExpMult  = 1.5; } },
    { id: "dragon_hunt",       name: "CAZA DEL DRAGÓN",       desc: "Eliminar al Dragón da +100 EXP extra.",            icon: "🐉", color: "#f4a261", bonus: (gs) => { gs._weeklyDragonBonus = 100; } },
    { id: "blackjack_frenzy",  name: "FRENESÍ DEL 21",        desc: "Cada BJ Natural da +5 Oro y +10 EXP.",             icon: "🃏", color: "#c77dff", bonus: (gs) => { gs._weeklyBJBonus = true; } }
  ];
  window.WEEKLY_EVENTS = WEEKLY_EVENTS;

  function getActiveWeeklyEvent() {
    const week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
    return WEEKLY_EVENTS[week % WEEKLY_EVENTS.length];
  }
  window.getActiveWeeklyEvent = getActiveWeeklyEvent;

  function applyWeeklyEventBonus() {
    const gs = window.gameState;
    const ev = getActiveWeeklyEvent();
    if (gs && ev) ev.bonus(gs);
  }
  window.applyWeeklyEventBonus = applyWeeklyEventBonus;

  function renderWeeklyEventBanner() {
    const el = document.getElementById("weekly-event-banner");
    if (!el) return;
    const ev = getActiveWeeklyEvent();
    if (!ev) { el.classList.add("hidden"); return; }
    el.style.setProperty("--wev-color", ev.color);
    el.innerHTML = '<div class="wev-inner" style="border-color:' + ev.color + '">' +
      '<span class="wev-icon">' + ev.icon + '</span>' +
      '<div class="wev-content">' +
        '<div class="wev-name" style="color:' + ev.color + '">' + ev.name + '</div>' +
        '<div class="wev-desc">' + ev.desc + '</div>' +
      '</div>' +
      '<span class="wev-badge">ACTIVO</span>' +
    '</div>';
    el.classList.remove("hidden");
  }
  window.renderWeeklyEventBanner = renderWeeklyEventBanner;

  /* ============================================================
     FASE 6 (v4.0.0) - FIREBASE AUTH REAL + FIRESTORE + APODO
     ============================================================ */
  function initFirebase() {
    if (window.TorreCloudService && typeof window.TorreCloudService.loadCloudConfig === "function") {
      window.TorreCloudService.loadCloudConfig().catch(() => {});
    }
  }
  window.initFirebase = initFirebase;

  /* ============================================================
     CUENTA GOOGLE, APODO EDITABLE Y SINCRONIZACIÓN REAL (v4.0.0)
     ============================================================ */
  const ACCOUNT_PROFILE_KEY = "bj_account_profile_v1";
  const CLOUD_BACKUP_KEY = "bj_cloud_progress_backup";
  const CONTINUE_TOKENS_KEY = "bj_continue_tokens_v1";

  function getAccountProfile() {
    try {
      const raw = localStorage.getItem(ACCOUNT_PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {
      uid: "guest",
      displayName: "Heraldo Invitado",
      googleName: null,
      customNickname: false,
      email: null,
      photoUrl: null,
      linked: false,
      lastSync: null
    };
  }
  window.getAccountProfile = getAccountProfile;

  function sanitizeProfileText(str, maxLen = 24) {
    if (typeof str !== "string") return "";
    return str
      .replace(/[<>'"&]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen);
  }

  function getPlayerDisplayName() {
    const prof = getAccountProfile();
    const clean = sanitizeProfileText(prof.displayName || "", 24);
    return clean.length >= 3 ? clean : "Heraldo Invitado";
  }
  window.getPlayerDisplayName = getPlayerDisplayName;

  function saveAccountProfile(profile) {
    if (!profile || typeof profile !== "object") return;
    const cleanName = sanitizeProfileText(profile.displayName || "Heraldo Invitado", 24) || "Heraldo Invitado";
    const cleanProf = {
      uid: String(profile.uid || "guest").slice(0, 128),
      displayName: cleanName,
      googleName: profile.googleName ? sanitizeProfileText(profile.googleName, 40) : null,
      customNickname: Boolean(profile.customNickname),
      email: profile.email ? String(profile.email).slice(0, 100) : null,
      photoUrl: profile.photoUrl ? String(profile.photoUrl).slice(0, 255) : null,
      linked: Boolean(profile.linked),
      lastSync: profile.lastSync || null
    };
    try {
      localStorage.setItem(ACCOUNT_PROFILE_KEY, JSON.stringify(cleanProf));
    } catch (_) {}
    updateAccountUI();
  }
  window.saveAccountProfile = saveAccountProfile;

  function updateAccountUI() {
    const prof = getAccountProfile();
    const upcName = document.getElementById("upc-name");
    const upcStatus = document.getElementById("upc-status");
    const cfgBadge = document.getElementById("cfg-account-sync-badge");
    const cfgEmail = document.getElementById("cfg-account-email");
    const btnAuth = document.getElementById("btn-google-auth");
    const pauseName = document.getElementById("pause-account-name");
    const pauseStatus = document.getElementById("pause-cloud-status");

    if (upcName) upcName.innerText = prof.displayName;
    if (upcStatus) upcStatus.innerText = prof.linked ? "● Google Activo" : "● Invitado";
    if (pauseName) pauseName.innerText = prof.displayName;
    if (pauseStatus) pauseStatus.innerText = prof.linked ? "● Nube Activa" : "● Respaldo Local";

    if (cfgBadge) {
      cfgBadge.innerText = prof.linked ? "● GOOGLE VINCULADO" : "● MODO INVITADO";
      cfgBadge.style.color = prof.linked ? "#66fcf1" : "#ffd166";
    }

    if (cfgEmail) {
      cfgEmail.innerText = prof.linked
        ? `Apodo: ${prof.displayName} (${prof.email || "Google"}). Tu nombre aparece en el Ranking Global.`
        : `Apodo actual: ${prof.displayName}. Inicia sesión con Google para grabar tu nombre y progreso en la nube.`;
    }

    if (btnAuth) {
      if (prof.linked) {
        btnAuth.innerText = "✕ CERRAR SESIÓN GOOGLE";
        btnAuth.style.background = "rgba(230,57,70,0.2)";
        btnAuth.style.color = "#ff758f";
        btnAuth.style.border = "1px solid #e63946";
      } else {
        btnAuth.innerText = "🔗 INICIAR CON GOOGLE";
        btnAuth.style.background = "linear-gradient(135deg, #2a9d8f, #48cae4)";
        btnAuth.style.color = "#0b0c10";
        btnAuth.style.border = "none";
      }
    }
  }
  window.updateAccountUI = updateAccountUI;

  let _nicknameReturnFocus = null;

  function openNicknameModal() {
    const modal = document.getElementById("screen-nickname-modal");
    const inp = document.getElementById("nickname-input");
    const hint = document.getElementById("nickname-status-hint");
    if (!modal || !inp) return;
    const prof = getAccountProfile();
    _nicknameReturnFocus = document.activeElement;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.remove("hidden");
    const err = document.getElementById("nickname-error");
    if (err) { err.textContent = ""; err.classList.add("hidden"); }
    inp.setAttribute("aria-invalid", "false");
    inp.value = (prof.displayName && prof.displayName !== "Heraldo Invitado") ? prof.displayName : (prof.googleName || "");
    if (hint) {
      hint.innerText = prof.linked
        ? "Conectado con Google: este apodo se guardará en el Ranking Global."
        : "Modo local: al iniciar sesión con Google, este apodo se subirá al Ranking Global.";
    }
    inp.focus();
  }
  window.openNicknameModal = openNicknameModal;

  function closeNicknameModal() {
    const modal = document.getElementById("screen-nickname-modal");
    if (modal) {
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden", "true");
    }
    const returnFocus = _nicknameReturnFocus;
    _nicknameReturnFocus = null;
    if (returnFocus && typeof returnFocus.focus === "function" && document.contains(returnFocus)) {
      setTimeout(() => returnFocus.focus(), 0);
    }
  }
  window.closeNicknameModal = closeNicknameModal;

  function trapNicknameFocus(e) {
    if (e.key !== "Tab") return;
    const modal = document.getElementById("screen-nickname-modal");
    if (!modal || modal.classList.contains("hidden")) return;
    const focusables = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled])')]
      .filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!modal.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  document.addEventListener("keydown", trapNicknameFocus);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const modal = document.getElementById("screen-nickname-modal");
    if (modal && !modal.classList.contains("hidden")) {
      e.preventDefault();
      closeNicknameModal();
    }
  });

  function savePlayerNicknameFromModal() {
    const inp = document.getElementById("nickname-input");
    if (!inp) return;
    const err = document.getElementById("nickname-error");
    const showNicknameError = (msg) => {
      inp.setAttribute("aria-invalid", "true");
      if (err) { err.textContent = msg; err.classList.remove("hidden"); }
      inp.focus();
    };
    const clean = sanitizeProfileText(inp.value, 18);
    if (clean.length < 3) {
      showNicknameError("El apodo debe tener al menos 3 caracteres.");
      return;
    }
    inp.setAttribute("aria-invalid", "false");
    if (err) { err.textContent = ""; err.classList.add("hidden"); }
    const prof = getAccountProfile();
    prof.displayName = clean;
    prof.customNickname = true;
    saveAccountProfile(prof);
    closeNicknameModal();
    syncProgressToCloud();
    syncGlobalRankingsNow();
    if (typeof window.renderArenaRanking === "function") {
      try { window.renderArenaRanking(); } catch (_) {}
    }
    showGameToast(`✔ Apodo actualizado: ${clean}`, "heal");
  }
  window.savePlayerNicknameFromModal = savePlayerNicknameFromModal;

  function _mergeHeroDecks(local, remote) {
    // Copia superficial: los contenedores de cada llave se reemplazan por objetos nuevos,
    // así no se mutan los datos originales ni hace falta un clone profundo.
    const out = (local && typeof local === "object") ? { ...local } : {};
    const remoteObj = (remote && typeof remote === "object") ? remote : {};
    const keys = new Set([...Object.keys(out), ...Object.keys(remoteObj)]);
    keys.forEach(key => {
      const l = out[key] || { seals: {}, extraCards: [] };
      const r = remoteObj[key] || { seals: {}, extraCards: [] };
      const seals = Object.assign({}, (l && l.seals) || {}, (r && r.seals) || {});
      const cards = [...(Array.isArray(l && l.extraCards) ? l.extraCards : []), ...(Array.isArray(r && r.extraCards) ? r.extraCards : [])];
      const seen = new Set();
      const mergedCards = [];
      cards.forEach(c => {
        if (!c || typeof c !== "object") return;
        const id = c.specialId || c.id || `${c.suit}_${c.rank}`;
        if (!id || seen.has(id)) return;
        seen.add(id);
        mergedCards.push(c);
      });
      out[key] = { seals, extraCards: mergedCards.slice(0, 12) };
    });
    return out;
  }

  function _mergeCloudProgressIntoLocal(remote) {
    if (!remote || typeof remote !== "object") return;
    try {
      const localCrypt = parseInt(localStorage.getItem("bj_crypt_coins") || "0", 10) || 0;
      if (typeof remote.cryptCoins === "number" && remote.cryptCoins > localCrypt) {
        localStorage.setItem("bj_crypt_coins", String(remote.cryptCoins));
      }
      const localTrophies = parseInt(localStorage.getItem("blackjack_arena_trophies") || "1250", 10) || 1250;
      if (typeof remote.trophies === "number" && remote.trophies > localTrophies) {
        localStorage.setItem("blackjack_arena_trophies", String(remote.trophies));
      }
      const localTokens = getContinueTokens();
      if (typeof remote.continueTokens === "number" && remote.continueTokens > localTokens) {
        localStorage.setItem(CONTINUE_TOKENS_KEY, String(remote.continueTokens));
      }
      if (remote.royalPerks && typeof remote.royalPerks === "object") {
        const curPerks = JSON.parse(localStorage.getItem("blackjack_royal_perks") || "{}");
        let changed = false;
        Object.keys(remote.royalPerks).forEach(k => {
          if (remote.royalPerks[k] && !curPerks[k]) { curPerks[k] = true; changed = true; }
        });
        if (changed) localStorage.setItem("blackjack_royal_perks", JSON.stringify(curPerks));
      }
      if (remote.unlocks && typeof remote.unlocks === "object") {
        const curU = JSON.parse(localStorage.getItem("blackjack_hero_unlocks_v1") || "{}");
        Object.keys(remote.unlocks).forEach(k => {
          if (remote.unlocks[k] && remote.unlocks[k].unlocked) {
            curU[k] = Object.assign({}, curU[k] || {}, remote.unlocks[k], { unlocked: true });
          }
        });
        localStorage.setItem("blackjack_hero_unlocks_v1", JSON.stringify(curU));
      }
      // v4.4.1 (C2): Fusionar Bóveda Permanente PvP (conservando siempre el mayor Tier y mult por objeto)
      if (remote.heroDecks && typeof remote.heroDecks === "object") {
        const localDecks = JSON.parse(localStorage.getItem("torre21_hero_decks") || "{}");
        const mergedDecks = _mergeHeroDecks(localDecks, remote.heroDecks);
        localStorage.setItem("torre21_hero_decks", JSON.stringify(mergedDecks));
      }
      if (remote.permanentArmory && typeof remote.permanentArmory === "object") {
        const curArm = JSON.parse(localStorage.getItem("bj_permanent_armory_v1") || "{}") || {};
        ["artifacts", "demonicRelics", "weapons", "accessories", "cards"].forEach(bucket => {
          if (!curArm[bucket] || typeof curArm[bucket] !== "object") curArm[bucket] = {};
          const remB = remote.permanentArmory[bucket];
          if (remB && typeof remB === "object") {
            Object.keys(remB).forEach(id => {
              const rItem = remB[id];
              const lItem = curArm[bucket][id];
              if (!rItem || typeof rItem !== "object") return;
              if (!lItem || (rItem.tier || 0) > (lItem.tier || 0) || (rItem.mult || 1) > (lItem.mult || 1)) {
                curArm[bucket][id] = Object.assign({}, lItem || {}, rItem, {
                  tier: Math.max((lItem && lItem.tier) || 0, rItem.tier || 0),
                  mult: Math.max((lItem && lItem.mult) || 1.0, rItem.mult || 1.0)
                });
              }
            });
          }
        });
        localStorage.setItem("bj_permanent_armory_v1", JSON.stringify(curArm));
      }
      if (remote.arenaLoadout && typeof remote.arenaLoadout === "object") {
        const rawLo = localStorage.getItem("bj_arena_loadout_v1");
        if (!rawLo || rawLo === "{}") {
          localStorage.setItem("bj_arena_loadout_v1", JSON.stringify(remote.arenaLoadout));
        }
      }
      // v4.5.2: logros también se fusionan (subían antes pero nunca se bajaban).
      if (remote.achievements && typeof remote.achievements === "object" && !Array.isArray(remote.achievements)) {
        let curAchievements = {};
        try { curAchievements = JSON.parse(localStorage.getItem("bj_achievements_v1") || "{}") || {}; } catch (_) { curAchievements = {}; }
        let achievementsChanged = false;
        Object.keys(remote.achievements).forEach(key => {
          const remoteItem = remote.achievements[key];
          if (!remoteItem || typeof remoteItem !== "object") return;
          const localItem = curAchievements[key];
          if (!localItem) {
            curAchievements[key] = remoteItem;
            achievementsChanged = true;
            return;
          }
          const remoteUnlocked = !!(remoteItem.unlocked || remoteItem.unlockedAt || remoteItem.earnedAt || remoteItem.date);
          const localUnlocked = !!(localItem.unlocked || localItem.unlockedAt || localItem.earnedAt || localItem.date);
          if (remoteUnlocked && !localUnlocked) {
            curAchievements[key] = Object.assign({}, localItem, remoteItem, { unlocked: true });
            achievementsChanged = true;
          } else if (!remoteUnlocked && !localUnlocked &&
                     (Number(remoteItem.progress) || 0) > (Number(localItem.progress) || 0)) {
            curAchievements[key] = Object.assign({}, localItem, remoteItem);
            achievementsChanged = true;
          }
        });
        if (achievementsChanged) localStorage.setItem("bj_achievements_v1", JSON.stringify(curAchievements));
      }
      if (remote.campaignWaypoints && typeof remote.campaignWaypoints === "object" && !Array.isArray(remote.campaignWaypoints)) {
        let localWp = { normal: 1, hard: 1, mythic: 1, nightmare: 1, hell: 1 };
        try { localWp = Object.assign(localWp, JSON.parse(localStorage.getItem("bj_campaign_waypoints_v1") || "{}") || {}); } catch (_) {}
        let wpChanged = false;
        ["normal", "hard", "mythic", "nightmare", "hell"].forEach(diffKey => {
          const rVal = Math.min(7, Math.max(1, parseInt(remote.campaignWaypoints[diffKey], 10) || 1));
          const lVal = Math.min(7, Math.max(1, parseInt(localWp[diffKey], 10) || 1));
          if (rVal > lVal) {
            localWp[diffKey] = rVal;
            wpChanged = true;
          }
        });
        if (wpChanged) localStorage.setItem("bj_campaign_waypoints_v1", JSON.stringify(localWp));
      }
    } catch (_) {}
  }

  async function handleGoogleAuthToggle() {
    const prof = getAccountProfile();
    if (prof.linked) {
      showGameConfirm({
        title: "CERRAR SESIÓN DE GOOGLE",
        message: "¿Deseas cerrar sesión de tu cuenta de Google?\nTu progreso seguirá guardado en este dispositivo y en la nube.",
        onConfirm: async () => {
          if (window.TorreCloudService && typeof window.TorreCloudService.signOutGoogleNative === "function") {
            await window.TorreCloudService.signOutGoogleNative();
          }
          saveAccountProfile({
            uid: "guest",
            displayName: prof.customNickname ? prof.displayName : "Heraldo Invitado",
            googleName: null,
            customNickname: prof.customNickname,
            email: null,
            photoUrl: null,
            linked: false,
            lastSync: prof.lastSync
          });
          showGameToast("Sesión cerrada. Modo local activo.", "info");
        },
        okLabel: "CERRAR SESIÓN",
        cancelLabel: "CANCELAR"
      });
      return;
    }

    showGameToast("Conectando con Google...", "info");
    announceStatus("Conectando con Google...");
    const cloud = window.TorreCloudService;
    if (cloud && typeof cloud.signInWithGoogleNative === "function") {
      const res = await cloud.signInWithGoogleNative();
      if (res && res.ok && res.user) {
        const gUser = res.user;
        const chosenName = prof.customNickname && prof.displayName !== "Heraldo Invitado"
          ? prof.displayName
          : (sanitizeProfileText(gUser.displayName, 18) || "Heraldo del 21");
        const newProf = {
          uid: gUser.uid,
          displayName: chosenName,
          googleName: gUser.displayName || chosenName,
          customNickname: prof.customNickname,
          email: gUser.email || null,
          photoUrl: gUser.photoUrl || null,
          linked: true,
          lastSync: Date.now()
        };
        saveAccountProfile(newProf);
        const status = (cloud.fetchUserProgressCloudStatus && typeof cloud.fetchUserProgressCloudStatus === "function")
          ? await cloud.fetchUserProgressCloudStatus(newProf.uid)
          : null;
        if (status && status.ok && status.exists) {
          const remote = await cloud.fetchUserProgressCloud(newProf.uid);
          if (remote) _mergeCloudProgressIntoLocal(remote);
        } else if (status && status.exists === false && status.reason === "not_found") {
          // Cuenta nueva en la nube: no hay nada que fusionar, sí subir el local.
        } else {
          showGameToast("No se pudo verificar tu progreso en la nube. No se sobrescribió nada; reintenta la sincronización.", "warn");
          announceStatus("No se pudo verificar la nube; no se reemplazó el progreso local.", true);
          return;
        }
        syncProgressToCloud();
        syncGlobalRankingsNow();
        showGameToast(`¡Bienvenido, ${newProf.displayName}! Sesión de Google activa.`, "heal");
        announceStatus(`Bienvenido, ${newProf.displayName}. Sesión de Google activa.`);
        if (!newProf.customNickname) {
          setTimeout(() => openNicknameModal(), 450);
        }
        return;
      }
      if (res && res.reason === "cancelled") {
        announceStatus("Inicio de sesión cancelado.");
        showGameToast("Inicio de sesión cancelado.", "info");
        return;
      }
      if (res && res.reason === "auth_error") {
        announceStatus("No se pudo iniciar sesión con Google.", true);
        showGameToast("No se pudo iniciar sesión con Google. Verifica Firebase (google-services.json) y tu conexión.", "warn");
        return;
      }
    }

    // Sin plugin nativo (ej. navegador web o build sin google-services.json):
    // NUNCA inventar una cuenta falsa; ofrecer editar el apodo local honestamente.
    showGameToast("Google Sign-In requiere la app Android con Firebase configurado. Puedes elegir tu apodo local.", "warn");
    announceStatus("Google Sign-In no está disponible en esta app o configuración. Se abre el apodo local.", true);
    openNicknameModal();
  }
  window.handleGoogleAuthToggle = handleGoogleAuthToggle;

  function confirmDeleteCloudAccount() {
    const prof = getAccountProfile();
    const safeAccountLabel = String(prof.email || prof.displayName || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    showGameConfirm({
      title: "ELIMINAR CUENTA Y DATOS",
      message: prof.linked
        ? `Esto borrará permanentemente tu cuenta vinculada (${safeAccountLabel}), tu respaldo en la nube y tus puestos del Ranking Global. Esta acción no se puede deshacer.`
        : "No tienes una cuenta de Google vinculada, pero se eliminarán tu apodo y caché del Ranking en este dispositivo.",
      onConfirm: async () => {
        const prof = getAccountProfile();
        const linked = prof.linked && prof.uid !== "guest";
        let result = null;
        if (linked && window.TorreCloudService && typeof window.TorreCloudService.deleteCloudAccountAndData === "function") {
          result = await window.TorreCloudService.deleteCloudAccountAndData(prof.uid);
        }
        if (!linked) {
          try { localStorage.removeItem(CLOUD_BACKUP_KEY); } catch (_) {}
          saveAccountProfile({
            uid: "guest",
            displayName: "Heraldo Invitado",
            googleName: null,
            customNickname: false,
            email: null,
            photoUrl: null,
            linked: false,
            lastSync: null
          });
          showGameToast("Apodo y caché del Ranking eliminados de este dispositivo.", "heal");
          return;
        }
        if (result && result.authDeleted && result.firestoreUser && result.arenaRank && result.towerRank) {
          try { localStorage.removeItem(CLOUD_BACKUP_KEY); } catch (_) {}
          saveAccountProfile({
            uid: "guest",
            displayName: "Heraldo Invitado",
            googleName: null,
            customNickname: false,
            email: null,
            photoUrl: null,
            linked: false,
            lastSync: null
          });
          showGameToast("Cuenta y datos en la nube eliminados correctamente.", "heal");
        } else {
          showGameToast("No se pudo eliminar todo la cuenta y datos en la nube. Tus datos siguen guardados; intenta de nuevo.", "warn");
        }
      },
      okLabel: "SÍ, ELIMINAR TODO",
      cancelLabel: "CANCELAR"
    });
  }
  window.confirmDeleteCloudAccount = confirmDeleteCloudAccount;

  function syncGlobalRankingsNow(extraTower) {
    const cloud = window.TorreCloudService;
    if (!cloud) return Promise.resolve(false);
    const prof = getAccountProfile();
    if (!prof.uid || prof.uid === "guest") return Promise.resolve(false);
    const trophies = parseInt(localStorage.getItem("blackjack_arena_trophies") || "1250", 10) || 1250;
    const wins = parseInt(localStorage.getItem("bj_arena_total_wins") || "0", 10) || 0;
    const leagueInfo = (typeof window.getArenaLeagueInfo === "function") ? window.getArenaLeagueInfo(trophies) : null;
    const seasons = (typeof window.getArenaSeasonsHistory === "function") ? window.getArenaSeasonsHistory().length : 0;
    const heroClass = (window.gameState && window.gameState.player && window.gameState.player.class) || localStorage.getItem("bj_last_hero_class") || "knight";

    const promises = [
      cloud.submitArenaRankingScore({
        uid: prof.uid,
        displayName: getPlayerDisplayName(),
        heroClass,
        icon: "shield",
        trophies,
        leagueTag: (leagueInfo && leagueInfo.current && leagueInfo.current.name) || "LIGA BRONCE",
        wins,
        seasonsCompleted: seasons
      })
    ];

    const bestFloor = Math.max(
      parseInt(localStorage.getItem("bj_best_tower_floor") || "1", 10) || 1,
      (extraTower && extraTower.maxFloor) ? extraTower.maxFloor : 1
    );
    const bestScore = Math.max(
      parseInt(localStorage.getItem("bj_best_tower_score") || "0", 10) || 0,
      (extraTower && extraTower.bestScore) ? extraTower.bestScore : 0
    );
    if (bestScore > 0 || (extraTower && extraTower.maxFloor >= 1)) {
      try {
        localStorage.setItem("bj_best_tower_floor", String(bestFloor));
        localStorage.setItem("bj_best_tower_score", String(bestScore));
      } catch (_) {}
      promises.push(
        cloud.submitTowerRankingScore({
          uid: prof.uid,
          displayName: getPlayerDisplayName(),
          heroClass: (extraTower && extraTower.heroClass) || heroClass,
          difficulty: (extraTower && extraTower.difficulty) || "normal",
          maxFloor: bestFloor,
          bestScore,
          kills: (extraTower && extraTower.kills) || 0
        })
      );
    }
    return Promise.all(promises).then(() => true).catch(() => false);
  }
  window.syncGlobalRankingsNow = syncGlobalRankingsNow;

  function syncProgressToCloud() {
    try {
      const prof = getAccountProfile();
      const progressPayload = {
        uid: prof.uid,
        displayName: getPlayerDisplayName(),
        email: prof.email,
        timestamp: Date.now(),
        unlocks: JSON.parse(localStorage.getItem("blackjack_hero_unlocks_v1") || "{}"),
        extraCards: JSON.parse(localStorage.getItem("blackjack_persistent_extra_cards") || "[]"),
        cryptCoins: parseInt(localStorage.getItem("bj_crypt_coins") || "0", 10) || 0,
        trophies: parseInt(localStorage.getItem("blackjack_arena_trophies") || "1250", 10) || 1250,
        continueTokens: getContinueTokens(),
        royalPerks: JSON.parse(localStorage.getItem("blackjack_royal_perks") || "{}"),
        permanentArmory: JSON.parse(localStorage.getItem("bj_permanent_armory_v1") || "{}"),
        heroDecks: JSON.parse(localStorage.getItem("torre21_hero_decks") || "{}"),
        arenaLoadout: JSON.parse(localStorage.getItem("bj_arena_loadout_v1") || "{}"),
        achievements: JSON.parse(localStorage.getItem("bj_achievements_v1") || "{}"),
        campaignWaypoints: JSON.parse(localStorage.getItem("bj_campaign_waypoints_v1") || "{}")
      };

      localStorage.setItem(CLOUD_BACKUP_KEY, JSON.stringify(progressPayload));
      prof.lastSync = Date.now();
      saveAccountProfile(prof);
      if (prof.linked && prof.uid !== "guest" && window.TorreCloudService && typeof window.TorreCloudService.syncUserProgressCloud === "function") {
        window.TorreCloudService.syncUserProgressCloud(prof.uid, progressPayload).catch(() => {});
      }
      return progressPayload;
    } catch (e) {
      return null;
    }
  }
  window.syncProgressToCloud = syncProgressToCloud;

  let _lastCloudSyncState = { status: "idle", cloud: false, localSaved: false, error: null, timestamp: 0 };
  function getLastCloudSyncState() {
    return Object.assign({}, _lastCloudSyncState);
  }
  window.getLastCloudSyncState = getLastCloudSyncState;

  // v4.5.2: la sincronización manual ahora espera la nube y avisa si falla,
  // sin perder el respaldo local ni decir "enviado" cuando no lo está.
  async function syncProgressToCloudAsync() {
    const payload = syncProgressToCloud();
    if (!payload) {
      _lastCloudSyncState = { status: "error", cloud: false, localSaved: false, error: "backup", timestamp: Date.now() };
      return { ok: false, cloud: false, error: "backup" };
    }
    const prof = getAccountProfile();
    if (!prof.linked || prof.uid === "guest" ||
        !window.TorreCloudService ||
        typeof window.TorreCloudService.syncUserProgressCloud !== "function") {
      _lastCloudSyncState = { status: "local_only", cloud: false, localSaved: true, error: "not-linked", timestamp: Date.now() };
      return { ok: true, cloud: false, error: "not-linked" };
    }
    try {
      await window.TorreCloudService.syncUserProgressCloud(prof.uid, payload);
      _lastCloudSyncState = { status: "synced", cloud: true, localSaved: true, error: null, timestamp: Date.now() };
      return { ok: true, cloud: true };
    } catch (e) {
      _lastCloudSyncState = { status: "cloud_error", cloud: false, localSaved: true, error: "sync", timestamp: Date.now() };
      return { ok: true, cloud: false, error: "sync" };
    }
  }

  async function manualCloudSync() {
    announceStatus("Sincronizando progreso y respaldo local...");
    const result = await syncProgressToCloudAsync();
    syncGlobalRankingsNow();
    if (result.ok && result.cloud) {
      announceStatus("Respaldo local y nube actualizados.");
      showGameToast("☁️ Respaldo y sincronización con la nube completados.", "heal");
      try { playWinFanfareSound(); } catch (_) {}
    } else if (result.ok) {
      announceStatus("Respaldo local guardado; la nube no se pudo sincronizar. Reintenta cuando tengas conexión.", true);
      showGameToast("💾 Respaldo local guardado. No se pudo sincronizar con la nube; reintenta más tarde.", "warn");
    } else {
      announceStatus("No se pudo completar el respaldo.", true);
      showGameToast("No se pudo completar el respaldo.", "warn");
    }
  }
  window.manualCloudSync = manualCloudSync;

  // Actualizar UI al arrancar
  setTimeout(updateAccountUI, 300);

  /* ============================================================
     INIT
     ============================================================ */
  function _patchEnemyHpWithTowerHeat() {
    if (typeof window.enemyHpFor !== "function") return;
    if (window.enemyHpFor.__pactWired) return;
    const _orig = window.enemyHpFor;
    const wrapped = function (t) {
      let hp = Math.floor(_orig(t) * getTowerHeatMultiplier());
      const p = _pactPlayer();
      if (p && p._pactGreedGold) hp = Math.ceil(hp * 1.15);
      return hp;
    };
    wrapped.__pactWired = true;
    window.enemyHpFor = wrapped;
  }

  function _patchShopPurchaseTracking() {
    const buyFns = [
      "buyPotion", "buyFullElixirPotion", "buyShieldPotion", "buyReroll", "buyArtifact",
      "buyShowcaseArtifact", "buyShopWeapon", "buyCardUpgrade", "buyForgeBoosterPack",
      "upgradeEquippedGear", "buyGoldenDie", "buyAmulet",
      "openBoosterPackBySource", "openBoosterPack"
    ];
    buyFns.forEach(fnName => {
      if (typeof window[fnName] !== "function") return;
      if (window[fnName].__shopTracked) return;
      const _orig = window[fnName];
      const wrapped = function () {
        const isFree = arguments && arguments[1] && arguments[1].free === true;
        if (!isFree && !canMakeShopPurchase()) {
          showGameToast("LÍMITE DE COMPRAS CON 🪙: " + SHOP_MAX_PURCHASES + " POR PISO (las 💀 no cuentan)", "warn");
          return;
        }
        const gs = window.gameState;
        const goldBefore = gs && typeof gs.gold === "number" ? gs.gold : 0;
        const result = _orig.apply(this, arguments);
        const goldAfter = gs && typeof gs.gold === "number" ? gs.gold : 0;
        if (goldAfter < goldBefore) {
          // BLOQUE 3: NO doble incremento — recordGoldShopPurchase ya
          // incrementa gameState.shopPurchasesThisFloor en cada compra.
          updateShopPurchaseBadge();
        }
        return result;
      };
      wrapped.__shopTracked = true;
      wrapped.__originalName = fnName;
      window[fnName] = wrapped;
    });
    // No reiniciar shopPurchasesThisFloor al abrir el Bazar (lo gestiona startGame / initFloor / saveMidRunState)
    if (typeof window.showShopModal === "function" && !window.showShopModal.__shopReset) {
      const _origShop = window.showShopModal;
      const wrappedShop = function () {
        const res = _origShop.apply(this, arguments);
        if (typeof updateShopPurchaseBadge === "function") updateShopPurchaseBadge();
        return res;
      };
      wrappedShop.__shopReset = true;
      window.showShopModal = wrappedShop;
    }
  }

  /* ============================================================
     FASE 1.2 - TOOLTIPS CONTEXTUALES DE PRIMERA RUN (DESACTIVADO EN v1.8.1)
     ============================================================ */
  function showContextualHints() {
    // Banner superior flotante eliminado en v1.8.1 para preservar espacio en móvil
  }
  window.showContextualHints = showContextualHints;

  window.dismissCombatHints = function() {
    localStorage.setItem("bj_hints_done_v1", "true");
  };

  /* ============================================================
     FASE 4.4 - RATE LIMITING DE ACCIONES (ANTI-BOT)
     ============================================================ */
  let _actionTimestamps = [];
  function checkActionRateLimit() {
    const now = Date.now();
    _actionTimestamps = _actionTimestamps.filter(t => now - t < 1000);
    if (_actionTimestamps.length >= 8) {
      if (typeof addLog === "function") addLog("⚠️ [ANTI-BOT] Demasiadas acciones en 1s. Cooldown de seguridad.", "warning");
      return false;
    }
    _actionTimestamps.push(now);
    return true;
  }
  window.checkActionRateLimit = checkActionRateLimit;

  function _patchPlayerActionRateLimit() {
    if (typeof window.playerAction !== "function") return;
    const _orig = window.playerAction;
    window.playerAction = function() {
      if (typeof dismissCombatHints === "function") dismissCombatHints();
      if (!checkActionRateLimit()) return;
      return _orig.apply(this, arguments);
    };
  }

  /* ============================================================
     FASE 2.1 - MOTOR DE EFECTOS DE PACTO DEL ABISMO
     Conecta los flags `_pact*` del catálogo ABYSS_PACTS con el
     motor real de game.js (gates de acción, reparto de mano,
     resolución de mano, oro de piso, hoguera y HP del rival).
     ============================================================ */

  function _pactPlayer() {
    const gs = window.gameState;
    return (gs && gs.player) ? gs.player : null;
  }

  // Flags de pacto que solo duran un piso
  const _PACT_FLOOR_FLAGS = ["_pactNoPotions", "_pactNoReroll"];

  function _clearFloorPactFlags(p, gs) {
    if (p) _PACT_FLOOR_FLAGS.forEach(f => { delete p[f]; });
    if (gs) gs._pactOfferedThisFloor = false;
  }

  // --- 1) GATES DE ACCIÓN: bloquean/castigan sobre window.playerAction ---
  function _pactGateAction(action) {
    const p = _pactPlayer();
    const gs = window.gameState;
    if (!p || (gs && gs.isRolling)) return true;
    const toast = (msg) => { try { showGameToast(msg, "warn"); } catch (_) {} };

    if (action === "potion" && p._pactNoPotions) {
      toast("PACTO DEL ABISMO: sin pociones en este piso");
      return false;
    }
    if (action === "reroll" && p._pactNoReroll) {
      toast("PACTO DEL ABISMO: los Reroll están prohibidos");
      return false;
    }
    if (action === "stand" && typeof p._pactNoStandMax === "number" && p.playerScore <= p._pactNoStandMax) {
      toast(`PACTO DEL ABISMO: no puedes plantarte con ${p.playerScore} (mínimo ${p._pactNoStandMax + 1})`);
      return false;
    }
    if (action === "hit" && p._pactThornPedir) {
      p.hp -= 3;
      try { spawnFloatingText("player-sprite", "-3 ESPINA", "damage"); } catch (_) {}
      try { addLog("🌵 Pacto de la Espina: -3 HP por pedir carta extra.", "damage"); } catch (_) {}
      try { updateHud(); } catch (_) {}
    }
    return true;
  }

  function _wirePactActionGates() {
    if (typeof window.playerAction !== "function") return;
    if (window.playerAction.__pactWired) return;
    const _orig = window.playerAction;
    const wrapped = function (action) {
      if (!_pactGateAction(action)) return Promise.resolve();
      return _orig.apply(this, arguments);
    };
    wrapped.__pactWired = true;
    window.playerAction = wrapped;
  }

  // --- 2) RECOMPENSAS DE MANO: sobre window.evaluateSynergies (solo en victoria) ---
  function _wirePactHandRewards() {
    if (typeof window.evaluateSynergies !== "function") return;
    if (window.evaluateSynergies.__pactWired) return;
    const _orig = window.evaluateSynergies;
    const wrapped = function (p, e, gs) {
      const activated = _orig.apply(this, arguments) || [];
      if (!p) return activated;
      try {
        if (p._pactMartyrBuff && p.maxHp > 0 && (p.hp / p.maxHp) < 0.30) {
          p._synergyBonusPwr = (p._synergyBonusPwr || 0) + 4;
          activated.push({ icon: "🗡️", name: "PACTO DEL MÁRTIR", desc: "+4 de daño por ir por debajo del 30% de HP." });
        }
        if (p._pactGoldBlood) {
          p._synergyGoldenTouch = true;
        }
        if (p._pactDarkHarvest) {
          p._synergyDarkHarvest = true;
        }
      } catch (err) { console.warn("[pacts] hand rewards:", err); }
      return activated;
    };
    wrapped.__pactWired = true;
    window.evaluateSynergies = wrapped;
  }

  // --- 3) INICIO DE MANO: cartas extra, veneno de mano, visibilidad rival ---
  function _pactAfterHandStart(p, e) {
    if (p._pactHandBloodLoss) {
      p.hp = Math.max(1, p.hp - 3);
      try { addLog("🩸 Sangre por Oro: -3 HP al iniciar la mano.", "damage"); } catch (_) {}
    }
    if (e && p._pactEnemyExtraCard) {
      e.enemyHand = e.enemyHand || [];
      if (!e.blackjack && !e.bust) {
        let peekCard = null;
        if (typeof peekNextCard === "function") {
          peekCard = peekNextCard();
        } else if (typeof drawPile !== "undefined" && Array.isArray(drawPile) && drawPile.length > 0) {
          peekCard = drawPile[drawPile.length - 1];
        }
        let peekScore = peekCard ? calculateHandScore(e.enemyHand.concat([peekCard])) : null;
        if (peekScore === null || peekScore <= BUST_LIMIT) {
          const card = drawCard();
          const next = calculateHandScore(e.enemyHand.concat([card]));
          if (next <= BUST_LIMIT) {
            e.enemyHand.push(card);
            e.enemyScore = next;
            e.bust = false;
            e.blackjack = (next === 21 && e.enemyHand.length === 2);
            const scoreLabel = e.enemyRevealed ? ` (${next})` : "";
            try { addLog(`👻 Mano Fantasma: ${e.name} recibe una carta extra${scoreLabel}.`, "warning"); } catch (_) {}
          }
        }
      }
    }
    if (p._pactExtraStartingCard) {
      p.playerHand = p.playerHand || [];
      if (!p.blackjack && !p.bust) {
        let peekCard = null;
        if (typeof peekNextCard === "function") {
          peekCard = peekNextCard();
        } else if (typeof drawPile !== "undefined" && Array.isArray(drawPile) && drawPile.length > 0) {
          peekCard = drawPile[drawPile.length - 1];
        }
        let peekScore = peekCard ? calculateHandScore(p.playerHand.concat([peekCard])) : null;
        if (peekCard && peekScore > BUST_LIMIT) {
          try { addLog("👻 Mano Fantasma: ninguna carta extra cabe en tu mano sin pasarte.", "info"); } catch (_) {}
        } else {
          const card = drawCard();
          const next = calculateHandScore(p.playerHand.concat([card]));
          if (next <= BUST_LIMIT) {
            p.playerHand.push(card);
            p.playerScore = next;
            p.bust = false;
            p.blackjack = (next === 21 && p.playerHand.length === 2);
            try { addLog(`👻 Mano Fantasma: recibes una carta extra (${next}).`, "critical"); } catch (_) {}
            try { renderCards(); } catch (_) {}
          } else {
            try { addLog("👻 Mano Fantasma: ninguna carta extra cabe en tu mano sin pasarte.", "info"); } catch (_) {}
          }
        }
      }
    }
    if (e && p._pactAlwaysReveal) e.enemyRevealed = true;
    if (p._pactBlackjackBuff) p._synergyNextBJx4 = true;
    try { updateHud(); } catch (_) {}
    try { updateCombatState(); } catch (_) {}
  }

  function _wirePactHandStart() {
    if (typeof window.startNewHand !== "function") return;
    if (window.startNewHand.__pactWired) return;
    const _orig = window.startNewHand;
    const wrapped = function () {
      const result = _orig.apply(this, arguments);
      const run = () => {
        try {
          const gs = window.gameState;
          if (gs && gs.player) _pactAfterHandStart(gs.player, gs.enemy);
        } catch (err) { console.warn("[pacts] hand start:", err); }
      };
      if (result && typeof result.then === "function") {
        return result.then(r => { run(); return r; });
      }
      run();
      return result;
    };
    wrapped.__pactWired = true;
    window.startNewHand = wrapped;
  }

  // --- 4) ORO DE PISO: +60% del oro ganado al limpiar un piso ---
  function _wirePactFloorGold() {
    if (typeof window.finishFloor !== "function") return;
    if (window.finishFloor.__pactWired) return;
    const _orig = window.finishFloor;
    const wrapped = function () {
      const gs = window.gameState;
      const p = _pactPlayer();
      const before = gs && typeof gs.gold === "number" ? gs.gold : 0;
      const result = _orig.apply(this, arguments);
      const after = () => {
        try {
          if (p && p._pactGreedGold && gs && typeof gs.gold === "number") {
            const gained = gs.gold - before;
            if (gained > 0) {
              const bonus = Math.round(gained * 0.6);
              gs.gold += bonus;
              addLog(`💰 Pacto de la Codicia: +${bonus} de Oro extra por limpiar el piso.`, "gold");
              updateHud();
            }
          }
        } catch (err) { console.warn("[pacts] floor gold:", err); }
      };
      if (result && typeof result.then === "function") {
        return result.then(r => { after(); return r; });
      }
      after();
      return result;
    };
    wrapped.__pactWired = true;
    window.finishFloor = wrapped;
  }

  // --- 5) AVANCE DE PISO: limpia los flags de duración "este piso" ---
  function _wirePactFloorClear() {
    if (typeof window.advanceToNextFloor !== "function") return;
    if (window.advanceToNextFloor.__pactWired) return;
    const _orig = window.advanceToNextFloor;
    const wrapped = function () {
      const gs = window.gameState;
      const p = _pactPlayer();
      const result = _orig.apply(this, arguments);
      _clearFloorPactFlags(p, gs);
      return result;
    };
    wrapped.__pactWired = true;
    window.advanceToNextFloor = wrapped;
  }

  // --- 6) HOGUERA: pacto que anula la curación del descanso ---
  function _wirePactCampfire() {
    if (typeof window.finishCampfireRest !== "function") return;
    if (window.finishCampfireRest.__pactWired) return;
    const _orig = window.finishCampfireRest;
    const wrapped = function () {
      const p = _pactPlayer();
      const before = p ? p.hp : 0;
      const result = _orig.apply(this, arguments);
      const after = () => {
        try {
          if (p && p._pactCampfireNoHeal && p.hp > before) {
            p.hp = before;
            p._pactCampfireNoHeal = false;
            addLog("🌑 Trascendencia Oscura: la Hoguera no te concedió curación.", "warning");
            updateHud();
            if (typeof saveMidRunState === "function") saveMidRunState();
          }
        } catch (err) { console.warn("[pacts] campfire:", err); }
      };
      if (result && typeof result.then === "function") {
        return result.then(r => { after(); return r; });
      }
      after();
      return result;
    };
    wrapped.__pactWired = true;
    window.finishCampfireRest = wrapped;
  }

  function _wireAbyssPactEffects() {
    _wirePactActionGates();
    _wirePactHandRewards();
    _wirePactHandStart();
    _wirePactFloorGold();
    _wirePactFloorClear();
    _wirePactCampfire();
  }

  /* ============================================================
     FASE 5 - POLÍTICA DE PRIVACIDAD (obligatoria para Play Store)
     ============================================================ */
  function openPrivacyPolicy() {
    if (typeof window.rememberModalFocus === "function") window.rememberModalFocus("screen-privacy");
    if (typeof window.showModalWithFocus === "function") {
      window.showModalWithFocus("screen-privacy", ".inspect-close-btn");
      return;
    }
    const el = document.getElementById("screen-privacy");
    if (el) el.classList.remove("hidden");
  }
  window.openPrivacyPolicy = openPrivacyPolicy;

  function closePrivacyPolicy() {
    if (typeof window.hideModalWithFocus === "function") {
      window.hideModalWithFocus("screen-privacy");
      return;
    }
    const el = document.getElementById("screen-privacy");
    if (el) el.classList.add("hidden");
  }
  window.closePrivacyPolicy = closePrivacyPolicy;

  /* ============================================================
     FASE 6 - GOOGLE PLAY BILLING (compras reales)
     ------------------------------------------------------------
     Plugin npm: capacitor-billing (Google Play Billing Library 9.x).
       querySkuDetails({product,type})   -> precio localizado
       launchBillingFlow({product,type}) -> purchaseToken (Android)
       sendAck({purchaseToken})          -> reconoce la compra en Play
     En navegador o sin plugin nativo el puente queda INACTIVO y el
     juego conserva el mensaje "próximamente": nunca se otorga
     contenido sin cobro. La verificación definitiva del token
     requiere backend (Google Play Developer API); aquí solo ack.
     Nota: el plugin no expone queryPurchases, así que la compra
     se conserva en localStorage de la cuenta del dispositivo.
     ============================================================ */
  const ROYAL_PERK_SKUS = {
    starter: "royal_pack_starter",
    exp_boost: "royal_tomo_maestro",
    hero_bundle: "royal_bundle_los_jacks",
    no_interstitials: "pack_sin_intersticiales"
  };
  let _billingPlugin = null;
  let _billingAvailable = false;
  let _billingPrices = {};
  let _billingInitPromise = null;

  function getBillingPlugin() {
    const cap = window.Capacitor;
    if (!cap) return null;
    try {
      if (cap.Plugins && cap.Plugins.BillingPlugin) return cap.Plugins.BillingPlugin;
      if (typeof cap.registerPlugin === "function") return cap.registerPlugin("BillingPlugin");
    } catch (_) { return null; }
    return null;
  }

  function isBillingAvailable() { return _billingAvailable; }
  window.isBillingAvailable = isBillingAvailable;

  function getBillingPrice(productId) {
    const info = _billingPrices[productId];
    return (info && info.price) ? info.price : null;
  }
  window.getBillingPrice = getBillingPrice;

  function initBilling() {
    if (_billingInitPromise) return _billingInitPromise;
    const cap = window.Capacitor;
    const plugin = getBillingPlugin();
    if (!plugin || !cap || typeof cap.getPlatform !== "function" || cap.getPlatform() === "web") {
      _billingAvailable = false;
      _billingInitPromise = Promise.resolve(false);
      return _billingInitPromise;
    }
    _billingPlugin = plugin;
    const entries = Object.keys(ROYAL_PERK_SKUS).map(k => ({ key: k, sku: ROYAL_PERK_SKUS[k] }));
    _billingInitPromise = Promise.all(entries.map(entry =>
      Promise.resolve()
        .then(() => plugin.querySkuDetails({ product: entry.sku, type: "INAPP" }))
        .then(res => {
          if (!res || res.value === "web" || !res.price) return false;
          _billingPrices[entry.key] = res;
          return true;
        })
        .catch(() => false)
    )).then(results => {
      _billingAvailable = results.some(ok => ok);
      if (_billingAvailable && typeof console !== "undefined") {
        console.info("[billing] Play Billing activo. Precios: " + Object.keys(_billingPrices).join(", "));
      }
      return _billingAvailable;
    }).catch(() => { _billingAvailable = false; return false; });
    return _billingInitPromise;
  }
  window.initBilling = initBilling;

  function _refreshShopAfterPurchase() {
    try {
      if (typeof window.showShopModal !== "function") return;
      const el = document.getElementById("event-options");
      if (!el || el.innerHTML.indexOf("BAZAR DE LA TORRE") === -1) return;
      showShopModal();
    } catch (_) {}
  }

  function purchaseRoyalPerk(productId) {
    const sku = ROYAL_PERK_SKUS[productId];
    const perk = (window.ROYAL_PERKS && window.ROYAL_PERKS[productId]) || null;
    const notify = (msg) => { if (typeof showGameToast === "function") showGameToast(msg); };
    if (!sku || !_billingAvailable || !_billingPlugin) {
      notify("La compra real todavía no está disponible en esta versión.");
      return Promise.resolve(false);
    }
    if (typeof isRoyalPerkOwned === "function" && isRoyalPerkOwned(productId)) {
      notify("Ya tienes ese Tesoro Real.");
      return Promise.resolve(false);
    }
    notify("Abriendo Google Play…");
    return Promise.resolve()
      .then(() => _billingPlugin.launchBillingFlow({ product: sku, type: "INAPP" }))
      .then(purchase => {
        const token = purchase && purchase.purchaseToken;
        if (!token || typeof _billingPlugin.sendAck !== "function") return false;
        return Promise.resolve(_billingPlugin.sendAck({ purchaseToken: token }))
          .then(() => purchase)
          .catch(() => false);
      })
      .then(purchase => {
        if (!purchase || purchase.value === "web") return false;
        if (typeof grantRoyalPerk === "function") grantRoyalPerk(productId);
        if (typeof closeIAPModal === "function") closeIAPModal();
        if (typeof addLog === "function") addLog("Tesoro Real adquirido: " + ((perk && perk.name) || productId), "heal");
        if (typeof showGameToast === "function") showGameToast("¡Compra completada! Contenido desbloqueado.");
        _refreshShopAfterPurchase();
        return true;
      })
      .catch(err => {
        if (typeof console !== "undefined") console.warn("[billing] compra cancelada o fallida:", err);
        notify("Compra cancelada.");
        return false;
      });
  }
  const CONTINUE_TOKEN_SKUS = {
    tokens_5: { sku: "pack_fichas_revivir_5", amount: 5, name: "5 Fichas de Continuar", fallbackPrice: "$0.99 USD", desc: "Revive al instante con 40% HP sin ver video tras agotar tus 2 opciones del Altar." },
    tokens_15: { sku: "pack_fichas_revivir_15", amount: 15, name: "15 Fichas de Continuar", fallbackPrice: "$2.49 USD", desc: "Pack ahorro de 15 fichas para continuar runs sin anuncios." }
  };
  window.CONTINUE_TOKEN_SKUS = CONTINUE_TOKEN_SKUS;

  function getContinueTokens() {
    try {
      return Math.max(0, parseInt(localStorage.getItem(CONTINUE_TOKENS_KEY) || "0", 10) || 0);
    } catch (_) { return 0; }
  }
  window.getContinueTokens = getContinueTokens;

  function addContinueTokens(amount) {
    const next = getContinueTokens() + Math.max(0, parseInt(amount, 10) || 0);
    try { localStorage.setItem(CONTINUE_TOKENS_KEY, String(next)); } catch (_) {}
    syncProgressToCloud();
    return next;
  }
  window.addContinueTokens = addContinueTokens;

  function spendContinueTokenToRevive() {
    const count = getContinueTokens();
    if (count <= 0) {
      openSupportStoreModal();
      return false;
    }
    const gs = window.gameState;
    const p = gs && gs.player;
    if (!p) return false;
    try { localStorage.setItem(CONTINUE_TOKENS_KEY, String(count - 1)); } catch (_) {}
    p.hp = Math.min(p.maxHp, Math.max(35, Math.floor(p.maxHp * 0.40)));
    const ev = document.getElementById("screen-event");
    if (ev) {
      ev.classList.remove("gameover-cinema-mode");
      ev.classList.add("hidden");
    }
    try { if (typeof stopDeathMusic === "function") stopDeathMusic(); } catch (_) {}
    try { if (typeof startCombatMusic === "function") startCombatMusic(); } catch (_) {}
    if (typeof setPlayerSpriteState === "function") setPlayerSpriteState("idle");
    if (typeof addLog === "function") addLog(`💎 Ficha de Continuar usada: revives con ${p.hp} HP (te quedan ${count - 1}).`, "heal");
    if (typeof updateHud === "function") updateHud();
    if (typeof spawnFloatingText === "function") spawnFloatingText("player-sprite", `💎 +${p.hp} HP`, "heal");
    if (typeof window.saveMidRunState === "function") window.saveMidRunState();
    if (typeof window.checkResumeRunButton === "function") window.checkResumeRunButton();
    if (typeof showBetScreen === "function") showBetScreen(true);
    syncProgressToCloud();
    return true;
  }
  window.spendContinueTokenToRevive = spendContinueTokenToRevive;

  function purchaseContinueTokens(packId) {
    const pack = CONTINUE_TOKEN_SKUS[packId];
    const notify = (msg) => { if (typeof showGameToast === "function") showGameToast(msg, "warn"); };
    if (!pack || !_billingAvailable || !_billingPlugin) {
      notify("Disponible al publicar en Google Play. Nunca se entregan fichas sin pago real.");
      return Promise.resolve(false);
    }
    notify("Abriendo Google Play…");
    return Promise.resolve()
      .then(() => _billingPlugin.launchBillingFlow({ product: pack.sku, type: "INAPP" }))
      .then(purchase => {
        if (!purchase || purchase.value === "web") return false;
        const token = purchase.purchaseToken;
        const ackStep = token && typeof _billingPlugin.consumePurchase === "function"
          ? _billingPlugin.consumePurchase({ purchaseToken: token }).catch(() => false)
          : (token && typeof _billingPlugin.sendAck === "function"
              ? _billingPlugin.sendAck({ purchaseToken: token }).catch(() => false)
              : Promise.resolve(false));
        return Promise.resolve(ackStep).then(result => {
          if (result === false) return false;
          const total = addContinueTokens(pack.amount);
          if (typeof showGameToast === "function") showGameToast(`💎 +${pack.amount} Fichas añadidas (Total: ${total}).`, "heal");
          renderSupportStoreModal();
          return true;
        });
      })
      .catch(() => {
        notify("Compra cancelada.");
        return false;
      });
  }
  window.purchaseContinueTokens = purchaseContinueTokens;

  async function restoreAllPurchases() {
    let restored = 0;
    let queryFailed = false;
    if (_billingPlugin && typeof _billingPlugin.queryPurchases === "function") {
      try {
        const res = await _billingPlugin.queryPurchases({ type: "INAPP" });
        const list = (res && Array.isArray(res.purchases)) ? res.purchases : [];
        const skuToPerk = {};
        Object.keys(ROYAL_PERK_SKUS).forEach(k => { skuToPerk[ROYAL_PERK_SKUS[k]] = k; });
        list.forEach(item => {
          const pid = skuToPerk[item.productId || item.sku];
          if (pid && typeof window.isRoyalPerkOwned === "function" && !window.isRoyalPerkOwned(pid)) {
            if (typeof window.grantRoyalPerk === "function") window.grantRoyalPerk(pid);
            restored++;
          }
        });
      } catch (_) {
        queryFailed = true;
      }
    } else {
      queryFailed = true;
    }
    renderSupportStoreModal();
    showGameToast(
      restored > 0
        ? `✔ ${restored} compra(s) restaurada(s) en tu cuenta.`
        : (queryFailed ? "No se pudo verificar tus compras. Reintenta." : "No se encontraron compras pendientes por restaurar."),
      restored > 0 ? "heal" : (queryFailed ? "warn" : "info")
    );
    return restored;
  }
  window.restoreAllPurchases = restoreAllPurchases;

  function renderSupportStoreModal() {
    const body = document.getElementById("support-store-body");
    const bal = document.getElementById("support-continue-tokens");
    if (bal) bal.innerText = `${getContinueTokens()} 💎`;
    if (!body) return;
    const billingOn = isBillingAvailable();
    const tokenRows = Object.keys(CONTINUE_TOKEN_SKUS).map(id => {
      const pk = CONTINUE_TOKEN_SKUS[id];
      return `
        <div class="support-store-item">
          <div class="ssi-info">
            <div class="ssi-title">💎 ${pk.name}</div>
            <div class="ssi-desc">${pk.desc}</div>
          </div>
          <button type="button" class="ssi-btn ${billingOn ? 'ready' : 'soon'}" onclick="purchaseContinueTokens('${id}')">
            ${billingOn ? pk.fallbackPrice : 'PRÓXIMAMENTE'}
          </button>
        </div>`;
    }).join("");

    const perksMap = window.ROYAL_PERKS || {};
    const perkRows = Object.keys(perksMap).map(id => {
      const pk = perksMap[id];
      const owned = typeof window.isRoyalPerkOwned === "function" && window.isRoyalPerkOwned(id);
      const livePrice = getBillingPrice(id) || pk.price;
      return `
        <div class="support-store-item ${owned ? 'owned' : ''}">
          <div class="ssi-info">
            <div class="ssi-title">${pk.icon} ${pk.name}</div>
            <div class="ssi-desc">${pk.desc}</div>
          </div>
          <button type="button" class="ssi-btn ${owned ? 'owned' : (billingOn ? 'ready' : 'soon')}" onclick="${owned ? '' : `purchaseRoyalPerk('${id}')`}" ${owned ? 'disabled' : ''}>
            ${owned ? '✔ ACTIVO' : (billingOn ? livePrice : 'PRÓXIMAMENTE')}
          </button>
        </div>`;
    }).join("");

    body.innerHTML = `
      <div class="support-store-section-lbl">💎 FICHAS DE CONTINUAR (SIN ANUNCIOS)</div>
      ${tokenRows}
      <div class="support-store-section-lbl" style="margin-top:10px;">👑 TESORO REAL (PAGO ÚNICO • PERMANENTE)</div>
      ${perkRows}
      <div style="font-size: 11px;color:#94a3b8;text-align:center;margin-top:8px;">Pagos procesados 100% por Google Play Billing. Los 4 héroes también se desbloquean gratis jugando.</div>
    `;
  }

  function openSupportStoreModal() {
    const modal = document.getElementById("screen-support-store");
    if (!modal) return;
    renderSupportStoreModal();
    if (typeof window.rememberModalFocus === "function") window.rememberModalFocus("screen-support-store");
    modal.classList.remove("hidden");
    if (typeof window.showModalWithFocus === "function") window.showModalWithFocus("screen-support-store", ".support-store-card .inspect-close-btn");
  }
  window.openSupportStoreModal = openSupportStoreModal;

  function closeSupportStoreModal() {
    const modal = document.getElementById("screen-support-store");
    if (typeof window.hideModalWithFocus === "function") {
      window.hideModalWithFocus("screen-support-store");
      return;
    }
    if (modal) modal.classList.add("hidden");
  }
  window.closeSupportStoreModal = closeSupportStoreModal;

  window.purchaseRoyalPerk = purchaseRoyalPerk;
  /* ============================================================
     CICLO DE VIDA MÓVIL: BOTÓN ATRÁS (ANDROID) Y TECLA ESCAPE
     Cierra modales emergentes en orden inverso de profundidad
     antes de permitir que el sistema minimice o cierre la app.
     ============================================================ */
  function _initHardwareBackButtonHandler() {
    function handleBackAction(e) {
      // 1. Confirm dialog o Alert modal
      const confirmDialog = document.getElementById("game-confirm");
      if (confirmDialog) {
        if (e && e.preventDefault) e.preventDefault();
        const cancelBtn = confirmDialog.querySelector("#game-confirm-cancel") || confirmDialog.querySelector("#game-confirm-ok");
        if (cancelBtn) { cancelBtn.click(); return true; }
        confirmDialog.remove();
        return true;
      }

      // 2. Modales emergentes de prioridad
      const modalCloseMap = [
        { id: "screen-arena-loadout", close: () => { if (typeof window.closeArenaLoadoutModal === "function") window.closeArenaLoadoutModal(); } },
        { id: "screen-nickname-modal", close: () => { if (typeof window.closeNicknameModal === "function") window.closeNicknameModal(); } },
        { id: "screen-support-store", close: () => { if (typeof window.closeSupportStoreModal === "function") window.closeSupportStoreModal(); } },
        { id: "screen-phantom-merchant", close: () => { if (typeof window.dismissPhantomMerchant === "function") window.dismissPhantomMerchant(); } },
        { id: "screen-rewarded-ad", close: () => { const el = document.getElementById("screen-rewarded-ad"); if (el) el.classList.add("hidden"); } },
        { id: "screen-act-cinematic", close: () => { if (typeof window.skipActCinematic === "function") window.skipActCinematic(); } },
        { id: "game-confirm", close: () => { const el = document.getElementById("game-confirm"); if (el) { const cancelBtn = el.querySelector("#game-confirm-cancel"); if (cancelBtn) cancelBtn.click(); else el.remove(); } } },
        { id: "screen-starter-blessing", close: () => { if (typeof window.cancelRunBeforeStart === "function") window.cancelRunBeforeStart(); } },
        { id: "modal-hero-talents", close: () => { if (typeof window.closeHeroTalentsModal === "function") window.closeHeroTalentsModal(); } },
        { id: "modal-interactive-tutorials", close: () => { if (typeof window.closeInteractiveTutorialModal === "function") window.closeInteractiveTutorialModal(); } },
        { id: "modal-royal-iap", close: () => { if (typeof window.closeIAPModal === "function") window.closeIAPModal(); } },
        { id: "screen-victory-reward-saved-modal", close: () => { if (typeof window.closeVictoryRewardSavedModal === "function") window.closeVictoryRewardSavedModal(); } },
        { id: "screen-mastery-forge-modal", close: () => { if (typeof window.closeMasteryForgeModal === "function") window.closeMasteryForgeModal(); } },
        { id: "screen-hero-sheet", close: () => { if (typeof window.closeHeroSheet === "function") window.closeHeroSheet(); } },
        { id: "screen-hero-skin-modal", close: () => { if (typeof window.closeHeroSkinModal === "function") window.closeHeroSkinModal(); } },
        { id: "screen-daily-login", close: () => { if (typeof window.closeDailyLoginModal === "function") window.closeDailyLoginModal(); } },
        { id: "screen-privacy", close: () => { if (typeof window.closePrivacyPolicy === "function") window.closePrivacyPolicy(); } },
        { id: "screen-codex-detail-modal", close: () => { if (typeof window.closeCodexDetailModal === "function") window.closeCodexDetailModal(); } },
        { id: "screen-codex", close: () => { if (typeof window.closeCodex === "function") window.closeCodex(); } },
        { id: "modal-perks-codex", close: () => { if (typeof window.closePerksCodexModal === "function") window.closePerksCodexModal(); } },
        { id: "screen-config", close: () => { if (typeof window.closeConfig === "function") window.closeConfig(); } },
        { id: "screen-lore-chapter", close: () => { if (typeof window.closeLoreChapter === "function") window.closeLoreChapter(); } },
        { id: "screen-card-detail", close: () => { if (typeof window.closeCardDetailModal === "function") window.closeCardDetailModal(); } },
        { id: "screen-arena-pvp-modal", close: () => { if (typeof window.closeArenaPvpModal === "function") window.closeArenaPvpModal(); } },
        { id: "screen-chronicle", close: () => { if (typeof window.closeChronicleModal === "function") window.closeChronicleModal(); } },
        { id: "screen-campfire-modal", close: () => { const el = document.getElementById("screen-campfire-modal"); if (el) el.classList.add("hidden"); } },
        { id: "screen-abyss-pact-modal", close: () => { const el = document.getElementById("screen-abyss-pact-modal"); if (el) el.classList.add("hidden"); try { if (typeof window.stopAbyssMusic === "function") window.stopAbyssMusic(); } catch (_) {} } },
        { id: "screen-ingame-pause", close: () => { if (typeof window.closeInGamePauseMenu === "function") window.closeInGamePauseMenu(); } }
      ];

      for (const item of modalCloseMap) {
        const el = document.getElementById(item.id);
        if (el && !el.classList.contains("hidden") && el.style.display !== "none") {
          if (e && e.preventDefault) e.preventDefault();
          try { item.close(); } catch (_) { el.classList.add("hidden"); }
          return true;
        }
      }

      // 3. Si está en combate activo y no hay modal abierto, alternar menú de pausa
      const stage = document.getElementById("stage");
      const titleScreen = document.getElementById("screen-title");
      if (stage && (!titleScreen || titleScreen.classList.contains("hidden"))) {
        const pauseModal = document.getElementById("screen-ingame-pause");
        if (pauseModal && pauseModal.classList.contains("hidden")) {
          if (typeof window.openInGamePauseMenu === "function") {
            if (e && e.preventDefault) e.preventDefault();
            window.openInGamePauseMenu();
            return true;
          }
        }
      }

      return false;
    }

    // Capacitor App Plugin (Android nativo)
    try {
      const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && typeof capApp.addListener === "function") {
        capApp.addListener("backButton", (data) => {
          const handled = handleBackAction(data);
          if (!handled) {
            const titleScreen = document.getElementById("screen-title");
            if (titleScreen && !titleScreen.classList.contains("hidden")) {
              if (typeof capApp.exitApp === "function") {
                capApp.exitApp();
              }
            }
          }
        });
      }
    } catch (_) {}

    // Evento backbutton de Android (Capacitor/Cordova fallback)
    document.addEventListener("backbutton", (e) => {
      handleBackAction(e);
    }, false);

    // Tecla Escape (Web/Desktop/Pruebas)
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.keyCode === 27) {
        handleBackAction(e);
      }
    });
  }

  function onImprovementsReady() {
    migrateCryptCoins();
    applyWeeklyEventBonus();
    renderWeeklyEventBanner();
    updateCryptCoinUI();
    initFirebase();
    initBilling();
    _patchEnemyHpWithTowerHeat();
    _patchShopPurchaseTracking();
    _patchPlayerActionRateLimit();
    _wireAbyssPactEffects();
    _patchRunStartAdReset();
    showContextualHints();
    _resetAdUsageThisRun();
    notifyDailyLoginReward();
    updateDailyLoginQuickbar();
    _initHardwareBackButtonHandler();
    console.info("[improvements.js] Todas las mejoras inicializadas.");
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(onImprovementsReady, 250);
  } else {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(onImprovementsReady, 250); });
  }

})();// Mejoras Fases 1 a 5
window.PVP_CONFIG = { autoStart: true, coinMessage: "COMIENZA" };
window.MINIGAME_CONFIG = { maxThrows: 5 };
window.FRENZY_CONFIG = { duration: 15, conversionRate: 7, multiplier: 3 };
window.DECK_CONFIG = { exactSize: 52, replaceTransmuted: true, ascensionAutoScroll: true };
