# Tesseract User Manual: how pages are written

The manual is a reference in the manner of Talos's (`apps/Talos/Manual`): complete, exact, browsable, many pages. Every
page is a fragment in `source/<id>.html` (its id from `toc.json`); `python3 scripts/build-manual.py Tesseract` wraps it
in the page frame (sidebar, breadcrumbs, search, previous/next) and writes the pages flat into `plugins/Tesseract/Manual/`,
which `robotic_add_plugin` builds into the plugin with `manual.css`, `manual.js`, `search-index.js` and `images/`; the
header menu's manual item writes them out and opens `index.html`. Never write the frame, `<html>`, `<head>` or the page's
`<h1>`: the build adds them from `toc.json`. Never edit the built pages: edit `source/` and build again. The Tal Reference
page is generated from Tal's own table (Talos's `source/tal-reference.json`).

## Voice

- A manual for musicians and sound designers. Precise, plain, neutral. It explains; it never sells.
- Second person, present tense, British spelling (colour, behaviour, centre, licence (noun), analyse, modelled).
- Say what a control is and what it does, then how to use it: "**DETUNE** spreads the unison copies apart in pitch."
- One fact per sentence where possible. Short paragraphs (2-4 sentences).
- State limits and exceptions plainly: "The Sampler has no unison: one take a note."
- Never:
  - promotional or evaluative words: powerful, seamless, effortless, intuitive, robust, cutting-edge, unique,
    innovative, stunning, incredible, easy, simply, just, quickly, ultimate, best, perfect, amazing, game-changing;
  - phrases addressing the reader's feelings or ambitions ("whether you're...", "unleash", "imagine");
  - rhetorical questions, exclamation marks, "Let's", "Now,", "In this section we will", "It's worth noting that",
    "under the hood", "dive into";
  - em dashes as a stylistic tic (use a colon, a comma or a new sentence);
  - groups of three adjectives; summaries that repeat the page; closing encouragement.
- Never name the AI's provider (Claude, Anthropic) except where the screen does: the API and MCP connection items of
  **Menu › AI**. Elsewhere it is "the AI", its chat ">_ TALK". Never mention prices.
- No trademarks: no other maker's product, brand or model name (instruments, synths, effects, chips' makers' product
  names, other plugins) anywhere, except in three forms, and only where the plugin's notes say what was modelled:
  - an engine page's heading: the fragment's first two lines (after an optional comment) are
    `<p class="modelled-on">Modelled on Roland Juno-60</p>` (maker and the model actually studied; two or more where it
    truly follows several, each with its engine in brackets on a page of several engines) and its owners' note
    `<p class="modelled">Roland and Juno-60 are trademarks of Roland Corporation. They are used only to identify the
    instrument studied; Robotic Audio is not affiliated with, sponsored or endorsed by Roland.</p>`, each on one line. The
    build puts the first into the page's `<h1>` after its title ("DCO Poly — Modelled on Roland Juno-60", the second part
    quieter) and the note right under it; the page's `<title>`, the contents, the sidebar, links and the search keep the
    neutral title. Name an owner only when certain of it; otherwise "... are trademarks of their respective owners. ...
    not affiliated with, sponsored or endorsed by them." (`build-manual.py` refuses one without the other.)
  - the Trademarks page's rows (`trademarks.html`, Reference): `<tr class="trademark">` a name, its owner, the engine;
    a new "Modelled on" adds its row there.
  Use the plugin's own neutral names everywhere else (Tine Piano, Reed Piano, Clavi, Ladder Mono...), page titles
  included. Plain instrument names (piano, theremin, harp, tonewheel organ) and the bare numbers 808, 909, 606 are fine.
  `scripts/check-trademarks.py` checks the sources and the built pages, allowing exactly these forms. Never "forge".
