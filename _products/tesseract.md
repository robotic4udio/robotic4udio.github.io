---
title: Tesseract
order: 0
showcase: true  # shown with the includes in _includes/tesseract/ (hero video, films, what's inside, clips)
category: instrument  # instrument, effect or tool: which group the shop lists it in
kind: Synth
search_kind: multi-engine synth plugin  # what the page's title in search results calls it: "<title>: <search_kind> (VST3, AU)"
status_label: Out now
hero_headline: The synth that does it all.
hero_tagline: Every sound. Every era. Every engine.
hero_text: "65 engines, from wavetables, FM and a sampler to physical models of piano, strings, brass, woodwinds and choir, classic analogue circuits, drum machines and sound chips. Four of them on every note."
hero_facts:
  - { n: "65", what: engines }
  - { n: "4", what: layers on every note }
  - { n: "100", what: effects }
  - { n: "16", what: note players }
  - { n: "2,500+", what: presets }
  - { n: "8", what: patches in a Multi }
  - { n: "MPE", what: "" }
# The hero's window, a different engine every few seconds: full-window renders by the plugin repo's
# TesseractShots (factory presets, the EDIT page where it shows the instrument), WebP 1400 px wide
hero_shots:
  - { file: /assets/images/tesseract/engines/piano.webp, group: Physical, engine: Piano }
  - { file: /assets/images/tesseract/engines/wavetable.webp, group: Synthesis, engine: Wavetable }
  - { file: /assets/images/tesseract/engines/brass.webp, group: Physical, engine: Brass }
  - { file: /assets/images/tesseract/engines/dco.webp, group: Analog, engine: DCO Poly }
  - { file: /assets/images/tesseract/engines/fm.webp, group: Synthesis, engine: FM }
  - { file: /assets/images/tesseract/engines/choir.webp, group: Physical, engine: Choir }
  - { file: /assets/images/tesseract/engines/granular.webp, group: Samples, engine: Granular }
  - { file: /assets/images/tesseract/engines/chip.webp, group: Chip, engine: SID 6581 }
tagline: A synthesizer of four layers, each playing an engine of its own.
description: Tesseract is a synthesizer of four layers, each playing one of 65 engines, from wavetables, FM and a sampler to modelled pianos, strings, choirs, classic analogue circuits, drum machines and sound chips. Sixteen modulators and a matrix that reaches every control, note players, a mixer with about a hundred effects, and Multis of up to eight patches. AU, VST3 and standalone.
image: /assets/images/tesseract/tesseract.jpg
image_alt: "Tesseract's window in its Singularity Ember look: the RA logo, the tesseract's wireframe and the preset bar in the header, the SYNTH page with layers A to D along the top, layer A's Virtual Analog engine with its waveform, the filter curve, the amp and filter envelopes, the layer's mix, range, cross-modulation and output scope"
manual: /plugins/tesseract/manual/

# Price and sale come from Moonbase (_data/shop.json, scripts/sync-shop.py): it is on sale once its
# Moonbase product (moonbase_id, else this file's name) is in the storefront with a release;
# on_sale: false keeps it "Coming soon" even then.

stats:
  - 4 layers, each its own engine
  - 65 engines in six groups
  - Polyphony up to 32 voices
  - 2 filters per layer, 46 types
  - 16 modulators, any type
  - Matrix of 32 routes
  - 8 macros and a morph pad
  - 16 note players
  - 100 effects
  - Multis of up to 8 patches
  - Over 2,500 factory presets
  - MPE

