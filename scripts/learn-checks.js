#!/usr/bin/env node
// Checks for the Learn section's theory, song and MIDI helpers (assets/learn/*.js).
//   node scripts/learn-checks.js            run every check
//   node scripts/learn-checks.js file.mid   also read a downloaded MIDI file and list its tracks
'use strict';
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const T = require(path.join(__dirname, '../assets/learn/theory.js'));
const S = require(path.join(__dirname, '../assets/learn/song.js'));
const M = require(path.join(__dirname, '../assets/learn/midi.js'));

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (e) { console.error('FAIL ' + name + '\n  ' + e.message); process.exitCode = 1; }
}
const names = (arr) => arr.map((n) => n.name).join(' ');
const PC = { C: 0, 'C♯': 1, 'D♭': 1, D: 2, 'D♯': 3, 'E♭': 3, E: 4, F: 5, 'F♯': 6, 'G♭': 6, G: 7, 'G♯': 8, 'A♭': 8, A: 9, 'A♯': 10, 'B♭': 10, B: 11 };

// ---------- Scales ----------
check('C major scale', () => assert.strictEqual(names(T.scaleNotes(0, 'major')), 'C D E F G A B'));
check('A natural minor', () => assert.strictEqual(names(T.scaleNotes(9, 'minor')), 'A B C D E F G'));
check('E flat major', () => assert.strictEqual(names(T.scaleNotes(3, 'major')), 'E♭ F G A♭ B♭ C D'));
check('D flat major (not C sharp)', () => assert.strictEqual(names(T.scaleNotes(1, 'major')), 'D♭ E♭ F G♭ A♭ B♭ C'));
check('F sharp major', () => assert.strictEqual(names(T.scaleNotes(6, 'major')), 'F♯ G♯ A♯ B C♯ D♯ E♯'));
check('C sharp minor', () => assert.strictEqual(names(T.scaleNotes(1, 'minor')), 'C♯ D♯ E F♯ G♯ A B'));
check('G sharp minor (not A flat)', () => assert.strictEqual(names(T.scaleNotes(8, 'minor')), 'G♯ A♯ B C♯ D♯ E F♯'));
check('B flat minor', () => assert.strictEqual(names(T.scaleNotes(10, 'minor')), 'B♭ C D♭ E♭ F G♭ A♭'));
check('D Dorian', () => assert.strictEqual(names(T.scaleNotes(2, 'dorian')), 'D E F G A B C'));
check('E Phrygian', () => assert.strictEqual(names(T.scaleNotes(4, 'phrygian')), 'E F G A B C D'));
check('F Lydian', () => assert.strictEqual(names(T.scaleNotes(5, 'lydian')), 'F G A B C D E'));
check('G Mixolydian', () => assert.strictEqual(names(T.scaleNotes(7, 'mixolydian')), 'G A B C D E F'));
check('A harmonic minor', () => assert.strictEqual(names(T.scaleNotes(9, 'harmonicMinor')), 'A B C D E F G♯'));
check('C harmonic minor', () => assert.strictEqual(names(T.scaleNotes(0, 'harmonicMinor')), 'C D E♭ F G A♭ B'));
check('C Dorian', () => assert.strictEqual(names(T.scaleNotes(0, 'dorian')), 'C D E♭ F G A B♭'));
check('every key and mode: seven letters, right pitches', () => {
  for (const m of T.MODE_ORDER) for (let k = 0; k < 12; k++) {
    const n = T.scaleNotes(k, m);
    assert.strictEqual(new Set(n.map((x) => x.letter)).size, 7, m + ' ' + k + ' letters');
    n.forEach((x, d) => assert.strictEqual(x.pc, (k + T.MODES[m].steps[d]) % 12, m + ' ' + k + ' degree ' + d));
    assert.ok(n.every((x) => Math.abs(x.acc) <= 2));
  }
});
check('modes are rotations of the major scale (harmonic minor aside)', () => {
  const major = T.MODES.major.steps;
  const rot = { dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, minor: 5 };
  for (const m in rot) {
    const r = rot[m];
    const steps = major.map((_, i) => (major[(i + r) % 7] - major[r] + 12) % 12);
    assert.deepStrictEqual(T.MODES[m].steps, steps, m);
  }
});

