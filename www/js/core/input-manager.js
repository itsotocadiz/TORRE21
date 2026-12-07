/* ============================================================
   js/core/input-manager.js
   Gestor unificado de atajos de teclado y navegación rápida
   (PC/Web/Accesibilidad) sin interferir con móvil ni Escape.
   ============================================================ */
(function (global) {
  'use strict';

  let enabled = true;

  const COMBAT_BINDINGS = [
    { keys: ['h', '1'], btnId: 'btn-hit', label: 'Pedir carta' },
    { keys: ['s', '2'], btnId: 'btn-stand', label: 'Plantarse' },
    { keys: ['d', '3'], btnId: 'btn-double', label: 'Doblar' },
    { keys: ['r', '4'], btnId: 'btn-reroll', label: 'Reroll' },
    { keys: ['p', '5'], btnId: 'btn-potion', label: 'Poción' },
    { keys: ['q', '6'], btnId: 'btn-hero-skill', label: 'Habilidad de héroe' }
  ];

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = (target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target.isContentEditable);
  }

  function isVisible(id) {
    const el = global.document && global.document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden') && el.style.display !== 'none');
  }

  function clickIfEnabled(btnId) {
    const btn = global.document && global.document.getElementById(btnId);
    if (!btn || btn.disabled || btn.classList.contains('hidden')) return false;
    btn.click();
    return true;
  }

  function handleKeydown(e) {
    if (!enabled || !e || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableTarget(e.target)) return;

    const key = (e.key || '').toLowerCase();
    if (!key || key === 'escape') return;

    // 1. Splash de estudio
    if (isVisible('screen-splash-studio')) {
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        if (typeof global.dismissSplashStudio === 'function') global.dismissSplashStudio();
      }
      return;
    }

    // 2. Prólogo de cómic
    if (isVisible('screen-comic-prologue')) {
      if (key === ' ' || key === 'enter' || key === 'arrowright') {
        e.preventDefault();
        if (typeof global.advanceComicPanel === 'function') global.advanceComicPanel();
      }
      return;
    }

    // 3. Menú principal: navegación de héroes con flechas
    if (isVisible('screen-title')) {
      if (global.UIRouter && global.UIRouter.isAnyModalOpen()) return;
      if (isVisible('title-pane-play')) {
        if (key === 'arrowleft' && typeof global.prevHeroBook === 'function') {
          e.preventDefault();
          global.prevHeroBook();
        } else if (key === 'arrowright' && typeof global.nextHeroBook === 'function') {
          e.preventDefault();
          global.nextHeroBook();
        }
      }
      return;
    }

    // 4. Combate activo (sin modales abiertos ni pausa)
    if (global.gamePaused) return;
    if (global.UIRouter && global.UIRouter.isAnyModalOpen()) return;

    if ((key === ' ' || key === 'enter') && isVisible('next-round-container')) {
      if (clickIfEnabled('btn-next-round')) {
        e.preventDefault();
      }
      return;
    }

    for (let i = 0; i < COMBAT_BINDINGS.length; i++) {
      const b = COMBAT_BINDINGS[i];
      if (b.keys.indexOf(key) !== -1) {
        if (clickIfEnabled(b.btnId)) {
          e.preventDefault();
        }
        return;
      }
    }
  }

  function init() {
    if (global.addEventListener) {
      global.addEventListener('keydown', handleKeydown, false);
    }
  }

  global.InputManager = {
    getBindings: function () { return COMBAT_BINDINGS.slice(); },
    setEnabled: function (val) { enabled = Boolean(val); },
    isEnabled: function () { return enabled; },
    handleKeydown: handleKeydown
  };

  init();
})(typeof window !== 'undefined' ? window : globalThis);
