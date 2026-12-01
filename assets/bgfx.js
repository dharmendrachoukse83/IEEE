/* ETIESF-2027 — lightweight 2D canvas backgrounds (no libraries).
 *  .circuit-band  → digital circuit board: traces, pads and flowing "electrons" + scanning grid
 *  .page-hero     → moving particle network with connection lines (reacts to the pointer)
 * Paused when off-screen, in a background tab or with "Pause animations"; skipped when motion is reduced. */
(function () {
  "use strict";
  var tier = window.ETIESF_TIER || "lite";
  if (tier === "static") return;
  var DPR = Math.min(window.devicePixelRatio || 1, tier === "full" ? 1.5 : 1.25);

  function Loop(canvas, draw, host) {
    var running = false, raf, visible = true, last = performance.now(), self = this;
    function tick(now) { if (!running) return; var dt = Math.min(0.05, (now - last) / 1000); last = now; draw(dt, now / 1000); raf = requestAnimationFrame(tick); }
    var paused = function () { return document.documentElement.classList.contains("motion-paused"); };
    this.start = function () { if (running) return; if (paused()) { draw(0, performance.now() / 1000); return; } running = true; last = performance.now(); raf = requestAnimationFrame(tick); };
    document.addEventListener("etiesf:motion", function () { if (paused()) self.stop(); else if (visible && !document.hidden) self.start(); });
    this.stop = function () { running = false; cancelAnimationFrame(raf); };
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible && !document.hidden ? self.start() : self.stop(); }, { rootMargin: "60px" }).observe(host);
    document.addEventListener("visibilitychange", function () { document.hidden ? self.stop() : visible && self.start(); });
  }
  function fit(canvas, host) {
    var w = host.clientWidth, h = host.clientHeight; canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
    canvas.style.width = w + "px"; canvas.style.height = h + "px"; return { w: w, h: h };
  }

  /* ---------------- circuit board ---------------- */
  document.querySelectorAll(".circuit-band").forEach(function (host) {
    var cv = document.createElement("canvas"); cv.className = "bgfx-canvas"; cv.setAttribute("aria-hidden", "true"); host.prepend(cv);
    var ctx = cv.getContext("2d"), board = document.createElement("canvas"), bctx = board.getContext("2d"), traces = [], electrons = [], pads = [], W, H;
    var G = 34;
    function build() {
      var s = fit(cv, host); W = s.w; H = s.h; board.width = cv.width; board.height = cv.height;
      traces = []; pads = []; electrons = [];
      var cols = Math.ceil(W / G), rows = Math.ceil(H / G), used = {}, n = Math.round(cols * rows / 9);
      for (var k = 0; k < n; k++) {
        var x = Math.floor(Math.random() * cols), y = Math.floor(Math.random() * rows), pts = [[x, y]], dir = Math.floor(Math.random() * 4), len = 3 + Math.floor(Math.random() * 9);
        if (used[x + "," + y]) continue;
        for (var i = 0; i < len; i++) {
          if (Math.random() < 0.3) dir = (dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
          var nx = x + [1, 0, -1, 0][dir], ny = y + [0, 1, 0, -1][dir];
          if (nx < 0 || ny < 0 || nx > cols || ny > rows || used[nx + "," + ny]) break;
          x = nx; y = ny; used[x + "," + y] = 1; pts.push([x, y]);
        }
        if (pts.length > 2) { traces.push(pts.map(function (p) { return [p[0] * G, p[1] * G]; })); pads.push(traces[traces.length - 1][0], traces[traces.length - 1][pts.length - 1]); }
      }
      // draw static board once
      bctx.setTransform(DPR, 0, 0, DPR, 0, 0); bctx.clearRect(0, 0, W, H);
      bctx.strokeStyle = "rgba(96,165,250,0.07)"; bctx.lineWidth = 1;
      for (var gx = 0; gx <= W; gx += G) { bctx.beginPath(); bctx.moveTo(gx + 0.5, 0); bctx.lineTo(gx + 0.5, H); bctx.stroke(); }
      for (var gy = 0; gy <= H; gy += G) { bctx.beginPath(); bctx.moveTo(0, gy + 0.5); bctx.lineTo(W, gy + 0.5); bctx.stroke(); }
      bctx.lineWidth = 1.6; bctx.lineJoin = "round"; bctx.lineCap = "round";
      traces.forEach(function (t, i) {
        bctx.strokeStyle = i % 5 === 0 ? "rgba(167,139,250,0.35)" : "rgba(56,189,248,0.28)";
        bctx.beginPath(); bctx.moveTo(t[0][0], t[0][1]); for (var q = 1; q < t.length; q++) bctx.lineTo(t[q][0], t[q][1]); bctx.stroke();
      });
      pads.forEach(function (p) { bctx.fillStyle = "rgba(15,23,42,1)"; bctx.strokeStyle = "rgba(56,189,248,0.5)"; bctx.beginPath(); bctx.arc(p[0], p[1], 3.2, 0, 6.283); bctx.fill(); bctx.stroke(); });
      var ne = Math.min(tier === "full" ? 70 : 34, traces.length);
      for (var e = 0; e < ne; e++) electrons.push({ tr: traces[Math.floor(Math.random() * traces.length)], s: Math.random(), v: 60 + Math.random() * 120, hue: Math.random() < 0.2 ? "167,139,250" : "34,211,238" });
    }
    function pointAt(tr, d) {
      for (var i = 0; i < tr.length - 1; i++) { var L = G; if (d <= L) { var f = d / L; return [tr[i][0] + (tr[i + 1][0] - tr[i][0]) * f, tr[i][1] + (tr[i + 1][1] - tr[i][1]) * f]; } d -= L; }
      return tr[tr.length - 1];
    }
    build(); var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    var scan = 0;
    new Loop(cv, function (dt, t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(board, 0, 0);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      // scanning grid line
      scan = (scan + dt * 120) % (W + 300);
      var g = ctx.createLinearGradient(scan - 300, 0, scan, 0); g.addColorStop(0, "rgba(34,211,238,0)"); g.addColorStop(1, "rgba(34,211,238,0.10)");
      ctx.fillStyle = g; ctx.fillRect(scan - 300, 0, 300, H);
      // electrons with trails
      electrons.forEach(function (el) {
        var total = (el.tr.length - 1) * G; el.s += el.v * dt; if (el.s > total) { el.s = 0; el.tr = traces[Math.floor(Math.random() * traces.length)]; }
        for (var k = 0; k < 6; k++) {
          var p = pointAt(el.tr, Math.max(0, el.s - k * 6)); ctx.fillStyle = "rgba(" + el.hue + "," + (0.9 - k * 0.15) + ")";
          ctx.beginPath(); ctx.arc(p[0], p[1], k ? 2.2 - k * 0.3 : 2.8, 0, 6.283); ctx.fill();
        }
      });
      // pad pulses
      for (var i = 0; i < pads.length; i += 7) { var a = 0.25 + 0.25 * Math.sin(t * 2 + i); ctx.fillStyle = "rgba(34,211,238," + a + ")"; ctx.beginPath(); ctx.arc(pads[i][0], pads[i][1], 2.2, 0, 6.283); ctx.fill(); }
    }, host);
  });

  /* ---------------- particle network (inner page headers) ---------------- */
  document.querySelectorAll(".page-hero").forEach(function (host) {
    var cv = document.createElement("canvas"); cv.className = "bgfx-canvas net"; cv.setAttribute("aria-hidden", "true"); host.prepend(cv);
    var ctx = cv.getContext("2d"), P = [], W, H, mouse = { x: -999, y: -999 };
    function build() {
      var s = fit(cv, host); W = s.w; H = s.h;
      var n = Math.min(tier === "full" ? 90 : 45, Math.round(W * H / 11000)); P = [];
      for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18, r: 1 + Math.random() * 1.8 });
    }
    build(); var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    host.addEventListener("pointermove", function (e) { var r = host.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    host.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
    new Loop(cv, function (dt) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      var D = 120, i, j;
      for (i = 0; i < P.length; i++) {
        var p = P[i]; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        var mx = mouse.x - p.x, my = mouse.y - p.y, md = mx * mx + my * my;
        if (md < 22000) { p.x += mx * 0.012; p.y += my * 0.012; }
      }
      ctx.lineWidth = 1;
      for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) {
        var dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d2 = dx * dx + dy * dy;
        if (d2 < D * D) { ctx.strokeStyle = "rgba(31,91,255," + (0.22 * (1 - Math.sqrt(d2) / D)) + ")"; ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke(); }
      }
      for (i = 0; i < P.length; i++) { ctx.fillStyle = i % 4 ? "rgba(31,91,255,0.55)" : "rgba(14,165,198,0.7)"; ctx.beginPath(); ctx.arc(P[i].x, P[i].y, P[i].r, 0, 6.283); ctx.fill(); }
      if (mouse.x > 0) {
        for (i = 0; i < P.length; i++) { var ex = P[i].x - mouse.x, ey = P[i].y - mouse.y, e2 = ex * ex + ey * ey; if (e2 < 160 * 160) { ctx.strokeStyle = "rgba(124,58,237," + (0.3 * (1 - Math.sqrt(e2) / 160)) + ")"; ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); } }
      }
    }, host);
  });
})();