// ---------- Diatonic chords: numerals, names, spellings ----------
function row(key, mode, sev) {
  return [0, 1, 2, 3, 4, 5, 6].map((d) => T.resolve({ t: 'd', d }, key, mode, sev));
}
const nums = (r) => r.map((c) => c.numeral).join(' ');
const chordNames = (r) => r.map((c) => c.name).join(' ');
check('C major triads', () => {
  const r = row(0, 'major', false);
  assert.strictEqual(nums(r), 'I ii iii IV V vi vii°');
  assert.strictEqual(chordNames(r), 'C Dm Em F G Am Bdim');
});
check('C major sevenths', () => {
  const r = row(0, 'major', true);
  assert.strictEqual(nums(r), 'Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7');
  assert.strictEqual(chordNames(r), 'Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7♭5');
});
check('A minor triads', () => {
  const r = row(9, 'minor', false);
  assert.strictEqual(nums(r), 'i ii° III iv v VI VII');
  assert.strictEqual(chordNames(r), 'Am Bdim C Dm Em F G');
});
check('A minor sevenths', () => assert.strictEqual(nums(row(9, 'minor', true)), 'i7 iiø7 IIImaj7 iv7 v7 VImaj7 VII7'));
check('D Dorian triads', () => {
  const r = row(2, 'dorian', false);
  assert.strictEqual(nums(r), 'i ii III IV v ♯vi° VII');
  // vi° in Dorian counts from natural minor: its sixth is raised.
  assert.strictEqual(chordNames(r), 'Dm Em F G Am Bdim C');
});
check('Dorian vi° is written ♯vi°', () => assert.strictEqual(T.resolve({ t: 'd', d: 5 }, 2, 'dorian', false).numeral, '♯vi°'));
check('E Phrygian', () => {
  const r = row(4, 'phrygian', false);
  assert.strictEqual(nums(r), 'i ♭II III iv v° VI vii');
  assert.strictEqual(chordNames(r), 'Em F G Am Bdim C Dm');
});
check('F Lydian', () => {
  const r = row(5, 'lydian', false);
  assert.strictEqual(nums(r), 'I II iii ♯iv° V vi vii');
  assert.strictEqual(chordNames(r), 'F G Am Bdim C Dm Em');
});
check('G Mixolydian', () => {
  const r = row(7, 'mixolydian', false);
  assert.strictEqual(nums(r), 'I ii iii° IV v vi ♭VII');
  assert.strictEqual(chordNames(r), 'G Am Bdim C Dm Em F');
});
check('A harmonic minor', () => {
  assert.strictEqual(nums(row(9, 'harmonicMinor', false)), 'i ii° III+ iv V VI vii°');
  assert.strictEqual(chordNames(row(9, 'harmonicMinor', false)), 'Am Bdim C+ Dm E F G♯dim');
  assert.strictEqual(nums(row(9, 'harmonicMinor', true)), 'i(maj7) iiø7 III+maj7 iv7 V7 VImaj7 vii°7');
  assert.strictEqual(chordNames(row(9, 'harmonicMinor', true)), 'Am(maj7) Bm7♭5 C+maj7 Dm7 E7 Fmaj7 G♯dim7');
});
check('chord tones spelled by letter', () => {
  const tones = (slot, k, m, sev) => T.resolve(slot, k, m, sev).tones.map((t) => t.name).join(' ');
  assert.strictEqual(tones({ t: 'd', d: 2 }, 3, 'major', false), 'G B♭ D');          // iii in E flat
  assert.strictEqual(tones({ t: 'd', d: 6 }, 0, 'harmonicMinor', true), 'B D F A♭'); // vii°7 in C minor
  assert.strictEqual(tones({ t: 'd', d: 4 }, 1, 'minor', false), 'G♯ B D♯');         // v in C sharp minor
  assert.strictEqual(tones({ t: 'd', d: 6 }, 6, 'major', false), 'E♯ G♯ B');         // vii° in F sharp
  assert.strictEqual(tones({ t: 'd', d: 4 }, 8, 'harmonicMinor', true), 'D♯ F𝄪 A♯ C♯'); // V7 in G sharp minor
  assert.strictEqual(tones({ t: 'd', d: 0, x: '6' }, 0, 'minor', false), 'C E♭ G A');
  assert.strictEqual(tones({ t: 'd', d: 4, x: 'sus4' }, 0, 'major', false), 'G C D');
});
check('every diatonic chord in every key: pitches match the scale, letters stack in thirds', () => {
  for (const m of T.MODE_ORDER) for (let k = 0; k < 12; k++) for (const sev of [false, true]) {
    const scale = T.scaleNotes(k, m);
    for (let d = 0; d < 7; d++) {
      const c = T.resolve({ t: 'd', d }, k, m, sev);
      const want = [0, 2, 4, 6].slice(0, sev ? 4 : 3).map((i) => scale[(d + i) % 7].name);
      assert.strictEqual(c.tones.map((t) => t.name).join(' '), want.join(' '), m + ' key ' + k + ' degree ' + d + (sev ? ' 7' : ''));
    }
  }
});
check('functions', () => {
  assert.strictEqual(row(0, 'major', false).map((c) => c.func).join(''), 'TSTSDTD');
  assert.strictEqual(row(9, 'minor', false).map((c) => c.func).join(''), 'TSTSDSD');
});

