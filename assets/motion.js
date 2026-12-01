/* ETIESF-2027 — motion system (GSAP 3.13 + ScrollTrigger + SplitText, Lottie for the preloader).
 * Preloader & page transitions · smooth scrolling · scroll reveals, text masking, image clipping,
 * zoom, parallax, horizontal timeline · magnetic buttons, 3D tilt.
 * Falls back to fx.js (IntersectionObserver + CSS) if GSAP is missing, and does nothing
 * when the visitor prefers reduced motion. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, w = window, tier = w.ETIESF_TIER || "lite";
  var G = w.gsap, ST = w.ScrollTrigger, SPLIT = w.SplitText;
  var fine = w.matchMedia && w.matchMedia("(pointer: fine)").matches;
  var isPaused = function () { return html.classList.contains("motion-paused"); };
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var loaded = {};
  w.ETIESF_load = w.ETIESF_load || function (src) {
    if (!loaded[src]) loaded[src] = new Promise(function (res, rej) { var s = d.createElement("script"); s.src = src; s.async = true; s.onload = res; s.onerror = rej; d.body.appendChild(s); });
    return loaded[src];
  };

  /* No GSAP or reduced motion: clear the intro overlays and let fx.js / CSS take over. */
  if (!G || !ST || tier === "static") {
    html.classList.remove("preload", "wipe-in"); ss("etiesfSeen", "1"); ss("etiesfWipe", null);
    return;
  }
  w.ETIESF_MOTION = true;
  G.registerPlugin(ST); if (SPLIT) G.registerPlugin(SPLIT);
  G.defaults({ ease: "power3.out", duration: 0.9 });
  html.classList.add("gsap-on");

  /* ======================= SMOOTH SCROLLING (Lenis-style, native scroll) ======================= */
  var smooth = { on: false, target: 0, cur: 0, anim: false };
  if (fine && !/iP(hone|ad)|Android/i.test(navigator.userAgent)) {
    smooth.on = true; smooth.target = smooth.cur = w.scrollY;
    var maxY = function () { return Math.max(0, html.scrollHeight - w.innerHeight); };
    var canScroll = function (el, dy) {
      while (el && el !== d.body && el !== html) {
        var cs = getComputedStyle(el), oy = cs.overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
          if ((dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || (dy < 0 && el.scrollTop > 0)) return true;
        }
        el = el.parentElement;
      }
      return false;
    };
    var last = 0;
    var run = function (now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      smooth.cur += (smooth.target - smooth.cur) * (1 - Math.exp(-dt * 14));
      if (Math.abs(smooth.target - smooth.cur) < 0.4) { smooth.cur = smooth.target; smooth.anim = false; last = 0; }
      w.scrollTo(0, smooth.cur);
      if (smooth.anim) requestAnimationFrame(run);
    };
    smooth.go = function (y) { smooth.target = Math.max(0, Math.min(maxY(), y)); if (!smooth.anim) { smooth.anim = true; smooth.cur = w.scrollY; requestAnimationFrame(run); } };
    w.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (html.classList.contains("preload") || canScroll(e.target, e.deltaY)) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? w.innerHeight : 1);
      e.preventDefault();
      if (!smooth.anim) smooth.target = w.scrollY;
      smooth.go(smooth.target + dy);
    }, { passive: false });
    w.addEventListener("scroll", function () { if (!smooth.anim) smooth.target = smooth.cur = w.scrollY; }, { passive: true });
    html.classList.add("smooth-scroll");
  }
  function scrollToY(y) { if (smooth.on) smooth.go(y); else w.scrollTo({ top: y, behavior: "smooth" }); }
  d.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute("href").length < 2) return;
    var t = d.getElementById(a.getAttribute("href").slice(1)); if (!t) return;
    e.preventDefault(); var hdr = $(".site-header");
    scrollToY(t.getBoundingClientRect().top + w.scrollY - (hdr ? hdr.offsetHeight + 16 : 0));
    history.replaceState(null, "", a.getAttribute("href"));
  });

  /* ======================= PRELOADER & PAGE TRANSITIONS ======================= */
  var pre = $(".preloader"), wipe = $(".page-wipe");
  function finishIntro() { html.classList.remove("preload", "wipe-in"); ss("etiesfSeen", "1"); ss("etiesfWipe", null); ST.refresh(); }

  function runPreloader() {
    var bar = $(".pl-bar i", pre), pct = $(".pl-pct", pre), shown = { v: 0 }, t0 = performance.now(), done = false;
    // Lottie loader ring (desktop only; phones get the CSS ring and save the download)
    if (tier === "full") Promise.all([w.ETIESF_load("assets/vendor/lottie_light.min.js"), w.ETIESF_load("assets/lottie/loader.js")]).then(function () {
      if (w.lottie && w.ETIESF_LOTTIE_LOADER && !done) w.lottie.loadAnimation({ container: $(".pl-lottie", pre), renderer: "svg", loop: true, autoplay: true, animationData: w.ETIESF_LOTTIE_LOADER });
    }).catch(function () {});
    // logo animation
    var letters = $$(".pl-title span", pre);
    if (performance.now() < 1200) G.timeline()
      .from($(".pl-logo img", pre), { scale: 0.6, rotationY: -90, opacity: 0, duration: 0.5, ease: "back.out(1.6)" })
      .from(letters, { yPercent: 120, opacity: 0, stagger: 0.025, duration: 0.4 }, 0.1)
      .from([$(".pl-sub", pre), $(".pl-meter", pre)], { opacity: 0, y: 8, duration: 0.35 }, 0.25);
    // progress = images + fonts + window load
    // only what is visible on the first screen (lazy / below-the-fold images do not hold the page back)
    var imgs = $$("img").filter(function (i) { return !i.closest(".preloader, .page-wipe") && i.loading !== "lazy" && i.getBoundingClientRect().top < w.innerHeight; }), total = imgs.length + 2, got = 0;
    function tick() { got++; }
    imgs.forEach(function (i) { if (i.complete) tick(); else { i.addEventListener("load", tick, { once: true }); i.addEventListener("error", tick, { once: true }); } });
    (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(tick, tick);
    tick(); // the page's HTML and scripts are here (motion.js runs last); the full "load" event is not awaited
    var lastT = performance.now(), fullAt = 0;
    var follow = G.ticker.add(function () {
      var now = performance.now(), dt = Math.min(0.25, (now - lastT) / 1000); lastT = now;
      // timed from the start of navigation: on a slow connection, scripts arrive late and the intro is cut short
      var elapsed = now / 1000, real = got / total, cap = Math.min(1, (now - t0) / 600);
      var goal = Math.min(real, cap); if (elapsed > 2.2 || now - t0 > 1500) goal = 1;   // never hold the page back
      shown.v += (goal - shown.v) * (1 - Math.exp(-dt * 12));         // time-based, frame-rate independent
      if (goal === 1) { fullAt = fullAt || now; if (shown.v > 0.97 || now - fullAt > 250) shown.v = 1; }
      bar.style.transform = "scaleX(" + shown.v + ")"; pct.textContent = Math.round(shown.v * 100) + "%";
      if (shown.v === 1 && !done) { done = true; G.ticker.remove(follow); exit(); }
    });
    function exit() {
      G.timeline({ onComplete: function () { pre.style.display = "none"; finishIntro(); } })
        .to($(".pl-inner", pre), { scale: 0.96, opacity: 0, duration: 0.25, ease: "power2.in" }, 0)
        .to(pre, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.5, ease: "power3.inOut" }, 0.1)
        .add(entrance, 0.2);
    }
  }
  function runWipeIn() {
    G.timeline({ onComplete: function () { finishIntro(); } })
      .fromTo(wipe, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.35, ease: "power3.inOut" })
      .add(entrance, 0.08);
  }
  // Leaving: wipe up from the bottom, then navigate.
  d.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return; if (a.hasAttribute("download")) return;
    var url; try { url = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
    if (url.protocol !== location.protocol || url.host !== location.host || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    if (isPaused()) return;
    e.preventDefault(); ss("etiesfWipe", "1");
    G.set(wipe, { display: "grid" });
    G.fromTo(wipe, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, ease: "power3.in", onComplete: function () { location.href = url.href; } });
  });
  w.addEventListener("pageshow", function (e) { if (e.persisted) { G.set(wipe, { clipPath: "inset(0% 0% 100% 0%)" }); finishIntro(); } });

  /* ======================= ENTRANCE (after preloader / wipe) ======================= */
  function split(el, opts) { if (!SPLIT || !el) return null; try { return SPLIT.create(el, opts); } catch (e) { return null; } }
  var entered = false;
  function entrance() {
    if (entered) return; entered = true;
    var tl = G.timeline({ defaults: { duration: 0.7, ease: "power3.out" } });
    tl.from(".site-header .navlinks.desk li, .site-header .brand, .site-header .nav-cta", { y: -14, opacity: 0, stagger: 0.04, duration: 0.6 }, 0)
      .from(".logo-band .wrap > *", { y: -10, opacity: 0, stagger: 0.08, duration: 0.6 }, 0);
    var hero = $(".hero");
    if (hero) {
      // The h1 is never hidden: it is the page's main content (and its Largest Contentful Paint).
      tl.from($(".eyebrow", hero), { x: -16, opacity: 0, duration: 0.5 }, 0)
        .from($$(".theme, .org", hero), { y: 14, opacity: 0, stagger: 0.06 }, 0.1)
        .from($$(".fact", hero), { y: 12, opacity: 0, stagger: 0.04, duration: 0.5 }, 0.2)
        .from($$(".hero .btn", hero), { y: 12, opacity: 0, stagger: 0.05, duration: 0.5 }, 0.25)
        .from($(".glass", hero), { x: 40, rotationY: -12, opacity: 0, transformPerspective: 1000, duration: 0.8 }, 0.15)
        .from(".highlights .hi-card", { y: 30, opacity: 0, stagger: 0.06, duration: 0.6 }, 0.35);
    }
    var ph = $(".page-hero");
    if (ph) {
      tl.from($(".eyebrow", ph), { x: -16, opacity: 0, duration: 0.5 }, 0)
        .from($("p", ph), { y: 12, opacity: 0, duration: 0.6 }, 0.1);
    }
  }

  /* ======================= SCROLL ANIMATIONS ======================= */
  var skip = ".hero, .cb-root, .preloader, .page-wipe, .swiper-slide, .roadmap-track";
  function ok(el) { return !el.closest(skip); }

  // Staggered heading reveals with text masking
  $$(".section h2, .site-footer .foot-h").filter(ok).forEach(function (h) {
    var s = split(h, { type: "lines", mask: "lines", autoSplit: true, onSplit: function (self) {
      return G.from(self.lines, { yPercent: 105, duration: 1, ease: "power4.out", stagger: 0.1, scrollTrigger: { trigger: h, start: "top 88%", once: true } });
    } });
    if (!s) G.from(h, { y: 30, opacity: 0, scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });
  $$(".section .eyebrow").filter(ok).forEach(function (e) {
    G.from(e, { x: -24, opacity: 0, duration: 0.8, scrollTrigger: { trigger: e, start: "top 90%", once: true } });
  });
  // Fade & slide (batched, staggered)
  var batchSel = [".section .card", ".hi-card", ".deadlines > li", ".checklist > li", ".steps > li", ".faq details", ".contact-person",
                  ".section .main-col > p", ".section .stack > p.muted", ".viz-tabs", ".viz-caption", ".site-footer .grid > *"].join(",");
  var batchEls = $$(batchSel).filter(function (el) { return ok(el) && !el.closest(".highlights") && !el.closest(".circuit-band .deadlines"); });
  G.set(batchEls, { opacity: 0, y: 42 });
  ST.batch(batchEls, { start: "top 90%", once: true, onEnter: function (b) { G.to(b, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, overwrite: "auto" }); } });
  // Zoom-in
  $$(".track-art svg, .viz-stage").forEach(function (el) {
    G.from(el, { scale: 1.18, opacity: 0, duration: 1.3, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
  // Image clipping + zoom + parallax
  $$(".campus-fig, .card-photo").forEach(function (fig) {
    var img = fig.tagName === "IMG" ? fig : $("img", fig);
    G.fromTo(fig, { clipPath: "inset(0% 0% 100% 0% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 1.4, ease: "power4.inOut", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
    if (img && img !== fig) {
      G.fromTo(img, { scale: 1.3 }, { scale: 1.12, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
      G.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true } });
    }
  });
  // Deadline bars, steps line draw
  $$(".steps .line").forEach(function (l) { G.from(l, { scaleY: 0, transformOrigin: "top", duration: 1, ease: "power2.out", scrollTrigger: { trigger: l, start: "top 85%", once: true } }); });

  // Hero parallax + 3D scroll link
  var hero = $(".hero");
  if (hero) {
    G.to($(".hero > .wrap", hero), { y: 90, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    G.to($(".hero-fallback", hero), { y: -60, rotation: 8, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    ST.create({ trigger: hero, start: "top top", end: "bottom top", onUpdate: function (s) { if (w.ETIESF_HERO) w.ETIESF_HERO.setScroll(s.progress); } });
  }
  $$(".page-hero").forEach(function (p) {
    G.to($(".wrap", p), { y: 50, opacity: 0.35, ease: "none", scrollTrigger: { trigger: p, start: "top top", end: "bottom top", scrub: true } });
  });

  // Count-up numbers in highlight cards
  $$(".hi-card b").forEach(function (b) {
    var walker = d.createTreeWalker(b, NodeFilter.SHOW_TEXT), n, nodes = [];
    while ((n = walker.nextNode())) if (/\d/.test(n.nodeValue)) nodes.push(n);
    nodes.forEach(function (node) {
      var orig = node.nodeValue, m = orig.match(/[\d,]+/); if (!m) return;
      var end = parseInt(m[0].replace(/,/g, ""), 10); if (!end || end < 2) return;
      var o = { v: 0 }, comma = m[0].indexOf(",") >= 0;
      ST.create({ trigger: b, start: "top 92%", once: true, onEnter: function () {
        G.to(o, { v: end, duration: 1.6, ease: "power2.out", onUpdate: function () { node.nodeValue = orig.replace(m[0], comma ? Math.round(o.v).toLocaleString("en-IN") : String(Math.round(o.v))); }, onComplete: function () { node.nodeValue = orig; } });
      } });
    });
  });

  /* Horizontal scrolling timeline (home, desktop) */
  var mm = G.matchMedia();
  var road = $(".roadmap");
  if (road) {
    var track = $(".roadmap-track", road), list = $(".deadlines", road), prog = $(".roadmap-progress i", road);
    mm.add("(min-width: 1024px)", function () {
      road.classList.add("is-horizontal");
      var dist = function () { return Math.max(0, list.scrollWidth - track.clientWidth + 48); };
      var tween = G.to(list, { x: function () { return -dist(); }, ease: "none",
        scrollTrigger: { trigger: road, start: "top top", end: function () { return "+=" + (dist() + w.innerHeight * 0.35); }, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (s) { if (prog) prog.style.transform = "scaleX(" + s.progress + ")"; } } });
      $$("li", list).forEach(function (li) {
        G.from(li, { opacity: 0.25, scale: 0.88, y: 30, ease: "power2.out", scrollTrigger: { trigger: li, containerAnimation: tween, start: "left 92%", end: "left 55%", scrub: true } });
      });
      return function () { road.classList.remove("is-horizontal"); G.set(list, { clearProps: "x" }); };
    });
    mm.add("(max-width: 1023px)", function () {
      G.from($$("li", list), { opacity: 0, y: 40, stagger: 0.08, scrollTrigger: { trigger: list, start: "top 88%", once: true } });
    });
  }

  /* ======================= INTERACTIVE EFFECTS (mouse / trackpad only) ======================= */
  if (fine) {
    // Magnetic buttons
    $$(".btn, .viz-tabs [role=tab], .sw-btn").forEach(function (b) {
      var xTo = G.quickTo(b, "x", { duration: 0.4, ease: "power3" }), yTo = G.quickTo(b, "y", { duration: 0.4, ease: "power3" });
      b.addEventListener("pointermove", function (e) { if (isPaused()) return; var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
      b.addEventListener("pointerleave", function () { G.to(b, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.35)" }); });
    });

    // 3D card tilt with moving glare
    $$(".card.lift, .hi-card, .hero .glass, .tracks-swiper .card").forEach(function (c) {
      c.classList.add("tilt");
      var rx = G.quickTo(c, "rotationX", { duration: 0.5, ease: "power3" }), ry = G.quickTo(c, "rotationY", { duration: 0.5, ease: "power3" });
      G.set(c, { transformPerspective: 900 });
      var max = c.classList.contains("glass") ? 4 : 7;
      c.addEventListener("pointermove", function (e) {
        if (isPaused()) return;
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        ry((px - 0.5) * max * 2); rx(-(py - 0.5) * max * 2);
        c.style.setProperty("--gx", (px * 100).toFixed(1) + "%"); c.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", function () { rx(0); ry(0); });
    });
  }
  // Hover image zoom (campus photo)
  $$(".campus-fig").forEach(function (fig) {
    var img = $("img", fig); if (!img) return;
    fig.addEventListener("pointerenter", function () { if (isPaused()) return; G.to(img, { scale: 1.2, duration: 1.2, ease: "power3.out", overwrite: "auto" }); });
    fig.addEventListener("pointerleave", function () { G.to(img, { scale: 1.12, duration: 1.2, ease: "power3.out", overwrite: "auto" }); });
  });
  // Interactive icons: stroke drawing on hover
  $$(".icon-box svg path, .tile-ic svg path").forEach(function (p) { p.setAttribute("pathLength", "1"); });

  /* ======================= START ======================= */
  if (html.classList.contains("preload") && pre) runPreloader();
  else if (html.classList.contains("wipe-in") && wipe) runWipeIn();
  else { finishIntro(); entrance(); }
  w.addEventListener("load", function () { ST.refresh(); });
})();