features:
  - title: Four layers, any engine on each
    clip: layers
    kicker: Layers
    text: Every note plays four layers, A to D, and each has an engine of its own, its own two filters, amp and filter envelopes, a low-pass gate, a key and velocity range and three insert effects. Blend them, split them across the keys, or let one layer modulate another or run into it in series.
  - title: Synthesis
    clip: synthesis
    kicker: 13 engines
    text: Wavetable, Wave Sequence, Virtual Analog, Supersaw, FM with its own page of operators, Additive with drawn and resynthesised spectra, Phase Dist, Formant, Noise, Chaos, Spectral, Speech and a Drum Machine.
  - title: Samples
    clip: samples
    kicker: 4 engines
    text: A sampler with a full sample map (groups, velocity layers, round robins, slices, loops and Deep zones with their own filters and envelopes), a granular engine that plays the map, a wavetable or what comes in at the sidechain, Transform, which performs a pool of sounds in time with the song, and Mangle, which pushes recordings to extremes into trailer hits, risers and drones, one take a key. Any layer can be resampled into a new sample, and outside instruments sampled automatically.
  - title: Drum machines
    image: /plugins/tesseract/manual/images/drum-machine-808-edit.jpg
    kicker: 8 engines
    text: The 808, 909 and 606 as they were built, every instrument's knobs on a front panel, beside the 78, the Hex Kit and Pops. The Synth Kit makes every key its own synthesised drum, and Punch designs kicks from a drawn pitch curve, a click, dirt and a sub tail, or matches one you drop on it. Every knob is a matrix destination and can be MIDI-learned.
  - title: Physical models
    clip: physical
    kicker: 19 engines
    text: Piano, Tine Piano, Electric Keys, Organ, Pipe Organ, Strings, Woodwinds, Brass, Choir, Plucked, Harp & Dulcimer, Free Reeds, Mallets, Percussion, Objects, a Mesh of any shape and more, each played from its own EDIT page with a drawing of the instrument and the controls that shape it.
  - title: Analog models
    clip: analog
    kicker: 19 engines
    text: Classic monophonic and polyphonic synthesizers, each with its own circuit and filter, a modular with patch cables, a string machine, a tape-replay keyboard, a theremin and an ondes Martenot.
  - title: Sound chips and code
    clip: chips
    kicker: 9 chips and Tal
    text: The Chip engine plays the SID, the NES 2A03, the Game Boy, the AY-3-8910 and YM2149, the POKEY, Paula and the YM2612, with tracker macros. Tal lets you write a layer's sound in code, with knobs of its own.
  - title: Modulation everywhere
    clip: modulation
    kicker: MOD
    text: Sixteen modulator slots of any type (envelopes, LFOs, drawn shapes, steps, patterns, followers, chaos and more), per voice or global, a matrix that reaches every knob, every EDIT value and every effect parameter, a morph pad across the four layers and eight macros.
  - title: Players in front of the sound
    clip: players
    kicker: PLAY
    text: The PLAY page puts note players before the layers, a shared chain and one for each layer, arpeggiator, chords, harmonies, strum, echoes, a bass-line sequencer, a tracker, an Ensemble that turns chords into an arrangement, and players written in Tal.
  - title: A mixer with effects
    clip: effects
    kicker: MIX
    text: Each layer, two auxes and the master have rows of inserts with about a hundred of the suite's effects, from compressors, amps and tape to delays and reverbs, Event Horizon among them, with sends to the auxes and faders.
  - title: Multis, browser and the AI
    clip: browser
    kicker: MULTI and the browser
    text: Play up to eight patches at once as a Multi, each on its own MIDI channel and key range. The browser holds presets, starting points, samples, effects and players, searchable by sound. With your own key, the AI designs and changes a sound from a description and listens to the result.

# The homepage's "in use" cards (clips in assets/video/tesseract/, cut from the UI reels)
home_features:
  - title: Four engines on every note
    text: A grand piano, a chip lead, a choir, a growl bass. Every note plays four layers, each with an engine of its own.
    clip: layers
  - title: Instruments drawn as they play
    text: Brass, strings, woodwinds, a choir, harps and mallets, modelled and shown live on their EDIT pages.
    clip: physical
  - title: Classic circuits
    text: Nineteen analogue models, each with its own circuit and filter, from a four-pole bass to a string machine.
    clip: analog
  - title: Modulation that reaches everything
    text: Sixteen modulators of any type, a 32-route matrix, a morph pad and eight macros.
    clip: modulation
  - title: A band in one Tesseract
    text: A Multi plays up to eight patches at once, each on its own channel, key range and mixer strip.
    clip: multi
  - title: 100 effects on every layer
    text: Compressors, amps and cabinets, tape, delays and reverbs, on each layer, two auxes and the master.
    clip: effects

# Videos: films on YouTube, every sound made with the plugin; shown as privacy-enhanced embeds (youtube-nocookie.com).
videos:
  - title: "Dark Score: a cinematic cue made entirely with Tesseract"
    youtube: 2xitE3rtj6A
  - title: "Iron Dawn: a dark hybrid cyberpunk score made with Tesseract"
    youtube: medagV4DG8w
  - title: "Space March: a dark space-opera march made with Tesseract"
    youtube: JL058zAsbEc
  - title: "Space March, visualised: every note of 22 Tesseracts"
    youtube: GdRAa_MahPE
  - title: "Enchanted Forest: a playful orchestral cue made with Tesseract"
    youtube: D6DEVFJeZ0s
  - title: "Christmas: a festive orchestral score made with Tesseract"
    youtube: F4qZYRweOZo
  - title: "Spy Hero: a secret-agent score made with Tesseract"
    youtube: mndI2gDgGVE
  - title: "Dark Analog: an 80s analogue synth score made with Tesseract"
    youtube: BqQMacTkfpE