// ---------- Borrowed chords ----------
check('C major borrows from C minor', () => {
  const p = T.palette(0, 'major', false);
  assert.strictEqual(p.borrowFrom, 'minor');
  const b = p.borrowed.map((s) => T.resolve(s, 0, 'major', false));
  assert.strictEqual(nums(b), 'i ii° ♭III iv v ♭VI ♭VII');
  assert.strictEqual(chordNames(b), 'Cm Ddim E♭ Fm Gm A♭ B♭');
});
check('A minor borrows from A major', () => {
  const b = T.palette(9, 'minor', false).borrowed.map((s) => T.resolve(s, 9, 'minor', false));
  assert.strictEqual(nums(b), 'I ii ♯iii IV V ♯vi vii°');
  assert.strictEqual(chordNames(b), 'A Bm C♯m D E F♯m G♯dim');
});
check('the leading-note chord in minor reads vii°', () => {
  const b = T.palette(9, 'minor', false, 'harmonicMinor').borrowed.map((s) => T.resolve(s, 9, 'minor', false));
  assert.strictEqual(nums(b), 'III+ V vii°');
});
check('C major borrows sevenths from minor', () => {
  const b = T.palette(0, 'major', true).borrowed.map((s) => T.resolve(s, 0, 'major', true));
  assert.strictEqual(chordNames(b), 'Cm7 Dm7♭5 E♭maj7 Fm7 Gm7 A♭maj7 B♭7');
});
check('borrowed chords spelled with the source mode (E flat major borrows from E flat minor)', () => {
  const b = T.palette(3, 'major', false).borrowed.map((s) => T.resolve(s, 3, 'major', false));
  assert.strictEqual(chordNames(b), 'E♭m Fdim G♭ A♭m B♭m C♭ D♭');
});

