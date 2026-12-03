/* Tesseract's showcase (the homepage and its product page; the markup is in _includes/tesseract/):
   - muted loops (the hero's montage, the clips of the plugin in use) load and play only while on screen,
     and never for visitors who prefer reduced motion or save data: their posters stand in;
   - the hero's window crossfades through the engines while in view (not with reduced motion);
   - the film player loads YouTube's privacy-enhanced embed only when the visitor presses play;
   - the "What's inside" slideshow: swipe, arrows, keys and dots, moving on by itself while in view
     (not with reduced motion, nor while the pointer or focus is on it, nor once the visitor has taken over);
   - counters that tick up once as they come into view.
   Nothing here makes a sound: every video is muted and has no audio track; the films play only on a click. */
(function () {
  "use strict";

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var still = reduced || saveData;
  var hasIO = "IntersectionObserver" in window;

  /* ---------- Muted loops, only while in view ---------- */
  function setUpLoops() {
    var videos = document.querySelectorAll("video[data-tx-autoplay]");
    if (still || !hasIO || !videos.length) return;
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          visible.add(v);
          v.muted = true;
          if (v.preload !== "auto") { v.preload = "auto"; }
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          visible.delete(v);
          v.pause();
        }
      });
    }, { rootMargin: "120px 0px", threshold: 0.2 });
    videos.forEach(function (v) {
      v.muted = true;
      v.addEventListener("playing", function () { v.classList.add("is-playing"); });
      io.observe(v);
    });
    document.addEventListener("visibilitychange", function () {
      visible.forEach(function (v) {
        if (document.hidden) v.pause();
        else { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      });
    });
  }

  /* ---------- The hero's window, a different engine every few seconds ---------- */
  function setUpShots() {
    var stack = document.querySelector("[data-tx-shots]");
    if (!stack || still) return;
    var shots = stack.querySelectorAll(".tx-shots__img");
    var label = document.querySelector("[data-tx-shot-label]");
    var labelBox = label && label.parentNode;
    if (shots.length < 2) return;
    var index = 0, timer = null, inView = true, HOLD = 3600;

    function load(img) {
      if (!img.getAttribute("src") && img.dataset.src) img.src = img.dataset.src;
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    }
    function show(i) {
      var next = shots[i];
      load(next).then(function () {
        shots[index].classList.remove("is-on");
        shots[index].setAttribute("aria-hidden", "true");
        next.classList.add("is-on");
        next.removeAttribute("aria-hidden");
        index = i;
        if (label) {
          labelBox.classList.add("is-changing");
          setTimeout(function () { label.textContent = next.dataset.label; labelBox.classList.remove("is-changing"); }, 350);
        }
        load(shots[(i + 1) % shots.length]); // the one after, ready in time
        schedule();
      });
    }
    function schedule() {
      clearTimeout(timer);
      if (inView && !document.hidden) timer = setTimeout(function () { show((index + 1) % shots.length); }, HOLD);
    }
    if (hasIO) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; schedule(); }).observe(stack);
    }
    document.addEventListener("visibilitychange", schedule);
    // Start once the page has loaded, so the first picture and the page come first
    function start() { load(shots[1]); schedule(); }
    if (document.readyState === "complete") start(); else window.addEventListener("load", start);
  }

  /* ---------- The film player ---------- */
  function setUpFilms() {
    var player = document.querySelector("[data-tx-films]");
    if (!player) return;
    var frame = player.querySelector("[data-tx-frame]");
    var caption = player.querySelector("[data-tx-caption]");
    var picks = player.querySelectorAll("[data-tx-pick]");
    var base = frame.querySelector("[data-tx-still]").getAttribute("src").replace(/[^/]+$/, "");

    function embed(id, title) {
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&modestbranding=1";
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      frame.innerHTML = "";
      frame.appendChild(iframe);
      frame.classList.add("is-playing");
    }

    function show(id, title, play) {
      caption.textContent = title;
      picks.forEach(function (b) {
        if (b.getAttribute("data-id") === id) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      if (play) { embed(id, title); return; }
      frame.classList.remove("is-playing");
      frame.innerHTML = '<img class="tx-film__still" alt="" src="' + base + id + '.webp">' +
        '<a class="tx-film__play" href="https://www.youtube.com/watch?v=' + id + '"><span class="tx-film__button" aria-hidden="true"></span>' +
        '<span class="visually-hidden">Play: </span></a>';
      var a = frame.querySelector(".tx-film__play");
      a.querySelector(".visually-hidden").textContent = "Play: " + title;
      a.addEventListener("click", function (e) { e.preventDefault(); embed(id, title); });
    }

    var first = frame.querySelector("[data-tx-play]");
    first.addEventListener("click", function (e) {
      e.preventDefault();
      embed(first.getAttribute("data-id"), first.getAttribute("data-title"));
    });
    picks.forEach(function (b) {
      // A film picked from the list plays at once: the visitor clicked it
      b.addEventListener("click", function () {
        show(b.getAttribute("data-id"), b.getAttribute("data-title"), true);
        if (window.innerWidth < 900) frame.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      });
    });
  }

  /* ---------- What's inside ---------- */
  function setUpShow() {
    var show = document.querySelector("[data-tx-show]");
    if (!show) return;
    var track = show.querySelector("[data-tx-track]");
    var slides = track.children;
    var dots = show.querySelectorAll("[data-tx-dot]");
    var index = 0, timer = null, inView = false, hovered = false, focused = false, takenOver = false;
    var DWELL = 6500;

    function current() {
      var w = track.clientWidth || 1;
      return Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / w)));
    }
    // The track is as tall as the slide in view, so a short slide leaves no gap under it
    function fit() {
      var slide = slides[index];
      if (slide) track.style.height = slide.offsetHeight + "px";
    }
    function mark(i) {
      index = i;
      fit();
      dots.forEach(function (d, n) {
        if (n === i) d.setAttribute("aria-selected", "true");
        else d.removeAttribute("aria-selected");
      });
      restartProgress();
    }
    function go(i, smooth) {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduced ? "smooth" : "auto" });
      mark(i);
    }
    function running() { return !still && inView && !hovered && !focused && !takenOver && !document.hidden; }
    function restartProgress() {
      show.classList.remove("is-running");
      void show.offsetWidth; // restart the active dot's fill
      if (running()) show.classList.add("is-running");
    }
    function schedule() {
      clearTimeout(timer);
      if (running()) {
        show.classList.add("is-running");
        timer = setTimeout(function () { go(index + 1, true); schedule(); }, DWELL);
      } else {
        show.classList.remove("is-running");
      }
    }
    function takeOver() { takenOver = true; schedule(); }

    show.querySelector("[data-tx-prev]").addEventListener("click", function () { takeOver(); go(current() - 1, true); });
    show.querySelector("[data-tx-next]").addEventListener("click", function () { takeOver(); go(current() + 1, true); });
    dots.forEach(function (d, n) { d.addEventListener("click", function () { takeOver(); go(n, true); }); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); takeOver(); go(current() + 1, true); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); takeOver(); go(current() - 1, true); }
      else if (e.key === "Home") { e.preventDefault(); takeOver(); go(0, true); }
      else if (e.key === "End") { e.preventDefault(); takeOver(); go(slides.length - 1, true); }
    });
    // A swipe or a trackpad scroll is the visitor taking over too
    ["touchstart", "wheel"].forEach(function (type) {
      track.addEventListener(type, function (e) {
        if (type === "wheel" && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        takeOver();
      }, { passive: true });
    });
    var settle = null;
    track.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(function () { var i = current(); if (i !== index) mark(i); }, 80);
    }, { passive: true });

    show.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovered = true; schedule(); } });
    show.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hovered = false; schedule(); } });
    show.addEventListener("focusin", function () { focused = true; schedule(); });
    show.addEventListener("focusout", function () { focused = show.contains(document.activeElement); schedule(); });
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("resize", function () { go(index, false); });

    if (hasIO) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        schedule();
      }, { threshold: 0.45 }).observe(track);
    }
    fit();
    show.classList.add("is-ready");
    if (still) show.classList.add("is-still");
  }

  /* ---------- Counters ---------- */
  function setUpCounters() {
    var counters = document.querySelectorAll("[data-tx-count]");
    if (still || !hasIO || !counters.length) return;
    function format(n, plus) { return n.toLocaleString("en-GB") + (plus ? "+" : ""); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var el = entry.target, to = parseInt(el.getAttribute("data-tx-count"), 10), plus = el.hasAttribute("data-tx-plus");
        if (!(to > 1)) return;
        var start = null, duration = Math.min(1800, 700 + to * 2);
        el.textContent = format(0, plus);
        function step(t) {
          if (start === null) start = t;
          var k = Math.min(1, (t - start) / duration);
          var eased = 1 - Math.pow(1 - k, 3);
          el.textContent = format(Math.round(to * eased), plus);
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { io.observe(c); });
  }

  setUpLoops();
  setUpShots();
  setUpFilms();
  setUpShow();
  setUpCounters();
})();
