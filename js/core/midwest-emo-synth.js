/* ============================================================
   js/core/midwest-emo-synth.js
   Motor musical procedural inspirado en Midwest Emo / Math-Rock
   (afinación abierta FACGCE: acordes Fmaj9, G6, Am9, Cmaj7,
   guitarra limpia tipo Telecaster con eco/delay y bajo cálido).
   ============================================================ */
(function (global) {
  'use strict';

  const PREF_MUSIC_STYLE = 'torre21_music_style';

  // Notas clave en afinación abierta FACGCE (Hz)
  const N = {
    F2: 87.31, G2: 98.00, A2: 110.00, C3: 130.81, D3: 146.83, E3: 164.81,
    F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99
  };

  // 1. MENÚ PRINCIPAL — "Twinkly FACGCE" (114 BPM, nostálgico estilo American Football)
  // Progresión IV (Fmaj9) -> V (Gadd11) -> vi (Am9) -> I (Cmaj7)
  const TITLE_PATTERN = [
    // Fmaj9
    { g: [N.F3, N.C4], b: N.F2, k: 1 }, { g: [N.G4] }, { g: [N.C5] }, { g: [N.E5] },
    { g: [N.C5], s: 1 }, { g: [N.G4] }, { g: [N.A4] }, { g: [N.C5] },
    // Gadd11
    { g: [N.G3, N.D4], b: N.G2, k: 1 }, { g: [N.G4] }, { g: [N.B4] }, { g: [N.E5] },
    { g: [N.D5], s: 1 }, { g: [N.C5] }, { g: [N.G4] }, { g: [N.B4] },
    // Am9
    { g: [N.A3, N.E4], b: N.A2, k: 1 }, { g: [N.G4] }, { g: [N.C5] }, { g: [N.D5] },
    { g: [N.E5], s: 1 }, { g: [N.C5] }, { g: [N.G4] }, { g: [N.E4] },
    // Cmaj7
    { g: [N.C4, N.G4], b: N.C3, k: 1 }, { g: [N.B4] }, { g: [N.E5] }, { g: [N.G5] },
    { g: [N.E5], s: 1 }, { g: [N.C5] }, { g: [N.B4] }, { g: [N.G4] }
  ];

  // 2. COMBATE — "Math-Rock Tapping" (128 BPM, emotivo y propulsivo)
  const COMBAT_PATTERN = [
    // Fmaj7 driving
    { g: [N.F3, N.A4], b: N.F2, k: 1 }, { g: [N.C5] }, { g: [N.E5], k: 1 }, { g: [N.G4] },
    { g: [N.C5, N.E5], s: 1 }, { g: [N.A4] }, { g: [N.D5] }, { g: [N.C5] },
    // Am7 syncopated
    { g: [N.A3, N.C5], b: N.A2, k: 1 }, { g: [N.E5] }, { g: [N.G5] }, { g: [N.E5], k: 1 },
    { g: [N.C5], s: 1 }, { g: [N.B4] }, { g: [N.G4] }, { g: [N.E4] },
    // G6 tension
    { g: [N.G3, N.B4], b: N.G2, k: 1 }, { g: [N.D5] }, { g: [N.E5], k: 1 }, { g: [N.C5] },
    { g: [N.D5], s: 1 }, { g: [N.B4] }, { g: [N.G4] }, { g: [N.A4] },
    // Cmaj9 release
    { g: [N.C4, N.E5], b: N.C3, k: 1 }, { g: [N.D5] }, { g: [N.C5], k: 1 }, { g: [N.G4] },
    { g: [N.E5, N.B4], s: 1 }, { g: [N.C5] }, { g: [N.G4] }, { g: [N.D5] }
  ];

  // 3. FOGATA / BAZAR — "Rainy Night Ballad" (84 BPM, dulce y sereno)
  const CAMPFIRE_PATTERN = [
    { g: [N.F3, N.A3, N.E4], b: N.F2 }, { g: [N.G4] }, { g: [N.C5] }, { g: [] },
    { g: [N.E5] }, { g: [N.C5] }, { g: [N.G4] }, { g: [] },
    { g: [N.C3, N.G3, N.B4], b: N.C3 }, { g: [N.E5] }, { g: [N.D5] }, { g: [] },
    { g: [N.C5] }, { g: [N.G4] }, { g: [N.E4] }, { g: [] }
  ];

  const SCENES = {
    title:    { pattern: TITLE_PATTERN,    stepMs: 263 }, // ~114 BPM corcheas
    combat:   { pattern: COMBAT_PATTERN,   stepMs: 234 }, // ~128 BPM corcheas
    boss:     { pattern: COMBAT_PATTERN,   stepMs: 215 }, // ~139 BPM intenso
    campfire: { pattern: CAMPFIRE_PATTERN, stepMs: 357 }, // ~84 BPM balada
    bazaar:   { pattern: CAMPFIRE_PATTERN, stepMs: 320 }
  };

  let timer = null;
  let stepIdx = 0;
  let currentScene = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayCtxRef = null;

  function getStyle() {
    try {
      const v = global.localStorage && global.localStorage.getItem(PREF_MUSIC_STYLE);
      return (v === 'classic' || v === 'midwest_emo') ? v : 'midwest_emo';
    } catch (_) {
      return 'midwest_emo';
    }
  }

  function setStyle(style) {
    const valid = style === 'classic' ? 'classic' : 'midwest_emo';
    try {
      if (global.localStorage) global.localStorage.setItem(PREF_MUSIC_STYLE, valid);
    } catch (_) {}
    return valid;
  }

  function ensureDelay(ctx, dest) {
    if (!ctx || !dest) return dest;
    if (delayNode && delayCtxRef === ctx) return delayNode;
    try {
      const input = ctx.createGain();
      const delay = ctx.createDelay(0.6);
      const fb = ctx.createGain();
      const wet = ctx.createGain();
      const damp = ctx.createBiquadFilter();

      delay.delayTime.value = 0.28;
      fb.gain.value = 0.30;
      wet.gain.value = 0.28;
      damp.type = 'lowpass';
      damp.frequency.value = 2600;

      input.connect(dest);
      input.connect(delay);
      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(wet);
      wet.connect(dest);

      delayNode = input;
      delayFeedback = fb;
      delayCtxRef = ctx;
      return input;
    } catch (_) {
      return dest;
    }
  }

  // Guitarra eléctrica limpia tipo Telecaster (twinkly pluck con armónico brillante)
  function playCleanGuitar(ctx, dest, freq, now, dur, vol) {
    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(5200, freq * 7.5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(900, freq * 2.2), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(vol * 0.35, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.03);
      osc2.stop(now + dur + 0.03);
    } catch (_) {}
  }

  // Bajo cálido indie
  function playWarmBass(ctx, dest, freq, now, dur, vol) {
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch (_) {}
  }

  // Bombo / Rimshot indie sutil
  function playIndieDrum(ctx, dest, kind, now, vol) {
    try {
      if (kind === 'kick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.16);
      } else {
        const len = Math.floor(ctx.sampleRate * 0.045);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol * 0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(dest);
        src.start(now);
        src.stop(now + 0.055);
      }
    } catch (_) {}
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    currentScene = null;
  }

  function start(sceneKey, ctx, destNode) {
    if (!ctx || !destNode) return false;
    const cfg = SCENES[sceneKey] || SCENES.title;
    if (currentScene === sceneKey && timer) return true;
    stop();
    currentScene = sceneKey;
    stepIdx = 0;

    const guitarBus = ensureDelay(ctx, destNode);
    const tick = () => {
      if (!ctx || ctx.state === 'suspended') return;
      const step = cfg.pattern[stepIdx % cfg.pattern.length];
      stepIdx++;
      const now = ctx.currentTime;

      if (step.g && step.g.length) {
        const noteDur = sceneKey === 'campfire' ? 1.15 : 0.72;
        step.g.forEach((f, idx) => {
          playCleanGuitar(ctx, guitarBus, f, now + idx * 0.014, noteDur, idx === 0 ? 0.13 : 0.095);
        });
      }
      if (step.b) {
        playWarmBass(ctx, destNode, step.b, now, 0.95, 0.16);
      }
      if (step.k) {
        playIndieDrum(ctx, destNode, 'kick', now, 0.14);
      }
      if (step.s) {
        playIndieDrum(ctx, destNode, 'snare', now, 0.10);
      }
    };

    tick();
    timer = setInterval(tick, cfg.stepMs);
    return true;
  }

  global.MidwestEmoSynth = {
    SCENES,
    getStyle,
    setStyle,
    start,
    stop,
    getCurrentScene: function () { return currentScene; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