// ---------- Secondary dominants ----------
check('C major secondary dominants (triads)', () => {
  const s = T.palette(0, 'major', false).secondary.map((x) => T.resolve(x, 0, 'major', false));
  assert.strictEqual(nums(s), 'V/ii V/iii V/V V/vi');
  assert.strictEqual(chordNames(s), 'A B D E');
});
check('C major secondary dominants (sevenths)', () => {
  const s = T.palette(0, 'major', true).secondary.map((x) => T.resolve(x, 0, 'major', true));
  assert.strictEqual(nums(s), 'V7/ii V7/iii V7/IV V7/V V7/vi');
  assert.strictEqual(chordNames(s), 'A7 B7 C7 D7 E7');
  assert.strictEqual(s[1].tones.map((t) => t.name).join(' '), 'B D♯ F♯ A');
});
check('C minor secondary dominants', () => {
  const s = T.palette(0, 'minor', true).secondary.map((x) => T.resolve(x, 0, 'minor', true));
  // V7/III is B flat 7, already minor's own VII7, so it isn't listed twice.
  assert.strictEqual(nums(s), 'V7/iv V7/v V7/VI V7/VII');
  assert.strictEqual(chordNames(s), 'C7 D7 E♭7 F7');
});
check('a secondary dominant is the major chord a fifth above its target', () => {
  for (const m of T.MODE_ORDER) for (let k = 0; k < 12; k++) for (const x of T.palette(k, m, true).secondary) {
    const c = T.resolve(x, k, m, true);
    const tg = T.resolve({ t: 'd', d: x.d }, k, m, false);
    assert.strictEqual((c.tones[0].pc - tg.tones[0].pc + 12) % 12, 7);
    assert.strictEqual(c.q, '7');
    // Its third is the leading note of the target, spelled a letter below it.
    assert.strictEqual((tg.tones[0].pc - c.tones[1].pc + 12) % 12, 1);
    assert.strictEqual((T.LETTERS.indexOf(tg.tones[0].name[0]) - T.LETTERS.indexOf(c.tones[1].name[0]) + 7) % 7, 1);
  }
});

// ---------- Numerals read back ----------
check('every palette chord reads back from its numeral', () => {
  for (const m of T.MODE_ORDER) for (const sev of [false, true]) {
    for (const bf of [undefined].concat(T.MODE_ORDER)) {
      const p = T.palette(0, m, sev, bf);
      for (const s of p.diatonic.concat(p.borrowed, p.secondary)) {
        const c = T.resolve(s, 0, m, sev);
        const back = T.resolve(T.parseNumeral(c.numeral, m), 0, m, sev);
        assert.strictEqual(back.name, c.name, m + ' ' + c.numeral);
      }
    }
  }
});
check('presets parse into the chords they name', () => {
  const want = {
    'I–V–vi–IV': 'C G Am F', 'ii–V–I': 'Dm7 G7 Cmaj7 Cmaj7', 'i–VI–III–VII': 'Cm A♭ E♭ B♭',
    'i–VII–VI–V': 'Cm B♭ A♭ G', 'i–i(maj7)–i7–i6': 'Cm Cm(maj7) Cm7 Cm6', 'I–IV–iv–I': 'C F Fm C',
    'I–♭VI–♭VII–I': 'C A♭ B♭ C', 'i–IV (Dorian)': 'Cm F Cm F', 'i–♭II (Phrygian)': 'Cm D♭ Cm D♭',
    'I–II (Lydian)': 'C D C D', 'I–♭VII–IV–I (Mixolydian)': 'C B♭ F C', 'I–V7/ii–ii–V7': 'C A7 Dm G7'
  };
  for (const p of T.PRESETS) {
    const chords = T.parseProgression(p.prog, p.mode).map((s) => T.resolve(s, 0, p.mode, !!p.sev));
    if (want[p.name]) assert.strictEqual(chordNames(chords), want[p.name], p.name);
    assert.ok(chords.every((c) => c.src !== 'custom'), p.name + ' has a custom chord');
  }
});
check('V7 in minor is borrowed from harmonic minor', () => {
  const s = T.parseNumeral('V7', 'minor');
  assert.deepStrictEqual([s.t, s.m], ['b', 'harmonicMinor']);
});

// ---------- Suggestions ----------
check('after V comes I first', () => {
  const s = T.suggest([{ t: 'd', d: 4 }], 0, 'major', false);
  assert.strictEqual(s[0].chord.numeral, 'I');
  assert.ok(s[0].why.length > 10);
});
check('after a secondary dominant comes its target', () => {
  const s = T.suggest([{ t: 'd', d: 0 }, { t: 's', d: 5 }], 0, 'major', false);
  assert.strictEqual(s[0].chord.numeral, 'vi');
});
check('empty progression starts at home', () => assert.strictEqual(T.suggest([], 0, 'minor', false)[0].chord.numeral, 'i'));
check('Dorian suggests its IV', () => assert.ok(T.suggest([{ t: 'd', d: 0 }], 2, 'dorian', false).some((x) => x.chord.numeral === 'IV')));

