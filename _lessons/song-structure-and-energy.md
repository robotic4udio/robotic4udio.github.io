---
title: "Song structure and energy: from loop to song"
order: 6
levels: [Advanced]
description: A loop becomes a song when its parts get roles and the energy has a shape. How sections contrast, how a pre-chorus ramps, how a build sets up a drop, and how a film cue grows with the picture.
summary: Sections and their roles, the energy curve, and how pop songs, builds and drops, and film cues are shaped.
tesseract: |
  Energy is arrangement, and arrangement is a sound changing over time. Tesseract's eight **macros** and its **morph pad** are made for this: map one macro to a layer's filter, its level and the reverb send together, then automate that one macro from verse to chorus in your DAW. As a **Multi**, Tesseract plays up to eight patches at once on their own MIDI channels, so the MIDI file from the song planner (chords, melody and bass on separate channels) can play into a Multi of pad, lead and bass, ready to arrange.
---

Most music starts as a loop: four chords, a tune, a groove that feels good going round. And most unfinished music stays there. The step from a loop to a song is not more ideas. It is giving a few ideas **roles**, putting them in an **order**, and shaping the **energy** so the listener feels they are going somewhere.

## Contrast and return

A song needs two things in balance: repetition, so the listener can hold on to it, and contrast, so they stay curious. The usual answer is a few sections, each repeated, each different from its neighbours in a clear way:

<div class="table-wrap" markdown="1">

| Section | Role | Typical moves |
|---|---|---|
| **Intro** | sets the mood and the key | sparse; often the chorus chords, quietly |
| **Verse** | tells; carries the story | lower melody, fewer instruments, chords that wander |
| **Pre-chorus** | ramps; builds expectation | new chords (often starting on IV or ii), rising line, ends on V |
| **Chorus** | pays off; the part people remember | highest melody, fullest sound, strongest chords, a hook |
| **Bridge** | escapes; something new before the last chorus | new chords (vi or IV first), different rhythm, often quieter |
| **Break** | breathes; takes things away | drums or bass drop out |
| **Build** | winds up | rising pitch, a snare roll speeding up, filters opening |
| **Drop** | releases; everything at once | full beat, bass and hook together |
| **Outro** | lets go | the intro’s material, or the chorus fading |

</div>

Verse and chorus usually use different progressions, or the same chords in a different order. Starting the chorus on I after a verse that avoided I makes the chorus feel like arriving home.

## Energy is many small things

“Energy” is not just loudness. A section feels bigger when any of these go up:

- **Density**: more instruments, more notes at once.
- **Register**: melody and chords higher, bass lower: a wider span.
- **Rhythm**: busier drums, shorter notes, eighths becoming sixteenths.
- **Harmonic rhythm**: chords changing faster.
- **Melody**: higher, longer notes, more repetition of the hook.

In the song planner, each block has an energy from 1 to 5. Each level adds one of these: the bass at 2, kick and hi-hats at 3, the full beat at 4, then busier hats, a crash and chords an octave fuller at 5. Draw the curve and you hear the arrangement follow it.

## The pop shape

Press play and watch the line: two hills, the second higher, a dip for the bridge, then the last chorus as the peak.

{% include learn-tool.html tool="structure" title="Listen" text="A pop song: verse on A (I – V – vi – IV), pre-chorus on B, chorus on C (vi – IV – I – V)." recipe='{"key":"C","mode":"major","tempo":104,"progs":[{"prog":"I V vi IV","melBars":4,"mel":"0:4:G4 4:4:E4 8:8:C4 16:4:D4 20:4:G4 24:8:G4 32:4:A4 36:4:C5 40:8:A4 48:4:A4 52:4:G4 56:8:F4"},{"prog":"IV V iii vi"},{"prog":"vi IV I V","melBars":4,"mel":"0:6:E5 6:2:D5 8:8:C5 16:6:C5 22:2:A4 24:8:A4 32:6:G4 38:2:A4 40:8:C5 48:4:B4 52:4:C5 56:8:D5"}],"form":"intro:4:1:0:0 verse:8:2:0:1 prechorus:4:3:1:0 chorus:8:4:2:1 verse:8:3:0:1 prechorus:4:3:1:0 chorus:8:5:2:1 bridge:8:2:1:0 chorus:8:5:2:1 outro:4:1:0:0"}' %}

