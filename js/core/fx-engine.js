/* ============================================================
   js/core/fx-engine.js
   Motor ligero de Game Juice sobre <canvas> (partículas por palo,
   impactos críticos, 21, bust, reliquias demoníacas y screen shake).
   0% uso de CPU en reposo; respeta prefers-reduced-motion.
   ============================================================ */
(function (global) {
  'use strict';

  const PRESETS = {
    spades:    { colors: ['#66fcf1', '#94a3b8', '#e2e8f0'], count: 20, speed: 4.6, gravity: 0.14, size: 4.5, shape: 'shard' },
    diamonds:  { colors: ['#38bdf8', '#ffd166', '#bae6fd'], count: 22, speed: 4.0, gravity: 0.08, size: 5.0, shape: 'diamond' },
    hearts:    { colors: ['#ff4d6d', '#2a9d8f', '#fda4af'], count: 18, speed: 2.8, gravity: -0.07, size: 4.5, shape: 'circle' },
    clubs:     { colors: ['#4ade80', '#ffd166', '#a7f3d0'], count: 20, speed: 4.2, gravity: 0.10, size: 4.5, shape: 'circle' },
    crit:      { colors: ['#ffd166', '#ff9f1c', '#ffffff'], count: 32, speed: 6.2, gravity: 0.16, size: 5.5, shape: 'shard' },
    blackjack: { colors: ['#ffd166', '#66fcf1', '#ffffff', '#ff9f1c'], count: 44, speed: 7.0, gravity: 0.12, size: 6.0, shape: 'diamond' },
    bust:      { colors: ['#e63946', '#ff4d6d', '#7f1d1d'], count: 28, speed: 5.0, gravity: 0.22, size: 5.0, shape: 'shard' },
    demonic:   { colors: ['#ff4d6d', '#c084fc', '#ffd166', '#7f1d1d'], count: 36, speed: 5.4, gravity: 0.04, size: 5.5, shape: 'diamond' },
    levelup:   { colors: ['#ffd166', '#66fcf1', '#ffffff'], count: 38, speed: 4.8, gravity: -0.09, size: 5.0, shape: 'diamond' }
  };

  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  function canAnimate() {
    if (global.UIRouter) {
      if (global.UIRouter.isReducedMotion()) return false;
      if (!global.UIRouter.isVfxEnabled()) return false;
    }
    return true;
  }

  function ensureCanvas() {
    if (!global.document) return null;
    if (!canvas) {
      canvas = global.document.getElementById('fx-canvas');
    }
    if (!canvas) return null;
    const parent = canvas.parentElement;
    if (parent) {
      const w = parent.clientWidth || 440;
      const h = parent.clientHeight || 800;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    if (!ctx && typeof canvas.getContext === 'function') {
      ctx = canvas.getContext('2d');
    }
    return ctx;
  }

  function loop() {
    if (!ctx || !canvas || particles.length === 0) {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const next = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.life -= p.decay;
      p.rot += p.vrot;
      if (p.life <= 0) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      const s = p.size * (0.45 + 0.55 * p.life);
      if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.fillRect(-s, -s * 0.35, s * 2, s * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      next.push(p);
    }
    particles = next;
    rafId = global.requestAnimationFrame ? global.requestAnimationFrame(loop) : null;
  }

  function resolveOrigin(targetId, xRatio, yRatio) {
    const w = canvas ? canvas.width : 440;
    const h = canvas ? canvas.height : 800;
    if (targetId && global.document && canvas) {
      const el = global.document.getElementById(targetId);
      if (el && el.getBoundingClientRect && canvas.getBoundingClientRect) {
        const er = el.getBoundingClientRect();
        const cr = canvas.getBoundingClientRect();
        if (er.width > 0 && er.height > 0) {
          return {
            x: (er.left - cr.left) + er.width * 0.5,
            y: (er.top - cr.top) + er.height * 0.5
          };
        }
      }
    }
    return {
      x: w * (typeof xRatio === 'number' ? xRatio : 0.5),
      y: h * (typeof yRatio === 'number' ? yRatio : 0.42)
    };
  }

  function shake(intensity) {
    if (!canAnimate() || !global.document) return;
    const container = global.document.getElementById('game-container');
    if (!container) return;
    const cls = intensity === 'heavy' ? 'fx-shake-heavy' : 'fx-shake-light';
    container.classList.remove('fx-shake-light', 'fx-shake-heavy');
    try { void container.offsetWidth; } catch (_) {}
    container.classList.add(cls);
    setTimeout(function () {
      container.classList.remove(cls);
    }, intensity === 'heavy' ? 340 : 220);
  }

  function flash(color, peakOpacity) {
    if (!canAnimate() || !global.document) return;
    const el = global.document.getElementById('fx-flash-overlay');
    if (!el) return;
    el.style.background = color || 'radial-gradient(circle, rgba(255,209,102,0.45), transparent 72%)';
    el.style.opacity = String(typeof peakOpacity === 'number' ? peakOpacity : 0.55);
    setTimeout(function () {
      el.style.opacity = '0';
    }, 90);
  }

  function burst(type, opts) {
    if (!canAnimate()) return 0;
    const context = ensureCanvas();
    if (!context) return 0;
    const preset = PRESETS[type] || PRESETS.crit;
    const options = opts || {};
    const origin = resolveOrigin(options.targetId, options.xRatio, options.yRatio);
    const count = options.count || preset.count;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = preset.speed * (0.45 + Math.random() * 0.85);
      particles.push({
        x: origin.x + (Math.random() - 0.5) * 14,
        y: origin.y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (preset.gravity < 0 ? 1.2 : 0.8),
        gravity: preset.gravity,
        size: preset.size * (0.75 + Math.random() * 0.55),
        color: preset.colors[i % preset.colors.length],
        shape: preset.shape,
        life: 0.85 + Math.random() * 0.25,
        decay: 0.022 + Math.random() * 0.016,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25
      });
    }

    if (particles.length > 160) {
      particles = particles.slice(particles.length - 160);
    }

    if (type === 'blackjack') {
      shake('heavy');
      flash('radial-gradient(circle, rgba(255,209,102,0.5), rgba(102,252,241,0.18) 55%, transparent 75%)', 0.65);
    } else if (type === 'bust') {
      shake('heavy');
      flash('radial-gradient(circle, rgba(230,57,70,0.45), transparent 72%)', 0.55);
    } else if (type === 'crit' || type === 'demonic') {
      shake('light');
      flash(type === 'demonic'
        ? 'radial-gradient(circle, rgba(255,77,109,0.42), rgba(192,132,252,0.18) 55%, transparent 75%)'
        : 'radial-gradient(circle, rgba(255,209,102,0.35), transparent 70%)', 0.42);
    }

    if (!rafId && global.requestAnimationFrame) {
      rafId = global.requestAnimationFrame(loop);
    }
    return count;
  }

  function emitSuitBurst(hand, targetId) {
    if (!Array.isArray(hand) || hand.length === 0) return burst('spades', { targetId });
    const tally = { spades: 0, diamonds: 0, hearts: 0, clubs: 0 };
    for (let i = 0; i < hand.length; i++) {
      const s = hand[i] && hand[i].suit;
      if (s === '♠') tally.spades++;
      else if (s === '♦') tally.diamonds++;
      else if (s === '♥') tally.hearts++;
      else if (s === '♣') tally.clubs++;
    }
    let best = 'spades';
    let max = -1;
    Object.keys(tally).forEach(function (k) {
      if (tally[k] > max) { max = tally[k]; best = k; }
    });
    return burst(best, { targetId });
  }

  global.FXEngine = {
    PRESETS,
    burst,
    emitSuitBurst,
    shake,
    flash,
    getActiveCount: function () { return particles.length; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