// ---------- Voicing ----------
check('voicings hold the chord tones', () => {
  for (const style of ['close', 'open', 'spread']) for (let inv = 0; inv < 3; inv++) {
    const v = T.voice([0, 4, 7], inv, style, null);
    assert.deepStrictEqual([...new Set(v.upper.map((n) => n % 12))].sort((a, b) => a - b), [0, 4, 7], style);
    assert.strictEqual(v.bass % 12, [0, 4, 7][inv]);
    assert.ok(v.upper.every((n, i) => i === 0 || n > v.upper[i - 1]));
  }
});
check('the upper voices stay above the bass', () => {
  const s = S.fromRecipe({ key: 'C', mode: 'minor', prog: 'i i(maj7) i7 i6 iv VII III VI' });
  for (const lead of [0, 1]) { s.vl = lead; for (const c of S.timeline(s, 0)) assert.ok(c.upper[0] > c.bass, c.chord.name); }
});
check('smooth voice leading moves little', () => {
  const a = T.voice([0, 4, 7], 0, 'close', null);          // C
  const b = T.voice([5, 9, 0], 0, 'close', a.upper);       // F: C stays, E-F, G-A
  const moved = b.upper.reduce((s, n, i) => s + Math.abs(n - a.upper[i]), 0);
  assert.ok(moved <= 3, 'moved ' + moved);
});

// ---------- Note names ----------
check('note names in keys', () => {
  assert.strictEqual(T.noteNameInKey(60, 0, 'major'), 'C4');
  assert.strictEqual(T.noteNameInKey(61, 0, 'major'), 'D♭4');
  assert.strictEqual(T.noteNameInKey(66, 0, 'major'), 'F♯4');
  assert.strictEqual(T.noteNameInKey(71, 0, 'minor'), 'B4');
  assert.strictEqual(T.noteNameInKey(65, 6, 'major'), 'E♯4');
  assert.strictEqual(T.noteNameInKey(70, 3, 'major'), 'B♭4');
});

// ---------- Moving in the scale ----------
check('scale steps', () => {
  assert.strictEqual(T.moveInScale(64, 1, 0, 'major'), 65);   // E up a step: F
  assert.strictEqual(T.moveInScale(71, 1, 0, 'major'), 72);   // B up: C
  assert.strictEqual(T.moveInScale(60, -1, 0, 'major'), 59);  // C down: B
  assert.strictEqual(T.moveInScale(60, 7, 0, 'minor'), 72);   // an octave
  assert.strictEqual(T.moveInScale(63, 2, 0, 'minor'), 67);   // E flat up two: G
  assert.strictEqual(T.moveInScale(61, 1, 0, 'major'), 63);   // C sharp up: D sharp (stays chromatic)
  for (const m of T.MODE_ORDER) for (let n = 40; n < 90; n++) for (let k = 0; k < 12; k++)
    assert.strictEqual(T.fromScaleIndex(T.scaleIndex(n, k, m), k, m), n);
});
check('tension against a chord', () => {
  const C = [0, 4, 7];
  assert.strictEqual(T.tension(64, C, 0, 'major'), 0); // E
  assert.strictEqual(T.tension(62, C, 0, 'major'), 1); // D
  assert.strictEqual(T.tension(65, C, 0, 'major'), 2); // F, a half step over E
  assert.strictEqual(T.tension(63, C, 0, 'major'), 3); // E flat
});

