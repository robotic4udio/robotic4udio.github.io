#!/usr/bin/env python3
"""Builds Tesseract's "What's inside" slideshow from its manual's picture cards.

Reads the site's copy of the manual (plugins/tesseract/manual/: engines.html, effect-list.html,
modulators.html, players.html), whose cards show every engine, effect, modulator type and note player
with a picture from the real editor and a line on what it does. Writes:

  _data/tesseract_inside.json            the slides: a title, a count, and the items (name, line, picture)
  assets/images/tesseract/inside/*.webp  each card's picture, 320 px wide (cwebp), and the big pictures

Run it again whenever the manual is copied in anew (it needs cwebp: brew install webp):
  python3 scripts/make-tesseract-inside.py
"""
import html
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANUAL = os.path.join(ROOT, "plugins", "tesseract", "manual")
OUT_IMAGES = os.path.join(ROOT, "assets", "images", "tesseract", "inside")
OUT_DATA = os.path.join(ROOT, "_data", "tesseract_inside.json")
WEB_IMAGES = "/assets/images/tesseract/inside/"


def text(fragment):
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def cards(page):
    """Every card of a manual page under the heading it stands under: {heading: [items]}."""
    source = open(os.path.join(MANUAL, page), encoding="utf-8").read()
    groups, heading = {}, None
    pattern = re.compile(r'<h[23][^>]*>(.*?)</h[23]>|<div class="card">(.*?)</p></div>', re.S)
    for match in pattern.finditer(source):
        if match.group(1) is not None:
            heading = text(match.group(1))
            continue
        card = match.group(2)
        picture = re.search(r'<img src="images/([^"]+)"', card).group(1)
        name = text(re.search(r'<div class="name">(.*?)</div>', card, re.S).group(1))
        line = text(card.split("<p>", 1)[1]) if "<p>" in card else ""
        groups.setdefault(heading, []).append({"name": name, "line": line, "picture": picture})
    return groups


def webp(picture, width=320, quality=68):
    """The manual's JPEG as a WebP for the slideshow; returns its address on the site."""
    os.makedirs(OUT_IMAGES, exist_ok=True)
    base = os.path.splitext(picture)[0] + ".webp"
    target = os.path.join(OUT_IMAGES, base)
    source = os.path.join(MANUAL, "images", picture)
    if not os.path.exists(target) or os.path.getmtime(target) < os.path.getmtime(source):
        subprocess.run(["cwebp", "-quiet", "-q", str(quality), "-resize", str(width), "0", source, "-o", target], check=True)
    return WEB_IMAGES + base


def items(*lists):
    out = []
    for group in lists:
        for item in group:
            out.append({"name": item["name"], "line": item["line"], "image": webp(item["picture"])})
    return out