Notice the second verse sits a little higher (energy 3, not 2) than the first: the song has already been somewhere, so the verse cannot fall all the way back. And the last chorus is often repeated or lifted, never smaller than the one before.

**Try it:** select the second chorus and set its energy to 4, the same as the first. Then play from the bridge (select it, press play) and hear how much less the ending lands.

## Build and drop

Dance music turns the same idea into a mechanism. A **break** takes the beat away, so the ear rests and starts to wait. A **build** creates more and more expectation: a snare roll that doubles its speed, a rising line, often a filter opening. Then the **drop** gives everything back at once, on the downbeat, usually with a crash.

{% include learn-tool.html tool="structure" title="Listen" text="Build and drop in A minor: i – VI – III – VII. Listen to the build’s snare double its speed into each drop." recipe='{"key":"A","mode":"minor","tempo":124,"progs":[{"prog":"i VI III VII"},{"prog":"VI VII i i"},{"prog":"i VI III VII","melBars":4,"mel":"0:3:E5 3:3:C5 6:2:A4 8:3:E5 11:3:C5 14:2:A4 16:3:F5 19:3:C5 22:2:A4 24:3:F5 27:3:C5 30:2:A4 32:3:E5 35:3:C5 38:2:G4 40:3:E5 43:3:C5 46:2:G4 48:3:D5 51:3:B4 54:2:G4 56:4:D5 60:4:B4"}],"form":"intro:8:2:0:0 break:8:1:1:1 build:8:4:1:1 drop:16:5:2:1 break:8:2:1:0 build:8:4:1:1 drop:16:5:2:1 outro:8:3:0:0"}' %}

The key insight: **the drop is loud because the moment before it was empty.** A build that keeps everything playing has nowhere to go. In the planner, try setting the first break to energy 4 and hear the first drop lose its impact.

## Film cues: growing with the picture

A film cue has no verses and choruses; it follows the picture. But it is shaped by the same tools, and the most common shape is a slow rise: **establish** (a sound and a mood, sparse), **develop** (the theme enters, a pulse starts), **build** (more layers, a rising line, harmony moving faster), **climax** at the important moment on screen, then **release**.

{% include learn-tool.html tool="structure" title="Listen" text="A film cue in D minor: the theme on i – VI, a build on iv – VI – VII, the climax on i – VI – III – VII, then a quiet ending." recipe='{"key":"D","mode":"minor","tempo":84,"progs":[{"prog":"i VI","bars":2,"melBars":4,"mel":"0:8:A4 8:8:D5 16:8:E5 24:8:F5 32:12:D5 44:4:C5 48:16:Bb4"},{"prog":"iv VI VII VII"},{"prog":"i VI III VII"}],"form":"intro:4:1:0:0 verse:8:2:0:1 build:8:3:1:0 chorus:8:5:2:0 break:4:1:0:0 outro:4:2:0:1"}' %}

Some habits of cue writing:

- **Hit points** (a door opening, a cut, a punch) are where the music lands its changes: a new block, a crash, a key change. Lay the blocks out so a block starts on each one; at a known tempo, the planner’s time ruler tells you where each bar falls.
- **Harmony that moves slower** reads as bigger and calmer; chords changing every bar, then every beat, raise the tension without getting louder.
- **The theme returns changed**: the motif from the opening, now higher, fuller, or in major, is the payoff.
- **Leave room for dialogue**: low energy is not failure; it is space.

## A method for your own songs

1. Make your loop in the [chord lab](/learn/tools/chords/) and a tune in the [melody sketcher](/learn/tools/melody/): that is your chorus, on progression C.
2. Write a calmer progression for the verse (A) and a ramp for the pre-chorus or build (B), ending on V or another dominant.
3. In the [song planner](/learn/tools/structure/), start from a template and assign A, B and C to the blocks.
4. Shape the energy so each peak is higher than the last, and put a dip before every peak.
5. Export the MIDI: chords, melody, bass and drums arrive on separate tracks in your DAW, ready for real sounds.

## In short

- A song is a few ideas with **roles**: verse tells, pre-chorus ramps, chorus pays off, bridge escapes.
- **Energy** comes from density, register, rhythm, harmonic rhythm and melody, not volume alone.
- **Contrast makes the peaks**: the drop needs the break, the chorus needs the verse.
- Film cues follow the picture: establish, develop, build, climax, release, with changes on the hit points.
