/* ==========================================================================
   Learn: the three tools (chord lab, melody sketcher, song structure planner)
   Each <div class="lt" data-tool="chords|melody|structure"> becomes a tool.
   On its own page (data-page) it keeps the song in the address and shares it
   with the other two; in a lesson (data-recipe) it starts from the lesson's
   example and keeps its own copy.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.RALearnTheory, S = window.RALearnSong, A = window.RALearnAudio, M = window.RALearnMidi;
  const BAR = S.BAR;
  const TOOL_URL = { chords: '/learn/tools/chords/', melody: '/learn/tools/melody/', structure: '/learn/tools/structure/' };
  const STORE_KEY = 'ra-learn-song';
  let uid = 0;

  // ---------- Small helpers ----------

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const copy = (o) => JSON.parse(JSON.stringify(o));
  function fmtTime(sec) { const m = Math.floor(sec / 60), s = Math.round(sec % 60); return m + ':' + String(s === 60 ? 59 : s).padStart(2, '0'); }

  function segmented(label, options, value, onChange, extraClass) {
    return h('div', { class: 'lt-seg ' + (extraClass || ''), role: 'group', 'aria-label': label },
      options.map((o) => h('button', {
        type: 'button', class: 'lt-seg__btn', 'aria-pressed': String(o.value === value), title: o.title || null,
        onclick: () => { if (o.value !== value) onChange(o.value); }
      }, o.label)));
  }
  function select(label, options, value, onChange, cls) {
    const id = 'lt-s' + (++uid);
    const s = h('select', { id, class: 'lt-select', onchange: (e) => onChange(e.target.value) },
      options.map((o) => o.group ? h('optgroup', { label: o.group }, o.items.map((i) => h('option', { value: i.value, selected: i.value === value }, i.label)))
        : h('option', { value: o.value, selected: o.value === value }, o.label)));
    return h('label', { class: 'lt-field ' + (cls || ''), for: id }, h('span', { class: 'lt-field__label' }, label), s);
  }
  function button(label, onClick, opts) {
    opts = opts || {};
    return h('button', { type: 'button', class: 'lt-btn ' + (opts.cls || ''), onclick: onClick, title: opts.title || null, 'aria-label': opts.aria || null, disabled: opts.disabled || false, 'aria-pressed': opts.pressed === undefined ? null : String(opts.pressed) }, label);
  }
  function stepper(label, value, fmt, onChange, min, max, step) {
    const id = 'lt-n' + (++uid);
    const input = h('input', { id, class: 'lt-num', type: 'number', min, max, step: step || 1, value, inputmode: 'numeric',
      onchange: (e) => { const v = clamp(parseFloat(e.target.value) || value, min, max); onChange(v); } });
    return h('div', { class: 'lt-field lt-stepper' },
      h('label', { class: 'lt-field__label', for: id }, label),
      h('div', { class: 'lt-stepper__box' },
        h('button', { type: 'button', class: 'lt-stepper__b', 'aria-label': 'Less ' + label.toLowerCase(), onclick: () => onChange(clamp(value - (step || 1), min, max)) }, '−'),
        input,
        h('button', { type: 'button', class: 'lt-stepper__b', 'aria-label': 'More ' + label.toLowerCase(), onclick: () => onChange(clamp(value + (step || 1), min, max)) }, '+')),
      fmt ? h('span', { class: 'lt-field__unit' }, fmt) : null);
  }

  const MODE_OPTIONS = T.MODE_ORDER.map((m) => ({ value: m, label: T.MODES[m].name }));
  function keyOptions(mode) {
    return Array.from({ length: 12 }, (_, k) => ({ value: String(k), label: T.keyName(k, mode) }));
  }
  const FUNC_CLASS = { T: 'lt-f--t', S: 'lt-f--s', D: 'lt-f--d' };

  // ---------- The song store ----------

  class Store {
    constructor(song, page) {
      this.song = song;
      this.page = page;
      this.listeners = [];
      this.undo = [];
    }
    on(f) { this.listeners.push(f); }
    // change(fn): fn mutates a copy of the song. opts.undo: remember the old song for Undo.
    change(fn, opts) {
      const next = copy(this.song);
      fn(next);
      if (opts && opts.undo) { this.undo.push(JSON.stringify(this.song)); if (this.undo.length > 60) this.undo.shift(); }
      this.song = S.sanitise(next);
      this.save();
      this.listeners.forEach((f) => f(opts || {}));
    }
    back() {
      if (!this.undo.length) return false;
      this.song = S.sanitise(JSON.parse(this.undo.pop()));
      this.save();
      this.listeners.forEach((f) => f({}));
      return true;
    }
    hash() { return '#s=' + S.encode(this.song); }
    save() {
      if (!this.page) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        try { history.replaceState(null, '', location.pathname + location.search + this.hash()); } catch (e) { /* file:// */ }
        try { localStorage.setItem(STORE_KEY, JSON.stringify(this.song)); } catch (e) { /* storage off */ }
        document.querySelectorAll('[data-learn-link]').forEach((a) => { a.href = TOOL_URL[a.dataset.learnLink] + this.hash(); });
      }, 150);
    }
  }
  function songForPage() {
    const m = /[#&]s=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) { const s = S.decode(m[1]); if (s) return s; }
    try { const j = localStorage.getItem(STORE_KEY); if (j) return S.sanitise(JSON.parse(j)); } catch (e) { /* storage off */ }
    return S.defaultSong();
  }

  // ---------- The keyboard ----------

  const BLACK = [1, 3, 6, 8, 10];
  function keyboard(lo, hi, onPress) {
    const el = h('div', { class: 'lt-kb', role: 'group', 'aria-label': 'Keyboard: the notes that sound light up' });
    const whites = [];
    for (let n = lo; n <= hi; n++) if (!BLACK.includes(n % 12)) whites.push(n);
    const w = 100 / whites.length;
    const keys = new Map();
    whites.forEach((n, i) => {
      const k = h('button', { type: 'button', class: 'lt-kb__w', tabindex: '-1', 'aria-hidden': 'true', style: `left:${i * w}%;width:${w}%`, onpointerdown: (e) => { e.preventDefault(); onPress && onPress(n); } },
        n % 12 === 0 ? h('span', { class: 'lt-kb__c' }, 'C' + (Math.floor(n / 12) - 1)) : null);
      keys.set(n, k); el.append(k);
    });
    for (let n = lo; n <= hi; n++) {
      if (!BLACK.includes(n % 12)) continue;
      const left = whites.indexOf(n - 1);
      if (left < 0) continue;
      const k = h('button', { type: 'button', class: 'lt-kb__b', tabindex: '-1', 'aria-hidden': 'true', style: `left:${(left + 1) * w - w * 0.3}%;width:${w * 0.6}%`, onpointerdown: (e) => { e.preventDefault(); onPress && onPress(n); } });
      keys.set(n, k); el.append(k);
    }
    let lit = new Map();
    function light(map) {
      // map: midi -> class ('is-chord', 'is-lead', 'is-bass')
      const key = [...map].join();
      if (key === light.last) return;
      light.last = key;
      for (const [n] of lit) { const k = keys.get(n); if (k) k.className = k.className.replace(/ is-\w+/g, ''); }
      for (const [n, c] of map) { const k = keys.get(n); if (k) k.className += ' ' + c; }
      lit = map;
    }
    return { el, light };
  }

  // ---------- Playing and exporting ----------

  function transportBar(tool, opts) {
    const play = h('button', { type: 'button', class: 'lt-play', 'aria-pressed': 'false', onclick: () => tool.toggle() },
      h('span', { class: 'lt-play__icon', 'aria-hidden': 'true' }), h('span', { class: 'lt-play__text' }, 'Play'));
    tool.transport.onChange((on) => {
      play.setAttribute('aria-pressed', String(!!on));
      play.querySelector('.lt-play__text').textContent = on ? 'Stop' : 'Play';
      tool.root.classList.toggle('is-playing', !!on);
    });
    return play;
  }
  function exportButton(tool, filename, label) {
    return button(label || 'Export MIDI', () => {
      const loop = tool.exportLoop();
      if (!loop.events.length) { tool.say('Nothing to export yet.'); return; }
      M.download(S.toMidi(M, tool.store.song, loop, filename.replace(/\.mid$/, '')), filename);
      tool.say('MIDI file saved: ' + filename);
    }, { cls: 'lt-btn--ghost', title: 'Download a Standard MIDI File to drag into your DAW' });
  }
  function shareButton(tool) {
    if (!tool.page) {
      return h('a', { class: 'lt-btn lt-btn--ghost', href: TOOL_URL[tool.kind] + tool.store.hash(), 'data-open-full': '' }, 'Open in the full tool');
    }
    return button('Copy link', async () => {
      tool.store.save();
      const url = location.origin + location.pathname + tool.store.hash();
      try { await navigator.clipboard.writeText(url); tool.say('Link copied: it opens this exactly as it is now.'); }
      catch (e) { tool.say('Copy the address bar to share this.'); }
    }, { cls: 'lt-btn--ghost', title: 'Copy a link that opens the tool as it is now' });
  }

  class Tool {
    constructor(root, kind) {
      this.root = root; this.kind = kind;
      this.page = root.hasAttribute('data-page');
      let song;
      if (this.page) song = songForPage();
      else {
        let recipe = null;
        try { recipe = JSON.parse(root.dataset.recipe || 'null'); } catch (e) { console.warn('Learn: bad recipe', e); }
        song = S.fromRecipe(recipe);
        this.hide = new Set((recipe && recipe.hide) || []);
      }
      this.hide = this.hide || new Set();
      this.store = new Store(song, this.page);
      this.transport = new A.Transport({ tempo: song.t });
      this.live = h('p', { class: 'lt-status', role: 'status', 'aria-live': 'polite' });
      this.store.on((o) => {
        this.transport.setTempo(this.store.song.t);
        if (this.transport.playing) this.transport.setPattern(this.loop());
        this.render(o);
        const full = this.root.querySelector('[data-open-full]');
        if (full) full.href = TOOL_URL[this.kind] + this.store.hash();
      });
      root.classList.add('lt', 'lt--' + kind);
      root.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
          if (this.store.back()) { e.preventDefault(); this.say('Undone.'); }
        }
      });
      this.frame = this.frame.bind(this);
    }
    say(text) { this.live.textContent = text; clearTimeout(this.sayT); this.sayT = setTimeout(() => { this.live.textContent = ''; }, 4000); }
    async toggle() {
      if (this.transport.playing) { this.transport.stop(); return; }
      try {
        this.transport.setTempo(this.store.song.t);
        const loop = this.loop();
        if (!loop.length || !loop.events.length) { this.say('Add something to play first.'); return; }
        this.transport.setPattern(loop);
        this.transport.loop = this.loops !== false;
        await this.transport.start(this.startStep ? this.startStep() : 0);
        requestAnimationFrame(this.frame);
      } catch (e) { this.say('Sound could not start: ' + e.message); }
    }
    frame() {
      const pos = this.transport.position();
      this.draw(pos);
      if (this.transport.playing) requestAnimationFrame(this.frame);
      else this.draw(-1);
    }
  }

  // =====================================================================
  //  Chord lab
  // =====================================================================

  class ChordLab extends Tool {
    constructor(root) {
      super(root, 'chords');
      this.sel = -1;
      this.kb = keyboard(36, 84, (n) => this.tap(n));
      this.render({});
    }
    get prog() { return this.store.song.p[this.store.song.cp]; }
    loop() { return S.chordLoop(this.store.song, this.store.song.cp); }
    exportLoop() {
      const s = this.store.song, one = S.chordLoop(s, s.cp);
      // Four times round, so it arrives in the DAW as a usable loop.
      const reps = Math.max(1, Math.round(64 / Math.max(1, one.length)));
      const events = [];
      for (let r = 0; r < reps; r++) for (const e of one.events) events.push(Object.assign({}, e, { s: e.s + r * one.length }));
      return { length: one.length * reps, events };
    }
    async tap(n) { await A.ensure(); A.audition('keys', [n], 0.7, 0.8); this.kb.light(new Map([[n, 'is-lead']])); }
    async audition(slotObj) {
      await A.ensure();
      const s = this.store.song;
      const c = T.resolve(slotObj, s.k, s.m, !!s.sv);
      const v = T.voice(c.tones.map((t) => t.pc), slotObj.i || 0, s.vc, null);
      if (!this.transport.playing) {
        A.audition('keys', [v.bass].concat(v.upper), 0.62, 1.4);
        this.showChord(c, v);
      }
    }
    showChord(c, v) {
      const m = new Map();
      m.set(v.bass, 'is-bass');
      v.upper.forEach((n) => m.set(n, 'is-chord'));
      this.kb.light(m);
      this.caption.textContent = '';
      this.caption.append(h('strong', null, c.name), ' ', h('span', { class: 'lt-muted' }, c.numeral + ' · ' + T.FUNCTIONS[c.func].name.toLowerCase() + ' · ' + c.tones.map((t) => t.name).join(' – ')));
    }
    add(slotObj) {
      if (this.sel >= 0 && this.sel < this.prog.c.length) {
        const i = this.sel;
        this.store.change((x) => { const old = x.p[x.cp].c[i]; x.p[x.cp].c[i] = S.slot(slotObj, old.b, 0); }, { undo: true });
        this.say('Slot ' + (i + 1) + ' changed.');
      } else if (this.prog.c.length < S.MAX_SLOTS) {
        this.store.change((x) => { x.p[x.cp].c.push(S.slot(slotObj, 1)); }, { undo: true });
      } else {
        this.say('Eight chords is the most: select a slot to change it.');
      }
      this.audition(slotObj);
    }
    insertAfter(i, slotObj) {
      if (this.prog.c.length >= S.MAX_SLOTS) { this.say('Eight chords is the most: select a slot to change it.'); return; }
      this.store.change((x) => { x.p[x.cp].c.splice(i + 1, 0, S.slot(slotObj, 1)); }, { undo: true });
      if (this.sel >= 0) this.sel = i + 1;
      this.render({});
      this.audition(slotObj);
    }

    render() {
      const s = this.store.song, root = this.root;
      root.textContent = '';
      // Header: key, mode, triads or sevenths, tempo
      root.append(h('div', { class: 'lt-bar' },
        select('Key', keyOptions(s.m), String(s.k), (v) => this.store.change((x) => { x.k = +v; })),
        select('Mode', MODE_OPTIONS, s.m, (v) => this.store.change((x) => { x.m = v; x.bf = ''; })),
        h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Chords'),
          segmented('Chords', [{ value: 0, label: 'Triads' }, { value: 1, label: 'Sevenths' }], s.sv, (v) => this.store.change((x) => { x.sv = v; }))),
        stepper('Tempo', s.t, 'BPM', (v) => this.store.change((x) => { x.t = v; }), 40, 200, 2)));

      // The palette
      const pal = T.palette(s.k, s.m, !!s.sv, s.bf);
      const chip = (slotObj) => {
        const c = T.resolve(slotObj, s.k, s.m, !!s.sv);
        return h('button', {
          type: 'button', class: 'lt-chord ' + FUNC_CLASS[c.func] + (slotObj.t !== 'd' ? ' lt-chord--' + slotObj.t : ''),
          title: c.name + ': ' + T.FUNCTIONS[c.func].name.toLowerCase() + ' (' + T.FUNCTIONS[c.func].text + ')' + (slotObj.t === 'b' ? ', borrowed from ' + T.MODES[slotObj.m].name.toLowerCase() : '') + '. ' + (this.sel >= 0 ? 'Click to put it in slot ' + (this.sel + 1) + '.' : 'Click to add it.'),
          onclick: () => this.add(slotObj)
        }, h('span', { class: 'lt-chord__num' }, c.numeral), h('span', { class: 'lt-chord__name' }, c.name), h('span', { class: 'lt-chord__f', 'aria-hidden': 'true' }, c.func));
      };
      const rows = [h('div', { class: 'lt-row' }, h('div', { class: 'lt-row__label' }, 'In the key'), h('div', { class: 'lt-chips' }, pal.diatonic.map(chip)))];
      if (!this.hide.has('borrowed')) {
        const others = T.MODE_ORDER.filter((m) => m !== s.m).map((m) => ({ value: m, label: T.MODES[m].name }));
        rows.push(h('div', { class: 'lt-row' },
          h('div', { class: 'lt-row__label' }, select('Borrowed from', others, pal.borrowFrom, (v) => this.store.change((x) => { x.bf = v; }), 'lt-field--inline')),
          h('div', { class: 'lt-chips' }, pal.borrowed.length ? pal.borrowed.map(chip) : h('p', { class: 'lt-muted' }, 'Nothing new to borrow from there.'))));
      }
      if (!this.hide.has('secondary')) {
        rows.push(h('div', { class: 'lt-row' }, h('div', { class: 'lt-row__label' }, 'Secondary dominants'), h('div', { class: 'lt-chips' }, pal.secondary.map(chip))));
      }
      root.append(h('div', { class: 'lt-palette' }, rows,
        h('p', { class: 'lt-legend' },
          h('span', { class: 'lt-key lt-f--t' }, 'T'), ' tonic: home ', h('span', { class: 'lt-key lt-f--s' }, 'S'), ' subdominant: away ', h('span', { class: 'lt-key lt-f--d' }, 'D'), ' dominant: wants home')));

      // The progression
      const head = h('div', { class: 'lt-prog__head' });
      if (!this.hide.has('progs')) {
        head.append(h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Progression'),
          segmented('Progression', S.PROG_NAMES.map((n, i) => ({ value: i, label: n, title: 'Progression ' + n + ': the song planner can use A, B and C for different parts' })), s.cp, (v) => { this.sel = -1; this.store.change((x) => { x.cp = v; }); })));
      }
      if (!this.hide.has('presets')) {
        head.append(select('Famous patterns', [{ value: '', label: 'Choose…' }].concat(T.PRESETS.map((p, i) => ({ value: String(i), label: p.name }))), '', (v) => {
          if (v === '') return;
          const p = T.PRESETS[+v];
          this.sel = -1;
          this.store.change((x) => {
            x.m = p.mode; x.bf = '';
            if (p.sev !== undefined) x.sv = p.sev ? 1 : 0;
            x.p[x.cp].c = T.parseProgression(p.prog, p.mode).map((c) => S.slot(c, 1));
          }, { undo: true });
          this.say(p.name + ': ' + p.text);
        }));
      }
      head.append(button('Clear', () => { this.sel = -1; this.store.change((x) => { x.p[x.cp].c = []; }, { undo: true }); }, { cls: 'lt-btn--quiet', disabled: !this.prog.c.length }));
      const tl = S.timeline(s, s.cp);
      const slots = h('ol', { class: 'lt-slots', 'aria-label': 'Progression ' + S.PROG_NAMES[s.cp] + ': click a chord to select it, drag to reorder' });
      tl.forEach((item, i) => {
        const c = item.chord;
        const li = h('li', { class: 'lt-slot ' + FUNC_CLASS[c.func] + (i === this.sel ? ' is-selected' : ''), 'data-i': i },
          h('button', { type: 'button', class: 'lt-slot__btn', 'aria-pressed': String(i === this.sel), 'aria-label': 'Chord ' + (i + 1) + ': ' + c.numeral + ', ' + c.name + ', ' + item.slot.b + (item.slot.b === 1 ? ' bar' : ' bars') + (i === this.sel ? ' (selected)' : ''),
            onclick: () => { if (this.dragged) return; this.sel = this.sel === i ? -1 : i; this.render({}); if (this.sel >= 0) this.audition(item.slot); },
            onkeydown: (e) => this.slotKey(e, i) },
          h('span', { class: 'lt-slot__num' }, c.numeral),
          h('span', { class: 'lt-slot__name' }, c.name + (item.slot.i ? '/' + c.tones[Math.min(item.slot.i, c.tones.length - 1)].name : '')),
          h('span', { class: 'lt-slot__bars' }, (item.slot.b === 0.5 ? '½' : item.slot.b) + (item.slot.b > 1 ? ' bars' : ' bar')),
          h('span', { class: 'lt-slot__fill', 'aria-hidden': 'true' })));
        this.dragSlot(li, i);
        slots.append(li);
      });
      for (let i = tl.length; i < S.MAX_SLOTS; i++) {
        slots.append(h('li', { class: 'lt-slot lt-slot--empty', 'aria-hidden': i > tl.length ? 'true' : null },
          i === tl.length ? h('span', { class: 'lt-slot__hint' }, tl.length ? '+ pick a chord' : 'Pick chords above, or a famous pattern') : null));
      }
      const prog = h('div', { class: 'lt-prog' }, head, slots);
      if (this.sel >= 0 && this.sel < tl.length) prog.append(this.slotEditor(tl[this.sel]));
      root.append(prog);

      // Transport, voicing
      const tr = h('div', { class: 'lt-transport' }, transportBar(this));
      if (!this.hide.has('voicing')) {
        tr.append(h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Voicing'),
          segmented('Voicing', [{ value: 'close', label: 'Close', title: 'Chord tones packed together' }, { value: 'open', label: 'Open', title: 'The second voice from the top dropped an octave' }, { value: 'spread', label: 'Spread', title: 'Every other note an octave up: wide and airy' }], s.vc, (v) => this.store.change((x) => { x.vc = v; }))),
        h('label', { class: 'lt-check' }, h('input', { type: 'checkbox', checked: !!s.vl, onchange: (e) => this.store.change((x) => { x.vl = e.target.checked ? 1 : 0; }) }), h('span', null, 'Smooth voice leading')));
      }
      if (!this.hide.has('export')) tr.append(h('div', { class: 'lt-transport__end' }, exportButton(this, 'chords-' + T.keyName(s.k, s.m).replace(/[♭♯]/g, (m) => (m === '♭' ? 'b' : 's')) + '.mid'), shareButton(this)));
      else if (!this.page) tr.append(h('div', { class: 'lt-transport__end' }, shareButton(this)));
      root.append(tr);

      // Keyboard
      this.caption = h('p', { class: 'lt-kb__caption', 'aria-live': 'polite' });
      root.append(h('div', { class: 'lt-keys' }, this.kb.el, this.caption));
      this.kb.light.last = null; this.kb.light(new Map());
      if (this.sel >= 0 && tl[this.sel]) this.showChord(tl[this.sel].chord, tl[this.sel]);
      else if (tl.length) this.caption.append(h('span', { class: 'lt-muted' }, 'Press play, or click a chord to hear it.'));

      // What comes next
      if (!this.hide.has('next')) {
        const after = this.sel >= 0 ? this.sel : tl.length - 1;
        const before = this.prog.c.slice(0, after + 1);
        const sug = T.suggest(before, s.k, s.m, !!s.sv, s.bf, after + 1);
        const lastName = after >= 0 && tl[after] ? tl[after].chord.numeral : null;
        root.append(h('div', { class: 'lt-next' },
          h('h3', { class: 'lt-h' }, lastName ? 'What comes after ' + lastName + '?' : 'Where to start?'),
          h('div', { class: 'lt-next__list' }, sug.map((g) => h('button', { type: 'button', class: 'lt-sug ' + FUNC_CLASS[g.chord.func], onclick: () => (this.sel >= 0 ? this.insertAfter(this.sel, g.slot) : this.add(g.slot)) },
            h('span', { class: 'lt-sug__top' }, h('span', { class: 'lt-sug__num' }, g.chord.numeral), h('span', { class: 'lt-sug__name' }, g.chord.name), h('span', { class: 'lt-sug__f' }, T.FUNCTIONS[g.chord.func].name)),
            h('span', { class: 'lt-sug__why' }, g.why))))));
      }
      if (this.page) root.append(h('div', { class: 'lt-links' },
        h('a', { class: 'door__go', 'data-learn-link': 'melody', href: TOOL_URL.melody + this.store.hash() }, 'Write a melody over it'),
        h('a', { class: 'door__go', 'data-learn-link': 'structure', href: TOOL_URL.structure + this.store.hash() }, 'Plan a song with it')));
      root.append(this.live);
      if (this.focusSlot !== undefined) { const b = root.querySelector('.lt-slot[data-i="' + this.focusSlot + '"] .lt-slot__btn'); if (b) b.focus(); this.focusSlot = undefined; }
    }

    slotEditor(item) {
      const i = this.sel, sl = item.slot, c = item.chord;
      const set = (fn) => this.store.change((x) => fn(x.p[x.cp].c[i]), { undo: true });
      const invs = [{ value: 0, label: 'Root' }, { value: 1, label: '1st' }, { value: 2, label: '2nd' }];
      if (c.tones.length > 3) invs.push({ value: 3, label: '3rd' });
      const colours = [{ value: '', label: 'As set' }, { value: 'triad', label: 'Triad' }, { value: '7', label: '7th' }, { value: '6', label: '6th' }, { value: 'sus2', label: 'sus2' }, { value: 'sus4', label: 'sus4' }];
      return h('div', { class: 'lt-edit', role: 'group', 'aria-label': 'Chord ' + (i + 1) },
        h('p', { class: 'lt-edit__title' }, 'Chord ' + (i + 1) + ': ', h('strong', null, c.name), h('span', { class: 'lt-muted' }, ' · click a chord above to replace it')),
        h('div', { class: 'lt-edit__row' },
          h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Bars'), segmented('Bars', [0.5, 1, 2, 4].map((b) => ({ value: b, label: b === 0.5 ? '½' : String(b) })), sl.b, (v) => set((o) => { o.b = v; }))),
          h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Bass note'), segmented('Inversion', invs, Math.min(sl.i, invs.length - 1), (v) => set((o) => { o.i = v; }))),
          sl.t !== 's' && sl.t !== 'c' ? h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Colour'), segmented('Colour', colours, sl.x || '', (v) => set((o) => { if (v) o.x = v; else delete o.x; }))) : null),
        h('div', { class: 'lt-edit__row' },
          button('← Move', () => this.move(i, -1), { disabled: i === 0, cls: 'lt-btn--quiet' }),
          button('Move →', () => this.move(i, 1), { disabled: i >= this.prog.c.length - 1, cls: 'lt-btn--quiet' }),
          button('Duplicate', () => this.insertAfter(i, Object.assign({}, sl)), { cls: 'lt-btn--quiet', disabled: this.prog.c.length >= S.MAX_SLOTS }),
          button('Remove', () => { this.sel = -1; this.store.change((x) => { x.p[x.cp].c.splice(i, 1); }, { undo: true }); }, { cls: 'lt-btn--quiet lt-btn--danger' }),
          button('Done', () => { this.sel = -1; this.render({}); }, { cls: 'lt-btn--quiet' })));
    }
    move(i, by) {
      const j = i + by;
      if (j < 0 || j >= this.prog.c.length) return;
      this.store.change((x) => { const c = x.p[x.cp].c; const [m] = c.splice(i, 1); c.splice(j, 0, m); }, { undo: true });
      if (this.sel === i) this.sel = j;
      this.focusSlot = j;
      this.render({});
    }
    slotKey(e, i) {
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.move(i, e.key === 'ArrowLeft' ? -1 : 1); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.sel = -1; this.focusSlot = Math.max(0, i - 1); this.store.change((x) => { x.p[x.cp].c.splice(i, 1); }, { undo: true }); }
      else if (e.key === 'Escape') { this.sel = -1; this.focusSlot = i; this.render({}); }
    }
    // Drag a slot to reorder: it follows the pointer; the others make room.
    dragSlot(li, i) {
      li.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const x0 = e.clientX, y0 = e.clientY;
        let dragging = false, target = i;
        const list = li.parentElement;
        const rects = () => [...list.querySelectorAll('.lt-slot:not(.lt-slot--empty)')].map((el) => el.getBoundingClientRect());
        let rs = null;
        const moveH = (ev) => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!dragging && Math.hypot(dx, dy) > 8) { dragging = true; rs = rects(); li.classList.add('is-dragging'); li.setPointerCapture(e.pointerId); }
          if (!dragging) return;
          ev.preventDefault();
          li.style.transform = `translate(${dx}px, ${dy}px)`;
          let best = i, bd = Infinity;
          rs.forEach((r, j) => { const d = Math.hypot(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2)); if (d < bd) { bd = d; best = j; } });
          target = best;
          list.querySelectorAll('.lt-slot').forEach((el, j) => el.classList.toggle('is-drop', dragging && j === target && j !== i));
        };
        const up = () => {
          li.removeEventListener('pointermove', moveH); li.removeEventListener('pointerup', up); li.removeEventListener('pointercancel', up);
          if (!dragging) return;
          this.dragged = true; setTimeout(() => { this.dragged = false; }, 0);
          li.style.transform = '';
          if (target !== i) {
            this.store.change((x) => { const c = x.p[x.cp].c; const [m] = c.splice(i, 1); c.splice(target, 0, m); }, { undo: true });
            if (this.sel === i) this.sel = target;
            this.render({});
          } else this.render({});
        };
        li.addEventListener('pointermove', moveH); li.addEventListener('pointerup', up); li.addEventListener('pointercancel', up);
      });
    }
    draw(pos) {
      const items = S.timeline(this.store.song, this.store.song.cp);
      const slotEls = this.root.querySelectorAll('.lt-slot:not(.lt-slot--empty)');
      let current = -1;
      items.forEach((it, i) => {
        const el = slotEls[i]; if (!el) return;
        const on = pos >= it.s && pos < it.s + it.l;
        if (on) current = i;
        el.classList.toggle('is-playing', on);
        const fill = el.querySelector('.lt-slot__fill');
        if (fill) fill.style.transform = 'scaleX(' + (on ? (pos - it.s) / it.l : 0) + ')';
      });
      if (current >= 0 && current !== this.lastShown) { this.lastShown = current; this.showChord(items[current].chord, items[current]); }
      if (pos < 0) { this.lastShown = -1; }
    }
  }

  // =====================================================================
  //  Melody sketcher
  // =====================================================================

  const RHYTHMS = [
    { name: 'Quarter notes', bars: [[[0, 4], [4, 4], [8, 4], [12, 4]]] },
    { name: 'Long and short', bars: [[[0, 6], [6, 2], [8, 6], [14, 2]]] },
    { name: 'Offbeat eighths', bars: [[[2, 2], [6, 2], [10, 2], [14, 2]]] },
    { name: 'Three, three, two', bars: [[[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]]] },
    { name: 'Question and answer', bars: [[[0, 2], [2, 2], [4, 2], [6, 2], [8, 6]], [[0, 4], [4, 4], [8, 8]]] },
    { name: 'Pickup into the bar', bars: [[[0, 8], [8, 4], [12, 2], [14, 2]]] },
    { name: 'Held notes', bars: [[[0, 12], [12, 4]]] }
  ];
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  class Melody extends Tool {
    constructor(root) {
      super(root, 'melody');
      this.lo = 55; this.hi = 81;
      this.selBars = null; // [from, to] inclusive
      this.cursor = { s: 0, p: 67 };
      this.lastLen = 2;
      this.seed = 1;
      this.kb = keyboard(48, 84, (n) => this.tap(n));
      this.render({});
    }
    get pi() { return this.store.song.cp; }
    get prog() { return this.store.song.p[this.pi]; }
    loop() { return S.melodyLoop(this.store.song, this.pi); }
    exportLoop() { return S.melodyLoop(this.store.song, this.pi); }
    async tap(n) { await A.ensure(); A.audition('lead', [n], 0.75, 0.6); }
    rows() {
      const s = this.store.song;
      const rows = [];
      for (let n = this.hi; n >= this.lo; n--) {
        const inScale = T.MODES[s.m].steps.includes(T.mod(n - s.k, 12));
        if (!s.sn || inScale || this.prog.n.some((x) => x[2] === n)) rows.push(n);
      }
      return rows;
    }
    render() {
      const s = this.store.song, root = this.root, p = this.prog;
      const hadFocus = root.contains(document.activeElement) && document.activeElement.classList.contains('lt-roll__grid');
      const scrollLeft = this.scroller ? this.scroller.scrollLeft : 0;
      root.textContent = '';
      root.append(h('div', { class: 'lt-bar' },
        select('Key', keyOptions(s.m), String(s.k), (v) => this.store.change((x) => {
          // A new key moves the melody with it.
          let d = T.mod(+v - x.k, 12); if (d > 6) d -= 12;
          x.p.forEach((pp) => pp.n.forEach((n) => { n[2] += d; }));
          x.k = +v;
        }, { undo: true })),
        select('Mode', MODE_OPTIONS, s.m, (v) => this.store.change((x) => { x.m = v; x.bf = ''; })),
        this.hide.has('progs') ? null : h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Over'),
          segmented('Progression', S.PROG_NAMES.map((n, i) => ({ value: i, label: n })), s.cp, (v) => this.store.change((x) => { x.cp = v; }))),
        select('Bars', [2, 3, 4, 5, 6, 7, 8].map((b) => ({ value: String(b), label: String(b) })), String(p.mb), (v) => this.store.change((x) => { x.p[x.cp].mb = +v; x.p[x.cp].n = x.p[x.cp].n.filter((n) => n[0] < +v * BAR); }, { undo: true })),
        h('label', { class: 'lt-check' }, h('input', { type: 'checkbox', checked: !!s.sn, onchange: (e) => this.store.change((x) => { x.sn = e.target.checked ? 1 : 0; }) }), h('span', null, 'Snap to the scale')),
        stepper('Tempo', s.t, 'BPM', (v) => this.store.change((x) => { x.t = v; }), 40, 200, 2)));

      // Tools
      const tools = h('div', { class: 'lt-mtools' });
      if (!this.hide.has('rhythm')) {
        let choice = this.rhythm || 0;
        tools.append(h('div', { class: 'lt-mtools__group' },
          select('Starter rhythm', RHYTHMS.map((r, i) => ({ value: String(i), label: r.name })), String(choice), (v) => { this.rhythm = +v; }),
          button('Fill', () => this.fill(), { title: 'Write notes on this rhythm from the chords: chord tones on the beats, steps between. Press again for another.' })));
      }
      if (!this.hide.has('motif')) {
        const sel = this.selBars;
        tools.append(h('div', { class: 'lt-mtools__group' },
          h('span', { class: 'lt-field__label lt-mtools__label' }, sel ? 'Bars ' + (sel[0] + 1) + (sel[1] > sel[0] ? '–' + (sel[1] + 1) : '') : 'All bars'),
          button('Repeat', () => this.repeat(), { disabled: !sel, title: sel ? 'Copy the selected bars into the bars after them' : 'Select bars on the ruler first (click a bar number)' }),
          button('Step up', () => this.shift(1), { title: 'Move the notes up one step of the scale' }),
          button('Step down', () => this.shift(-1), { title: 'Move the notes down one step of the scale' }),
          button('Invert', () => this.invert(), { title: 'Turn the shape upside down around its first note, in the scale' }),
          button('Reverse', () => this.reverse(), { title: 'Play the notes backwards' }),
          button('Clear', () => this.clear(), { cls: 'lt-btn--quiet' }),
          button('Undo', () => { if (!this.store.back()) this.say('Nothing to undo.'); }, { cls: 'lt-btn--quiet', disabled: !this.store.undo.length })));
      }
      root.append(tools);

      // The piano roll
      const rows = this.rows();
      const cols = p.mb * BAR;
      const tl = S.timeline(s, this.pi), total = S.progSteps(this.prog);
      const roll = h('div', { class: 'lt-roll' });
      const labels = h('div', { class: 'lt-roll__labels', 'aria-hidden': 'true' }, h('div', { class: 'lt-roll__corner' }),
        rows.map((n) => h('div', { class: 'lt-roll__label' + (T.mod(n - s.k, 12) === 0 ? ' is-tonic' : '') + (BLACK.includes(n % 12) ? ' is-black' : '') }, T.noteNameInKey(n, s.k, s.m))));
      const scroller = h('div', { class: 'lt-roll__scroll' });
      this.scroller = scroller;
      const inner = h('div', { class: 'lt-roll__inner', style: `--cols:${cols};--rows:${rows.length}` });
      // Chord strip and ruler
      const strip = h('div', { class: 'lt-roll__chords', 'aria-hidden': 'true' });
      const spans = [];
      if (total) for (let base = 0; base < cols; base += total) for (const c of tl) {
        const st = base + c.s; if (st >= cols) break;
        const len = Math.min(c.l, cols - st);
        spans.push({ s: st, l: len, c });
        strip.append(h('div', { class: 'lt-roll__chord ' + FUNC_CLASS[c.chord.func], style: `left:calc(${st} * var(--cw));width:calc(${len} * var(--cw))` }, h('b', null, c.chord.name), ' ', h('span', null, c.chord.numeral)));
      }
      const ruler = h('div', { class: 'lt-roll__ruler' });
      for (let b = 0; b < p.mb; b++) {
        const on = this.selBars && b >= this.selBars[0] && b <= this.selBars[1];
        ruler.append(h('button', { type: 'button', class: 'lt-roll__bar' + (on ? ' is-sel' : ''), style: `left:calc(${b * BAR} * var(--cw));width:calc(${BAR} * var(--cw))`, 'aria-pressed': String(!!on), 'aria-label': 'Select bar ' + (b + 1) + ' for the motif tools (shift-click for several)',
          onclick: (e) => this.selectBar(b, e.shiftKey) }, String(b + 1)));
      }
      const grid = h('div', { class: 'lt-roll__grid', tabindex: '0', role: 'application', 'aria-label': 'Melody grid. Arrow keys move the cursor, Enter adds or removes a note, Shift with left or right changes its length, Space plays.',
        onkeydown: (e) => this.gridKey(e) });
      // Rows (tinted by key colour), chord-tone highlights
      rows.forEach((n, r) => grid.append(h('div', { class: 'lt-roll__row' + (BLACK.includes(n % 12) ? ' is-black' : '') + (T.mod(n - s.k, 12) === 0 ? ' is-tonic' : ''), style: `top:calc(${r} * var(--rh))` })));
      for (const sp of spans) {
        const pcs = sp.c.chord.tones.map((t) => t.pc);
        rows.forEach((n, r) => { if (pcs.includes(n % 12)) grid.append(h('div', { class: 'lt-roll__ct', style: `top:calc(${r} * var(--rh));left:calc(${sp.s} * var(--cw));width:calc(${sp.l} * var(--cw))` })); });
      }
      for (let b = 1; b < p.mb; b++) grid.append(h('div', { class: 'lt-roll__barline', style: `left:calc(${b * BAR} * var(--cw))` }));
      // Notes
      const TEN = ['lt-n--chord', 'lt-n--scale', 'lt-n--lean', 'lt-n--out'];
      const TEN_TEXT = ['chord tone', 'scale tone', 'leaning note', 'outside the key'];
      p.n.forEach((note, idx) => {
        const [st, len, n] = note;
        const r = rows.indexOf(n);
        if (r < 0) return;
        const ch = S.chordAt(tl, total, st);
        const lvl = ch ? T.tension(n, ch.chord.tones.map((t) => t.pc), s.k, s.m) : 1;
        const el = h('div', { class: 'lt-note ' + TEN[lvl], 'data-i': idx, title: T.noteNameInKey(n, s.k, s.m) + ': ' + TEN_TEXT[lvl] + (ch ? ' over ' + ch.chord.name : ''), style: `top:calc(${r} * var(--rh));left:calc(${st} * var(--cw));width:calc(${Math.min(len, cols - st)} * var(--cw))` },
          h('span', { class: 'lt-note__edge' }));
        grid.append(el);
      });
      this.cursorEl = h('div', { class: 'lt-roll__cursor', 'aria-hidden': 'true' });
      grid.append(this.cursorEl);
      this.head = h('div', { class: 'lt-roll__head', 'aria-hidden': 'true' });
      grid.append(this.head);
      this.pointer(grid, rows, cols);
      inner.append(strip, ruler, grid);
      scroller.append(inner);
      roll.append(labels, scroller);
      root.append(roll);
      this.grid = grid; this.rowsList = rows; this.cols = cols;
      this.placeCursor();
      root.append(h('p', { class: 'lt-legend' },
        h('span', { class: 'lt-swatch lt-n--chord' }), ' chord tone: stable ',
        h('span', { class: 'lt-swatch lt-n--scale' }), ' scale tone: gentle colour ',
        h('span', { class: 'lt-swatch lt-n--lean' }), ' a half step from a chord tone: leans, wants to move ',
        h('span', { class: 'lt-swatch lt-n--out' }), ' outside the key: spice in passing ',
        h('span', { class: 'lt-swatch lt-swatch--ct' }), ' the chord’s notes'));

      const tr = h('div', { class: 'lt-transport' }, transportBar(this),
        h('p', { class: 'lt-muted lt-transport__hint' }, 'Click the grid to add a note, drag to move or lengthen it, click it again to remove it.'));
      if (!this.hide.has('export')) tr.append(h('div', { class: 'lt-transport__end' }, exportButton(this, 'melody.mid'), shareButton(this)));
      else if (!this.page) tr.append(h('div', { class: 'lt-transport__end' }, shareButton(this)));
      root.append(tr);
      root.append(h('div', { class: 'lt-keys' }, this.kb.el));
      this.kb.light.last = null; this.kb.light(new Map());
      if (this.page) root.append(h('div', { class: 'lt-links' },
        h('a', { class: 'door__go', 'data-learn-link': 'chords', href: TOOL_URL.chords + this.store.hash() }, 'Change the chords'),
        h('a', { class: 'door__go', 'data-learn-link': 'structure', href: TOOL_URL.structure + this.store.hash() }, 'Plan a song with it')));
      root.append(this.live);
      scroller.scrollLeft = scrollLeft;
      if (hadFocus) grid.focus({ preventScroll: true });
      // Fit the columns to the width: at least 14 px a sixteenth, scroll beyond that.
      requestAnimationFrame(() => this.fit());
      if (!this.ro) { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(root); }
    }
    fit() {
      if (!this.scroller) return;
      const w = this.scroller.clientWidth;
      const cw = Math.max(14, Math.floor((w / this.cols) * 100) / 100);
      this.scroller.firstChild.style.setProperty('--cw', cw + 'px');
    }
    cellAt(grid, e, rows) {
      const r = grid.getBoundingClientRect();
      const cw = r.width / this.cols, rh = r.height / rows.length;
      return { s: clamp(Math.floor((e.clientX - r.left) / cw), 0, this.cols - 1), r: clamp(Math.floor((e.clientY - r.top) / rh), 0, rows.length - 1), cw, rh, x: e.clientX - r.left };
    }
    pointer(grid, rows, cols) {
      grid.addEventListener('pointerdown', async (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        grid.focus({ preventScroll: true });
        A.ensure().catch(() => {});
        const cell = this.cellAt(grid, e, rows);
        this.cursor = { s: cell.s, p: rows[cell.r] };
        const noteEl = e.target.closest('.lt-note');
        const notes = this.prog.n;
        let mode, idx, orig;
        if (noteEl) {
          idx = +noteEl.dataset.i; orig = notes[idx].slice();
          const edgeX = (orig[0] + orig[1]) * cell.cw;
          mode = cell.x > edgeX - Math.min(10, cell.cw * 0.6) ? 'resize' : 'move';
        } else {
          mode = 'new';
          orig = [cell.s, this.lastLen, rows[cell.r]];
          if (orig[0] + orig[1] > cols) orig[1] = cols - orig[0];
        }
        if (mode !== 'resize') this.tap(orig[2]);
        let cur = orig.slice(), moved = false;
        const ghost = noteEl || h('div', { class: 'lt-note lt-note--ghost' });
        if (!noteEl) { grid.append(ghost); }
        const place = () => { ghost.style.top = `calc(${rows.indexOf(cur[2])} * var(--rh))`; ghost.style.left = `calc(${cur[0]} * var(--cw))`; ghost.style.width = `calc(${cur[1]} * var(--cw))`; };
        place();
        grid.setPointerCapture(e.pointerId);
        const mv = (ev) => {
          const c = this.cellAt(grid, ev, rows);
          if (mode === 'new' || mode === 'resize') {
            const len = clamp(c.s - cur[0] + 1, 1, cols - cur[0]);
            if (len !== cur[1]) { cur[1] = len; moved = true; place(); }
          } else {
            const ds = c.s - cell.s, dr = c.r - cell.r;
            const ns = clamp(orig[0] + ds, 0, cols - orig[1]);
            const np = rows[clamp(rows.indexOf(orig[2]) + dr, 0, rows.length - 1)];
            if (ns !== cur[0] || np !== cur[2]) { if (np !== cur[2]) this.tap(np); cur[0] = ns; cur[2] = np; moved = true; place(); }
          }
        };
        const up = (ev) => {
          grid.removeEventListener('pointermove', mv); grid.removeEventListener('pointerup', up); grid.removeEventListener('pointercancel', up);
          if (ev && ev.type === 'pointercancel') { this.render({}); return; }
          if (mode === 'new') {
            this.lastLen = cur[1];
            this.store.change((x) => { const n = x.p[x.cp].n; n.push(cur); this.tidy(n); }, { undo: true });
          } else if (!moved) {
            this.store.change((x) => { x.p[x.cp].n.splice(idx, 1); }, { undo: true });
          } else {
            if (mode === 'resize') this.lastLen = cur[1];
            this.store.change((x) => { const n = x.p[x.cp].n; n[idx] = cur; this.tidy(n, idx); }, { undo: true });
          }
        };
        grid.addEventListener('pointermove', mv); grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', up);
      });
    }
    // One note at a time, like a voice: a new note shortens or replaces what it overlaps.
    tidy(notes) {
      notes.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      for (let i = 0; i < notes.length; i++) {
        for (let j = i + 1; j < notes.length; j++) {
          if (notes[j][0] < notes[i][0] + notes[i][1]) {
            if (notes[j][0] === notes[i][0]) { notes.splice(i, 1); i--; break; }
            notes[i][1] = notes[j][0] - notes[i][0];
          }
        }
      }
    }
    placeCursor() {
      if (!this.cursorEl) return;
      const r = this.rowsList.indexOf(this.cursor.p);
      this.cursorEl.style.top = `calc(${Math.max(0, r)} * var(--rh))`;
      this.cursorEl.style.left = `calc(${this.cursor.s} * var(--cw))`;
      this.cursorEl.style.width = `calc(${this.lastLen} * var(--cw))`;
    }
    gridKey(e) {
      const rows = this.rowsList, k = e.key;
      let r = rows.indexOf(this.cursor.p); if (r < 0) r = Math.floor(rows.length / 2);
      const notes = this.prog.n;
      const at = notes.findIndex((n) => n[2] === this.cursor.p && this.cursor.s >= n[0] && this.cursor.s < n[0] + n[1]);
      const say = () => this.say(T.noteNameInKey(this.cursor.p, this.store.song.k, this.store.song.m) + ', bar ' + (Math.floor(this.cursor.s / BAR) + 1) + ' beat ' + (Math.floor((this.cursor.s % BAR) / 4) + 1) + (this.cursor.s % 4 ? ' and ' + (this.cursor.s % 4) + '/4' : ''));
      if (e.shiftKey && (k === 'ArrowLeft' || k === 'ArrowRight')) {
        e.preventDefault();
        if (at >= 0) { const by = k === 'ArrowRight' ? 1 : -1; this.store.change((x) => { const n = x.p[x.cp].n[at]; n[1] = clamp(n[1] + by, 1, this.cols - n[0]); this.lastLen = n[1]; this.tidy(x.p[x.cp].n); }, { undo: true }); }
        else { this.lastLen = clamp(this.lastLen + (k === 'ArrowRight' ? 1 : -1), 1, 16); this.placeCursor(); this.say('New notes ' + this.lastLen + ' sixteenths long'); }
        return;
      }
      if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); this.cursor.s = clamp(this.cursor.s + (k === 'ArrowRight' ? 1 : -1) * (e.altKey ? 4 : 1), 0, this.cols - 1); this.placeCursor(); say(); }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); this.cursor.p = rows[clamp(r + (k === 'ArrowUp' ? -1 : 1), 0, rows.length - 1)]; this.placeCursor(); this.tap(this.cursor.p); say(); }
      else if (k === 'Enter') {
        e.preventDefault();
        if (at >= 0) this.store.change((x) => { x.p[x.cp].n.splice(at, 1); }, { undo: true });
        else { this.tap(this.cursor.p); this.store.change((x) => { const n = x.p[x.cp].n; n.push([this.cursor.s, Math.min(this.lastLen, this.cols - this.cursor.s), this.cursor.p]); this.tidy(n); }, { undo: true }); }
      } else if (k === 'Delete' || k === 'Backspace') { if (at >= 0) { e.preventDefault(); this.store.change((x) => { x.p[x.cp].n.splice(at, 1); }, { undo: true }); } }
      else if (k === ' ') { e.preventDefault(); this.toggle(); }
    }
    selectBar(b, extend) {
      if (extend && this.selBars) this.selBars = [Math.min(this.selBars[0], b), Math.max(this.selBars[1], b)];
      else if (this.selBars && this.selBars[0] === b && this.selBars[1] === b) this.selBars = null;
      else this.selBars = [b, b];
      this.render({});
    }
    span() { return this.selBars ? [this.selBars[0] * BAR, (this.selBars[1] + 1) * BAR] : [0, this.prog.mb * BAR]; }
    inSpan(n) { const [a, b] = this.span(); return n[0] >= a && n[0] < b; }
    shift(by) {
      const s = this.store.song;
      this.store.change((x) => { x.p[x.cp].n.forEach((n) => { if (this.inSpan(n)) n[2] = clamp(T.moveInScale(n[2], by, s.k, s.m), this.lo, this.hi); }); }, { undo: true });
    }
    invert() {
      const s = this.store.song;
      const sel = this.prog.n.filter((n) => this.inSpan(n)).sort((a, b) => a[0] - b[0]);
      if (!sel.length) { this.say('No notes there to invert.'); return; }
      const axis = T.scaleIndex(sel[0][2], s.k, s.m);
      this.store.change((x) => { x.p[x.cp].n.forEach((n) => { if (this.inSpan(n)) { const i = T.scaleIndex(n[2], s.k, s.m); n[2] = clamp(T.fromScaleIndex(2 * axis - i, s.k, s.m), this.lo, this.hi); } }); }, { undo: true });
    }
    reverse() {
      const [a, b] = this.span();
      this.store.change((x) => { x.p[x.cp].n.forEach((n) => { if (this.inSpan(n)) n[0] = clamp(a + b - (n[0] + n[1]), a, b - 1); }); this.tidy(x.p[x.cp].n); }, { undo: true });
    }
    repeat() {
      const [a, b] = this.span(), len = b - a, cols = this.prog.mb * BAR;
      if (b >= cols) { this.say('No bars after the selection to repeat into.'); return; }
      this.store.change((x) => {
        const notes = x.p[x.cp].n;
        const src = notes.filter((n) => n[0] >= a && n[0] < b);
        const end = Math.min(cols, b + len);
        x.p[x.cp].n = notes.filter((n) => n[0] < b || n[0] >= end).concat(src.filter((n) => n[0] + len < end).map((n) => [n[0] + len, Math.min(n[1], end - n[0] - len), n[2]]));
        this.tidy(x.p[x.cp].n);
      }, { undo: true });
      this.selBars = [Math.floor(b / BAR), Math.floor((Math.min(cols, b + len) - 1) / BAR)];
      this.render({});
      this.say('Repeated into the next ' + (len / BAR === 1 ? 'bar' : len / BAR + ' bars') + '.');
    }
    clear() {
      const [a, b] = this.span();
      this.store.change((x) => { x.p[x.cp].n = x.p[x.cp].n.filter((n) => n[0] < a || n[0] >= b); }, { undo: true });
    }
    // Writes a melody on the chosen rhythm: chord tones on the beats, scale steps between,
    // rising through the first half of each two bars and falling to rest at the end.
    fill() {
      const s = this.store.song, p = this.prog, rand = rng(this.seed++ * 7919 + p.mb);
      const rhythm = RHYTHMS[this.rhythm || 0];
      const tl = S.timeline(s, this.pi), total = S.progSteps(p);
      const [a, b] = this.span();
      const out = [];
      let prev = 67 + T.mod(s.k - 7 + 6, 12) - 6;
      for (let bar = Math.floor(a / BAR); bar < Math.floor(b / BAR); bar++) {
        const pat = rhythm.bars[bar % rhythm.bars.length];
        const phrasePos = (bar % 2) + 0.5;
        pat.forEach(([st, len], j) => {
          const step = bar * BAR + st;
          const ch = S.chordAt(tl, total, step);
          const pcs = ch ? ch.chord.tones.map((t) => t.pc) : [s.k];
          const strong = st % 4 === 0;
          const last = j === pat.length - 1 && bar % 2 === 1;
          const dir = phrasePos < 1 ? 1 : -1;
          let target;
          if (strong || last) {
            // nearest chord tone in the phrase's direction (sometimes the other way)
            const want = prev + dir * (rand() < 0.7 ? 2 : -1);
            let best = null;
            for (let n = this.lo + 2; n <= this.hi - 2; n++) if (pcs.includes(n % 12)) { const d = Math.abs(n - want) + (n === prev ? 1.5 : 0); if (!best || d < best.d) best = { n, d }; }
            target = best ? best.n : prev;
          } else {
            target = T.moveInScale(prev, rand() < 0.75 ? dir : -dir, s.k, s.m);
            if (!T.MODES[s.m].steps.includes(T.mod(target - s.k, 12))) target = T.moveInScale(target, 0, s.k, s.m);
          }
          target = clamp(target, this.lo + 2, this.hi - 2);
          out.push([step, len, target]);
          prev = target;
        });
      }
      this.store.change((x) => { x.p[x.cp].n = x.p[x.cp].n.filter((n) => n[0] < a || n[0] >= b).concat(out); this.tidy(x.p[x.cp].n); }, { undo: true });
      this.say('A starting point: change any note you like, or press Fill again.');
    }
    draw(pos) {
      if (!this.head) return;
      this.head.style.display = pos < 0 ? 'none' : 'block';
      if (pos >= 0) this.head.style.transform = `translateX(calc(${pos} * var(--cw)))`;
      const m = new Map();
      if (pos >= 0) {
        const s = this.store.song;
        const tl = S.timeline(s, this.pi), total = S.progSteps(this.prog);
        const ch = S.chordAt(tl, total, pos);
        if (ch) { m.set(ch.bass, 'is-bass'); ch.upper.forEach((n) => m.set(n, 'is-chord')); }
        for (const n of this.prog.n) if (pos >= n[0] && pos < n[0] + n[1]) m.set(n[2], 'is-lead');
        // keep the playhead in view
        const sc = this.scroller;
        if (sc && sc.scrollWidth > sc.clientWidth) {
          const cw = parseFloat(getComputedStyle(sc.firstChild).getPropertyValue('--cw')) || 14;
          const x = pos * cw;
          if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = x - 20;
        }
      }
      this.kb.light(m);
    }
  }

  // =====================================================================
  //  Song structure planner
  // =====================================================================

  class Structure extends Tool {
    constructor(root) {
      super(root, 'structure');
      this.sel = -1;
      this.loops = true;
      this.render({});
    }
    loop() { return S.formLoop(this.store.song); }
    exportLoop() { return S.formLoop(this.store.song); }
    startStep() {
      if (this.sel < 0) return 0;
      const l = S.formLayout(this.store.song)[this.sel];
      return l ? l.s : 0;
    }
    render() {
      const s = this.store.song, root = this.root;
      const scrollLeft = this.scroller ? this.scroller.scrollLeft : 0;
      root.textContent = '';
      const layout = S.formLayout(s), totalBars = s.f.reduce((a, b) => a + b.b, 0);
      root.append(h('div', { class: 'lt-bar' },
        h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Start from'),
          h('div', { class: 'lt-seg' }, Object.keys(S.TEMPLATES).map((k) => h('button', { type: 'button', class: 'lt-seg__btn', 'aria-pressed': 'false',
            onclick: () => { this.sel = -1; this.store.change((x) => { x.f = S.TEMPLATES[k].blocks.map(S.blockFrom); x.t = S.TEMPLATES[k].tempo; }, { undo: true }); this.say(S.TEMPLATES[k].name + ': ' + S.TEMPLATES[k].blocks.length + ' blocks.'); } }, S.TEMPLATES[k].name)))),
        stepper('Tempo', s.t, 'BPM', (v) => this.store.change((x) => { x.t = v; }), 40, 200, 2),
        h('div', { class: 'lt-total' }, h('span', { class: 'lt-field__label' }, 'Length'), h('strong', null, fmtTime(S.formSeconds(s))), h('span', { class: 'lt-muted' }, totalBars + ' bars'))));

      // The timeline: energy curve over the blocks
      const form = h('div', { class: 'lt-form' });
      const scroller = h('div', { class: 'lt-form__scroll' });
      this.scroller = scroller;
      const inner = h('div', { class: 'lt-form__inner', style: `--bars:${Math.max(1, totalBars)}` });
      const curve = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      curve.setAttribute('class', 'lt-curve');
      curve.setAttribute('aria-hidden', 'true');
      const blocks = h('div', { class: 'lt-blocks', role: 'list', 'aria-label': 'The song, block by block' });
      layout.forEach((item, i) => {
        const b = item.block, info = S.BLOCKS[b.k];
        const el = h('div', { role: 'listitem', class: 'lt-block lt-block--' + b.k + (i === this.sel ? ' is-selected' : ''), style: `left:calc(${item.s / BAR} * var(--bw));width:calc(${b.b} * var(--bw))` },
          h('button', { type: 'button', class: 'lt-block__btn', 'aria-pressed': String(i === this.sel), 'aria-label': info.name + ', ' + b.b + ' bars, energy ' + b.e + ' of 5, progression ' + S.PROG_NAMES[b.p] + (b.m ? ', with the melody' : ''),
            onclick: () => { this.sel = this.sel === i ? -1 : i; this.render({}); },
            onkeydown: (e) => this.blockKey(e, i) },
          h('span', { class: 'lt-block__name' }, info.name), h('span', { class: 'lt-block__short' }, info.short),
          h('span', { class: 'lt-block__meta' }, b.b + ' · ' + S.PROG_NAMES[b.p] + (b.m ? ' ♪' : ''))),
          h('span', { class: 'lt-block__fill', 'aria-hidden': 'true' }));
        blocks.append(el);
      });
      const ruler = h('div', { class: 'lt-form__ruler', 'aria-hidden': 'true' });
      const every = totalBars > 64 ? 16 : totalBars > 24 ? 8 : 4;
      for (let bar = 0; bar <= totalBars; bar += every) ruler.append(h('span', { style: `left:calc(${bar} * var(--bw))` }, fmtTime(bar * 4 * 60 / s.t)));
      this.head = h('div', { class: 'lt-form__head', 'aria-hidden': 'true' });
      inner.append(curve, blocks, ruler, this.head);
      scroller.append(inner);
      form.append(scroller);
      root.append(form);
      this.curve = curve; this.inner = inner; this.layout = layout; this.totalBars = totalBars;
      requestAnimationFrame(() => this.fit());
      if (!this.ro) { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(root); }
      scroller.scrollLeft = scrollLeft;

      // Add a block
      root.append(h('div', { class: 'lt-add' }, h('span', { class: 'lt-field__label' }, 'Add'),
        h('div', { class: 'lt-chips' }, S.BLOCK_ORDER.map((k) => h('button', { type: 'button', class: 'lt-addb lt-block--' + k, onclick: () => this.addBlock(k) }, '+ ' + S.BLOCKS[k].name)))));

      // The selected block
      if (this.sel >= 0 && s.f[this.sel]) root.append(this.blockEditor(this.sel));
      else root.append(h('p', { class: 'lt-muted lt-hint' }, 'Click a block to change it, or drag the dots on the line to set each block’s energy.'));

      const tr = h('div', { class: 'lt-transport' }, transportBar(this),
        h('p', { class: 'lt-muted lt-transport__hint' }, this.sel >= 0 ? 'Plays from the selected block.' : 'Plays the whole song, then again.'));
      if (!this.hide.has('export')) tr.append(h('div', { class: 'lt-transport__end' }, exportButton(this, 'song.mid'), shareButton(this)));
      else if (!this.page) tr.append(h('div', { class: 'lt-transport__end' }, shareButton(this)));
      root.append(tr);

      // What each energy level adds, and the progressions
      root.append(h('div', { class: 'lt-energy-key' },
        h('h3', { class: 'lt-h' }, 'What the energy adds'),
        h('ol', null, S.ENERGY_TEXT.slice(1).map((t, i) => h('li', null, h('span', { class: 'lt-e lt-e--' + (i + 1) }, String(i + 1)), ' ', t)))));
      if (!this.hide.has('progs')) {
        root.append(h('div', { class: 'lt-progs' },
          h('h3', { class: 'lt-h' }, 'The progressions'),
          h('ul', null, s.p.map((p, i) => {
            const tl = S.timeline(s, i);
            return h('li', null, h('b', null, S.PROG_NAMES[i]), ' ', tl.length ? tl.map((c) => c.chord.numeral).join(' – ') : h('span', { class: 'lt-muted' }, 'empty'), p.n.length ? h('span', { class: 'lt-muted' }, ' · melody of ' + p.mb + ' bars') : null);
          })),
          this.page ? h('p', null, h('a', { class: 'door__go', 'data-learn-link': 'chords', href: TOOL_URL.chords + this.store.hash() }, 'Change them in the chord lab'), ' ', h('a', { class: 'door__go', 'data-learn-link': 'melody', href: TOOL_URL.melody + this.store.hash() }, 'Write their melodies')) : null));
      }
      root.append(this.live);
      if (this.focusBlock !== undefined) { const b = root.querySelectorAll('.lt-block__btn')[this.focusBlock]; if (b) b.focus(); this.focusBlock = undefined; }
    }
    fit() {
      if (!this.scroller) return;
      const w = this.scroller.clientWidth;
      const bw = Math.max(9, w / Math.max(1, this.totalBars));
      this.inner.style.setProperty('--bw', bw + 'px');
      this.drawCurve(bw);
    }
    drawCurve(bw) {
      const svg = this.curve, H = 120, W = Math.max(1, this.totalBars * bw);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.textContent = '';
      const NS = 'http://www.w3.org/2000/svg';
      const y = (e) => H - 14 - (e - 1) / 4 * (H - 30);
      const pts = this.layout.map((it) => [(it.s / BAR + it.block.b / 2) * bw, y(it.block.e)]);
      if (!pts.length) return;
      const all = [[0, pts[0][1]]].concat(pts, [[W, pts[pts.length - 1][1]]]);
      let d = 'M' + all[0][0] + ',' + all[0][1];
      for (let i = 1; i < all.length; i++) { const [x0, y0] = all[i - 1], [x1, y1] = all[i]; const mx = (x0 + x1) / 2; d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`; }
      const defs = document.createElementNS(NS, 'defs');
      defs.innerHTML = '<linearGradient id="lt-eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a1a" stop-opacity="0.45"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></linearGradient><linearGradient id="lt-el" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3b0a"/><stop offset="0.5" stop-color="#ff6a1a"/><stop offset="1" stop-color="#ffb23e"/></linearGradient>';
      svg.append(defs);
      for (let e = 1; e <= 5; e++) { const g = document.createElementNS(NS, 'line'); g.setAttribute('x1', 0); g.setAttribute('x2', W); g.setAttribute('y1', y(e)); g.setAttribute('y2', y(e)); g.setAttribute('class', 'lt-curve__grid'); svg.append(g); }
      const area = document.createElementNS(NS, 'path'); area.setAttribute('d', d + ` L${W},${H} L0,${H} Z`); area.setAttribute('fill', 'url(#lt-eg)'); svg.append(area);
      const line = document.createElementNS(NS, 'path'); line.setAttribute('d', d); line.setAttribute('class', 'lt-curve__line'); line.setAttribute('stroke', 'url(#lt-el)'); svg.append(line);
      pts.forEach(([x, yy], i) => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', x); c.setAttribute('cy', yy); c.setAttribute('r', i === this.sel ? 8 : 6.5);
        c.setAttribute('class', 'lt-curve__dot' + (i === this.sel ? ' is-selected' : ''));
        // A wider, invisible target around each dot, so it is easy to catch (and with a finger).
        const hit = document.createElementNS(NS, 'circle');
        hit.setAttribute('cx', x); hit.setAttribute('cy', yy); hit.setAttribute('r', 18);
        hit.setAttribute('class', 'lt-curve__hit');
        hit.addEventListener('pointerdown', (e) => this.dragEnergy(e, i, c, y, hit));
        svg.append(c, hit);
      });
      svg.style.pointerEvents = 'none';
      svg.querySelectorAll('.lt-curve__hit').forEach((c) => { c.style.pointerEvents = 'all'; });
    }
    dragEnergy(e, i, dot, y, hit) {
      e.preventDefault(); e.stopPropagation();
      const svg = this.curve, r = svg.getBoundingClientRect(), H = 120;
      let e0 = this.store.song.f[i].e, cur = e0;
      const tgt = hit || dot;
      try { tgt.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ }
      dot.classList.add('is-selected');
      const mv = (ev) => {
        const yy = (ev.clientY - r.top) / r.height * H;
        const val = clamp(Math.round(1 + (H - 14 - yy) / (H - 30) * 4), 1, 5);
        if (val !== cur) { cur = val; dot.setAttribute('cy', y(val)); tgt.setAttribute('cy', y(val)); }
      };
      const up = () => {
        tgt.removeEventListener('pointermove', mv); tgt.removeEventListener('pointerup', up); tgt.removeEventListener('pointercancel', up);
        this.sel = i;
        if (cur !== e0) this.store.change((x) => { x.f[i].e = cur; }, { undo: true });
        else this.render({});
      };
      tgt.addEventListener('pointermove', mv); tgt.addEventListener('pointerup', up); tgt.addEventListener('pointercancel', up);
    }
    addBlock(k) {
      const defaults = { intro: [4, 1, 0, 0], verse: [8, 2, 0, 1], prechorus: [4, 3, 1, 1], chorus: [8, 4, 2, 1], bridge: [8, 2, 1, 0], break: [4, 1, 0, 0], build: [8, 4, 1, 1], drop: [16, 5, 2, 1], outro: [4, 1, 0, 0] }[k];
      const at = this.sel >= 0 ? this.sel + 1 : this.store.song.f.length;
      if (this.store.song.f.length >= 40) { this.say('Forty blocks is the most.'); return; }
      this.store.change((x) => { x.f.splice(at, 0, { k, b: defaults[0], e: defaults[1], p: defaults[2], m: defaults[3] }); }, { undo: true });
      this.sel = at; this.render({});
    }
    blockEditor(i) {
      const b = this.store.song.f[i];
      const set = (fn) => this.store.change((x) => fn(x.f[i]), { undo: true });
      return h('div', { class: 'lt-edit', role: 'group', 'aria-label': 'Block ' + (i + 1) },
        h('p', { class: 'lt-edit__title' }, 'Block ' + (i + 1) + ': ', h('strong', null, S.BLOCKS[b.k].name)),
        h('div', { class: 'lt-edit__row' },
          select('Part', S.BLOCK_ORDER.map((k) => ({ value: k, label: S.BLOCKS[k].name })), b.k, (v) => set((o) => { o.k = v; })),
          stepper('Bars', b.b, null, (v) => set((o) => { o.b = v; }), 1, 64, 1),
          h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Energy'), segmented('Energy', [1, 2, 3, 4, 5].map((e) => ({ value: e, label: String(e), title: S.ENERGY_TEXT[e] })), b.e, (v) => set((o) => { o.e = v; }), 'lt-seg--energy')),
          h('div', { class: 'lt-field' }, h('span', { class: 'lt-field__label' }, 'Chords'), segmented('Progression', S.PROG_NAMES.map((n, j) => ({ value: j, label: n })), b.p, (v) => set((o) => { o.p = v; }))),
          h('label', { class: 'lt-check' }, h('input', { type: 'checkbox', checked: !!b.m, onchange: (e) => set((o) => { o.m = e.target.checked ? 1 : 0; }) }), h('span', null, 'Melody'))),
        h('div', { class: 'lt-edit__row' },
          button('← Move', () => this.moveBlock(i, -1), { disabled: i === 0, cls: 'lt-btn--quiet' }),
          button('Move →', () => this.moveBlock(i, 1), { disabled: i >= this.store.song.f.length - 1, cls: 'lt-btn--quiet' }),
          button('Duplicate', () => { this.store.change((x) => { x.f.splice(i + 1, 0, Object.assign({}, x.f[i])); }, { undo: true }); this.sel = i + 1; this.render({}); }, { cls: 'lt-btn--quiet' }),
          button('Remove', () => { this.sel = -1; this.store.change((x) => { x.f.splice(i, 1); }, { undo: true }); }, { cls: 'lt-btn--quiet lt-btn--danger' }),
          button('Done', () => { this.sel = -1; this.render({}); }, { cls: 'lt-btn--quiet' })));
    }
    moveBlock(i, by) {
      const j = i + by; if (j < 0 || j >= this.store.song.f.length) return;
      this.store.change((x) => { const [m] = x.f.splice(i, 1); x.f.splice(j, 0, m); }, { undo: true });
      this.sel = j; this.focusBlock = j; this.render({});
    }
    blockKey(e, i) {
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.moveBlock(i, e.key === 'ArrowLeft' ? -1 : 1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.sel = i; this.focusBlock = i; this.store.change((x) => { x.f[i].e = clamp(x.f[i].e + (e.key === 'ArrowUp' ? 1 : -1), 1, 5); }, { undo: true }); this.say('Energy ' + this.store.song.f[i].e + ': ' + S.ENERGY_TEXT[this.store.song.f[i].e]); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.sel = -1; this.focusBlock = Math.max(0, i - 1); this.store.change((x) => { x.f.splice(i, 1); }, { undo: true }); }
    }
    draw(pos) {
      if (!this.head) return;
      this.head.style.display = pos < 0 ? 'none' : 'block';
      const els = this.root.querySelectorAll('.lt-block');
      this.layout.forEach((it, i) => {
        const on = pos >= it.s && pos < it.s + it.l;
        const el = els[i]; if (!el) return;
        el.classList.toggle('is-playing', on);
        el.querySelector('.lt-block__fill').style.transform = 'scaleX(' + (on ? (pos - it.s) / it.l : 0) + ')';
      });
      if (pos >= 0) {
        this.head.style.transform = `translateX(calc(${pos / BAR} * var(--bw)))`;
        const sc = this.scroller;
        if (sc.scrollWidth > sc.clientWidth) {
          const bw = parseFloat(this.inner.style.getPropertyValue('--bw')) || 10;
          const x = pos / BAR * bw;
          if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = x - 40;
        }
      }
    }
  }

  // ---------- Start ----------

  const KINDS = { chords: ChordLab, melody: Melody, structure: Structure };
  function boot() {
    document.querySelectorAll('.lt[data-tool]').forEach((el) => {
      const K = KINDS[el.dataset.tool];
      if (!K || el.ltTool) return;
      el.textContent = '';
      try { el.ltTool = new K(el); } catch (e) { console.error(e); el.append(h('p', { class: 'lt-muted' }, 'This tool could not start in this browser.')); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.RALearnTools = { boot };
})();
