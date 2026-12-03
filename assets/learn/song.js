/* ==========================================================================
   Learn: the song the three tools share, and what it plays
   One song: a key and mode, up to three progressions (A, B, C), each with a
   melody, and a form of blocks. Kept in the address (#s=...) so a link shares
   it. Times are in sixteenth-note steps, 16 to a bar (4/4).
   ========================================================================== */
(function (root, factory) {
  const S = factory(root.RALearnTheory || (typeof require === 'function' ? require('./theory.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = S;
  else root.RALearnSong = S;
})(typeof self !== 'undefined' ? self : this, function (T) {
  'use strict';

  const BAR = 16;
  const MAX_SLOTS = 8;
  const PROG_NAMES = ['A', 'B', 'C'];

  const BLOCKS = {
    intro:     { name: 'Intro',      short: 'In' },
    verse:     { name: 'Verse',      short: 'V' },
    prechorus: { name: 'Pre-chorus', short: 'Pre' },
    chorus:    { name: 'Chorus',     short: 'Ch' },
    bridge:    { name: 'Bridge',     short: 'Br' },
    break:     { name: 'Break',      short: 'Bk' },
    build:     { name: 'Build',      short: 'Bu' },
    drop:      { name: 'Drop',       short: 'Dr' },
    outro:     { name: 'Outro',      short: 'Out' }
  };
  const BLOCK_ORDER = ['intro', 'verse', 'prechorus', 'chorus', 'bridge', 'break', 'build', 'drop', 'outro'];

  const ENERGY_TEXT = [
    '',
    'Keys alone, soft',
    'Adds the bass',
    'Adds kick and hi-hats',
    'Adds the snare: the full beat',
    'Busier hats, a crash, the chords an octave fuller'
  ];

  const TEMPLATES = {
    pop: {
      name: 'Pop song', tempo: 104,
      blocks: [['intro', 4, 1, 0, 0], ['verse', 8, 2, 0, 1], ['prechorus', 4, 3, 1, 1], ['chorus', 8, 4, 2, 1], ['verse', 8, 3, 0, 1], ['prechorus', 4, 3, 1, 1], ['chorus', 8, 5, 2, 1], ['bridge', 8, 2, 1, 0], ['chorus', 8, 5, 2, 1], ['outro', 4, 1, 0, 0]]
    },
    film: {
      name: 'Film cue', tempo: 84,
      blocks: [['intro', 4, 1, 0, 0], ['verse', 8, 2, 0, 1], ['build', 8, 3, 1, 1], ['chorus', 8, 5, 2, 1], ['break', 4, 1, 0, 0], ['outro', 4, 2, 0, 1]]
    },
    edm: {
      name: 'EDM build and drop', tempo: 124,
      blocks: [['intro', 8, 2, 0, 0], ['break', 8, 1, 1, 1], ['build', 8, 4, 1, 1], ['drop', 16, 5, 2, 1], ['break', 8, 2, 1, 0], ['build', 8, 4, 1, 1], ['drop', 16, 5, 2, 1], ['outro', 8, 3, 0, 0]]
    }
  };

  function slot(chord, bars, inv) {
    return Object.assign({}, chord, { b: bars || 1, i: inv || 0 });
  }

  function defaultSong() {
    const s = {
      v: 1, k: 0, m: 'major', t: 96, sv: 0, vc: 'close', vl: 1, bf: '', cp: 0, sn: 1,
      p: [
        { c: T.parseProgression('I V vi IV', 'major').map((c) => slot(c, 1)), mb: 4, n: [] },
        { c: T.parseProgression('IV V iii vi', 'major').map((c) => slot(c, 1)), mb: 4, n: [] },
        { c: T.parseProgression('vi IV I V', 'major').map((c) => slot(c, 1)), mb: 4, n: [] }
      ],
      f: TEMPLATES.pop.blocks.map(blockFrom)
    };
    s.p[0].n = defaultMelody();
    return s;
  }
  function blockFrom(a) { return { k: a[0], b: a[1], e: a[2], p: a[3], m: a[4] }; }
  function defaultMelody() {
    // A small motif over I-V-vi-IV in C, chord tones on the beats.
    return [[0, 4, 64], [4, 2, 67], [6, 2, 69], [8, 8, 67], [16, 4, 62], [20, 2, 67], [22, 2, 71], [24, 8, 74],
      [32, 4, 72], [36, 2, 71], [38, 2, 69], [40, 8, 64], [48, 4, 65], [52, 4, 64], [56, 8, 62]];
  }

  // ---------- Reading and writing the address ----------

  function encode(song) {
    const json = JSON.stringify(song);
    const b64 = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, 'utf8').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(text) {
    try {
      const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
      const json = typeof atob === 'function' ? decodeURIComponent(escape(atob(b64))) : Buffer.from(b64, 'base64').toString('utf8');
      return sanitise(JSON.parse(json));
    } catch (e) {
      return null;
    }
  }
  const clamp = (v, lo, hi, def) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
  function sanitiseSlot(c, mode) {
    if (!c || typeof c !== 'object') return null;
    const out = { t: ['d', 'b', 's', 'c'].includes(c.t) ? c.t : 'd', d: clamp(Math.round(c.d), 0, 6, 0), b: [0.5, 1, 2, 4].includes(c.b) ? c.b : 1, i: clamp(Math.round(c.i), 0, 3, 0) };
    if (out.t === 'b') { if (!T.MODES[c.m]) return null; out.m = c.m; }
    if (out.t === 'c') { if (!T.QUALITIES[c.q]) return null; out.r = clamp(Math.round(c.r), 0, 11, 0); out.q = c.q; }
    if (['triad', '7', '6', 'sus2', 'sus4'].includes(c.x)) out.x = c.x;
    return out;
  }
  function sanitise(s) {
    const d = defaultSong();
    if (!s || typeof s !== 'object') return d;
    const mode = T.MODES[s.m] ? s.m : 'major';
    const out = {
      v: 1, k: clamp(Math.round(s.k), 0, 11, 0), m: mode, t: clamp(Math.round(s.t), 40, 200, 96),
      sv: s.sv ? 1 : 0, vc: ['close', 'open', 'spread'].includes(s.vc) ? s.vc : 'close', vl: s.vl ? 1 : 0,
      bf: T.MODES[s.bf] ? s.bf : '', cp: clamp(Math.round(s.cp), 0, 2, 0), sn: s.sn === 0 ? 0 : 1, p: [], f: []
    };
    for (let i = 0; i < 3; i++) {
      const p = (Array.isArray(s.p) && s.p[i]) || {};
      const c = (Array.isArray(p.c) ? p.c : []).map((x) => sanitiseSlot(x, mode)).filter(Boolean).slice(0, MAX_SLOTS);
      const mb = clamp(Math.round(p.mb), 2, 8, 4);
      const n = (Array.isArray(p.n) ? p.n : []).filter((x) => Array.isArray(x) && x.length === 3)
        .map(([a, l, m]) => [clamp(Math.round(a), 0, 127, 0), clamp(Math.round(l), 1, 128, 1), clamp(Math.round(m), 24, 108, 60)])
        .filter(([a]) => a < mb * BAR).slice(0, 512);
      out.p.push({ c, mb, n });
    }
    out.f = (Array.isArray(s.f) ? s.f : []).filter((b) => b && BLOCKS[b.k]).slice(0, 40).map((b) => ({
      k: b.k, b: clamp(Math.round(b.b), 1, 64, 8), e: clamp(Math.round(b.e), 1, 5, 3), p: clamp(Math.round(b.p), 0, 2, 0), m: b.m ? 1 : 0
    }));
    return out;
  }

  // A lesson's example, written by hand: { key: 'C', mode, prog: 'I V vi IV', bars: 1 or [..],
  // sev, tempo, voicing, lead, mel: 's:l:C4 ...', melBars, form: 'intro:4:1 verse:8:2:0:1 ...', progs: [...] }
  const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parseNote(t) {
    const m = /^([A-G])([b♭#♯]*)(-?\d)$/.exec(t);
    if (!m) throw new Error('Not a note: ' + t);
    let pc = NOTE_PC[m[1]];
    for (const ch of m[2]) pc += ch === 'b' || ch === '♭' ? -1 : 1;
    return pc + (parseInt(m[3], 10) + 1) * 12;
  }
  function parseKey(k) {
    if (typeof k === 'number') return T.mod(k, 12);
    const m = /^([A-G])([b♭#♯]?)$/.exec(k || 'C');
    if (!m) return 0;
    return T.mod(NOTE_PC[m[1]] + (m[2] === '' ? 0 : m[2] === 'b' || m[2] === '♭' ? -1 : 1), 12);
  }
  function fromRecipe(r) {
    const s = defaultSong();
    if (!r) return s;
    s.k = parseKey(r.key);
    s.m = T.MODES[r.mode] ? r.mode : 'major';
    if (r.tempo) s.t = r.tempo;
    s.sv = r.sev ? 1 : 0;
    if (r.voicing) s.vc = r.voicing;
    if (r.lead !== undefined) s.vl = r.lead ? 1 : 0;
    if (r.borrow) s.bf = r.borrow;
    if (r.snap !== undefined) s.sn = r.snap ? 1 : 0;
    const progs = r.progs || (r.prog !== undefined ? [{ prog: r.prog, bars: r.bars, mel: r.mel, melBars: r.melBars }] : []);
    progs.forEach((p, i) => {
      const chords = p.prog ? T.parseProgression(p.prog, s.m) : [];
      const bars = Array.isArray(p.bars) ? p.bars : chords.map(() => p.bars || 1);
      const inv = Array.isArray(p.inv) ? p.inv : [];
      s.p[i] = {
        c: chords.map((c, j) => slot(c, bars[j] || 1, inv[j] || 0)),
        mb: p.melBars || 4,
        n: p.mel ? p.mel.trim().split(/\s+/).map((t) => { const [a, l, n] = t.split(':'); return [+a, +l, parseNote(n)]; }) : []
      };
    });
    for (let i = progs.length; i < 3 && progs.length; i++) s.p[i] = { c: [], mb: 4, n: [] };
    if (r.form) s.f = r.form.trim().split(/\s+/).map((t) => { const [k, b, e, p, m] = t.split(':'); return { k, b: +b, e: +e, p: +(p || 0), m: +(m || 0) }; });
    return sanitise(s);
  }

  // ---------- What the progression plays ----------

  function progSteps(prog) {
    return prog.c.reduce((a, c) => a + c.b * BAR, 0);
  }
  // The progression's chords in time: [{ s, l, slot, index, chord (resolved), bass, upper }].
  function timeline(song, pi) {
    const prog = song.p[pi];
    let s = 0, prev = null;
    return prog.c.map((slotObj, index) => {
      const chord = T.resolve(slotObj, song.k, song.m, !!song.sv);
      const pcs = chord.tones.map((t) => t.pc);
      const v = T.voice(pcs, slotObj.i || 0, song.vc, song.vl ? prev : null);
      prev = v.upper;
      const item = { s, l: slotObj.b * BAR, slot: slotObj, index, chord, bass: v.bass, upper: v.upper };
      s += item.l;
      return item;
    });
  }
  // The chord sounding at a step, with the progression looped.
  function chordAt(tl, total, step) {
    if (!tl.length || !total) return null;
    const s = T.mod(step, total);
    for (const c of tl) if (s >= c.s && s < c.s + c.l) return c;
    return tl[tl.length - 1];
  }

  // Events: { s, l, n, v, ch } with ch 'keys', 'lead', 'bass' or 'drums'.
  function chordEvents(song, pi, start, length, vel) {
    const tl = timeline(song, pi), total = progSteps(song.p[pi]);
    const out = [];
    if (!total) return out;
    for (let base = 0; base < length; base += total) {
      for (const c of tl) {
        const s = base + c.s;
        if (s >= length) break;
        const l = Math.min(c.l, length - s);
        const notes = [c.bass].concat(c.upper);
        notes.forEach((n, i) => out.push({ s: start + s, l, n, v: (vel || 0.62) * (i === 0 ? 0.85 : 1), ch: 'keys', chord: c.index }));
      }
    }
    return out;
  }
  function melodyEvents(song, pi, start, length, vel) {
    const p = song.p[pi], total = p.mb * BAR, out = [];
    if (!p.n.length) return out;
    for (let base = 0; base < length; base += total) {
      for (const [s, l, n] of p.n) {
        if (base + s >= length) continue;
        out.push({ s: start + base + s, l: Math.min(l, length - base - s, total - s), n, v: vel || 0.78, ch: 'lead' });
      }
    }
    return out;
  }
  // The chord lab's loop: the progression once.
  function chordLoop(song, pi) {
    const length = progSteps(song.p[pi]);
    return { length, events: chordEvents(song, pi, 0, length) };
  }
  // The melody sketcher's loop: the melody's bars, chords looped under it.
  function melodyLoop(song, pi) {
    const length = song.p[pi].mb * BAR;
    return { length, events: chordEvents(song, pi, 0, length, 0.5).concat(melodyEvents(song, pi, 0, length)) };
  }

  // ---------- The arrangement ----------

  function formLayout(song) {
    let s = 0;
    return song.f.map((b, i) => { const o = { s, l: b.b * BAR, block: b, index: i }; s += o.l; return o; });
  }
  function formSteps(song) { return song.f.reduce((a, b) => a + b.b * BAR, 0); }
  function formSeconds(song) { return formSteps(song) / 4 * 60 / song.t; }

  const KICK = 36, SNARE = 38, HAT = 42, OPEN_HAT = 46, CRASH = 49;
  function drumBar(out, s0, e, kind, barIndex, bars) {
    const hit = (s, n, v, l) => out.push({ s: s0 + s, l: l || 1, n, v, ch: 'drums' });
    if (kind === 'build') {
      // Kick on the beats, a snare roll that doubles its speed through the block.
      for (let b = 0; b < 4; b++) hit(b * 4, KICK, 0.7 + 0.05 * e);
      const half = barIndex >= bars / 2, last = barIndex === bars - 1;
      const every = last ? 1 : half ? 2 : 4;
      for (let s = 0; s < 16; s += every) hit(s, SNARE, 0.25 + 0.6 * ((barIndex * 16 + s) / (bars * 16)));
      return;
    }
    if (kind === 'break' && e < 3) return;
    if (e >= 2 && e < 3) hit(0, KICK, 0.55);
    if (e === 3) { hit(0, KICK, 0.7); hit(8, KICK, 0.62); for (let s = 0; s < 16; s += 2) hit(s, HAT, s % 4 ? 0.25 : 0.38); }
    if (e === 4) {
      hit(0, KICK, 0.82); hit(6, KICK, 0.5); hit(8, KICK, 0.75); hit(4, SNARE, 0.72); hit(12, SNARE, 0.75);
      for (let s = 0; s < 16; s += 2) hit(s, HAT, s % 4 ? 0.3 : 0.45);
    }
    if (e >= 5) {
      for (let b = 0; b < 4; b++) hit(b * 4, KICK, 0.9);
      hit(4, SNARE, 0.82); hit(12, SNARE, 0.85);
      for (let s = 0; s < 16; s++) if (s % 4 !== 2) hit(s, HAT, s % 4 === 0 ? 0.42 : 0.22);
      for (let b = 0; b < 4; b++) hit(b * 4 + 2, OPEN_HAT, 0.32, 2);
    }
  }
  // Every note of the arrangement, and where each block starts.
  function formLoop(song) {
    const layout = formLayout(song), events = [];
    for (const item of layout) {
      const b = item.block, e = b.e, pi = b.p;
      const prog = song.p[pi];
      if (!prog || !prog.c.length) continue;
      const vel = [0, 0.42, 0.5, 0.56, 0.62, 0.68][e];
      // Keys: held chords at low energy, struck again each bar from 4, an octave fuller at 5.
      const keys = chordEvents(song, pi, item.s, item.l, vel);
      for (const k of keys) {
        if (e >= 4 && k.l > BAR) {
          for (let s = 0; s < k.l; s += BAR) events.push(Object.assign({}, k, { s: k.s + s, l: Math.min(BAR, k.l - s), v: k.v * (s ? 0.85 : 1) }));
        } else events.push(k);
      }
      if (e >= 5) {
        const tl = timeline(song, pi), total = progSteps(prog);
        for (let base = 0; base < item.l; base += total) for (const c of tl) {
          if (base + c.s >= item.l) break;
          const top = c.upper[c.upper.length - 1] + 12;
          for (let s = 0; s < Math.min(c.l, item.l - base - c.s); s += BAR) events.push({ s: item.s + base + c.s + s, l: Math.min(BAR, c.l - s), n: top, v: vel * 0.6, ch: 'keys' });
        }
      }
      // Bass: the chord's bass note an octave down, longer notes at low energy.
      if (e >= 2) {
        const tl = timeline(song, pi), total = progSteps(prog);
        const every = e === 2 ? BAR : e === 3 ? 8 : e === 4 ? 4 : 2;
        for (let base = 0; base < item.l; base += total) for (const c of tl) {
          if (base + c.s >= item.l) break;
          const len = Math.min(c.l, item.l - base - c.s);
          const n = c.bass - 12;
          for (let s = 0; s < len; s += every) events.push({ s: item.s + base + c.s + s, l: Math.min(every, len - s) * (e >= 4 ? 0.8 : 1), n: e >= 5 && (s / every) % 2 ? n + 12 : n, v: 0.75, ch: 'bass' });
        }
      }
      if (b.m && prog.n.length) events.push(...melodyEvents(song, pi, item.s, item.l, 0.5 + 0.08 * e));
      const bars = b.b;
      for (let bar = 0; bar < bars; bar++) drumBar(events, item.s + bar * BAR, e, b.k, bar, bars);
      if ((b.k === 'drop' || b.k === 'chorus') && e >= 4) events.push({ s: item.s, l: 8, n: CRASH, v: 0.55, ch: 'drums' });
    }
    return { length: formSteps(song), events, layout };
  }

  // ---------- MIDI ----------

  function keySignature(song) {
    if (!['major', 'minor', 'harmonicMinor'].includes(song.m)) return {};
    const notes = T.scaleNotes(song.k, song.m === 'harmonicMinor' ? 'minor' : song.m);
    return { keySharps: notes.reduce((a, n) => a + n.acc, 0), minor: song.m !== 'major' };
  }
  function midiTracks(events) {
    const parts = [
      { ch: 'keys', name: 'Chords', channel: 0, program: 4 },
      { ch: 'lead', name: 'Melody', channel: 1, program: 4 },
      { ch: 'bass', name: 'Bass', channel: 2, program: 33 },
      { ch: 'drums', name: 'Drums', channel: 9 }
    ];
    return parts.map((p) => {
      // One note per pitch at a time: a note that would overlap itself is cut where the next starts.
      const notes = events.filter((e) => e.ch === p.ch).map((e) => ({ s: e.s, l: e.l, n: e.n, v: e.v })).sort((a, b) => a.s - b.s);
      const lastByPitch = new Map(), kept = [];
      for (const n of notes) {
        const prev = lastByPitch.get(n.n);
        if (prev && prev.s === n.s) { prev.v = Math.max(prev.v, n.v); prev.l = Math.max(prev.l, n.l); continue; }
        if (prev && prev.s + prev.l > n.s) prev.l = n.s - prev.s;
        lastByPitch.set(n.n, n); kept.push(n);
      }
      return { name: p.name, channel: p.channel, program: p.program, notes: kept };
    }).filter((t) => t.notes.length);
  }
  function toMidi(M, song, loop, name) {
    return M.write(Object.assign({ tempo: song.t, name, tracks: midiTracks(loop.events) }, keySignature(song)));
  }

  return {
    BAR, MAX_SLOTS, PROG_NAMES, BLOCKS, BLOCK_ORDER, ENERGY_TEXT, TEMPLATES,
    slot, defaultSong, blockFrom, encode, decode, sanitise, fromRecipe, parseNote, parseKey,
    progSteps, timeline, chordAt, chordEvents, melodyEvents, chordLoop, melodyLoop,
    formLayout, formSteps, formSeconds, formLoop, midiTracks, toMidi, keySignature
  };
});
