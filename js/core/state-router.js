/* ============================================================
   js/core/state-router.js
   Máquina de estados de pantallas/modales, temas por Acto,
   preferencias de accesibilidad y StatusBar nativo Android.
   ============================================================ */
(function (global) {
  'use strict';

  const PREF_REDUCED_MOTION = 'torre21_reduced_motion';
  const PREF_HIGH_CONTRAST = 'torre21_high_contrast';
  const PREF_SPEED = 'torre21_game_speed';
  const PREF_VFX = 'torre21_vfx_enabled';

  const ACT_STATUS_COLORS = {
    '1': '#0b131a',
    '2': '#1a1209',
    '3': '#091814',
    '4': '#130b1f',
    '5': '#1c090e',
    '6': '#1c1206',
    'endless': '#0c1021'
  };

  const modalStack = [];

  function safeGet(key, fallback) {
    try {
      const v = global.localStorage && global.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function isElementVisible(el) {
    if (!el) return false;
    return !el.classList.contains('hidden') && el.style.display !== 'none';
  }

  function animateEnter(el) {
    if (!el || !global.document || global.document.body.classList.contains('reduced-motion')) return;
    el.classList.remove('ui-entering');
    try { void el.offsetWidth; } catch (_) {}
    el.classList.add('ui-entering');
  }

  function open(id) {
    const el = global.document && global.document.getElementById(id);
    if (!el) return false;
    el.classList.remove('hidden');
    animateEnter(el);
    const idx = modalStack.indexOf(id);
    if (idx !== -1) modalStack.splice(idx, 1);
    modalStack.push(id);
    return true;
  }

  function close(id) {
    const el = global.document && global.document.getElementById(id);
    if (!el) return false;
    el.classList.add('hidden');
    el.classList.remove('ui-entering');
    const idx = modalStack.indexOf(id);
    if (idx !== -1) modalStack.splice(idx, 1);
    return true;
  }

  function getStack() {
    return modalStack.filter(id => isElementVisible(global.document && global.document.getElementById(id)));
  }

  function isAnyModalOpen() {
    if (getStack().length > 0) return true;
    if (!global.document) return false;
    const overlays = global.document.querySelectorAll('.overlay:not(.hidden), .combat-modal-overlay:not(.hidden), .abyss-modal-overlay:not(.hidden)');
    for (let i = 0; i < overlays.length; i++) {
      const el = overlays[i];
      if (el.id !== 'screen-title' && isElementVisible(el)) return true;
    }
    return false;
  }

  function syncAndroidStatusBar(actKey) {
    try {
      const cap = global.Capacitor;
      const sb = cap && cap.Plugins && cap.Plugins.StatusBar;
      if (!sb) return;
      const color = ACT_STATUS_COLORS[String(actKey)] || '#07090e';
      if (typeof sb.setBackgroundColor === 'function') {
        sb.setBackgroundColor({ color }).catch(function () {});
      }
      if (typeof sb.setStyle === 'function') {
        sb.setStyle({ style: 'DARK' }).catch(function () {});
      }
      if (typeof sb.setOverlaysWebView === 'function') {
        sb.setOverlaysWebView({ overlay: false }).catch(function () {});
      }
    } catch (_) {}
  }

  function setActTheme(actNumber, isEndless) {
    const key = isEndless ? 'endless' : String(Math.max(1, Math.min(6, Number(actNumber) || 1)));
    if (global.document && global.document.documentElement) {
      global.document.documentElement.setAttribute('data-act', key);
    }
    const metaTheme = global.document && global.document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', ACT_STATUS_COLORS[key] || '#07090e');
    }
    syncAndroidStatusBar(key);
    return key;
  }

  function applyReducedMotion(enabled) {
    const on = Boolean(enabled);
    safeSet(PREF_REDUCED_MOTION, on ? '1' : '0');
    if (global.document && global.document.body) {
      global.document.body.classList.toggle('reduced-motion', on);
    }
    return on;
  }

  function isReducedMotion() {
    const saved = safeGet(PREF_REDUCED_MOTION, null);
    if (saved !== null) return saved === '1';
    try {
      return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function applyHighContrast(enabled) {
    const on = Boolean(enabled);
    safeSet(PREF_HIGH_CONTRAST, on ? '1' : '0');
    if (global.document && global.document.body) {
      global.document.body.classList.toggle('high-contrast', on);
    }
    return on;
  }

  function isHighContrast() {
    return safeGet(PREF_HIGH_CONTRAST, '0') === '1';
  }

  function setVfxEnabled(enabled) {
    const on = Boolean(enabled);
    safeSet(PREF_VFX, on ? '1' : '0');
    return on;
  }

  function isVfxEnabled() {
    return safeGet(PREF_VFX, '1') !== '0';
  }

  function getSavedSpeed() {
    const raw = parseFloat(safeGet(PREF_SPEED, '1'));
    return (raw === 1 || raw === 1.5 || raw === 2) ? raw : 1;
  }

  function saveSpeed(speed) {
    const valid = (speed === 1 || speed === 1.5 || speed === 2) ? speed : 1;
    safeSet(PREF_SPEED, String(valid));
    return valid;
  }

  function init() {
    setActTheme(1, false);
    if (safeGet(PREF_REDUCED_MOTION, null) === '1') {
      applyReducedMotion(true);
    }
    if (isHighContrast()) {
      applyHighContrast(true);
    }
    const savedSpeed = getSavedSpeed();
    if (typeof global.setGameSpeed === 'function') {
      try { global.setGameSpeed(savedSpeed); } catch (_) {}
    }
  }

  global.UIRouter = {
    open,
    close,
    getStack,
    isAnyModalOpen,
    setActTheme,
    syncAndroidStatusBar,
    applyReducedMotion,
    isReducedMotion,
    applyHighContrast,
    isHighContrast,
    setVfxEnabled,
    isVfxEnabled,
    getSavedSpeed,
    saveSpeed,
    init
  };

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
