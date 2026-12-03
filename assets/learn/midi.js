/* ==========================================================================
   Learn: Standard MIDI File writer (and a reader, for the checks)
   Format 1, 480 ticks a quarter note: a conductor track (tempo, 4/4, the key)
   then one track per part. Events come in sixteenth-note steps.
   ========================================================================== */
(function (root, factory) {
  const M = factory();
  if (typeof module === 'object' && module.exports) module.exports = M;
  else root.RALearnMidi = M;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PPQ = 480;
  const TICKS_PER_STEP = PPQ / 4;

  function vlq(n) {
    n = Math.max(0, Math.round(n));
    const bytes = [n & 0x7f];
    while ((n >>= 7)) bytes.unshift((n & 0x7f) | 0x80);
    return bytes;
  }
  function text(s) { return Array.from(new TextEncoder().encode(s)); }
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function u16(n) { return [(n >> 8) & 255, n & 255]; }

  function chunk(type, data) {
    return text(type).concat(u32(data.length), data);
  }

  // events: [{ tick, order, bytes }] -> track bytes with delta times and the end of the track.
  function trackData(events) {
    events.sort((a, b) => a.tick - b.tick || a.order - b.order);
    const out = [];
    let t = 0;
    for (const e of events) {
      out.push(...vlq(e.tick - t), ...e.bytes);
      t = e.tick;
    }
    out.push(0, 0xff, 0x2f, 0);
    return out;
  }
  function meta(tick, type, data) {
    return { tick, order: 0, bytes: [0xff, type, ...vlq(data.length), ...data] };
  }

  // song: { tempo, name, keySharps (-7..7), minor, tracks: [{ name, channel, program, notes: [{ s, l, n, v }] }] }
  // s and l in sixteenth steps, v 0..1.
  function write(song) {
    const conductor = [
      meta(0, 0x03, text(song.name || 'Robotic Audio Learn')),
      meta(0, 0x51, [(Math.round(60000000 / song.tempo) >> 16) & 255, (Math.round(60000000 / song.tempo) >> 8) & 255, Math.round(60000000 / song.tempo) & 255]),
      meta(0, 0x58, [4, 2, 24, 8])
    ];
    if (song.keySharps !== undefined) conductor.push(meta(0, 0x59, [song.keySharps & 255, song.minor ? 1 : 0]));
    const chunks = [chunk('MTrk', trackData(conductor))];
    for (const tr of song.tracks) {
      const ch = tr.channel & 15;
      const ev = [meta(0, 0x03, text(tr.name))];
      if (tr.program !== undefined) ev.push({ tick: 0, order: 1, bytes: [0xc0 | ch, tr.program & 127] });
      for (const n of tr.notes) {
        const on = Math.round(n.s * TICKS_PER_STEP);
        const off = Math.max(on + 1, Math.round((n.s + n.l) * TICKS_PER_STEP) - 1);
        const vel = Math.max(1, Math.min(127, Math.round((n.v === undefined ? 0.8 : n.v) * 127)));
        ev.push({ tick: on, order: 3, bytes: [0x90 | ch, n.n & 127, vel] });
        ev.push({ tick: off, order: 2, bytes: [0x80 | ch, n.n & 127, 64] });
      }
      chunks.push(chunk('MTrk', trackData(ev)));
    }
    const header = chunk('MThd', [...u16(1), ...u16(chunks.length), ...u16(PPQ)]);
    return new Uint8Array(header.concat(...chunks));
  }

  // A strict reader: throws on anything malformed. Returns { format, division, tracks: [{ name, notes, events }] }.
  function read(bytes) {
    let p = 0;
    const need = (n) => { if (p + n > bytes.length) throw new Error('File ends early at ' + p); };
    const str = (n) => { need(n); const s = String.fromCharCode(...bytes.slice(p, p + n)); p += n; return s; };
    const num = (n) => { need(n); let v = 0; for (let i = 0; i < n; i++) v = (v << 8) | bytes[p++]; return v >>> 0; };
    const readVlq = (end) => { let v = 0, b; do { if (p >= end) throw new Error('Bad length'); b = bytes[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
    if (str(4) !== 'MThd') throw new Error('No MThd');
    if (num(4) !== 6) throw new Error('Header length not 6');
    const format = num(2), ntrks = num(2), division = num(2);
    const tracks = [];
    for (let t = 0; t < ntrks; t++) {
      if (str(4) !== 'MTrk') throw new Error('No MTrk for track ' + t);
      const len = num(4);
      const end = p + len;
      if (end > bytes.length) throw new Error('Track ' + t + ' longer than the file');
      let tick = 0, status = 0, ended = false, name = '';
      const open = new Map(), notes = [], events = [];
      while (p < end) {
        tick += readVlq(end);
        let b = bytes[p];
        if (b & 0x80) { status = b; p++; } else if (!status) throw new Error('Running status without status');
        const type = status & 0xf0;
        if (status === 0xff) {
          const mt = bytes[p++]; const ml = readVlq(end); const data = bytes.slice(p, p + ml); p += ml;
          events.push({ tick, meta: mt, data });
          if (mt === 0x03) name = String.fromCharCode(...data);
          if (mt === 0x2f) { ended = true; if (p !== end) throw new Error('Data after end of track'); }
        } else if (status === 0xf0 || status === 0xf7) {
          const l = readVlq(end); p += l;
        } else if (type === 0xc0 || type === 0xd0) {
          events.push({ tick, status, data: [bytes[p++]] });
        } else {
          const a = bytes[p++], v = bytes[p++];
          if (a > 127 || v > 127) throw new Error('Data byte over 127');
          events.push({ tick, status, data: [a, v] });
          const key = (status & 15) + ':' + a;
          if (type === 0x90 && v > 0) {
            if (open.has(key)) throw new Error('Note ' + a + ' started twice at ' + tick);
            open.set(key, tick);
          } else if (type === 0x80 || (type === 0x90 && v === 0)) {
            if (!open.has(key)) throw new Error('Note off without note on: ' + a + ' at ' + tick);
            notes.push({ channel: status & 15, n: a, on: open.get(key), off: tick });
            open.delete(key);
          }
        }
      }
      if (p !== end) throw new Error('Track ' + t + ' length wrong');
      if (!ended) throw new Error('Track ' + t + ' has no end');
      if (open.size) throw new Error('Track ' + t + ' leaves notes on');
      tracks.push({ name, notes, events });
    }
    if (p !== bytes.length) throw new Error('Bytes after the last track');
    return { format, division, tracks };
  }

  function download(bytes, filename) {
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return { PPQ, TICKS_PER_STEP, write, read, download, vlq };
});
