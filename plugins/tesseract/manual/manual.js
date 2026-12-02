// The Tesseract User Manual: the contents' chapters, search across every page (the index in search-index.js, so it
// works from files on disk), the search results page, the words searched for marked on the page opened, and the
// "On this page" list following the reading.
(function () {
  "use strict";
  const data = window.ROBOTIC_MANUAL || { pages: [] };

  // The contents: chapters open and close; the page being read kept in view
  document.querySelectorAll (".chapter-title").forEach (button => button.addEventListener ("click", () => {
    const chapter = button.parentElement;
    chapter.classList.toggle ("open");
    button.setAttribute ("aria-expanded", chapter.classList.contains ("open") ? "true" : "false");
  }));
  const active = document.querySelector (".subpages > li.active") || document.querySelector (".pages > li.active");
  if (active)
    active.scrollIntoView ({ block: "center" });
  const menu = document.querySelector (".topbar .menu");
  if (menu)
    menu.addEventListener ("click", () => document.body.classList.toggle ("navopen"));
  document.querySelectorAll (".sidebar a").forEach (a => a.addEventListener ("click", () => document.body.classList.remove ("navopen")));

  // Search
  const words = text => text.toLowerCase().normalize ("NFKD").replace (/[̀-ͯ]/g, "").match (/[a-z0-9~+#.\/-]+/g) || [];
  const escape = text => text.replace (/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const prepared = [];
  data.pages.forEach (page => page.sections.forEach (section => prepared.push ({
    page, section,
    pageTitle: page.title.toLowerCase(),
    title: section.title.toLowerCase(),
    text: section.text.toLowerCase()
  })));

  function search (query, limit) {
    const terms = words (query);
    if (terms.length === 0)
      return [];
    const hits = [];
    for (const item of prepared) {
      let score = 0, all = true;
      for (const term of terms) {
        const inTitle = item.title.includes (term), inPage = item.pageTitle.includes (term);
        let count = 0, at = item.text.indexOf (term);
        while (at >= 0 && count < 20) { ++count; at = item.text.indexOf (term, at + term.length); }
        if (! inTitle && ! inPage && count === 0) { all = false; break; }
        score += (inTitle ? 12 : 0) + (inPage ? 6 : 0) + Math.min (count, 8);
        if (item.title === term || item.pageTitle === term)
          score += 10;
      }
      if (! all)
        continue;
      if (item.section.id === "")
        score += 2; // (the page itself before its sections, when as good)
      hits.push ({ item, score });
    }
    hits.sort ((a, b) => b.score - a.score);
    return hits.slice (0, limit).map (h => h.item);
  }

  function snippet (item, query) {
    const terms = words (query);
    const text = item.section.text;
    const lower = text.toLowerCase();
    let at = -1;
    for (const term of terms)
      if ((at = lower.indexOf (term)) >= 0)
        break;
    const start = Math.max (0, at - 60);
    let part = (start > 0 ? "…" : "") + text.slice (start, start + 170) + (start + 170 < text.length ? "…" : "");
    part = escape (part);
    for (const term of terms)
      if (term.length > 1)
        part = part.replace (new RegExp ("(" + term.replace (/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
    return part;
  }

  function link (item, query) {
    return item.page.id + ".html?hl=" + encodeURIComponent (query) + (item.section.id ? "#" + item.section.id : "");
  }

  function entry (item, query, cls) {
    const where = item.page.chapter + " › " + item.page.title;
    const what = item.section.id ? item.section.title : item.page.title;
    return `<a class="${cls || ""}" href="${link (item, query)}"><div class="where">${escape (where)}</div>`
         + `<div class="what">${escape (what)}</div><div class="snippet">${snippet (item, query)}</div></a>`;
  }

  const input = document.getElementById ("search");
  const box = document.querySelector (".search .results");
  let selected = -1;
  function show() {
    const query = input.value.trim();
    if (query.length < 2) { box.hidden = true; return; }
    const hits = search (query, 10);
    selected = -1;
    box.innerHTML = hits.length ? hits.map (h => entry (h, query)).join ("")
                                + `<a class="all" href="search.html?q=${encodeURIComponent (query)}">All results for “${escape (query)}”</a>`
                                : `<div class="none">Nothing found for “${escape (query)}”.</div>`;
    box.hidden = false;
  }
  if (input) {
    input.addEventListener ("input", show);
    input.addEventListener ("focus", show);
    input.addEventListener ("keydown", e => {
      const items = [...box.querySelectorAll ("a")];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (items.length === 0) return;
        selected = (selected + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach ((a, i) => a.classList.toggle ("selected", i === selected));
        items[selected].scrollIntoView ({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (selected >= 0 && items[selected])
          location.href = items[selected].getAttribute ("href");
        else if (input.value.trim())
          location.href = "search.html?q=" + encodeURIComponent (input.value.trim());
      } else if (e.key === "Escape") {
        box.hidden = true;
        input.blur();
      }
    });
    document.addEventListener ("click", e => { if (! e.target.closest (".search")) box.hidden = true; });
    document.addEventListener ("keydown", e => {
      if (e.key === "/" && document.activeElement !== input && ! e.target.closest ("input, textarea")) {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  const params = new URLSearchParams (location.search);

  // The search page
  const results = document.getElementById ("search-results");
  if (results) {
    const query = params.get ("q") || "";
    if (input) input.value = query;
    const hits = search (query, 200);
    document.title = (query ? "“" + query + "”" : "Search") + " · Tesseract User Manual";
    results.innerHTML = query
      ? `<p class="lead">${hits.length} ${hits.length === 1 ? "result" : "results"} for “${escape (query)}”.</p>`
        + hits.map (h => `<div class="hit">${entry (h, query)}</div>`).join ("")
      : `<p class="lead">Type in the search field above.</p>`;
  }

  // The words searched for, marked on the page opened from a result
  const highlight = params.get ("hl");
  const article = document.querySelector ("article");
  if (highlight && article) {
    const terms = words (highlight).filter (t => t.length > 1);
    if (terms.length) {
      const pattern = new RegExp ("(" + terms.map (t => t.replace (/[.*+?^${}()|[\]\\]/g, "\\$&")).join ("|") + ")", "ig");
      const walker = document.createTreeWalker (article, NodeFilter.SHOW_TEXT, {
        acceptNode: node => node.parentElement.closest ("script, style, .crumbs, .pager") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push (walker.currentNode);
      let first = null;
      for (const node of nodes) {
        if (! pattern.test (node.nodeValue)) continue;
        pattern.lastIndex = 0;
        const span = document.createElement ("span");
        span.innerHTML = escape (node.nodeValue).replace (pattern, "<mark>$1</mark>");
        node.parentNode.replaceChild (span, node);
        first = first || span.querySelector ("mark");
      }
      if (first && ! location.hash)
        first.scrollIntoView ({ block: "center" });
    }
  }

  // "On this page": the heading being read lit
  const links = [...document.querySelectorAll (".onpage a")];
  if (links.length && "IntersectionObserver" in window) {
    const byId = new Map (links.map (a => [a.getAttribute ("href").slice (1), a]));
    const visible = new Set();
    const observer = new IntersectionObserver (entries => {
      entries.forEach (e => e.isIntersecting ? visible.add (e.target.id) : visible.delete (e.target.id));
      const headings = [...document.querySelectorAll ("article h2[id], article h3[id]")];
      const current = headings.find (h => visible.has (h.id));
      if (current) links.forEach (a => a.classList.toggle ("current", a === byId.get (current.id)));
    }, { rootMargin: "-70px 0px -65% 0px" });
    document.querySelectorAll ("article h2[id], article h3[id]").forEach (h => observer.observe (h));
  }
}) ();
