/* ETIESF-2027 — motion effects: scroll reveal, count-up numbers, countdown tile flip (days / hours / minutes only).
 * Content is fully visible without this script; it only adds motion.
 * Respects the visitor's "reduce motion" setting. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  if (reduce || !("IntersectionObserver" in window)) return;
  var gsapOn = !!window.ETIESF_MOTION;
  if (!gsapOn) document.documentElement.classList.add("fx");

  /* ---------- scroll reveal (fallback when GSAP is not running) ---------- */
  if (!gsapOn) {
  var groups = [
    // [selector, variant]
    [".section h2, .section .h2, .section .eyebrow, .section > .wrap > p, .section .main-col > p", ""],
    [".highlights .hi-card", "rv-zoom"],
    [".section .grid > .card, .section .grid > a.card, .section .grid > .hi-card", ""],
    [".deadlines > li", ""],
    [".checklist > li", "rv-left"],
    [".steps > li", "rv-left"],
    [".faq details", ""],
    [".section .card.notice, .section .card.pad-l, .section aside .card, .campus-fig, .table-box", ""],
    [".contact-person", "rv-left"]
  ];
  var seen = new Set();
  groups.forEach(function (g) {
    $$(g[0]).forEach(function (el) {
      if (seen.has(el) || el.closest(".hero, .page-hero, .cb-panel, .site-header, .logo-band")) return;
      seen.add(el);
      el.classList.add("rv"); if (g[1]) el.classList.add(g[1]);
      // stagger siblings in the same container
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("rv"); });
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 8) * 90 + "ms");
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); countUp(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(".rv").forEach(function (el) { io.observe(el); });

  /* deadline lists are rendered by main.js: watch for them */
  $$("[data-deadlines]").forEach(function (box) {
    $$("li", box).forEach(function (li, i) { if (!li.classList.contains("rv")) { li.classList.add("rv"); li.style.setProperty("--d", Math.min(i, 8) * 90 + "ms"); io.observe(li); } });
  });

  }
  /* ---------- count-up numbers in highlight cards ---------- */
  function countUp(root) {
    $$("b", root).forEach(function (b) {
      if (!b.closest(".hi-card") || b.dataset.counted) return;
      b.dataset.counted = "1";
      var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), node, targets = [];
      while ((node = walker.nextNode())) { if (/\d/.test(node.nodeValue)) targets.push(node); }
      targets.forEach(function (n) {
        var orig = n.nodeValue, m = orig.match(/[\d,]+/); if (!m) return;
        var end = parseInt(m[0].replace(/,/g, ""), 10); if (!end || end < 2) return;
        var t0 = null, dur = 1200;
        var fmt = function (v) { return m[0].indexOf(",") >= 0 ? v.toLocaleString("en-IN") : String(v); };
        function step(ts) {
          if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
          n.nodeValue = orig.replace(m[0], fmt(Math.round(end * e)));
          if (p < 1) requestAnimationFrame(step); else n.nodeValue = orig;
        }
        requestAnimationFrame(step);
      });
    });
  }

  /* ---------- countdown tiles flip when the value changes ---------- */
  $$(".tile b").filter(function (b, i, all) { return i < all.length - 1; }).forEach(function (b) { // not the seconds tile
    var last = b.textContent;
    new MutationObserver(function () {
      if (b.textContent === last) return; last = b.textContent;
      b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick");
    }).observe(b, { childList: true, characterData: true, subtree: true });
  });
})();