// ---------- Song ----------
check('song survives the address', () => {
  const s = S.defaultSong();
  assert.deepStrictEqual(S.decode(S.encode(s)), S.sanitise(s));
});
check('a broken address gives nothing', () => assert.strictEqual(S.decode('!!!'), null));
check('recipe', () => {
  const s = S.fromRecipe({ key: 'A', mode: 'minor', prog: 'i VI III VII', bars: 2, mel: '0:4:A4 4:4:C5', melBars: 2 });
  assert.strictEqual(s.k, 9);
  assert.strictEqual(S.timeline(s, 0).map((c) => c.chord.name).join(' '), 'Am F C G');
  assert.strictEqual(S.progSteps(s.p[0]), 128);
  assert.deepStrictEqual(s.p[0].n, [[0, 4, 69], [4, 4, 72]]);
});
check('chord loop: every chord sounds once for its length', () => {
  const s = S.defaultSong();
  const loop = S.chordLoop(s, 0);
  assert.strictEqual(loop.length, 64);
  const starts = [...new Set(loop.events.map((e) => e.s))];
  assert.deepStrictEqual(starts, [0, 16, 32, 48]);
});
check('form: length and seconds', () => {
  const s = S.defaultSong();
  assert.strictEqual(S.formSteps(s), 64 * 16);
  assert.strictEqual(Math.round(S.formSeconds(s)), Math.round(64 * 4 * 60 / 96));
  const loop = S.formLoop(s);
  assert.ok(loop.events.length > 100);
  assert.ok(loop.events.every((e) => e.s >= 0 && e.s < loop.length && e.l > 0 && e.n >= 0 && e.n < 128));
});

// ---------- MIDI ----------
check('variable-length quantities', () => {
  assert.deepStrictEqual(M.vlq(0), [0]);
  assert.deepStrictEqual(M.vlq(127), [0x7f]);
  assert.deepStrictEqual(M.vlq(128), [0x81, 0x00]);
  assert.deepStrictEqual(M.vlq(0x3fff), [0xff, 0x7f]);
  assert.deepStrictEqual(M.vlq(0x200000), [0x81, 0x80, 0x80, 0x00]);
});
check('MIDI file: header, track lengths and notes read back', () => {
  const s = S.defaultSong();
  const loop = S.formLoop(s);
  const bytes = S.toMidi(M, s, loop, 'Test');
  assert.strictEqual(String.fromCharCode(...bytes.slice(0, 4)), 'MThd');
  assert.deepStrictEqual([...bytes.slice(4, 14)], [0, 0, 0, 6, 0, 1, 0, 5, 1, 0xe0]); // format 1, 5 tracks, 480 ppq
  const f = M.read(bytes);
  assert.strictEqual(f.format, 1);
  assert.strictEqual(f.division, 480);
  assert.deepStrictEqual(f.tracks.map((t) => t.name), ['Test', 'Chords', 'Melody', 'Bass', 'Drums']);
  const tempo = f.tracks[0].events.find((e) => e.meta === 0x51).data;
  assert.strictEqual((tempo[0] << 16) | (tempo[1] << 8) | tempo[2], Math.round(60000000 / 96));
  const drums = f.tracks[4].notes;
  assert.ok(drums.every((n) => n.channel === 9));
  const chords = f.tracks[1].notes;
  assert.ok(chords.some((n) => n.on === 0));
  const last = Math.max(...f.tracks.flatMap((t) => t.notes.map((n) => n.off)));
  assert.ok(last <= S.formSteps(s) * 120, 'notes end inside the song');
});
check('MIDI chord loop: one note per pitch at a time', () => {
  const s = S.fromRecipe({ key: 'C', mode: 'major', prog: 'I I I I', bars: 1 });
  const f = M.read(S.toMidi(M, s, S.chordLoop(s, 0), 'Loop'));
  assert.strictEqual(f.tracks[1].notes.length, 16);
  const sig = f.tracks[0].events.find((e) => e.meta === 0x59).data;
  assert.deepStrictEqual([...sig], [0, 0]);
});
check('key signature: E flat major has three flats; A minor none', () => {
  assert.strictEqual(S.keySignature({ k: 3, m: 'major' }).keySharps, -3);
  assert.strictEqual(S.keySignature({ k: 9, m: 'minor' }).keySharps, 0);
  assert.strictEqual(S.keySignature({ k: 4, m: 'major' }).keySharps, 4);
});

const file = process.argv[2];
if (file) {
  const f = M.read(new Uint8Array(fs.readFileSync(file)));
  console.log(file + ': format ' + f.format + ', ' + f.division + ' ticks a beat');
  for (const t of f.tracks) console.log('  ' + (t.name || '(no name)') + ': ' + t.notes.length + ' notes');
}
console.log(passed + ' checks passed' + (process.exitCode ? ', some failed' : ''));