def main():
    engines = cards("engines.html")
    effects = cards("effect-list.html")
    modulators = cards("modulators.html")
    players = cards("players.html")
    # The Tal effect has a section of its own instead of a card
    effects.setdefault("Tal", [{"name": "Tal", "picture": "fx-tal.jpg",
                                "line": "An effect you write as code, in Tal, the suite's own audio language."}])

    engine_count = sum(len(v) for k, v in engines.items() if k not in ("Chip", "Tal")) + 2  # Chip and Tal are one engine each
    effect_count = sum(len(v) for v in effects.values())
    if engine_count != 65:
        sys.exit(f"expected 65 engines in the manual, found {engine_count}: check the slide texts")

    slides = [
        {"kicker": "Engines", "title": "Synthesis and samples", "count": len(engines["Synthesis"]) + len(engines["Samples"]),
         "unit": "engines", "text": "Wavetables, wave sequences, FM, additive, spectral and speech synthesis, a sampler with a full sample map, a granular cloud, Transform's performances and Mangle's trailer takes.",
         "items": items(engines["Synthesis"], engines["Samples"])},
        {"kicker": "Engines", "title": "Drum machines", "count": len(engines["Drum Machines"]), "unit": "engines",
         "text": "The 808, 909 and 606 as they were built, the 78, the Hex Kit and Pops, a Synth Kit of synthesised drums and Punch, a kick designer.",
         "items": items(engines["Drum Machines"])},
        {"kicker": "Engines", "title": "Physical models", "count": len(engines["Physical"]), "unit": "engines",
         "text": "Grand piano, tine and reed pianos, organ and pipe organ, strings, brass, woodwinds, a choir, harps, mallets, percussion and a mesh of any shape, each drawn as it plays.",
         "items": items(engines["Physical"])},
        {"kicker": "Engines", "title": "Analogue circuits", "count": len(engines["Analog"]), "unit": "engines",
         "text": "Classic monophonic and polyphonic synthesizers modelled as circuits, a modular with patch cables, a string machine, tape replay, a theremin.",
         "items": items(engines["Analog"])},
        {"kicker": "Engines", "title": "Sound chips and code", "count": len(engines["Chip"]), "unit": "chips",
         "text": "The Chip engine plays the SID, the 2A03, the Game Boy, the POKEY, Paula and more; Tal lets you write a layer's sound as code.",
         "items": items(engines["Chip"], engines["Tal"])},
    ]
    effect_slides = [
        ("Dynamics", ["Dynamics"]),
        ("Drive, amps and cabs", ["Drive & Lo-fi", "Amps & Cabs"]),
        ("EQ, filters and pitch", ["EQ & Filter", "Pitch & Tone"]),
        ("Delay and reverb", ["Delay & Reverb"]),
        ("Modulation and stereo", ["Modulation", "Stereo"]),
        ("Rhythm, glitch and code", ["Rhythm & Glitch", "Tal"]),
    ]
    for title, headings in effect_slides:
        chosen = [effects[h] for h in headings]
        slides.append({"kicker": "Effects", "title": title, "count": sum(len(c) for c in chosen), "unit": "effects",
                       "text": "On every layer, two auxes and the master: " + ", ".join(h.replace("&", "and") for h in headings) + ".",
                       "items": items(*chosen)})
    slides.append({"kicker": "Modulation", "title": "Sixteen modulators, any type", "count": sum(len(v) for v in modulators.values()), "unit": "types",
                   "text": "Sixteen slots, each any of these types, per voice or global, routed by a matrix that reaches every control.",
                   "items": items(*modulators.values())})
    slides.append({"kicker": "PLAY", "title": "Note players", "count": sum(len(v) for v in players.values()), "unit": "players",
                   "text": "In front of the sound, a shared chain and one for each layer: arpeggios, chords, strums, echoes, bass lines, a tracker and an Ensemble.",
                   "items": items(*players.values())})
    big = [("multi.jpg", "Multis", "Up to eight patches at once, each on its own channel and key range."),
           ("browser.jpg", "The browser", "Presets, starting points, samples, effects and players, searchable by sound."),
           ("mod.jpg", "Morph and macros", "A morph pad across the four layers and eight macros."),
           ("mix.jpg", "The mixer", "Strips for the four layers, two auxes and the master.")]
    slides.append({"kicker": "And more", "title": "Multis, browser, morph and mixer", "count": 2500, "unit": "presets", "count_plus": True,
                   "text": "Over 2,500 factory presets to start from, eight patches at once in a Multi, MPE.",
                   "big": True,
                   "items": [{"name": n, "line": l, "image": webp(p, width=720, quality=70)} for p, n, l in big]})

    data = {"engines": engine_count, "effects": effect_count,
            "modulator_types": sum(len(v) for v in modulators.values()),
            "players": sum(len(v) for v in players.values()), "slides": slides}
    with open(OUT_DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(f"{len(slides)} slides, {sum(len(s['items']) for s in slides)} pictures; {engine_count} engines, {effect_count} effects")


if __name__ == "__main__":
    main()
