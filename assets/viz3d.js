/* ETIESF-2027 — interactive technology visualization (Three.js r160).
 * 4,000 glowing particles morph between an AI brain, a 3D neural network, a circuit board and a
 * connected globe, with an explosion → convergence transition. Each form has its own overlay:
 * brain synapses, neural-network connections with travelling signals, circuit traces with
 * flowing current, and globe arcs. Drag to rotate, click to burst. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeOut3(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOut3(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function VizScene(host) {
    var T = window.THREE, self = this;
    this.host = host; this.N = 4000;
    var canvas = document.createElement("canvas"); canvas.className = "viz3d-canvas"; canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas); this.canvas = canvas;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer = renderer;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(42, 1, 0.1, 100); this.camera.position.set(0, 0.2, 9.5);
    this.root = new T.Group(); this.scene.add(this.root);

    this.shapes = { brain: this.brain(), neural: this.neural(), circuit: this.circuit(), globe: this.globe() };
    var N = this.N;
    this.cur = new Float32Array(N * 3); this.col = new Float32Array(N * 3);
    this.from = new Float32Array(N * 3); this.mid = new Float32Array(N * 3); this.fromCol = new Float32Array(N * 3);
    this.delay = new Float32Array(N); this.seed = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      this.seed[i] = Math.random();
      var r = rnd(6, 11), th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1));
      this.cur[i * 3] = Math.sin(ph) * Math.cos(th) * r; this.cur[i * 3 + 1] = Math.sin(ph) * Math.sin(th) * r; this.cur[i * 3 + 2] = Math.cos(ph) * r;
      this.col[i * 3] = 0.3; this.col[i * 3 + 1] = 0.5; this.col[i * 3 + 2] = 1;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(this.cur, 3));
    geo.setAttribute("color", new T.BufferAttribute(this.col, 3));
    geo.setAttribute("aSeed", new T.BufferAttribute(this.seed, 1));
    this.pmat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true,
      uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: [
        "attribute float aSeed; uniform float uTime; uniform float uPR; varying vec3 vColor; varying float vA;",
        "void main(){ vColor = color; vec4 mv = modelViewMatrix * vec4(position,1.0);",
        " float tw = 0.65 + 0.35 * sin(uTime * (1.5 + aSeed * 2.5) + aSeed * 40.0);",
        " vA = tw; gl_PointSize = (1.2 + aSeed * 1.6) * uPR * (46.0 / -mv.z); gl_Position = projectionMatrix * mv; }"].join("\n"),
      fragmentShader: [
        "varying vec3 vColor; varying float vA;",
        "void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;",
        " float core = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vColor * (0.55 + core), vA * core); }"].join("\n")
    });
    this.points = new T.Points(geo, this.pmat); this.geo = geo; this.root.add(this.points);

    // overlays (one per form)
    this.overlays = {};
    var sh = this.shapes;
    this.overlays.brain = this.lineOverlay(sh.brain.links, 0xf0abfc, 0.0);
    this.overlays.neural = this.lineOverlay(sh.neural.links, 0x60a5fa, 0.0);
    this.overlays.circuit = this.lineOverlay(sh.circuit.links, 0x22d3ee, 0.0);
    this.overlays.globe = this.lineOverlay(sh.globe.links, 0x818cf8, 0.0);
    // travelling signals (shared pool)
    var S = 90; this.sigN = S;
    this.sigPos = new Float32Array(S * 3); this.sig = [];
    for (i = 0; i < S; i++) this.sig.push({ seg: 0, t: Math.random(), sp: rnd(0.6, 1.4) });
    var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(this.sigPos, 3));
    this.sigMat = new T.PointsMaterial({ color: 0xffffff, size: 0.11, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, map: this.dotTex() });
    this.root.add(new T.Points(sg, this.sigMat)); this.sigGeo = sg;

    this.mode = null; this.anim = null;
    this.rot = { x: 0.15, y: 0, vx: 0, vy: 0.004 };
    this.drag = { on: false, x: 0, y: 0, moved: 0 };
    this.clock = new T.Clock(); this.running = false; this.visible = false;
    this.resize(); this.bind();
  }

  VizScene.prototype.dotTex = function () {
    var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d");
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(160,220,255,0.9)"); g.addColorStop(1, "rgba(160,220,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); var t = new window.THREE.CanvasTexture(c); return t;
  };
  VizScene.prototype.lineOverlay = function (links, color, op) {
    var T = window.THREE, arr = new Float32Array(links.length * 6);
    links.forEach(function (l, i) { arr.set(l[0], i * 6); arr.set(l[1], i * 6 + 3); });
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(arr, 3));
    var m = new T.LineBasicMaterial({ color: color, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
    var ls = new T.LineSegments(g, m); this.root.add(ls); return { obj: ls, mat: m, links: links, target: 0 };
  };

  /* ---------- shape generators: each returns {pos, col, links, tilt} ---------- */
  function out(N) { return { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), links: [] }; }
  function setc(o, i, c) { o.col[i * 3] = c.r; o.col[i * 3 + 1] = c.g; o.col[i * 3 + 2] = c.b; }

  VizScene.prototype.brain = function () {
    var T = window.THREE, N = this.N, o = out(N), c = new T.Color(), pink = new T.Color("#f472b6"), vio = new T.Color("#8b5cf6"), blue = new T.Color("#60a5fa"), cyan = new T.Color("#22d3ee");
    for (var i = 0; i < N; i++) {
      var x, y, z, r = Math.random();
      if (r < 0.82) {
        var s = Math.random() < 0.5 ? -1 : 1, th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1));
        var dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
        var fold = 1 + 0.07 * Math.sin(dy * 13 + dz * 9) * Math.cos(dz * 11 - dx * 7) + 0.04 * Math.sin(dx * 20 + dy * 17);
        x = s * (0.1 + Math.abs(dx) * 1.05) * fold; y = dy * 1.1 * fold; z = dz * 1.55 * fold;
        if (y < -0.62) y = -0.62 + (y + 0.62) * 0.25;
        c.copy(pink).lerp(vio, (y + 1.1) / 2.2).lerp(blue, Math.max(0, z) * 0.25);
      } else if (r < 0.94) {
        var a = rnd(0, TAU), b = Math.acos(rnd(-1, 1));
        x = Math.sin(b) * Math.cos(a) * 0.82; y = -0.85 + Math.cos(b) * 0.38 * (1 + 0.08 * Math.sin(b * 30)); z = -1.0 + Math.sin(b) * Math.sin(a) * 0.55;
        c.copy(cyan).lerp(blue, Math.random() * 0.5);
      } else {
        var aa = rnd(0, TAU), hy = rnd(0, 1);
        x = Math.cos(aa) * 0.2; y = -0.95 - hy * 1.0; z = -0.45 + Math.sin(aa) * 0.2 - hy * 0.15;
        c.copy(blue);
      }
      o.pos[i * 3] = x * 1.25; o.pos[i * 3 + 1] = y * 1.25 + 0.3; o.pos[i * 3 + 2] = z * 1.25; setc(o, i, c);
    }
    for (var k = 0; k < 340; k++) { // synapses between nearby points
      var p = Math.floor(Math.random() * N * 0.8), best = -1, bd = 9;
      for (var j = 0; j < 40; j++) {
        var q = Math.floor(Math.random() * N * 0.8), ddx = o.pos[p * 3] - o.pos[q * 3], ddy = o.pos[p * 3 + 1] - o.pos[q * 3 + 1], ddz = o.pos[p * 3 + 2] - o.pos[q * 3 + 2], d = ddx * ddx + ddy * ddy + ddz * ddz;
        if (d > 0.04 && d < bd) { bd = d; best = q; }
      }
      if (best >= 0 && bd < 0.5) o.links.push([[o.pos[p * 3], o.pos[p * 3 + 1], o.pos[p * 3 + 2]], [o.pos[best * 3], o.pos[best * 3 + 1], o.pos[best * 3 + 2]]]);
    }
    return o;
  };

  VizScene.prototype.neural = function () {
    var T = window.THREE, N = this.N, o = out(N), layers = [5, 8, 9, 8, 4], nodes = [], c = new T.Color(),
        cols = ["#60a5fa", "#22d3ee", "#a78bfa", "#22d3ee", "#f472b6"];
    layers.forEach(function (n, li) {
      var x = (li - (layers.length - 1) / 2) * 1.55, rows = Math.ceil(n / 2), L = [];
      for (var j = 0; j < n; j++) {
        var col = j % 2, row = Math.floor(j / 2);
        L.push([x, (row - (rows - 1) / 2) * 0.72, (col - 0.5) * 0.9 + (n % 2 && j === n - 1 ? 0.45 : 0)]);
      }
      nodes.push(L);
    });
    for (var li = 0; li < nodes.length - 1; li++) nodes[li].forEach(function (a) { nodes[li + 1].forEach(function (b) { o.links.push([a, b]); }); });
    var flat = []; nodes.forEach(function (L, li) { L.forEach(function (n) { flat.push([n, li]); }); });
    for (var i = 0; i < N; i++) {
      var x, y, z, li2;
      if (i < N * 0.6) {
        var nd = flat[i % flat.length], th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1)), r = 0.17 * Math.cbrt(Math.random()) + (Math.random() < 0.6 ? 0.03 : 0);
        x = nd[0][0] + Math.sin(ph) * Math.cos(th) * r; y = nd[0][1] + Math.cos(ph) * r; z = nd[0][2] + Math.sin(ph) * Math.sin(th) * r; li2 = nd[1];
        c.set(cols[li2]);
      } else {
        var l = o.links[Math.floor(Math.random() * o.links.length)], t = Math.random();
        x = l[0][0] + (l[1][0] - l[0][0]) * t; y = l[0][1] + (l[1][1] - l[0][1]) * t + rnd(-0.015, 0.015); z = l[0][2] + (l[1][2] - l[0][2]) * t;
        c.set("#3b82f6").multiplyScalar(0.55);
      }
      o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z; setc(o, i, c);
    }
    return o;
  };

  VizScene.prototype.circuit = function () {
    var T = window.THREE, N = this.N, o = out(N), c = new T.Color(), segs = [], pads = [];
    var tilt = -0.95, cs = Math.cos(tilt), sn = Math.sin(tilt);
    function P(x, z) { return [x, -z * sn * -1 * 0 + 0, z]; }
    // traces: Manhattan polylines from chip pins to board edge
    var pins = [];
    for (var k = 0; k < 7; k++) { var o2 = -0.75 + k * 0.25; pins.push([o2, -0.95, 0, -1]); pins.push([o2, 0.95, 0, 1]); pins.push([-0.95, o2, -1, 0]); pins.push([0.95, o2, 1, 0]); }
    pins.forEach(function (p) {
      var x = p[0], z = p[1], dx = p[2], dz = p[3], pts = [[x, z]], len1 = rnd(0.3, 1.1);
      x += dx * len1; z += dz * len1; pts.push([x, z]);
      var turn = Math.random() < 0.5 ? 1 : -1, len2 = rnd(0.2, 0.9);
      if (dx) z += turn * len2; else x += turn * len2; pts.push([x, z]);
      var len3 = rnd(0.4, 1.4); x += dx * len3; z += dz * len3;
      x = Math.max(-3.4, Math.min(3.4, x)); z = Math.max(-2.3, Math.min(2.3, z)); pts.push([x, z]);
      for (var q = 0; q < pts.length - 1; q++) segs.push([pts[q], pts[q + 1]]);
      pads.push(pts[pts.length - 1]);
    });
    var total = 0; segs.forEach(function (s) { s.len = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]); total += s.len; });
    function rot(x, y, z) { return [x, y * cs - z * sn, y * sn + z * cs]; }
    var chipC = new T.Color("#a78bfa"), trC = new T.Color("#22d3ee"), padC = new T.Color("#fbbf24"), boardC = new T.Color("#34d399");
    for (var i = 0; i < N; i++) {
      var x, z, y = 0, r = Math.random();
      if (r < 0.26) { // chip: outline + die grid
        if (Math.random() < 0.45) { var e = Math.floor(Math.random() * 4), t = rnd(-0.95, 0.95); x = e < 2 ? t : (e === 2 ? -0.95 : 0.95); z = e < 2 ? (e === 0 ? -0.95 : 0.95) : t; y = 0.05; }
        else { x = Math.round(rnd(-0.7, 0.7) / 0.14) * 0.14 + rnd(-0.02, 0.02); z = Math.round(rnd(-0.7, 0.7) / 0.14) * 0.14 + rnd(-0.02, 0.02); y = 0.08; }
        c.copy(chipC);
      } else if (r < 0.84) { // traces, uniform by length
        var w = Math.random() * total, s; for (var q2 = 0; q2 < segs.length; q2++) { s = segs[q2]; if (w <= s.len) break; w -= s.len; }
        var tt = s.len ? w / s.len : 0; x = s[0][0] + (s[1][0] - s[0][0]) * tt; z = s[0][1] + (s[1][1] - s[0][1]) * tt;
        c.copy(trC).lerp(boardC, Math.random() * 0.35);
      } else if (r < 0.95) { var pd = pads[Math.floor(Math.random() * pads.length)], a = rnd(0, TAU), rr = rnd(0.05, 0.1); x = pd[0] + Math.cos(a) * rr; z = pd[1] + Math.sin(a) * rr; c.copy(padC); }
      else { var ed = Math.floor(Math.random() * 4), u = Math.random(); x = ed < 2 ? rnd(-3.6, 3.6) : (ed === 2 ? -3.6 : 3.6); z = ed < 2 ? (ed === 0 ? -2.5 : 2.5) : rnd(-2.5, 2.5); c.copy(boardC).multiplyScalar(0.6); }
      var R3 = rot(x, y, z); o.pos[i * 3] = R3[0]; o.pos[i * 3 + 1] = R3[1] - 0.1; o.pos[i * 3 + 2] = R3[2]; setc(o, i, c);
    }
    segs.forEach(function (s) { o.links.push([rot(s[0][0], 0, s[0][1]).map(function (v, k2) { return k2 === 1 ? v - 0.1 : v; }), rot(s[1][0], 0, s[1][1]).map(function (v, k2) { return k2 === 1 ? v - 0.1 : v; })]); });
    return o;
  };

  VizScene.prototype.globe = function () {
    var T = window.THREE, N = this.N, o = out(N), c = new T.Color(), R = 2.1, a1 = new T.Color("#60a5fa"), a2 = new T.Color("#34d399"), a3 = new T.Color("#a78bfa");
    var M = Math.floor(N * 0.82);
    for (var i = 0; i < N; i++) {
      var x, y, z;
      if (i < M) { var yy = 1 - (i / (M - 1)) * 2, rr = Math.sqrt(1 - yy * yy), th = i * 2.399963; x = Math.cos(th) * rr * R; y = yy * R; z = Math.sin(th) * rr * R; c.copy(a1).lerp(a2, (yy + 1) / 2 * 0.8); }
      else { var a = rnd(0, TAU), rad = R * rnd(1.45, 1.6); x = Math.cos(a) * rad; y = Math.sin(a) * rad * 0.22; z = Math.sin(a) * rad; c.copy(a3); }
      o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z; setc(o, i, c);
    }
    var T3 = window.THREE;
    for (var k = 0; k < 26; k++) {
      var A = new T3.Vector3().randomDirection().multiplyScalar(R), B = new T3.Vector3().randomDirection().multiplyScalar(R);
      var mid = A.clone().add(B).multiplyScalar(0.5); mid.setLength(R * 1.35);
      var pts = new T3.QuadraticBezierCurve3(A, mid, B).getPoints(16);
      for (var q = 0; q < pts.length - 1; q++) o.links.push([[pts[q].x, pts[q].y, pts[q].z], [pts[q + 1].x, pts[q + 1].y, pts[q + 1].z]]);
    }
    return o;
  };

  /* ---------- morph ---------- */
  VizScene.prototype.morph = function (name, burstOnly) {
    var S = this.shapes[name]; if (!S) return;
    var N = this.N;
    for (var i = 0; i < N; i++) {
      var ix = i * 3;
      this.from[ix] = this.cur[ix]; this.from[ix + 1] = this.cur[ix + 1]; this.from[ix + 2] = this.cur[ix + 2];
      this.fromCol[ix] = this.col[ix]; this.fromCol[ix + 1] = this.col[ix + 1]; this.fromCol[ix + 2] = this.col[ix + 2];
      var k = burstOnly ? rnd(1.5, 2.8) : rnd(1.8, 3.4), jx = rnd(-1, 1), jy = rnd(-1, 1), jz = rnd(-1, 1);
      this.mid[ix] = this.cur[ix] * k + jx * 1.2; this.mid[ix + 1] = this.cur[ix + 1] * k + jy * 1.2; this.mid[ix + 2] = this.cur[ix + 2] * k + jz * 1.2;
      this.delay[i] = Math.random() * 0.35;
    }
    this.anim = { t: 0, dur: burstOnly ? 1.8 : 2.3, to: S };
    if (!burstOnly) {
      var self = this; Object.keys(this.overlays).forEach(function (k2) { self.overlays[k2].target = k2 === name ? (k2 === "circuit" ? 0.55 : k2 === "brain" ? 0.22 : 0.3) : 0; });
      this.mode = name; this.sigLinks = this.overlays[name].links;
      this.sig.forEach(function (s) { s.seg = Math.floor(Math.random() * self.sigLinks.length); s.t = Math.random(); });
      this.rot.vy = name === "circuit" ? 0.0022 : 0.004;
    }
  };
  VizScene.prototype.burst = function () { if (this.mode) this.morph(this.mode, true); };

  VizScene.prototype.bind = function () {
    var self = this, el = this.host;
    el.addEventListener("pointerdown", function (e) { self.drag.on = true; self.drag.x = e.clientX; self.drag.y = e.clientY; self.drag.moved = 0; el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add("dragging"); self.onInteract && self.onInteract(); });
    el.addEventListener("pointermove", function (e) {
      if (!self.drag.on) return;
      var dx = e.clientX - self.drag.x, dy = e.clientY - self.drag.y; self.drag.x = e.clientX; self.drag.y = e.clientY; self.drag.moved += Math.abs(dx) + Math.abs(dy);
      self.rot.vy = dx * 0.006; self.rot.vx = dy * 0.004;
    });
    function up() { if (!self.drag.on) return; self.drag.on = false; el.classList.remove("dragging"); if (self.drag.moved < 6) self.burst(); }
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    window.addEventListener("resize", function () { self.resize(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) self.stop(); else if (self.visible) self.start(); });
    new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; self.visible ? self.start() : self.stop(); }, { rootMargin: "80px" }).observe(el);
  };
  VizScene.prototype.resize = function () {
    var w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.position.z = w / h < 1 ? 12.5 : 9.5; this.camera.updateProjectionMatrix();
  };
  VizScene.prototype.step = function () {
    var dt = Math.min(this.clock.getDelta(), 0.1), t = this.clock.elapsedTime, N = this.N, i;
    this.pmat.uniforms.uTime.value = t;
    if (this.anim) {
      this.anim.t += dt; var A = this.anim, g = A.t / A.dur, done = true, to = A.to;
      for (i = 0; i < N; i++) {
        var p = Math.max(0, Math.min(1, (g - this.delay[i] / A.dur) / (1 - 0.35 / A.dur))); if (p < 1) done = false;
        var ix = i * 3, a, b, q;
        if (p < 0.32) { q = easeOut3(p / 0.32); a = this.from; b = this.mid; } else { q = easeInOut3((p - 0.32) / 0.68); a = this.mid; b = to.pos; }
        this.cur[ix] = a[ix] + (b[ix] - a[ix]) * q; this.cur[ix + 1] = a[ix + 1] + (b[ix + 1] - a[ix + 1]) * q; this.cur[ix + 2] = a[ix + 2] + (b[ix + 2] - a[ix + 2]) * q;
        var cq = Math.min(1, p * 1.4);
        this.col[ix] = this.fromCol[ix] + (to.col[ix] - this.fromCol[ix]) * cq; this.col[ix + 1] = this.fromCol[ix + 1] + (to.col[ix + 1] - this.fromCol[ix + 1]) * cq; this.col[ix + 2] = this.fromCol[ix + 2] + (to.col[ix + 2] - this.fromCol[ix + 2]) * cq;
      }
      this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
      if (done) this.anim = null;
    } else if (this.mode) { // gentle breathing
      var br = 1 + Math.sin(t * 1.3) * 0.012; this.points.scale.setScalar(br);
    }
    var settled = !this.anim;
    var self = this;
    Object.keys(this.overlays).forEach(function (k) {
      var o = self.overlays[k], goal = settled ? o.target : 0;
      if (k === "brain" && settled && o.target) goal = o.target * (0.6 + 0.4 * Math.sin(t * 3.1));
      o.mat.opacity += (goal - o.mat.opacity) * 0.08; o.obj.visible = o.mat.opacity > 0.01;
    });
    // signals
    this.sigMat.opacity += ((settled && this.mode ? 0.95 : 0) - this.sigMat.opacity) * 0.08;
    if (this.sigLinks && this.sigLinks.length) {
      for (i = 0; i < this.sigN; i++) {
        var s = this.sig[i]; s.t += dt * s.sp * (this.mode === "neural" ? 1.2 : this.mode === "circuit" ? 1.6 : 0.8);
        if (s.t > 1) { s.t = 0; s.seg = Math.floor(Math.random() * this.sigLinks.length); }
        var L = this.sigLinks[s.seg];
        this.sigPos[i * 3] = L[0][0] + (L[1][0] - L[0][0]) * s.t; this.sigPos[i * 3 + 1] = L[0][1] + (L[1][1] - L[0][1]) * s.t; this.sigPos[i * 3 + 2] = L[0][2] + (L[1][2] - L[0][2]) * s.t;
      }
      this.sigGeo.attributes.position.needsUpdate = true;
    }
    // rotation with inertia
    if (!this.drag.on) { this.rot.vy += ((this.mode === "circuit" ? 0.0022 : 0.004) - this.rot.vy) * 0.02; this.rot.vx *= 0.92; }
    this.rot.y += this.rot.vy; this.rot.x = Math.max(-0.7, Math.min(0.7, this.rot.x + this.rot.vx));
    if (!this.drag.on) this.rot.x += (0.15 - this.rot.x) * 0.01;
    this.root.rotation.set(this.rot.x, this.rot.y, 0);
    this.renderer.render(this.scene, this.camera);
  };
  // "Pause animations": draw the current frame and stop (a shape change chosen by the visitor still plays).
  function paused() { return document.documentElement.classList.contains("motion-paused"); }
  VizScene.prototype.start = function () {
    if (this.running) return; this.running = true; this.clock.getDelta();
    var self = this;
    if (!this._mo) { this._mo = true; document.addEventListener("etiesf:motion", function () { if (!paused() && self.visible !== false && !document.hidden) self.start(); }); }
    (function loop() { if (!self.running) return; self.step(); if (paused() && !self.anim) { self.running = false; return; } self.raf = requestAnimationFrame(loop); })();
  };
  VizScene.prototype.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };

  window.ETIESF_VizScene = VizScene;
})();
