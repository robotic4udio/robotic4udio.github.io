/* ==========================================================================
   Learn: music theory helpers (no DOM, no audio)
   Keys, modes, scale and chord spelling, roman numerals, borrowed chords,
   secondary dominants, chord functions, "what comes next" and voicing.
   Loaded by the browser as window.RALearnTheory and by node for the checks
   in scripts/learn-checks.js.
   ========================================================================== */
(function (root, factory) {
  const T = factory();
  if (typeof module === 'object' && module.exports) module.exports = T;
  else root.RALearnTheory = T;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

  // Semitones above the tonic of each degree. family: which scale the roman numerals are counted
  // against (major for the major-third modes, natural minor for the minor-third ones), so the
  // usual names come out: Mixolydian's I-bVII-IV, Phrygian's i-bII, minor's i-VI-III-VII.
  const MODES = {
    major:         { name: 'Major',          steps: [0, 2, 4, 5, 7, 9, 11], family: 'major' },
    minor:         { name: 'Natural minor',  steps: [0, 2, 3, 5, 7, 8, 10], family: 'minor' },
    dorian:        { name: 'Dorian',         steps: [0, 2, 3, 5, 7, 9, 10], family: 'minor', colour: 3 },
    phrygian:      { name: 'Phrygian',       steps: [0, 1, 3, 5, 7, 8, 10], family: 'minor', colour: 1 },
    lydian:        { name: 'Lydian',         steps: [0, 2, 4, 6, 7, 9, 11], family: 'major', colour: 1 },
    mixolydian:    { name: 'Mixolydian',     steps: [0, 2, 4, 5, 7, 9, 10], family: 'major', colour: 6 },
    harmonicMinor: { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11], family: 'minor', colour: 4 }
  };
  const MODE_ORDER = ['major', 'minor', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'harmonicMinor'];

  // Chord qualities: intervals as [semitones above the root, letters above the root].
  const QUALITIES = {
    maj:     { tones: [[0, 0], [4, 2], [7, 4]],          sym: '',      num: '',       upper: true },
    min:     { tones: [[0, 0], [3, 2], [7, 4]],          sym: 'm',     num: '',       upper: false },
    dim:     { tones: [[0, 0], [3, 2], [6, 4]],          sym: 'dim',   num: '°',      upper: false },
    aug:     { tones: [[0, 0], [4, 2], [8, 4]],          sym: '+',     num: '+',      upper: true },
    7:       { tones: [[0, 0], [4, 2], [7, 4], [10, 6]], sym: '7',     num: '7',      upper: true },
    maj7:    { tones: [[0, 0], [4, 2], [7, 4], [11, 6]], sym: 'maj7',  num: 'maj7',   upper: true },
    m7:      { tones: [[0, 0], [3, 2], [7, 4], [10, 6]], sym: 'm7',    num: '7',      upper: false },
    m7b5:    { tones: [[0, 0], [3, 2], [6, 4], [10, 6]], sym: 'm7♭5',  num: 'ø7',     upper: false },
    dim7:    { tones: [[0, 0], [3, 2], [6, 4], [9, 6]],  sym: 'dim7',  num: '°7',     upper: false },
    mMaj7:   { tones: [[0, 0], [3, 2], [7, 4], [11, 6]], sym: 'm(maj7)', num: '(maj7)', upper: false },
    augMaj7: { tones: [[0, 0], [4, 2], [8, 4], [11, 6]], sym: '+maj7', num: '+maj7',  upper: true },
    6:       { tones: [[0, 0], [4, 2], [7, 4], [9, 5]],  sym: '6',     num: '6',      upper: true },
    m6:      { tones: [[0, 0], [3, 2], [7, 4], [9, 5]],  sym: 'm6',    num: '6',      upper: false },
    sus2:    { tones: [[0, 0], [2, 1], [7, 4]],          sym: 'sus2',  num: 'sus2',   upper: true },
    sus4:    { tones: [[0, 0], [5, 3], [7, 4]],          sym: 'sus4',  num: 'sus4',   upper: true }
  };

  const FUNCTIONS = {
    T: { name: 'Tonic', text: 'home: rest' },
    S: { name: 'Subdominant', text: 'away from home' },
    D: { name: 'Dominant', text: 'tension that wants home' }
  };
  const FUNCTION_BY_DEGREE = { major: ['T', 'S', 'T', 'S', 'D', 'T', 'D'], minor: ['T', 'S', 'T', 'S', 'D', 'S', 'D'] };

  const mod = (n, m) => ((n % m) + m) % m;
  const signed = (n) => mod(n + 6, 12) - 6; // -6..5

  // ---------- Spelling ----------

  function accidental(acc) {
    return ({ '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' })[acc] || (acc < 0 ? '♭'.repeat(-acc) : '♯'.repeat(acc));
  }
  function spell(letter, pc) {
    const acc = signed(pc - LETTER_PC[letter]);
    return { letter, acc, pc: mod(pc, 12), name: LETTERS[letter] + accidental(acc) };
  }
  // The tonic's letter: the spelling whose scale needs the fewest accidentals (ties: flats,
  // except F sharp).
  function tonicSpelling(pc, mode) {
    pc = mod(pc, 12);
    // Harmonic minor keeps the natural minor's tonic (G sharp minor, not A flat).
    const steps = MODES[mode === 'harmonicMinor' ? 'minor' : mode].steps;
    let best = null;
    for (let letter = 0; letter < 7; letter++) {
      const t = spell(letter, pc);
      if (Math.abs(t.acc) > 1) continue;
      let cost = 0, doubles = 0;
      for (let d = 0; d < 7; d++) {
        const a = spell((letter + d) % 7, pc + steps[d]).acc;
        cost += Math.abs(a);
        if (Math.abs(a) > 1) doubles++;
      }
      cost += doubles * 10;
      const prefer = t.acc < 0 ? (pc === 6 ? 1 : 0) : (t.acc > 0 ? (pc === 6 ? 0 : 1) : 0);
      const score = cost * 4 + prefer;
      if (!best || score < best.score) best = { score, letter, acc: t.acc, name: t.name };
    }
    return best;
  }
  function scaleNotes(keyPc, mode) {
    const t = tonicSpelling(keyPc, mode);
    return MODES[mode].steps.map((s, d) => spell((t.letter + d) % 7, keyPc + s));
  }
  function keyName(keyPc, mode) {
    return tonicSpelling(keyPc, mode).name;
  }
  // A note name for a MIDI note in a key: scale notes as spelled, others by the nearest degree
  // (flat above, except a raised fourth).
  function noteNameInKey(midi, keyPc, mode) {
    const pc = mod(midi, 12);
    const rel = mod(pc - keyPc, 12);
    const notes = scaleNotes(keyPc, mode);
    const steps = MODES[mode].steps;
    let d = steps.indexOf(rel);
    let n;
    if (d >= 0) n = notes[d];
    else {
      // Spelled from the degree above (a flat) or below (a sharp): the plainer of the two;
      // when both need one accidental, a flat, except the raised fourth in major, and the
      // raised sixth and seventh in minor.
      const up = steps.indexOf(mod(rel + 1, 12));
      const down = steps.indexOf(mod(rel - 1, 12));
      const a = up >= 0 ? spell(notes[up].letter, pc) : null;
      const b = down >= 0 ? spell(notes[down].letter, pc) : null;
      const major = MODES[mode].family === 'major';
      const sharpPreferred = (major && rel === 6) || (!major && (rel === 9 || rel === 11));
      if (!a) n = b;
      else if (!b) n = a;
      else if (Math.abs(a.acc) !== Math.abs(b.acc)) n = Math.abs(a.acc) < Math.abs(b.acc) ? a : b;
      else n = sharpPreferred ? b : a;
    }
    // Octave from the letter, so B sharp 3 is C4's key and C flat 4 is B3's.
    const octave = Math.floor((midi - n.acc) / 12) - 1;
    return n.name + octave;
  }

  // ---------- Chords ----------

  function identify(ints) {
    for (const q in QUALITIES) {
      const t = QUALITIES[q].tones;
      if (t.length !== ints.length + 1) continue;
      if (q === 'sus2' || q === 'sus4' || q === '6' || q === 'm6') continue;
      let ok = true;
      for (let i = 0; i < ints.length; i++) if (t[i + 1][0] !== ints[i]) ok = false;
      if (ok) return q;
    }
    return null;
  }
  // The chord built by stacking thirds on degree d of a mode: { r: semitones above the tonic, q3, q7 }.
  function diatonic(mode, d) {
    const s = MODES[mode].steps;
    const r = s[d];
    const i = (k) => mod(s[(d + k) % 7] - r, 12);
    return { r, q3: identify([i(2), i(4)]), q7: identify([i(2), i(4), i(6)]) };
  }

  function variantQuality(q3, q7, x, sev) {
    if (x === 'sus2' || x === 'sus4') return x;
    if (x === '6') return q3 === 'maj' ? '6' : q3 === 'min' ? 'm6' : q3;
    if (x === '7') return q7;
    if (x === 'triad') return q3;
    return sev ? q7 : q3;
  }

  function referenceSteps(mode) {
    return MODES[MODES[mode].family === 'major' ? 'major' : 'minor'].steps;
  }

  // The roman numeral of a chord on degree d, root r semitones above the tonic, quality q, in a mode.
  function numeral(d, r, q, mode) {
    const ref = referenceSteps(mode);
    let acc = signed(r - ref[d]);
    const minorRef = MODES[mode].family === 'minor';
    // The leading-note chord in minor (B diminished in C minor) is vii°, not #vii°.
    if (minorRef && d === 6 && mod(r, 12) === 11 && (q === 'dim' || q === 'dim7' || q === 'm7b5')) acc = 0;
    const Q = QUALITIES[q];
    const rn = Q.upper ? ROMAN[d] : ROMAN[d].toLowerCase();
    return accidental(acc) + rn + Q.num;
  }

  // A slot's chord, resolved in a key and mode. Slot kinds:
  //   { t:'d', d }           degree d of the current mode (follows the mode)
  //   { t:'b', d, m }        degree d of another mode m on the same tonic (borrowed)
  //   { t:'s', d }           the dominant of degree d (V/d, a secondary dominant)
  //   { t:'c', d, r, q }     an explicit chord
  // x: '' follows the triads/sevenths switch, or 'triad', '7', '6', 'sus2', 'sus4'.
  function resolve(slot, keyPc, mode, sev) {
    let d = slot.d, r, q3, q7, src, func, target = null;
    const x = slot.x || '';
    if (slot.t === 'b') {
      const c = diatonic(slot.m, d);
      r = c.r; q3 = c.q3; q7 = c.q7; src = slot.m;
      func = FUNCTION_BY_DEGREE[MODES[slot.m].family][d];
    } else if (slot.t === 's') {
      const tg = diatonic(mode, slot.d);
      target = { d: slot.d, r: tg.r, q: tg.q3 };
      d = (slot.d + 4) % 7; r = mod(tg.r + 7, 12); q3 = 'maj'; q7 = '7'; src = 'secondary';
      func = 'D';
    } else if (slot.t === 'c') {
      r = mod(slot.r, 12); q3 = slot.q; q7 = slot.q; src = 'custom';
      func = FUNCTION_BY_DEGREE[MODES[mode].family][d];
    } else {
      const c = diatonic(mode, d);
      r = c.r; q3 = c.q3; q7 = c.q7; src = 'diatonic';
      func = FUNCTION_BY_DEGREE[MODES[mode].family][d];
    }
    const q = slot.t === 'c' ? slot.q : variantQuality(q3, q7, x, sev);
    let num;
    if (target) {
      num = 'V' + (q === '7' ? '7' : '') + '/' + numeral(target.d, target.r, target.q, mode);
    } else {
      num = numeral(d, r, q, mode);
    }
    const tonic = tonicSpelling(keyPc, mode);
    const rootLetter = (tonic.letter + d) % 7;
    const root = spell(rootLetter, keyPc + r);
    const tones = QUALITIES[q].tones.map(([semi, gen]) => {
      const n = spell((rootLetter + gen) % 7, keyPc + r + semi);
      return { semi, name: n.name, pc: n.pc };
    });
    return { d, r, q, q3, numeral: num, name: root.name + QUALITIES[q].sym, root: root.name, tones, func, src, target };
  }

  // ---------- The palette: chords to choose from ----------

  function parallelOf(mode) {
    return MODES[mode].family === 'major' ? 'minor' : 'major';
  }
  function sameChord(a, b) {
    return mod(a.r, 12) === mod(b.r, 12) && a.q === b.q;
  }
  function palette(keyPc, mode, sev, borrowFrom) {
    borrowFrom = borrowFrom && borrowFrom !== mode ? borrowFrom : parallelOf(mode);
    const diatonicSlots = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ t: 'd', d }));
    const dia = diatonicSlots.map((s) => resolve(s, keyPc, mode, sev));
    const borrowed = [];
    for (let d = 0; d < 7; d++) {
      const s = { t: 'b', d, m: borrowFrom };
      const c = resolve(s, keyPc, mode, sev);
      const own = diatonic(mode, d), theirs = diatonic(borrowFrom, d);
      if (own.r === theirs.r && own.q3 === theirs.q3 && (!sev || own.q7 === theirs.q7)) continue;
      if (dia.some((x) => sameChord(x, c))) continue;
      borrowed.push(s);
    }
    const secondary = [];
    for (let d = 1; d < 7; d++) {
      const tg = diatonic(mode, d);
      if (tg.q3 !== 'maj' && tg.q3 !== 'min') continue;
      const s = { t: 's', d };
      const c = resolve(s, keyPc, mode, sev);
      if (dia.some((x) => sameChord(x, c))) continue;
      secondary.push(s);
    }
    return { diatonic: diatonicSlots, borrowed, secondary, borrowFrom };
  }

  // ---------- Reading numerals (presets, lessons) ----------

  const NUMERAL_RE = /^([b♭#♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([°oø+]?)(.*)$/;
  function readNumeral(text) {
    const m = NUMERAL_RE.exec(text);
    if (!m) throw new Error('Not a numeral: ' + text);
    const acc = m[1] === '' ? 0 : (m[1] === 'b' || m[1] === '♭') ? -1 : 1;
    const upper = m[2] === m[2].toUpperCase();
    const d = ROMAN.indexOf(m[2].toUpperCase());
    const mark = m[3] === 'o' ? '°' : m[3];
    const suffix = m[4];
    let q3 = upper ? (mark === '+' ? 'aug' : 'maj') : (mark === '°' || mark === 'ø' ? 'dim' : 'min');
    let q7 = null, x = '';
    if (mark === 'ø') q7 = 'm7b5';
    if (suffix === '7') q7 = q3 === 'maj' ? '7' : q3 === 'min' ? 'm7' : q3 === 'dim' ? (mark === 'ø' ? 'm7b5' : 'dim7') : 'augMaj7';
    else if (suffix === 'maj7' || suffix === 'M7') q7 = q3 === 'aug' ? 'augMaj7' : 'maj7';
    else if (suffix === '(maj7)') q7 = 'mMaj7';
    else if (suffix === '6' || suffix === 'sus2' || suffix === 'sus4') x = suffix;
    else if (suffix !== '') throw new Error('Unknown suffix in ' + text);
    return { acc, d, q3, q7, x };
  }

  function parseNumeral(text, mode) {
    text = text.trim();
    if (text.includes('/')) {
      const [left, right] = text.split('/');
      if (left !== 'V' && left !== 'V7') throw new Error('Only V/x and V7/x: ' + text);
      const tg = readNumeral(right);
      return { t: 's', d: tg.d, x: left === 'V7' ? '7' : '' };
    }
    const n = readNumeral(text);
    const ref = referenceSteps(mode);
    let r = mod(ref[n.d] + n.acc, 12);
    if (MODES[mode].family === 'minor' && n.d === 6 && n.acc === 0 && n.q3 === 'dim') r = 11;
    const x = n.q7 ? '7' : n.x;
    const fits = (m) => {
      const c = diatonic(m, n.d);
      return c.r === r && c.q3 === n.q3 && (!n.q7 || c.q7 === n.q7);
    };
    if (fits(mode)) return { t: 'd', d: n.d, x };
    // Minor's major V and vii° come from harmonic minor, as the textbooks have it.
    const first = mode === 'minor' ? ['harmonicMinor', 'major'] : [parallelOf(mode)];
    const order = first.concat(MODE_ORDER.filter((m) => m !== mode && !first.includes(m)));
    for (const m of order) if (fits(m)) return { t: 'b', d: n.d, m, x };
    return { t: 'c', d: n.d, r, q: n.q7 || n.q3 };
  }
  function parseProgression(text, mode) {
    return text.trim().split(/[\s–\-,]+/).filter(Boolean).map((t) => parseNumeral(t, mode));
  }

  // Famous patterns, named by their numerals only.
  const PRESETS = [
    { name: 'I–V–vi–IV', mode: 'major', prog: 'I V vi IV', text: 'The four chords under countless pop choruses.' },
    { name: 'vi–IV–I–V', mode: 'major', prog: 'vi IV I V', text: 'The same four chords, starting on the minor one: wistful.' },
    { name: 'I–vi–IV–V', mode: 'major', prog: 'I vi IV V', text: 'The doo-wop turnaround of the fifties.' },
    { name: 'ii–V–I', mode: 'major', prog: 'ii7 V7 Imaj7 Imaj7', sev: true, text: 'The cadence at the heart of jazz.' },
    { name: 'I–IV–V–IV', mode: 'major', prog: 'I IV V IV', text: 'Three chords and the truth: rock and roll and blues.' },
    { name: 'I–V7/ii–ii–V7', mode: 'major', prog: 'I V7/ii ii V7', text: 'A secondary dominant pulling into ii.' },
    { name: 'I–IV–iv–I', mode: 'major', prog: 'I IV iv I', text: 'The minor iv borrowed from minor: bittersweet.' },
    { name: 'I–♭VI–♭VII–I', mode: 'major', prog: 'I bVI bVII I', text: 'Borrowed chords for a heroic, cinematic lift.' },
    { name: 'i–VI–III–VII', mode: 'minor', prog: 'i VI III VII', text: 'The epic minor loop.' },
    { name: 'i–VII–VI–V', mode: 'minor', prog: 'i VII VI V', text: 'A descending bass line into a major V.' },
    { name: 'i–iv–i–V', mode: 'minor', prog: 'i iv i V', text: 'Minor with a real dominant, borrowed from harmonic minor.' },
    { name: 'i–i(maj7)–i7–i6', mode: 'minor', prog: 'i i(maj7) i7 i6', text: 'One note falling a semitone at a time: the spy line.' },
    { name: 'i–IV (Dorian)', mode: 'dorian', prog: 'i IV i IV', text: 'Minor, with the bright sixth of Dorian in the IV.' },
    { name: 'i–♭II (Phrygian)', mode: 'phrygian', prog: 'i bII i bII', text: 'The dark, Spanish-tinged half-step above home.' },
    { name: 'I–II (Lydian)', mode: 'lydian', prog: 'I II I II', text: 'The raised fourth: floating, dreamlike.' },
    { name: 'I–♭VII–IV–I (Mixolydian)', mode: 'mixolydian', prog: 'I bVII IV I', text: 'Major with a flat seventh: anthemic rock.' }
  ];

  // ---------- What comes next ----------

  // Candidates from the palette, ranked after the last chord, each with a short reason.
  function suggest(prog, keyPc, mode, sev, borrowFrom, index) {
    const pal = palette(keyPc, mode, sev, borrowFrom);
    const cands = pal.diatonic.concat(pal.borrowed, pal.secondary);
    const res = (s) => resolve(s, keyPc, mode, sev);
    const out = [];
    const last = prog.length ? prog[prog.length - 1] : null;
    const L = last ? res(last) : null;
    const first = prog.length ? res(prog[0]) : null;
    const colour = MODES[mode].colour;
    for (const s of cands) {
      const c = res(s);
      let score = 0, why = '';
      const add = (n, text) => { if (n > score) { score = n; why = text; } else score += n * 0.15; };
      if (!L) {
        if (s.t === 'd' && s.d === 0) add(10, 'Start at home: the tonic sets the key.');
        else if (s.t === 'd' && s.d === 5 && MODES[mode].family === 'major') add(5, 'Start on the relative minor for a wistful opening.');
        else if (s.t === 'd' && colour !== undefined && s.d === colour) add(4, 'Open on the mode’s own colour.');
        if (score === 0) continue;
        out.push({ slot: s, chord: c, score, why });
        continue;
      }
      if (sameChord(c, L)) continue;
      const up = mod(c.r - L.r, 12);
      if (L.target && s.t === 'd' && s.d === L.target.d) add(10, 'A secondary dominant leads into its target: its third rises a half step into the new root.');
      if (L.func === 'D' && !L.target) {
        if (s.t === 'd' && s.d === 0) add(9, 'Dominant to tonic: the strongest way home (a cadence).');
        if (s.t === 'd' && s.d === 5 && c.d === 5) add(7, 'Deceptive move: the dominant lands on vi instead of home.');
      }
      if (L.func === 'S') {
        if (c.func === 'D' && s.t !== 's') add(8, 'Subdominant to dominant: away, then tension that wants home.');
        if (s.t === 'd' && s.d === 0) add(6, 'Straight home from the subdominant: the soft “amen” cadence.');
      }
      if (L.func === 'T') {
        if (c.func === 'S' && s.t === 'd') add(7, 'Tonic to subdominant: leave home gently.');
        if (s.t === 'd' && c.func === 'T' && s.d !== 0) add(5, 'Another tonic-family chord: same mood, new colour (they share two notes).');
        if (c.func === 'D' && s.t === 'd') add(5, 'Straight to the dominant: build tension early.');
      }
      if (up === 5) add(6, 'The root falls a fifth: the strongest root movement in harmony.');
      if (up === 8 || up === 9 || up === 3 || up === 4) add(3, 'Roots a third apart share two notes: a smooth change.');
      if (s.t === 's' && c.target) add(4, 'Points to ' + resolve({ t: 'd', d: c.target.d }, keyPc, mode, sev).numeral + ': a secondary dominant adds a passing tension.');
      if (s.t === 'b') add(3.5, 'Borrowed from ' + MODES[s.m].name.toLowerCase() + ': a change of colour without changing key.');
      if (colour !== undefined && s.t === 'd' && s.d === colour) add(6.5, 'The chord that makes ' + MODES[mode].name + ' sound like ' + MODES[mode].name + '.');
      const slotsLeft = index !== undefined ? index : prog.length;
      if (first && (slotsLeft === 3 || slotsLeft === 7)) {
        const toFirst = mod(first.r - c.r, 12);
        if (toFirst === 5 && c.func === 'D') add(7.5, 'A turnaround: it leads back to the first chord for the next loop.');
      }
      if (score > 0) out.push({ slot: s, chord: c, score, why });
    }
    // Chords of the key first; then one of each reason before a second of any, so the four
    // suggestions show different ways forward.
    // A borrowed chord or a secondary dominant is named for what it is, and comes after the
    // key's own chords unless it is clearly the better move.
    for (const o of out) {
      if (o.slot.t === 'b') { o.score -= 1.5; o.why = 'Borrowed from ' + MODES[o.slot.m].name.toLowerCase() + ': a change of colour without changing key.'; }
      else if (o.slot.t === 's' && !(L && L.target)) { o.score -= 1; o.why = 'Points to ' + resolve({ t: 'd', d: o.slot.d }, keyPc, mode, sev).numeral + ': a secondary dominant adds a passing tension.'; }
    }
    out.sort((a, b) => b.score - a.score);
    const seen = new Set(), reasons = new Set(), lead = [], rest = [];
    for (const o of out) {
      if (seen.has(o.chord.name)) continue;
      seen.add(o.chord.name);
      if (reasons.has(o.why)) rest.push(o); else { reasons.add(o.why); lead.push(o); }
    }
    return lead.concat(rest).slice(0, 4);
  }

  // ---------- Voicing ----------

  function rotate(arr, k) { k = mod(k, arr.length); return arr.slice(k).concat(arr.slice(0, k)); }
  function stackAbove(pcs, low) {
    const out = [];
    let prev = low - 1;
    for (const pc of pcs) {
      let n = prev + 1 + mod(pc - (prev + 1), 12);
      out.push(n); prev = n;
    }
    return out;
  }
  function shapeVoicing(pcs, style) {
    // pcs in order from the bottom; returns semitone offsets of a voicing (lowest 0..11 based).
    let notes = stackAbove(pcs, 0);
    if (style === 'open' && notes.length >= 3) {
      const i = notes.length - 2;
      notes[i] -= 12;
      notes.sort((a, b) => a - b);
    } else if (style === 'spread') {
      notes = notes.map((n, i) => n + (i % 2 ? 12 : 0)).sort((a, b) => a - b);
    }
    const lo = notes[0];
    return notes.map((n) => n - lo + mod(lo, 12));
  }
  function placeIn(shape, lowMin) {
    const lo = shape[0];
    let shift = lowMin - lo + mod(lo - lowMin, 12);
    return shape.map((n) => n + shift);
  }
  function lowFor(style) { return style === 'spread' ? 48 : style === 'open' ? 50 : 55; }
  function cost(a, b) {
    let c = 0;
    if (a.length === b.length) for (let i = 0; i < a.length; i++) c += Math.abs(a[i] - b[i]);
    else {
      for (const n of a) c += Math.min(...b.map((m) => Math.abs(m - n)));
      for (const n of b) c += Math.min(...a.map((m) => Math.abs(m - n)));
    }
    return c;
  }
  // Voices a chord: { bass, upper:[midi...] }. pcs: the chord's pitch classes from the root up.
  // inv: inversion (which chord tone is in the bass). prev: the last chord's upper voices, for
  // smooth voice leading (the upper voices move as little as they can; the bass keeps its note).
  function voice(pcs, inv, style, prev) {
    inv = Math.min(inv || 0, pcs.length - 1);
    const bassPc = pcs[inv];
    const bass = 40 + mod(bassPc - 40, 12); // E2..D#3
    const low = lowFor(style);
    if (!prev) {
      const upper = placeIn(shapeVoicing(rotate(pcs, inv), style), low);
      return { bass, upper };
    }
    let best = null;
    for (let k = 0; k < pcs.length; k++) {
      const shape = shapeVoicing(rotate(pcs, k), style);
      for (const base of [low - 7, low - 2, low + 3, low + 8]) {
        const notes = placeIn(shape, base);
        if (notes[0] <= bass || notes[0] < 47 || notes[notes.length - 1] > 84) continue;
        const c = cost(notes, prev) + Math.abs(notes[0] + notes[notes.length - 1] - 2 * 63) * 0.05;
        if (!best || c < best.c) best = { c, notes };
      }
    }
    return { bass, upper: best ? best.notes : placeIn(shapeVoicing(rotate(pcs, inv), style), low) };
  }

  // ---------- Moving notes in the scale (motif tools) ----------

  // A note's place counted in scale steps (7 to an octave) from C-1's octave; a note outside
  // the scale sits a quarter step above its lower neighbour for each semitone (x.25, x.5).
  function scaleIndex(midi, keyPc, mode) {
    const steps = MODES[mode].steps;
    const rel = midi - keyPc;
    const oct = Math.floor(rel / 12), pc = mod(rel, 12);
    const d = steps.indexOf(pc);
    if (d >= 0) return oct * 7 + d;
    let below = 0;
    for (let i = 0; i < 7; i++) if (steps[i] < pc) below = i;
    return oct * 7 + below + (pc - steps[below]) * 0.25;
  }
  function fromScaleIndex(idx, keyPc, mode) {
    const steps = MODES[mode].steps;
    const whole = Math.floor(idx);
    const oct = Math.floor(whole / 7), d = mod(whole, 7);
    return keyPc + oct * 12 + steps[d] + Math.round((idx - whole) * 4);
  }
  // Moves a note by scale steps, keeping a chromatic note chromatic (a step above its new place).
  function moveInScale(midi, by, keyPc, mode) {
    return fromScaleIndex(scaleIndex(midi, keyPc, mode) + by, keyPc, mode);
  }
  // How a note sits against a chord: 0 chord tone, 1 scale tone, 2 a half step from a chord tone
  // (leans), 3 outside the key.
  function tension(midi, chordPcs, keyPc, mode) {
    const pc = mod(midi, 12);
    if (chordPcs.includes(pc)) return 0;
    if (!MODES[mode].steps.includes(mod(pc - keyPc, 12))) return 3;
    if (chordPcs.some((c) => mod(pc - c, 12) === 1 || mod(c - pc, 12) === 1)) return 2;
    return 1;
  }

  return {
    LETTERS, ROMAN, MODES, MODE_ORDER, QUALITIES, FUNCTIONS, PRESETS,
    mod, spell, tonicSpelling, scaleNotes, keyName, noteNameInKey,
    identify, diatonic, numeral, resolve, palette, parallelOf,
    readNumeral, parseNumeral, parseProgression, suggest, voice, sameChord,
    scaleIndex, fromScaleIndex, moveInScale, tension
  };
});