- Name things exactly as the screen shows them. Labels shown in capitals on screen are written in capitals and bold on
  first use in a passage: **OSCILLATOR**, **EDIT MAP**, **PER VOICE**. Menu paths: **Menu › Look › Singularity Ember**
  (the › character). Keys: `<kbd>Cmd</kbd>+<kbd>Z</kbd>` (macOS names; the About This Manual page gives Windows').
- Units as the plugin writes them: ms, dB, Hz, %, st, BPM; a space between number and unit (30 ms, −6 dB); minus as −.
- Explain internals only where they change how the reader works ("a layer that is silent costs nothing").

## What goes on a page

- Start with `<p class="lead">`: one or two sentences saying what the page covers.
- Then sections: `<h2 id="kebab-id">Title Case Heading</h2>` and `<h3 id="...">` below. Every h2 and h3 needs an id
  (unique on the page): the build makes the page's contents and the search from them.
- Cover everything a user meets: every control, menu item, option, key, limit. Depth over brevity, but no padding.
- Facts come from the code. `plugins/Tesseract/AGENTS.md` and its `AgentNotes/` are a map: confirm labels, menu items,
  ranges and keys in the code (`Source/Parameters.h` names, ranges, defaults and choices; the editor's
  `setButtonText`, `addItem`, `setTooltip`, section titles; the DSP's voicing schemas for EDIT pages). If something
  can't be confirmed, leave it out. Developer-only things (bench tools, class names, source file names, environment
  variables, task numbers, dates of development, what was measured against which recording) never appear.

## The manual mirrors the engine menu exactly

The rule (the user's, 2026-11-30): "I want the structure of the manual to match the structure of the plugin, EXACTLY." The
engine chapters are the layer's engine menu (`engineMenu` in `PluginEditor.cpp`, from `Params::engineGroups`) as it shows:
nothing combined that the menu keeps apart, nothing split that it keeps together, no level the menu doesn't have.

- `source/engine-menu.txt` is the menu written out by `build/debug/tools/PluginBench/TesseractBench enginemenu` (an entry a
  line, two spaces a level, `Name >` a submenu, `[Name]` a section heading). Write it again whenever the menu, an engine or a
  starting point changes. `build-manual.py --check` fails unless the manual's tree equals it line for line;
  `build-manual.py Tesseract --menu-tree` prints the manual's tree in the same form (diff the two).
- A chapter per top-level entry of the menu, same name, same order (Synthesis, Samples, Physical, Analog, then Chip and Tal),
  marked `"menu": true` in `toc.json`. A group's chapter holds its engines as pages in the menu's order, titled as the menu
  names them, after at most one first page marked `"intro": true` (a table of its engines and what they share, no
  narrative). Chip, a submenu of chips on the top level, is a chapter of its chips (its intro: the engine itself); Tal, a
  plain entry, a chapter of one page.
- Subpages only where the menu opens a submenu of pages: none today. An engine's submenu of starting points (Physical and
  Analog: `<Engine> (as set)`, then its starting points under section headings) is one list, not pages: its page mirrors it
  in its Starting Points section, under `<h3 id="engine-menu">In the Engine Menu</h3>`, as a table of a row per heading in
  the menu's order (`Category` | the starting points in the menu's order, a note in brackets after a name allowed). An engine
  the menu shows without a submenu (Drum Model, every Synthesis and Samples engine) has no such table.
- What an engine's EDIT page or its own instrument menu holds (Brass's trumpets, Drum Model's 29 models, Drum Machine's
  machines, Choir's voice types) is never a page: each is a section of the engine's page, after its Its Instruments table
  (`<h2 id="<engine>-<instrument>">`, its parts as h3, theirs as h4). A section's own "Modelled on" goes right under its h2
  (`<p class="modelled-on">` then `<p class="modelled">`); the build puts it into that h2 as on a page's h1.
- An engine is one page, never two engines on a page. Its page explains what the engine is, its shared controls and its EDIT
  page once, then its instruments.
- The other chapters follow the plugin's pages in the order of the tabs: SYNTH (the layer page's cards, with the sample map,
  auto-sampling and RESAMPLE opened from them), the engine chapters, GLOBAL, MOD, MIX, PLAY, MULTI; then the AI and the
  reference.
- Every engine page has the same parts, in this order (headings as written; leave a part out only when there is nothing true
  to say):
  1. (a modelled instrument only) `<p class="modelled-on">` and `<p class="modelled">` (Voice, above), then the lead;
  2. `<h2 id="what-it-is">What It Is</h2>`: the instrument (or the original it models: what it was, its character,
     never its name outside the heading line) and what Tesseract computes;
  3. its picture: the EDIT page with this engine loaded (images in `Manual/images/`, reused);
  4. `<h2 id="controls">Its Controls</h2>` (the layer page's controls) and `<h2 id="edit-page">Its EDIT Page</h2>` (sections
     and values, one by one, `dl.params`, names exactly as on screen);
  5. `<h2 id="how-it-differs">How It Differs</h2>`: what sets it apart from its neighbours and when to choose it;
  6. `<h2 id="instruments">Its Instruments</h2>` (an engine with an instrument menu): a table, then each instrument's section;
  7. `<h2 id="starting-points">Starting Points and Presets</h2>`: In the Engine Menu (above) where the menu has a submenu,
     its starting points otherwise, and its factory presets;
  8. `<h2 id="tips">Tips</h2>`.

## Building blocks (use only these)

- `<p>`, `<ul>`/`<ol>` with `<li>`, `<strong>`, `<em>` (rarely), `<code>` (Tal code, text the user types, file names
  the user sees), `<kbd>`.
- Controls: `<dl class="params"><dt>NAME</dt><dd>What it does. <span class="range">0–100 %</span></dd></dl>`.
- Tables: `<table><thead><tr><th>…</th></tr></thead><tbody>…</tbody></table>`.
- A note: `<div class="note"><p>…</p></div>` (sparingly). A warning: `<div class="warning"><p>…</p></div>`.
- Steps: `<ol class="steps"><li>…</li></ol>`.
- Pictures: `<figure><img src="images/<file>" alt="…"><figcaption>…</figcaption></figure>`, only files in
  `plugins/Tesseract/Manual/images/` (every one is compiled into the plugin: JPEG, the editor's own width or less,
  under ~250 KB; no unused files).
- Code: `<pre><code>…</code></pre>` for Tal examples.
- Links to other pages: `<a href="<page-id>.html">Title</a>` or `<a href="<page-id>.html#<h2-id>">…</a>`, page ids
  from `toc.json` only. Link generously.
- `<p class="modelled-on">`, `<p class="modelled">` and `<tr class="trademark">` only as described under Voice.
- An engine with an EDIT page (or EDIT FM, EDIT TAL, EDIT CHIP, EDIT MAP, the MODULAR page) has a picture of that page,
  with a fitting preset or starting point loaded, beside the section that describes it.
- No inline styles, scripts, other classes, or HTML comments other than an optional first line.
