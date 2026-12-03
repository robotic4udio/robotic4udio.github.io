/* ==========================================================================
   Learn: sound. A small Web Audio synth and a sample-accurate scheduler.

   Instruments are what the tools play through, one per part ('keys', 'lead',
   'bass', 'drums'). An instrument is any object with
       play(midi, velocity 0..1, when (AudioContext time), duration seconds)
       stop(when)          (optional: silence everything from then on)
   made by a factory (ctx, destination) => instrument. setInstrument(part,
   factory) swaps one, so Tesseract's engine (WebAssembly in an AudioWorklet,
   see the plugin repo's tools/WebDemo) can replace the built-in voices later
   without the tools changing.

   The context starts only after a click or key press (browsers require it).
   ========================================================================== */
(function (root) {
  'use strict';

  let ctx = null, master = null, reverbSend = null, analyser = null;
  const muted = typeof location !== 'undefined' && /[?&]mute=1\b/.test(location.search);
  const factories = {};
  const instruments = {};
  let noiseBuffer = null;

  function context() { return ctx; }

  // Call from a user gesture. Returns the running context.
  async function ensure() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) throw new Error('This browser has no Web Audio.');
      ctx = new AC({ latencyHint: 'interactive' });
      buildMaster();
    }
    if (ctx.state !== 'running') await ctx.resume();
    return ctx;
  }

  function buildMaster() {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
    const out = ctx.createGain();
    // ?mute=1 in the address: everything runs (scheduler, playhead, analyser) but nothing is heard.
    out.gain.value = muted ? 0 : 0.9;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    comp.connect(analyser); analyser.connect(out); out.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(comp);
    // A light room: a generated impulse (decaying stereo noise, darker as it fades).
    const conv = ctx.createConvolver();
    conv.buffer = impulse(2.4);
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 1;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 5200;
    reverbSend.connect(conv); conv.connect(tone); tone.connect(wet); wet.connect(comp);
    const n = ctx.sampleRate;
    noiseBuffer = ctx.createBuffer(1, n, n);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  function impulse(seconds) {
    const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const k = 0.15 + 0.8 * t; // darker as it decays
        lp += (Math.random() * 2 - 1 - lp) * (1 - k);
        d[i] = lp * Math.pow(1 - t, 2.6) * (i < rate * 0.012 ? i / (rate * 0.012) : 1);
      }
    }
    return buf;
  }

  // A part's output: dry into the master, some into the room.
  function partOutput(send) {
    const g = ctx.createGain();
    g.connect(master);
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(s); s.connect(reverbSend);
    return g;
  }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- The built-in voices ----------

  // A soft electric piano with a pad's tail: a sine carrier with a decaying FM "tine",
  // a detuned triangle underneath, a closing low-pass and a gentle envelope.
  function keysFactory(options) {
    const o = Object.assign({ level: 0.16, fm: 1.1, bright: 7, attack: 0.006, sustain: 0.42, decay: 1.6, release: 0.55, send: 0.32, maxVoices: 28 }, options);
    return function (ctx, out) {
      const voices = [];
      function play(midi, vel, when, dur) {
        const f = mtof(midi);
        vel = Math.max(0.05, Math.min(1, vel));
        const end = when + Math.max(0.05, dur);
        if (voices.length >= o.maxVoices) {
          const v = voices.shift();
          try { v.gain.gain.cancelScheduledValues(when); v.gain.gain.setTargetAtTime(0, when, 0.01); v.stopAt(when + 0.08); } catch (e) { /* already gone */ }
        }
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 0.4;
        const cutTop = Math.min(12000, f * o.bright * (0.6 + 0.6 * vel));
        const cutLow = Math.min(9000, f * 2.5 + 300);
        filter.frequency.setValueAtTime(cutTop, when);
        filter.frequency.setTargetAtTime(cutLow, when + 0.01, o.decay * 0.5);

        const car = ctx.createOscillator();
        car.type = 'sine';
        car.frequency.value = f;
        const modOsc = ctx.createOscillator();
        modOsc.type = 'sine';
        modOsc.frequency.value = f * 1.0;
        const modGain = ctx.createGain();
        const idx = f * o.fm * (0.4 + 0.9 * vel) * (midi > 84 ? 0.5 : 1);
        modGain.gain.setValueAtTime(idx, when);
        modGain.gain.setTargetAtTime(idx * 0.12, when + 0.002, 0.22);
        modOsc.connect(modGain); modGain.connect(car.frequency);

        const tri = ctx.createOscillator();
        tri.type = 'triangle';
        tri.frequency.value = f;
        tri.detune.value = 5;
        const triGain = ctx.createGain();
        triGain.gain.value = 0.28;

        car.connect(filter); tri.connect(triGain); triGain.connect(filter);
        filter.connect(gain); gain.connect(out);

        const peak = o.level * (0.35 + 0.65 * vel) * (midi < 48 ? 0.8 : 1);
        const g = gain.gain;
        g.setValueAtTime(0, when);
        g.linearRampToValueAtTime(peak, when + o.attack);
        g.setTargetAtTime(peak * o.sustain, when + o.attack, o.decay * 0.45);
        g.cancelScheduledValues(end);
        g.setTargetAtTime(0, end, o.release / 4);
        const stopTime = end + o.release * 1.6;
        const nodes = [car, modOsc, tri];
        nodes.forEach((n) => { n.start(when); n.stop(stopTime); });
        const v = { gain, stopAt: (t) => nodes.forEach((n) => { try { n.stop(t); } catch (e) { /* stopped */ } }), end: stopTime };
        voices.push(v);
        car.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); gain.disconnect(); };
      }
      function stop(when) {
        for (const v of voices.splice(0)) {
          try { v.gain.gain.cancelScheduledValues(when); v.gain.gain.setTargetAtTime(0, when, 0.03); v.stopAt(when + 0.2); } catch (e) { /* gone */ }
        }
      }
      return { play, stop };
    };
  }

  // A round bass: sine and a filtered saw.
  function bassFactory() {
    return function (ctx, out) {
      const voices = [];
      function play(midi, vel, when, dur) {
        const f = mtof(midi);
        const end = when + Math.max(0.05, dur);
        const gain = ctx.createGain();
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass'; filt.Q.value = 0.7;
        filt.frequency.setValueAtTime(900, when);
        filt.frequency.setTargetAtTime(260, when, 0.12);
        const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = f;
        const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = f;
        const bg = ctx.createGain(); bg.gain.value = 0.35;
        a.connect(filt); b.connect(bg); bg.connect(filt); filt.connect(gain); gain.connect(out);
        const peak = 0.32 * (0.4 + 0.6 * vel);
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(peak, when + 0.008);
        gain.gain.setTargetAtTime(peak * 0.7, when + 0.01, 0.3);
        gain.gain.cancelScheduledValues(end);
        gain.gain.setTargetAtTime(0, end, 0.04);
        const stopT = end + 0.3;
        [a, b].forEach((n) => { n.start(when); n.stop(stopT); });
        const v = { gain, nodes: [a, b] };
        voices.push(v);
        a.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); gain.disconnect(); };
      }
      function stop(when) {
        for (const v of voices.splice(0)) { try { v.gain.gain.cancelScheduledValues(when); v.gain.gain.setTargetAtTime(0, when, 0.02); v.nodes.forEach((n) => n.stop(when + 0.15)); } catch (e) { /* gone */ } }
      }
      return { play, stop };
    };
  }

  // Synthesised drums on General MIDI's notes: 36 kick, 38 snare, 42 hat, 46 open hat, 49 crash.
  function drumsFactory() {
    return function (ctx, out) {
      const live = new Set();
      function track(src, g) { live.add(src); src.onended = () => { live.delete(src); g.disconnect(); }; }
      function noise(when, len, type, freq, q, level, decay) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(level, when);
        g.gain.setTargetAtTime(0, when + 0.002, decay);
        src.connect(f); f.connect(g); g.connect(out);
        src.start(when, Math.random() * 0.5); src.stop(when + len);
        track(src, g);
      }
      function play(note, vel, when) {
        vel = Math.max(0.05, Math.min(1, vel));
        if (note === 36) {
          const o = ctx.createOscillator(); o.type = 'sine';
          o.frequency.setValueAtTime(150, when);
          o.frequency.exponentialRampToValueAtTime(48, when + 0.11);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, when);
          g.gain.exponentialRampToValueAtTime(0.9 * vel, when + 0.004);
          g.gain.exponentialRampToValueAtTime(0.001, when + 0.42);
          o.connect(g); g.connect(out);
          o.start(when); o.stop(when + 0.45);
          track(o, g);
          noise(when, 0.02, 'highpass', 3000, 0.7, 0.08 * vel, 0.004);
        } else if (note === 38) {
          const o = ctx.createOscillator(); o.type = 'triangle';
          o.frequency.setValueAtTime(220, when);
          o.frequency.exponentialRampToValueAtTime(160, when + 0.05);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.35 * vel, when);
          g.gain.setTargetAtTime(0, when + 0.002, 0.04);
          o.connect(g); g.connect(out);
          o.start(when); o.stop(when + 0.25);
          track(o, g);
          noise(when, 0.3, 'bandpass', 1900, 0.6, 0.55 * vel, 0.06);
        } else if (note === 42) {
          noise(when, 0.08, 'highpass', 7500, 0.8, 0.22 * vel, 0.018);
        } else if (note === 46) {
          noise(when, 0.4, 'highpass', 7000, 0.8, 0.2 * vel, 0.09);
        } else if (note === 49) {
          noise(when, 2.2, 'highpass', 4500, 0.5, 0.2 * vel, 0.5);
        }
      }
      function stop(when) {
        for (const s of live) { try { s.stop(when); } catch (e) { /* gone */ } }
        live.clear();
      }
      return { play, stop };
    };
  }

  factories.keys = keysFactory();
  factories.lead = keysFactory({ level: 0.2, fm: 1.6, bright: 9, sustain: 0.5, decay: 1.2, release: 0.35, send: 0.26, maxVoices: 8 });
  factories.bass = bassFactory();
  factories.drums = drumsFactory();
  const sends = { keys: 0.36, lead: 0.28, bass: 0.05, drums: 0.12 };

  function instrument(part) {
    if (!instruments[part]) instruments[part] = factories[part](ctx, partOutput(sends[part] === undefined ? 0.2 : sends[part]));
    return instruments[part];
  }
  // Swap the instrument a part plays through (e.g. a WebAssembly engine). Takes effect at once.
  function setInstrument(part, factory, send) {
    factories[part] = factory;
    if (send !== undefined) sends[part] = send;
    if (instruments[part] && instruments[part].stop && ctx) instruments[part].stop(ctx.currentTime);
    delete instruments[part];
  }

  // Plays one note now (auditioning a chord or a key).
  function audition(part, notes, vel, dur) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    for (const n of notes) instrument(part).play(n, vel === undefined ? 0.7 : vel, t, dur || 0.9);
  }

  // ---------- The scheduler ----------
  // Plays a pattern of events in sixteenth steps, looped, looking ahead a little so timing
  // doesn't depend on the main thread. Only one transport plays at a time on a page.

  let current = null;
  const LOOKAHEAD = 0.12, TICK_MS = 25;

  class Transport {
    constructor(opts) {
      this.tempo = (opts && opts.tempo) || 96;
      this.pattern = { length: 64, events: [] };
      this.byStep = new Map();
      this.playing = false;
      this.loop = true;
      this.onStop = null;
      this.listeners = new Set();
    }
    setPattern(p) {
      this.pattern = p;
      this.byStep = new Map();
      for (const e of p.events) {
        const k = Math.floor(e.s);
        if (!this.byStep.has(k)) this.byStep.set(k, []);
        this.byStep.get(k).push(e);
      }
      if (this.playing && this.step >= p.length) this.step = 0;
    }
    stepDur() { return 60 / this.tempo / 4; }
    setTempo(bpm) {
      if (this.playing === true) {
        const pos = this.position();
        let sched = this.step;
        if (sched < pos - 1) sched += this.pattern.length; // the loop point was already scheduled
        this.tempo = bpm;
        this.anchorTime = ctx.currentTime - ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)); this.anchorStep = pos;
        this.nextTime = Math.max(ctx.currentTime, this.anchorTime + (sched - pos) * this.stepDur());
        this.looped = true;
      } else this.tempo = bpm;
    }
    async start(fromStep) {
      await ensure();
      if (current && current !== this) current.stop();
      current = this;
      this.playing = true;
      this.step = fromStep || 0;
      this.nextTime = ctx.currentTime + 0.06;
      this.anchorTime = this.nextTime; this.anchorStep = this.step;
      this.looped = false;
      clearInterval(this.timer);
      this.timer = setInterval(() => this.tick(), TICK_MS);
      this.tick();
      this.listeners.forEach((f) => f(true));
    }
    stop() {
      if (!this.playing) return;
      this.playing = false;
      clearInterval(this.timer);
      if (ctx) for (const p in instruments) if (instruments[p].stop) instruments[p].stop(ctx.currentTime);
      if (current === this) current = null;
      this.listeners.forEach((f) => f(false));
    }
    tick() {
      if (!this.playing || this.playing === 'ending') return;
      const sd = this.stepDur();
      while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
        const evs = this.byStep.get(this.step);
        if (evs) for (const e of evs) {
          const when = this.nextTime + (e.s - this.step) * sd;
          instrument(e.ch).play(e.n, e.v, Math.max(when, ctx.currentTime), e.l * sd * 0.98);
        }
        this.step++;
        this.nextTime += sd;
        if (this.step >= this.pattern.length) {
          if (!this.loop) { const t = this.nextTime; setTimeout(() => this.stop(), Math.max(0, (t - ctx.currentTime) * 1000 + 300)); this.step = this.pattern.length; this.playing = 'ending'; return; }
          this.step = 0;
          this.looped = true;
          // Keep the playhead's arithmetic simple: re-anchor at the loop point.
          this.anchorTime = this.nextTime; this.anchorStep = 0;
        }
      }
    }
    // Where the music is now (what is being heard), in steps.
    position() {
      if (!this.playing || !ctx) return -1;
      const lat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
      let pos = this.anchorStep + (ctx.currentTime - lat - this.anchorTime) / this.stepDur();
      const len = this.pattern.length || 1;
      if (this.playing === 'ending') return Math.max(0, Math.min(pos, len));
      if (pos < 0 && !this.looped) return 0;
      return ((pos % len) + len) % len;
    }
    onChange(f) { this.listeners.add(f); }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden && current) current.stop(); });
  }

  // The level before the (possibly muted) output, for checks: RMS of the latest block.
  function level() {
    if (!analyser) return 0;
    const d = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(d);
    let s = 0; for (const v of d) s += v * v;
    return Math.sqrt(s / d.length);
  }

  root.RALearnAudio = { ensure, context, level, muted, Transport, audition, setInstrument, instrument, keysFactory, bassFactory, drumsFactory };
})(typeof self !== 'undefined' ? self : this);
