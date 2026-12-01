/* ETIESF-2027 — home page controller: performance tiers, lazy 3D loading, visualization tabs,
 * Swiper track carousel (moves only when the visitor asks). Tiers (set in each page <head>): "full" = WebGL desktop → Three.js scenes;
 * "lite" = phones / low-power / no WebGL → SVG & CSS fallbacks; "static" = reduced motion. */
(function () {
  "use strict";
  var tier = window.ETIESF_TIER || "lite";
  var loaded = {};
  function load(src) {
    if (!loaded[src]) loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.body.appendChild(s);
    });
    return loaded[src];
  }
  window.ETIESF_load = load;
  function idle(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 200); })(fn, { timeout: 1500 }); }
  function when(el, fn) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) return fn();
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: "300px" }); io.observe(el);
  }
  function webglOK() { try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
  function degrade() { document.documentElement.classList.remove("tier-full"); document.documentElement.classList.add("tier-lite", "webgl-failed"); }

  /* ---------- 3D (full tier only) ---------- */
  var heroHost = document.querySelector(".hero3d"), vizHost = document.querySelector(".viz-stage");
  var three = null;
  function getThree() { if (!three) three = load("assets/vendor/three.min.js"); return three; }
  function afterLoad(fn) { if (document.readyState === "complete") idle(fn); else window.addEventListener("load", function () { idle(fn); }, { once: true }); }
  // Start 3D only after the preloader / page transition has finished, so the intro stays smooth.
  function afterIntro(fn) {
    var root = document.documentElement, busy = function () { return root.classList.contains("preload") || root.classList.contains("wipe-in"); };
    if (!busy()) return afterLoad(fn);
    var mo = new MutationObserver(function () { if (!busy()) { mo.disconnect(); afterLoad(fn); } });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
  }
  var started3d = false, isPaused = function () { return document.documentElement.classList.contains("motion-paused"); };
  function start3d() {
    if (started3d) return; started3d = true;
    afterIntro(function () {
      when(heroHost, function () {
        getThree().then(function () { return load("assets/hero3d.js"); }).then(function () {
          try { window.ETIESF_HERO = new window.ETIESF_HeroScene(heroHost); window.ETIESF_HERO.start(); heroHost.classList.add("ready"); }
          catch (e) { console.warn("3D hero unavailable:", e); degrade(); }
        }).catch(degrade);
      });
      when(vizHost, function () {
        getThree().then(function () { return load("assets/viz3d.js"); }).then(function () {
          try {
            var v = window.ETIESF_VIZ = new window.ETIESF_VizScene(vizHost);
            v.morph(current); vizHost.classList.add("ready");
          } catch (e) { console.warn("3D visualization unavailable:", e); vizHost.classList.add("no3d"); }
        }).catch(function () { vizHost.classList.add("no3d"); });
      });
    });
  }
  if (tier === "full" && webglOK()) {
    // With "Pause animations" on, the page keeps its still illustrations; 3D starts if motion is switched back on.
    if (!isPaused()) start3d();
    document.addEventListener("etiesf:motion", function () { if (!isPaused()) start3d(); });
  } else if (tier === "full") degrade();

  /* ---------- visualization tabs (all tiers) ---------- */
  var tabs = [].slice.call(document.querySelectorAll(".viz-tabs [role=tab]")), current = tabs.length ? tabs[0].getAttribute("data-shape") : "brain";
  var caption = document.querySelector(".viz-caption");
  function select(tab, focus) {
    tabs.forEach(function (t) { var on = t === tab; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; });
    current = tab.getAttribute("data-shape");
    if (caption) { caption.innerHTML = tab.getAttribute("data-caption"); caption.classList.remove("swap"); void caption.offsetWidth; caption.classList.add("swap"); }
    document.querySelectorAll(".viz-fallback [data-shape]").forEach(function (s) { s.classList.toggle("on", s.getAttribute("data-shape") === current); });
    if (window.ETIESF_VIZ) { window.ETIESF_VIZ.morph(current); window.ETIESF_VIZ.start(); }
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, j = k === "ArrowRight" || k === "ArrowDown" ? i + 1 : k === "ArrowLeft" || k === "ArrowUp" ? i - 1 : k === "Home" ? 0 : k === "End" ? tabs.length - 1 : null;
      if (j === null) return; e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length], true);
    });
  });
  // Tabs change only when the visitor chooses one (no automatic rotation).

  /* ---------- Swiper: tracks carousel (all tiers; CSS grid if it cannot load) ---------- */
  var sw = document.querySelector(".tracks-swiper");
  if (sw) when(sw, function () {
    load("assets/vendor/swiper.bundle.js").then(function () {
      var M = window.Swiper.modules, reduce = tier === "static";
      new window.Swiper(sw, {
        modules: [M.Navigation, M.Pagination, M.A11y, M.Keyboard, M.EffectCoverflow],
        effect: "coverflow", centeredSlides: true, slidesPerView: "auto", initialSlide: 1, grabCursor: true, speed: reduce ? 0 : 500,
        coverflowEffect: { rotate: 0, depth: 160, stretch: -10, modifier: 1, scale: 0.9, slideShadows: false },
        pagination: { el: sw.querySelector(".swiper-pagination"), clickable: true },
        navigation: { prevEl: sw.parentElement.querySelector(".sw-prev"), nextEl: sw.parentElement.querySelector(".sw-next") },
        keyboard: { enabled: true, onlyInViewport: true },
        a11y: { prevSlideMessage: "Previous track", nextSlideMessage: "Next track", paginationBulletMessage: "Go to track {{index}}" }
      });
      sw.classList.add("is-ready");
    }).catch(function () { /* stays as a CSS grid */ });
  });
})();
