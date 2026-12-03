---
title: "Melody: chord tones, tension and motifs"
order: 5
levels: [Intermediate]
description: A good tune knows where it stands against the chords. Rest on chord tones, move through the notes between, lean on the notes that want to resolve, and build the whole thing from one small idea.
summary: Chord tones on the strong beats, passing and leaning notes between, shape, and growing a tune from a motif.
tesseract: |
  Melodies need a voice that sings. In Tesseract, try a single layer with a plucked, mallet or electric piano engine and the **Note Echo** player set to a dotted eighth: each note you play repeats, softer, and the echoes fill the gaps between your phrases. For lines you want to sequence rather than play, the **Tracker** and **Bass Line** players hold patterns of notes; export a melody from the sketcher as MIDI and play it through Tesseract in your DAW to hear it in a real sound.
---

A melody moves over chords that keep changing underneath it. The same note can be a calm resting place over one chord and a sharp itch over the next. So the first skill in writing tunes is hearing where a note stands against the chord under it, and the melody sketcher colours every note to show you:

- **Gold: chord tone.** The note is in the chord. Stable, at rest.
- **Pale: scale tone.** In the key, not in the chord, and not rubbing against it. Gentle colour.
- **Orange: leaning note.** A half step from a chord tone. It rubs, and it wants to move onto that chord tone.
- **Red: outside the key.** Spice. Use it in passing, on the way to something that belongs.

## Chord tones only: safe, and a bit plain

Start with a tune made entirely of chord tones. It cannot sound wrong, but listen to how stiff it is: it outlines the chords rather than singing over them.

{% include learn-tool.html tool="melody" title="Listen" text="Over I – vi – IV – V, a tune of chord tones only. Every note is gold." recipe='{"key":"C","mode":"major","prog":"I vi IV V","melBars":4,"tempo":96,"mel":"0:4:E4 4:4:G4 8:4:C5 12:4:G4 16:4:A4 20:4:C5 24:4:E5 28:4:C5 32:4:F4 36:4:A4 40:4:C5 44:4:A4 48:4:G4 52:4:B4 56:8:D5","hide":["progs","export","rhythm"]}' %}

## The notes between: passing and neighbour notes

Most melodies move by step most of the time. To get from one chord tone to the next by step you pass through notes that are not in the chord. A **passing note** walks between two chord tones (E, F, G over C); a **neighbour note** steps away and comes back (G, A, G). Put them on the weaker parts of the beat, and keep the chord tones on the strong beats, and the line flows while the harmony stays clear.

{% include learn-tool.html tool="melody" title="Listen" text="The same chords. Chord tones still fall on the beats; pale and orange notes now move between them." recipe='{"key":"C","mode":"major","prog":"I vi IV V","melBars":4,"tempo":96,"mel":"0:6:G4 6:2:A4 8:4:G4 12:2:F4 14:2:E4 16:6:C5 22:2:B4 24:4:A4 28:2:G4 30:2:F4 32:6:A4 38:2:G4 40:4:F4 44:2:E4 46:2:F4 48:4:B4 52:4:A4 56:8:G4","hide":["progs","export","rhythm"]}' %}

## Leaning notes: tension on the beat

Now do the opposite: put the non-chord note **on** the strong beat and let it step onto the chord tone afterwards. This is called an **appoggiatura**, from the Italian for “leaning”. It is the most expressive device in melody: a sigh, a catch in the voice. The orange note lands, rubs against the chord, and resolves down by a step.

{% include learn-tool.html tool="melody" title="Listen" text="Every bar starts on a leaning note (orange) and falls a step onto a chord tone (gold)." recipe='{"key":"C","mode":"major","prog":"I vi IV V","melBars":4,"tempo":80,"mel":"0:8:F4 8:8:E4 16:8:B4 24:8:A4 32:8:B4 40:8:A4 48:8:C5 56:8:B4","hide":["progs","export","rhythm"]}' %}

The rule of thumb: **tension on the beat must resolve by step**. A leaning note that jumps away instead of resolving sounds like a mistake; the same note followed by its resolution sounds like feeling.

## Shape: steps, leaps and the arch

A few habits shared by most singable tunes:

- **Mostly steps, some leaps.** Steps carry the line; leaps give it a lift.
- **After a leap, step back.** Jump up a sixth, then come down by step to fill the gap. The ear expects it.
- **One high point.** A phrase usually climbs to one peak and settles. Save the highest note for the moment that matters most.
- **End on a chord tone**, and on home if the phrase is a full stop.

## Motifs: one idea, many times

Memorable melodies are rarely a string of different ideas. They take a **motif**, a short shape of three to six notes with its own rhythm, and repeat it, changing it each time so it stays fresh. The ear recognises the rhythm and contour even as the notes move.

Ways to change a motif, all in the sketcher's tools (select bars on the ruler first):

- **Repeat** it exactly: confidence.
- **Step up or down** in the scale (a **sequence**): the same shape, a new place. Over chords that move down by step or by fifths, a falling sequence fits almost by itself.
- **Invert** it, turning the shape upside down: a rise becomes a fall.
- **Reverse** it, playing the notes backwards.

{% include learn-tool.html tool="melody" title="Try it" text="A one-bar motif. Click bar 1 on the ruler, press Repeat, then click bar 2 and press Step down. Keep going for bars 3 and 4, then play." recipe='{"key":"C","mode":"major","prog":"vi ii V I","melBars":4,"tempo":92,"mel":"0:2:A4 2:2:B4 4:4:C5 8:4:E5 12:4:C5","hide":["progs","export"]}' %}

## Question and answer

Two phrases of the same length, beginning alike, make a **period**: the first ends open (on V, or on a note other than home) and asks a question; the second answers and closes on home. Listen for the first half stopping on D over G, and the second half coming down to C.

{% include learn-tool.html tool="melody" title="Listen" text="Eight bars: a four-bar question ending on V, a four-bar answer ending on home." recipe='{"key":"C","mode":"major","prog":"I V I V I IV V I","melBars":8,"tempo":104,"mel":"0:4:E4 4:4:G4 8:8:C5 16:4:B4 20:4:A4 24:8:G4 32:4:E4 36:4:G4 40:8:C5 48:4:B4 52:4:C5 56:8:D5 64:4:E5 68:4:D5 72:8:C5 80:4:A4 84:4:C5 88:8:F4 96:4:D4 100:4:F4 104:8:B3 112:16:C4","hide":["progs","export"]}' %}

## Stuck? Start from a rhythm

Rhythm makes a tune recognisable more than pitch does. On the full [melody sketcher](/learn/tools/melody/), choose a **Starter rhythm** and press **Fill**: it writes notes on that rhythm from your chords, chord tones on the beats and steps between. It is a sketch, not a song: keep the bar you like, repeat it, and rewrite the rest.

## In short

- Know where each note stands: **chord tone**, **scale tone**, **leaning note** or **outside**.
- Chord tones on strong beats are stable; passing and neighbour notes move between them.
- A leaning note on the beat (an **appoggiatura**) is the most expressive move, as long as it resolves by step.
- Build tunes from a **motif**: repeat it, sequence it, invert it. Pair phrases as **question and answer**.
