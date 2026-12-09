/* ============================================================
   js/core/midwest-emo-synth.js
   Álbum procedural Midwest Emo × Gótico (8 pistas largas, 70-95s c/u).
   Combina afinación abierta FACGCE / math-rock twinkly (pistas alegres
   y nostálgicas) con progresiones menores, órgano de catedral y
   campanas góticas (pistas oscuras y de jefes).
   ============================================================ */
(function (global) {
  'use strict';

  const PREF_MUSIC_STYLE = 'torre21_music_style';
  const PREF_MANUAL_TRACK = 'torre21_midwest_track';

  // Tabla cromática extendida (octavas 2 a 5, Hz)
  const N = {
    C2: 65.41, Cs2: 69.30, D2: 73.42, Ds2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50,
    G2: 98.00, Gs2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Ds3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00,
    G3: 196.00, Gs3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Ds4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99,
    G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Ds5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99,
    G5: 783.99, Gs5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77
  };

  /* ------------------------------------------------------------
     CONSTRUCTOR DE ARPEGIOS Y SECCIONES MULTI-COMPÁS
     Cada compás = 8 corcheas. Una canción completa tiene 36 a 40
     compases (288 a 320 corcheas), es decir ~70 a 95 segundos de
     evolución continua (Intro -> Verso A -> Coro B -> Puente ->
     Clímax C -> Outro) antes de volver a empezar.
     ------------------------------------------------------------ */
  const ARP_PATTERNS = {
    twinkle:  [0, 2, 3, 4, 3, 2, 1, 3],
    cascade:  [0, 3, 2, 4, 2, 3, 1, 2],
    math:     [0, 2, 4, 1, 3, 4, 2, 3],
    gothic:   [0, 1, 2, 3, 4, 3, 2, 1],
    waltz:    [0, 2, 3, -1, 4, 2, 1, -1],
    driving:  [0, 2, 3, 2, 4, 3, 2, 4],
    ballad:   [0, 2, -1, 3, 4, -1, 2, 1],
    anthem:   [0, 3, 4, 2, 4, 3, 1, 4]
  };

  const DRUM_GROOVES = {
    none:     { k: [],           s: [],     h: [] },
    soft:     { k: [0],          s: [4],    h: [2, 6] },
    emo:      { k: [0, 3],       s: [4],    h: [0, 2, 4, 6] },
    math:     { k: [0, 2, 5],    s: [4],    h: [0, 1, 2, 4, 6, 7] },
    march:    { k: [0, 4],       s: [2, 6], h: [1, 3, 5, 7] },
    boss:     { k: [0, 2, 3, 6], s: [4, 7], h: [0, 1, 2, 3, 4, 5, 6, 7] },
    half:     { k: [0],          s: [4],    h: [0, 4] }
  };

  function buildBar(chordSpec, opts) {
    const arp = ARP_PATTERNS[opts.arp || 'twinkle'] || ARP_PATTERNS.twinkle;
    const groove = DRUM_GROOVES[opts.drums || 'emo'] || DRUM_GROOVES.emo;
    const notes = chordSpec.n;
    const steps = [];
    for (let i = 0; i < 8; i++) {
      const idx = arp[i];
      const step = {};
      if (i === 0) {
        step.g = [notes[0], notes[1]];
        if (chordSpec.b) step.b = chordSpec.b;
        if (opts.organ && chordSpec.org) step.o = chordSpec.org;
        if (opts.bell && chordSpec.bell) step.bell = chordSpec.bell;
      } else if (idx >= 0) {
        const pick = notes[idx % notes.length];
        step.g = [pick];
        if (opts.lead && (i === 3 || i === 6) && notes[4]) {
          step.l = notes[4];
        }
        if (i === 4 && opts.doubleBass && chordSpec.b2) {
          step.b = chordSpec.b2;
        }
      }
      if (groove.k.includes(i)) step.k = 1;
      if (groove.s.includes(i)) step.s = 1;
      if (groove.h.includes(i)) step.h = 1;
      steps.push(step);
    }
    return steps;
  }

  function composeSong(sections) {
    const out = [];
    for (let s = 0; s < sections.length; s++) {
      const sec = sections[s];
      const repeats = sec.repeat || 1;
      for (let r = 0; r < repeats; r++) {
        for (let c = 0; c < sec.chords.length; c++) {
          const bar = buildBar(sec.chords[c], {
            arp: sec.arp,
            drums: sec.drums,
            organ: sec.organ,
            bell: sec.bell && (c === 0 || (sec.bellAll && c % 2 === 0)),
            lead: sec.lead && (r > 0 || sec.leadAlways),
            doubleBass: sec.doubleBass
          });
          for (let k = 0; k < bar.length; k++) out.push(bar[k]);
        }
      }
    }
    return out;
  }

  // Paletas de acordes FACGCE (alegres/nostálgicos) y Menores Góticos (oscuros)
  const C_FACGCE = {
    Fmaj9:  { n: [N.F3, N.C4, N.G4, N.A4, N.E5], b: N.F2, b2: N.C3, org: [N.F3, N.A3, N.C4], bell: N.C5 },
    G6:     { n: [N.G3, N.D4, N.G4, N.B4, N.E5], b: N.G2, b2: N.D3, org: [N.G3, N.B3, N.D4], bell: N.D5 },
    Am9:    { n: [N.A3, N.E4, N.G4, N.B4, N.C5], b: N.A2, b2: N.E3, org: [N.A3, N.C4, N.E4], bell: N.E5 },
    Cmaj9:  { n: [N.C4, N.G4, N.B4, N.D5, N.E5], b: N.C3, b2: N.G2, org: [N.C4, N.E4, N.G4], bell: N.G5 },
    Dm9:    { n: [N.D3, N.A3, N.F4, N.C5, N.E5], b: N.D2, b2: N.A2, org: [N.D3, N.F3, N.A3], bell: N.A4 },
    Em7:    { n: [N.E3, N.B3, N.G4, N.D5, N.E5], b: N.E2, b2: N.B2, org: [N.E3, N.G3, N.B3], bell: N.B4 }
  };

  const C_DAEACE = {
    Dmaj9:  { n: [N.D3, N.A3, N.E4, N.Fs4, N.Cs5], b: N.D2, b2: N.A2, org: [N.D3, N.Fs3, N.A3], bell: N.A5 },
    Aadd9:  { n: [N.A3, N.E4, N.B4, N.Cs5, N.E5],  b: N.A2, b2: N.E3, org: [N.A3, N.Cs4, N.E4], bell: N.E5 },
    Bm11:   { n: [N.B3, N.Fs4, N.A4, N.D5, N.E5],  b: N.B2, b2: N.Fs2, org: [N.B3, N.D4, N.Fs4], bell: N.Fs5 },
    Gmaj7:  { n: [N.G3, N.D4, N.Fs4, N.B4, N.D5],  b: N.G2, b2: N.D3, org: [N.G3, N.B3, N.D4], bell: N.D5 },
    Fsm7:   { n: [N.Fs3, N.Cs4, N.A4, N.E5, N.Fs5], b: N.Fs2, b2: N.Cs3, org: [N.Fs3, N.A3, N.Cs4], bell: N.Cs5 },
    Em9:    { n: [N.E3, N.B3, N.Fs4, N.G4, N.D5],  b: N.E2, b2: N.B2, org: [N.E3, N.G3, N.B3], bell: N.B4 }
  };

  const C_GOTH_DM = {
    Dm:     { n: [N.D3, N.A3, N.F4, N.A4, N.D5],  b: N.D2, b2: N.A2, org: [N.D3, N.F3, N.A3], bell: N.D5 },
    Bbmaj7: { n: [N.Bb2, N.F3, N.D4, N.A4, N.D5], b: N.Bb2, b2: N.F2, org: [N.Bb3, N.D4, N.F4], bell: N.F5 },
    Gm9:    { n: [N.G3, N.D4, N.A4, N.Bb4, N.D5], b: N.G2, b2: N.D3, org: [N.G3, N.Bb3, N.D4], bell: N.G5 },
    A7b9:   { n: [N.A3, N.Cs4, N.G4, N.Bb4, N.E5], b: N.A2, b2: N.E3, org: [N.A3, N.Cs4, N.E4], bell: N.E5 },
    Cadd9:  { n: [N.C3, N.G3, N.D4, N.E4, N.C5],  b: N.C3, b2: N.G2, org: [N.C4, N.E4, N.G4], bell: N.C5 },
    Fmaj7:  { n: [N.F3, N.C4, N.A4, N.E5, N.F5],  b: N.F2, b2: N.C3, org: [N.F3, N.A3, N.C4], bell: N.A5 }
  };

  const C_GOTH_EM = {
    Em9:    { n: [N.E3, N.B3, N.G4, N.Fs4, N.B4], b: N.E2, b2: N.B2, org: [N.E3, N.G3, N.B3], bell: N.E5 },
    Cmaj7:  { n: [N.C3, N.G3, N.E4, N.B4, N.E5],  b: N.C3, b2: N.G2, org: [N.C4, N.E4, N.G4], bell: N.B4 },
    Am9:    { n: [N.A3, N.E4, N.B4, N.C5, N.E5],  b: N.A2, b2: N.E3, org: [N.A3, N.C4, N.E4], bell: N.C5 },
    B7:     { n: [N.B2, N.Fs3, N.Ds4, N.A4, N.B4], b: N.B2, b2: N.Fs2, org: [N.B3, N.Ds4, N.Fs4], bell: N.Ds5 },
    Gmaj7:  { n: [N.G3, N.D4, N.Fs4, N.B4, N.D5], b: N.G2, b2: N.D3, org: [N.G3, N.B3, N.D4], bell: N.G5 },
    Dadd9:  { n: [N.D3, N.A3, N.E4, N.Fs4, N.D5], b: N.D2, b2: N.A2, org: [N.D3, N.Fs3, N.A3], bell: N.Fs5 }
  };

  /* ============================================================
     LAS 8 PISTAS DEL ÁLBUM MIDWEST EMO × GÓTICO
     Cada pista dura ~70 a 95 segundos antes de reiniciar.
     ============================================================ */
  const TRACK_DEFS = [
    {
      id: 'prologue_epic',
      title: '00 · Obertura de la Torre (Prólogo)',
      mood: 'Épica Cinematográfica / Gótica',
      bpm: 112,
      stepMs: 268,
      tone: 'gothic',
      noteDur: 1.05,
      pattern: composeSong([
        // 1. Prólogo solemne: campanas de catedral + órgano grave + arpegio solitario
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Cadd9, C_GOTH_DM.A7b9], arp: 'gothic', drums: 'none', organ: true, bell: true, bellAll: true, repeat: 1 },
        // 2. Despertar de los 4 Heraldos: marcha marcial suave
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Fmaj7, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Cadd9], arp: 'twinkle', drums: 'march', organ: true, doubleBass: true, repeat: 2 },
        // 3. El ascenso de los palos: himno creciente con lead octavado
        { chords: [C_GOTH_DM.Bbmaj7, C_GOTH_DM.Cadd9, C_GOTH_DM.Dm, C_GOTH_DM.Fmaj7], arp: 'anthem', drums: 'emo', organ: true, lead: true, doubleBass: true, bell: true, repeat: 2 },
        // 4. Clímax ante el Trono del Mandinga: batería épica + órgano + campanas + tapping
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Gm9, C_GOTH_DM.A7b9], arp: 'driving', drums: 'boss', organ: true, leadAlways: true, doubleBass: true, bell: true, bellAll: true, repeat: 2 },
        // 5. Resolución heroica
        { chords: [C_GOTH_DM.Bbmaj7, C_GOTH_DM.Cadd9, C_GOTH_DM.Dm, C_GOTH_DM.Dm], arp: 'anthem', drums: 'march', organ: true, leadAlways: true, bell: true, repeat: 2 },
        // 6. Eco final suspendido
        { chords: [C_GOTH_DM.Gm9, C_GOTH_DM.A7b9, C_GOTH_DM.Dm, C_GOTH_DM.Dm], arp: 'ballad', drums: 'none', organ: true, bell: true, repeat: 1 }
      ])
    },
    {
      id: 'title_dawn',
      title: '01 · Amanecer en la Torre',
      mood: 'Alegre / Nostálgica (FACGCE)',
      bpm: 116,
      stepMs: 258,
      tone: 'bright',
      noteDur: 0.85,
      pattern: composeSong([
        // Intro guitarra sola (4 compases)
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Am9, C_FACGCE.Cmaj9], arp: 'twinkle', drums: 'none', repeat: 1 },
        // Verso A suave (8 compases)
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Am9, C_FACGCE.Cmaj9], arp: 'twinkle', drums: 'soft', repeat: 2 },
        // Coro B luminoso (8 compases)
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.Cmaj9, C_FACGCE.G6, C_FACGCE.Am9], arp: 'anthem', drums: 'emo', lead: true, doubleBass: true, repeat: 2 },
        // Puente nostálgico con toque de órgano suave (8 compases)
        { chords: [C_FACGCE.Dm9, C_FACGCE.Am9, C_FACGCE.Fmaj9, C_FACGCE.G6], arp: 'cascade', drums: 'half', organ: true, bell: true, repeat: 2 },
        // Clímax C (8 compases)
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Em7, C_FACGCE.Am9], arp: 'math', drums: 'emo', leadAlways: true, doubleBass: true, repeat: 2 },
        // Outro (4 compases)
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.Dm9, C_FACGCE.Cmaj9, C_FACGCE.Cmaj9], arp: 'ballad', drums: 'none', bell: true, repeat: 1 }
      ])
    },
    {
      id: 'hero_hope',
      title: '02 · Cuatro Heraldos',
      mood: 'Alegre / Math-Rock (DAEAC#E)',
      bpm: 124,
      stepMs: 242,
      tone: 'bright',
      noteDur: 0.78,
      pattern: composeSong([
        { chords: [C_DAEACE.Dmaj9, C_DAEACE.Aadd9, C_DAEACE.Bm11, C_DAEACE.Gmaj7], arp: 'math', drums: 'soft', repeat: 1 },
        { chords: [C_DAEACE.Dmaj9, C_DAEACE.Aadd9, C_DAEACE.Bm11, C_DAEACE.Gmaj7], arp: 'twinkle', drums: 'emo', repeat: 2 },
        { chords: [C_DAEACE.Gmaj7, C_DAEACE.Aadd9, C_DAEACE.Fsm7, C_DAEACE.Bm11], arp: 'anthem', drums: 'math', lead: true, doubleBass: true, repeat: 2 },
        { chords: [C_DAEACE.Em9, C_DAEACE.Fsm7, C_DAEACE.Gmaj7, C_DAEACE.Aadd9], arp: 'cascade', drums: 'soft', organ: true, repeat: 2 },
        { chords: [C_DAEACE.Dmaj9, C_DAEACE.Gmaj7, C_DAEACE.Bm11, C_DAEACE.Aadd9], arp: 'driving', drums: 'math', leadAlways: true, doubleBass: true, repeat: 2 },
        { chords: [C_DAEACE.Gmaj7, C_DAEACE.Em9, C_DAEACE.Dmaj9, C_DAEACE.Dmaj9], arp: 'waltz', drums: 'none', bell: true, repeat: 1 }
      ])
    },
    {
      id: 'act1_crypt',
      title: '03 · Criptas de Picas',
      mood: 'Melancólica / Gótica Suave',
      bpm: 114,
      stepMs: 263,
      tone: 'gothic',
      noteDur: 0.88,
      pattern: composeSong([
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7, C_GOTH_EM.Am9, C_GOTH_EM.B7], arp: 'gothic', drums: 'none', bell: true, repeat: 1 },
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7, C_GOTH_EM.Am9, C_GOTH_EM.B7], arp: 'twinkle', drums: 'soft', organ: true, repeat: 2 },
        { chords: [C_GOTH_EM.Cmaj7, C_GOTH_EM.Gmaj7, C_GOTH_EM.Dadd9, C_GOTH_EM.Em9], arp: 'driving', drums: 'emo', lead: true, doubleBass: true, repeat: 2 },
        { chords: [C_GOTH_EM.Am9, C_GOTH_EM.B7, C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7], arp: 'gothic', drums: 'march', organ: true, bell: true, bellAll: true, repeat: 2 },
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Dadd9, C_GOTH_EM.Cmaj7, C_GOTH_EM.B7], arp: 'anthem', drums: 'emo', organ: true, leadAlways: true, repeat: 2 },
        { chords: [C_GOTH_EM.Am9, C_GOTH_EM.Cmaj7, C_GOTH_EM.Em9, C_GOTH_EM.Em9], arp: 'ballad', drums: 'none', organ: true, bell: true, repeat: 1 }
      ])
    },
    {
      id: 'act2_diamond',
      title: '04 · Arenas de Diamante',
      mood: 'Alegre / Tapping Veloz',
      bpm: 132,
      stepMs: 227,
      tone: 'bright',
      noteDur: 0.70,
      pattern: composeSong([
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Cmaj9, C_FACGCE.Am9], arp: 'math', drums: 'soft', repeat: 1 },
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.Am9, C_FACGCE.G6, C_FACGCE.Cmaj9], arp: 'driving', drums: 'math', doubleBass: true, repeat: 2 },
        { chords: [C_FACGCE.Dm9, C_FACGCE.Fmaj9, C_FACGCE.Cmaj9, C_FACGCE.G6], arp: 'anthem', drums: 'math', lead: true, doubleBass: true, repeat: 2 },
        { chords: [C_FACGCE.Em7, C_FACGCE.Am9, C_FACGCE.Fmaj9, C_FACGCE.G6], arp: 'twinkle', drums: 'emo', leadAlways: true, repeat: 2 },
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Am9, C_FACGCE.Cmaj9], arp: 'math', drums: 'boss', leadAlways: true, doubleBass: true, repeat: 2 },
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Cmaj9, C_FACGCE.Cmaj9], arp: 'cascade', drums: 'soft', repeat: 1 }
      ])
    },
    {
      id: 'act3_swamp',
      title: '05 · Pantano Esmeralda',
      mood: 'Oscura / Hipnótica (Dm9)',
      bpm: 108,
      stepMs: 278,
      tone: 'dark',
      noteDur: 0.94,
      pattern: composeSong([
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Gm9, C_GOTH_DM.A7b9], arp: 'gothic', drums: 'none', organ: true, repeat: 1 },
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Gm9, C_GOTH_DM.A7b9], arp: 'cascade', drums: 'half', organ: true, repeat: 2 },
        { chords: [C_GOTH_DM.Bbmaj7, C_GOTH_DM.Cadd9, C_GOTH_DM.Dm, C_GOTH_DM.Fmaj7], arp: 'twinkle', drums: 'emo', lead: true, doubleBass: true, repeat: 2 },
        { chords: [C_GOTH_DM.Gm9, C_GOTH_DM.A7b9, C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7], arp: 'gothic', drums: 'march', organ: true, bell: true, repeat: 2 },
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Cadd9, C_GOTH_DM.Bbmaj7, C_GOTH_DM.A7b9], arp: 'driving', drums: 'emo', organ: true, leadAlways: true, repeat: 2 },
        { chords: [C_GOTH_DM.Gm9, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Dm, C_GOTH_DM.Dm], arp: 'waltz', drums: 'none', organ: true, bell: true, repeat: 1 }
      ])
    },
    {
      id: 'act4_void',
      title: '06 · Catedral del Vacío',
      mood: 'Oscura / Gótica + Campanas',
      bpm: 102,
      stepMs: 294,
      tone: 'gothic',
      noteDur: 1.05,
      pattern: composeSong([
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Gm9, C_GOTH_DM.Bbmaj7, C_GOTH_DM.A7b9], arp: 'gothic', drums: 'none', organ: true, bell: true, bellAll: true, repeat: 1 },
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Fmaj7, C_GOTH_DM.Bbmaj7, C_GOTH_DM.A7b9], arp: 'gothic', drums: 'march', organ: true, bell: true, repeat: 2 },
        { chords: [C_GOTH_DM.Gm9, C_GOTH_DM.Dm, C_GOTH_DM.Cadd9, C_GOTH_DM.A7b9], arp: 'driving', drums: 'emo', organ: true, lead: true, doubleBass: true, repeat: 2 },
        { chords: [C_GOTH_DM.Bbmaj7, C_GOTH_DM.Gm9, C_GOTH_DM.Dm, C_GOTH_DM.A7b9], arp: 'waltz', drums: 'half', organ: true, bell: true, bellAll: true, repeat: 2 },
        { chords: [C_GOTH_DM.Dm, C_GOTH_DM.Bbmaj7, C_GOTH_DM.Gm9, C_GOTH_DM.A7b9], arp: 'anthem', drums: 'march', organ: true, leadAlways: true, bell: true, repeat: 2 },
        { chords: [C_GOTH_DM.Bbmaj7, C_GOTH_DM.A7b9, C_GOTH_DM.Dm, C_GOTH_DM.Dm], arp: 'ballad', drums: 'none', organ: true, bell: true, repeat: 1 }
      ])
    },
    {
      id: 'boss_mandinga',
      title: '07 · El Filo del 21 (Jefes)',
      mood: 'Épica Gótico-Emo + Órgano',
      bpm: 138,
      stepMs: 217,
      tone: 'gothic',
      noteDur: 0.68,
      pattern: composeSong([
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7, C_GOTH_EM.Am9, C_GOTH_EM.B7], arp: 'gothic', drums: 'march', organ: true, bell: true, repeat: 1 },
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7, C_GOTH_EM.Dadd9, C_GOTH_EM.B7], arp: 'driving', drums: 'boss', organ: true, doubleBass: true, repeat: 2 },
        { chords: [C_GOTH_EM.Cmaj7, C_GOTH_EM.Dadd9, C_GOTH_EM.Em9, C_GOTH_EM.Gmaj7], arp: 'anthem', drums: 'boss', lead: true, organ: true, doubleBass: true, repeat: 2 },
        { chords: [C_GOTH_EM.Am9, C_GOTH_EM.B7, C_GOTH_EM.Em9, C_GOTH_EM.Cmaj7], arp: 'math', drums: 'march', organ: true, bell: true, bellAll: true, repeat: 2 },
        { chords: [C_GOTH_EM.Em9, C_GOTH_EM.Am9, C_GOTH_EM.Cmaj7, C_GOTH_EM.B7], arp: 'driving', drums: 'boss', organ: true, leadAlways: true, doubleBass: true, bell: true, repeat: 2 },
        { chords: [C_GOTH_EM.Cmaj7, C_GOTH_EM.B7, C_GOTH_EM.Em9, C_GOTH_EM.B7], arp: 'gothic', drums: 'march', organ: true, bell: true, repeat: 1 }
      ])
    },
    {
      id: 'campfire_rain',
      title: '08 · Brasas y Cuerdas al Aire',
      mood: 'Serena / Emotiva (Balada)',
      bpm: 82,
      stepMs: 365,
      tone: 'warm',
      noteDur: 1.25,
      pattern: composeSong([
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.Cmaj9, C_FACGCE.Am9, C_FACGCE.G6], arp: 'ballad', drums: 'none', repeat: 2 },
        { chords: [C_FACGCE.Dm9, C_FACGCE.Am9, C_FACGCE.Fmaj9, C_FACGCE.Cmaj9], arp: 'waltz', drums: 'none', bell: true, repeat: 2 },
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.G6, C_FACGCE.Em7, C_FACGCE.Am9], arp: 'twinkle', drums: 'half', lead: true, repeat: 2 },
        { chords: [C_FACGCE.Dm9, C_FACGCE.Fmaj9, C_FACGCE.Cmaj9, C_FACGCE.G6], arp: 'ballad', drums: 'none', organ: true, repeat: 2 },
        { chords: [C_FACGCE.Fmaj9, C_FACGCE.Cmaj9, C_FACGCE.Fmaj9, C_FACGCE.Cmaj9], arp: 'ballad', drums: 'none', bell: true, repeat: 1 }
      ])
    }
  ];

  // Mapa rápido por ID y metadatos con duración exacta calculada
  const TRACKS_BY_ID = {};
  const TRACKS = TRACK_DEFS.map(t => {
    const durationSec = Math.round((t.pattern.length * t.stepMs) / 1000);
    const enriched = Object.assign({}, t, {
      stepsCount: t.pattern.length,
      durationSec
    });
    TRACKS_BY_ID[t.id] = enriched;
    return enriched;
  });

  // Retrocompatibilidad con SCENES clásico (para callers y tests existentes)
  const SCENES = {
    prologue: TRACKS_BY_ID.prologue_epic,
    title:    TRACKS_BY_ID.title_dawn,
    hero:     TRACKS_BY_ID.hero_hope,
    combat:   TRACKS_BY_ID.act1_crypt,
    arena:    TRACKS_BY_ID.act2_diamond,
    boss:     TRACKS_BY_ID.boss_mandinga,
    campfire: TRACKS_BY_ID.campfire_rain,
    bazaar:   TRACKS_BY_ID.campfire_rain
  };

  let timer = null;
  let stepIdx = 0;
  let currentScene = null;
  let currentTrackId = null;
  let delayNode = null;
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

  function getManualTrack() {
    try {
      const v = global.localStorage && global.localStorage.getItem(PREF_MANUAL_TRACK);
      return (v && TRACKS_BY_ID[v]) ? v : 'auto';
    } catch (_) {
      return 'auto';
    }
  }

  function setManualTrack(trackId) {
    const val = (trackId && TRACKS_BY_ID[trackId]) ? trackId : 'auto';
    try {
      if (global.localStorage) global.localStorage.setItem(PREF_MANUAL_TRACK, val);
    } catch (_) {}
    return val;
  }

  function resolveTrackForScene(sceneKey, ctxInfo) {
    const manual = getManualTrack();
    if (manual !== 'auto' && TRACKS_BY_ID[manual]) return manual;
    const info = ctxInfo || {};
    if (sceneKey === 'prologue') return 'prologue_epic';
    if (sceneKey === 'boss') return 'boss_mandinga';
    if (sceneKey === 'campfire' || sceneKey === 'bazaar') return 'campfire_rain';
    if (sceneKey === 'hero' || info.step === 'hero' || info.step === 'tower') return 'hero_hope';
    if (sceneKey === 'arena' || info.isArena) return 'act2_diamond';
    if (sceneKey === 'combat') {
      const act = Number(info.act || 1);
      if (act >= 6) return 'boss_mandinga';
      if (act >= 4) return 'act4_void';
      if (act === 3) return 'act3_swamp';
      if (act === 2) return 'act2_diamond';
      return 'act1_crypt';
    }
    return 'title_dawn';
  }

  function ensureDelay(ctx, dest) {
    if (!ctx || !dest) return dest;
    if (delayNode && delayCtxRef === ctx) return delayNode;
    try {
      const input = ctx.createGain();
      const delay = ctx.createDelay(0.75);
      const fb = ctx.createGain();
      const wet = ctx.createGain();
      const damp = ctx.createBiquadFilter();

      delay.delayTime.value = 0.31;
      fb.gain.value = 0.32;
      wet.gain.value = 0.30;
      damp.type = 'lowpass';
      damp.frequency.value = 2400;

      input.connect(dest);
      input.connect(delay);
      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(wet);
      wet.connect(dest);

      delayNode = input;
      delayCtxRef = ctx;
      return input;
    } catch (_) {
      return dest;
    }
  }

  // Guitarra eléctrica limpia tipo Telecaster (con carácter brillante u oscuro)
  function playCleanGuitar(ctx, dest, freq, now, dur, vol, tone) {
    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const cutoffMul = (tone === 'gothic' || tone === 'dark') ? 5.2 : 7.8;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4800, freq * cutoffMul), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.0), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(vol * 0.36, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      g2.gain.value = tone === 'bright' ? 0.24 : 0.16;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    } catch (_) {}
  }

  // Melodía secundaria twinkly (tapping octavado suave)
  function playTwinkleLead(ctx, dest, freq, now, dur, vol) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.03);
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
      filter.frequency.setValueAtTime(380, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    } catch (_) {}
  }

  // Órgano de catedral gótico (pad oscuro y cálido)
  function playGothicOrgan(ctx, dest, freqs, now, dur, vol) {
    try {
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.14);
      gain.gain.setValueAtTime(vol * 0.85, now + dur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      filter.connect(gain);
      gain.connect(dest);
      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freqs[i], now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      }
    } catch (_) {}
  }

  // Campana gótica de torre (timbre cristalino/sombrío)
  function playGothicBell(ctx, dest, freq, now, dur, vol) {
    try {
      const ratios = [1, 2.0, 2.756];
      const amps = [1.0, 0.42, 0.18];
      for (let i = 0; i < ratios.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * ratios[i], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol * amps[i], now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur / (i + 1));
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }
    } catch (_) {}
  }

  // Batería indie: kick, snare/rimshot y hi-hat sutil
  function playIndieDrum(ctx, dest, kind, now, vol) {
    try {
      if (kind === 'kick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(116, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.11);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.17);
      } else {
        const isHat = kind === 'hat';
        const len = Math.floor(ctx.sampleRate * (isHat ? 0.024 : 0.048));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filt = ctx.createBiquadFilter();
        filt.type = isHat ? 'highpass' : 'bandpass';
        filt.frequency.value = isHat ? 6400 : 1850;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol * (isHat ? 0.30 : 0.62), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (isHat ? 0.025 : 0.052));
        src.connect(filt);
        filt.connect(gain);
        gain.connect(dest);
        src.start(now);
        src.stop(now + (isHat ? 0.03 : 0.058));
      }
    } catch (_) {}
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    currentScene = null;
    currentTrackId = null;
  }

  function playTrack(trackId, ctx, destNode, sceneTag) {
    if (!ctx || !destNode) return false;
    const track = TRACKS_BY_ID[trackId] || TRACKS_BY_ID.title_dawn;
    if (currentTrackId === track.id && timer) {
      if (sceneTag) currentScene = sceneTag;
      return true;
    }
    stop();
    currentTrackId = track.id;
    currentScene = sceneTag || track.id;
    stepIdx = 0;

    const guitarBus = ensureDelay(ctx, destNode);
    const barSec = (track.stepMs * 8) / 1000;

    const tick = () => {
      if (!ctx || ctx.state === 'suspended') return;
      const step = track.pattern[stepIdx % track.pattern.length];
      stepIdx++;
      const now = ctx.currentTime;

      if (step.g && step.g.length) {
        for (let i = 0; i < step.g.length; i++) {
          playCleanGuitar(ctx, guitarBus, step.g[i], now + i * 0.014, track.noteDur, i === 0 ? 0.125 : 0.09, track.tone);
        }
      }
      if (step.l) {
        playTwinkleLead(ctx, guitarBus, step.l, now + 0.01, track.noteDur * 0.85, 0.065);
      }
      if (step.b) {
        playWarmBass(ctx, destNode, step.b, now, Math.min(1.4, barSec * 0.52), 0.155);
      }
      if (step.o && step.o.length) {
        playGothicOrgan(ctx, guitarBus, step.o, now, barSec * 0.96, 0.055);
      }
      if (step.bell) {
        playGothicBell(ctx, guitarBus, step.bell, now, Math.min(2.1, barSec * 0.9), 0.055);
      }
      if (step.k) {
        playIndieDrum(ctx, destNode, 'kick', now, 0.135);
      }
      if (step.s) {
        playIndieDrum(ctx, destNode, 'snare', now, 0.095);
      }
      if (step.h) {
        playIndieDrum(ctx, destNode, 'hat', now, 0.065);
      }
    };

    tick();
    timer = setInterval(tick, track.stepMs);
    return true;
  }

  function start(sceneKey, ctx, destNode, ctxInfo) {
    const resolvedId = resolveTrackForScene(sceneKey, ctxInfo);
    return playTrack(resolvedId, ctx, destNode, sceneKey);
  }

  global.MidwestEmoSynth = {
    TRACKS,
    TRACKS_BY_ID,
    SCENES,
    getStyle,
    setStyle,
    getManualTrack,
    setManualTrack,
    resolveTrackForScene,
    playTrack,
    start,
    stop,
    getCurrentScene: function () { return currentScene; },
    getCurrentTrackId: function () { return currentTrackId; },
    getCurrentTrack: function () { return currentTrackId ? (TRACKS_BY_ID[currentTrackId] || null) : null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