# Audio demos: put the files in assets/audio/tesseract/ and list them here.
demos: []

# Screenshots: the first is drawn by the plugin repo's tools/EditorShots (TesseractShots),
# the rest come from the manual. For your own, put them in assets/images/tesseract/.
screenshots:
  - file: /assets/images/tesseract/tesseract.jpg
    caption: The SYNTH page, four layers along the top
  - file: /plugins/tesseract/manual/images/piano.jpg
    caption: The Piano's EDIT page, the grand drawn beside its strings
  - file: /plugins/tesseract/manual/images/mod.jpg
    caption: The MOD page, a drawn envelope, the matrix, the morph pad and the macros
  - file: /plugins/tesseract/manual/images/mix.jpg
    caption: The MIX page, strips for the four layers, two auxes and the master
thumbnails:
  - { file: /plugins/tesseract/manual/images/fm-page.jpg, caption: FM }
  - { file: /plugins/tesseract/manual/images/additive-page.jpg, caption: Additive }
  - { file: /plugins/tesseract/manual/images/sample-map.jpg, caption: Sample map }
  - { file: /plugins/tesseract/manual/images/organ-edit.jpg, caption: Organ }
  - { file: /plugins/tesseract/manual/images/choir.jpg, caption: Choir }
  - { file: /plugins/tesseract/manual/images/modular-patch.jpg, caption: Modular }
  - { file: /plugins/tesseract/manual/images/chip-page.jpg, caption: Chip }
  - { file: /plugins/tesseract/manual/images/tal-page.jpg, caption: Tal }
  - { file: /plugins/tesseract/manual/images/play.jpg, caption: PLAY }
  - { file: /plugins/tesseract/manual/images/multi.jpg, caption: Multi }

# Systems it is released for (the page's structured data); Windows comes in 1.0.1.
operating_system: macOS

specs:
  - name: Type
    value: Synthesizer of four layers, up to 32 voices (instrument plugin)
  - name: Engines
    value: "65: Synthesis, Samples, Drum Machines, Physical, Analog, Chip and Tal"
  - name: Factory content
    value: Over 2,500 presets, their samples and the Mangle presets' takes
  - name: Formats
    value: AU, VST3 and Standalone (macOS; Windows to follow)
  - name: macOS
    value: macOS 11 or later, Apple Silicon and Intel
  - name: Sound design with Claude
    value: "Optional, with your own Anthropic key: describe a sound and Claude sets Tesseract to make it and listens to the result"
  - name: Status
    value: Released, version 1.2.1
  - name: Price
    value: To be announced
---
Tesseract is a synthesizer of four layers. Each layer plays an engine of its own, and the four are blended, modulated and played together as one instrument: a wavetable over a modelled piano, a choir under a classic analogue bass, a sound chip beside a granular cloud. Sixty-five engines in six groups, a modulation matrix that reaches every control, note players in front of the sound and a mixer of the suite's effects behind it.

**New in 1.2.1:** the Hurdy-Gurdy can be played by a crank: a wheel with weight, turned by any controller (or the mod wheel), its buzz from the crank's pushes, and a TurnHandle Hurdy-Gurdy preset; long convolution reverbs about six times lighter on CPU, Spectral and Speech presets resting when silent, and a lighter window.

**New in 1.2.0:** a Drum Machines group of eight engines: the 808, 909 and 606 as built, the 78, the Hex Kit and Pops, the Synth Kit (a kit of synthesised drums, each key its own sound) and Punch, a kick designer that matches a kick you drop on it; 49 new drum presets; MIDI Learn for any control, with 14-bit controllers, NRPN and encoders; key maps on the keyboard strip; Tal and Modular layers that ring out in full and start every note clean; and lighter on CPU.

**New in 1.1.0:** five engines (Mangle, Transform, Mesh, Wave Sequence and Pipe Organ) and Seed tables; Balkan playing in the Brass and Woodwinds (shakes, rips, falls, trills); bells, a gamelan, folk drones and flutes, throat singing and guitar feedback; Deep zones in the sampler, the Break player, MIDI export from the players and a direct MIDI channel; about 670 new presets, among them over a hundred drum kits with groove players and the Balkan, Dark Pop, Trip-Hop and Mangle packs; and every preset sounding the same however it is reached, renders identical every time.
