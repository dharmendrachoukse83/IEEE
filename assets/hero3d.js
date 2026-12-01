/* ETIESF-2027 — 3D hero scene (Three.js r160).
 * Digital particle globe that converges on load, latitude/longitude lines, wireframe spheres,
 * holographic rings with a scanning band, animated network arcs, floating metallic shapes and
 * glass cubes. Mouse = parallax, drag = spin, click = particle explosion & re-convergence.
 * Loaded only on capable desktop devices (see home3d.js); otherwise an SVG/CSS fallback is shown. */
(function () {
  "use strict";
  function HeroScene(host) {
    var T = window.THREE, self = this;
    this.host = host;
    var canvas = document.createElement("canvas"); canvas.className = "hero3d-canvas"; canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(40, 1, 0.1, 100); camera.position.set(0, 0, 14);
    this.renderer = renderer; this.scene = scene; this.camera = camera;

    /* --- environment for metal & glass reflections (generated, no image files) --- */
    var pmrem = new T.PMREMGenerator(renderer);
    var env = new T.Scene();
    var envGeo = new T.SphereGeometry(20, 32, 16), envCol = [], pos = envGeo.attributes.position, c = new T.Color();
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i) / 20;
      c.set(y > 0.2 ? "#eaf1ff" : y > -0.2 ? "#ffffff" : "#1e3a8a").lerp(new T.Color("#9fc0ff"), Math.max(0, -y) * 0.3);
      envCol.push(c.r, c.g, c.b);
    }
    envGeo.setAttribute("color", new T.Float32BufferAttribute(envCol, 3));
    env.add(new T.Mesh(envGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    [[0, 12, 0, 18, 8], [-12, 4, 6, 6, 10], [12, 2, -4, 6, 10], [0, 2, 14, 10, 4]].forEach(function (b) {
      var m = new T.Mesh(new T.PlaneGeometry(b[3], b[4]), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
      m.position.set(b[0], b[1], b[2]); m.lookAt(0, 0, 0); env.add(m);
    });
    scene.environment = pmrem.fromScene(env, 0.035).texture;

    scene.add(new T.HemisphereLight(0xffffff, 0xb8c6e6, 1.1));
    var key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(5, 7, 8); scene.add(key);
    var p1 = new T.PointLight(0x22d3ee, 2.2, 0, 0); p1.position.set(-6, -3, 6); scene.add(p1);
    var p2 = new T.PointLight(0x7c3aed, 1.6, 0, 0); p2.position.set(7, 5, -3); scene.add(p2);

    /* --- globe group --- */
    var globe = new T.Group(); scene.add(globe); this.globe = globe;
    var spin = new T.Group(); globe.add(spin); this.spin = spin;
    var R = 2.6, N = 1700;
    this.R = R; this.N = N;

    // particle sphere (fibonacci) with converge / explode animation
    var target = new Float32Array(N * 3), start = new Float32Array(N * 3), cur = new Float32Array(N * 3),
        delay = new Float32Array(N), cols = new Float32Array(N * 3), sizes = new Float32Array(N);
    var ca = new T.Color("#1F5BFF"), cb = new T.Color("#0EA5C6"), cv = new T.Color("#7C3AED");
    for (i = 0; i < N; i++) {
      var yy = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - yy * yy), th = i * 2.399963;
      target[i * 3] = Math.cos(th) * rr * R; target[i * 3 + 1] = yy * R; target[i * 3 + 2] = Math.sin(th) * rr * R;
      var u = Math.random(), v = Math.random(), t2 = 2 * Math.PI * u, ph = Math.acos(2 * v - 1), d = 9 + Math.random() * 14;
      start[i * 3] = Math.sin(ph) * Math.cos(t2) * d; start[i * 3 + 1] = Math.sin(ph) * Math.sin(t2) * d; start[i * 3 + 2] = Math.cos(ph) * d;
      delay[i] = Math.random() * 0.55;
      c.copy(ca).lerp(cb, (yy + 1) / 2); if (Math.random() < 0.08) c.copy(cv);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
      sizes[i] = 0.9 + Math.random() * 1.1;
    }
    cur.set(start);
    var pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(cur, 3));
    pGeo.setAttribute("color", new T.BufferAttribute(cols, 3));
    pGeo.setAttribute("aSize", new T.BufferAttribute(sizes, 1));
    var pMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, vertexColors: true,
      uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: [
        "attribute float aSize; uniform float uTime; uniform float uPR; varying vec3 vColor; varying float vA;",
        "void main(){ vColor = color; vec4 mv = modelViewMatrix * vec4(position,1.0);",
        " vec3 n = normalize(normalMatrix * normalize(position));",
        " vA = 0.28 + 0.72 * smoothstep(-0.35, 0.55, n.z);",
        " float tw = 0.75 + 0.25 * sin(uTime * 2.0 + position.x * 3.1 + position.y * 2.3);",
        " gl_PointSize = aSize * tw * uPR * (64.0 / -mv.z); gl_Position = projectionMatrix * mv; }"].join("\n"),
      fragmentShader: [
        "varying vec3 vColor; varying float vA;",
        "void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;",
        " gl_FragColor = vec4(vColor, vA * smoothstep(0.5, 0.08, d)); }"].join("\n")
    });
    spin.add(new T.Points(pGeo, pMat));
    this.particles = { geo: pGeo, mat: pMat, target: target, start: start, cur: cur, delay: delay, from: new Float32Array(N * 3), mid: new Float32Array(N * 3) };

    // latitude / longitude lines
    var ll = [], seg = 96, a, b2, k;
    [-60, -30, 0, 30, 60].forEach(function (lat) {
      var la = lat * Math.PI / 180, r0 = Math.cos(la) * R * 1.004, y0 = Math.sin(la) * R * 1.004;
      for (var k = 0; k < seg; k++) { a = k / seg * Math.PI * 2; b2 = (k + 1) / seg * Math.PI * 2; ll.push(Math.cos(a) * r0, y0, Math.sin(a) * r0, Math.cos(b2) * r0, y0, Math.sin(b2) * r0); }
    });
    for (var m = 0; m < 12; m++) {
      var lo = m / 12 * Math.PI;
      for (k = 0; k < seg; k++) {
        a = k / seg * Math.PI * 2; b2 = (k + 1) / seg * Math.PI * 2;
        ll.push(Math.cos(lo) * Math.cos(a) * R * 1.004, Math.sin(a) * R * 1.004, Math.sin(lo) * Math.cos(a) * R * 1.004,
                Math.cos(lo) * Math.cos(b2) * R * 1.004, Math.sin(b2) * R * 1.004, Math.sin(lo) * Math.cos(b2) * R * 1.004);
      }
    }
    var llGeo = new T.BufferGeometry(); llGeo.setAttribute("position", new T.Float32BufferAttribute(ll, 3));
    this.gridMat = new T.LineBasicMaterial({ color: 0x1f5bff, transparent: true, opacity: 0, depthWrite: false });
    spin.add(new T.LineSegments(llGeo, this.gridMat));

    // wireframe spheres
    this.wire1 = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(R * 1.28, 1)), new T.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16, depthWrite: false }));
    this.wire2 = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(R * 1.55, 0)), new T.LineBasicMaterial({ color: 0x0ea5c6, transparent: true, opacity: 0.14, depthWrite: false }));
    globe.add(this.wire1, this.wire2);

    // holographic rings
    this.rings = [];
    [[R * 1.42, 0x22d3ee, 1.15, 0.2, 0.55], [R * 1.62, 0x1f5bff, 1.35, -0.35, 0.4], [R * 1.85, 0x7c3aed, 1.5, 0.5, 0.3]].forEach(function (r, idx) {
      var ring = new T.Mesh(new T.TorusGeometry(r[0], 0.014, 8, 200), new T.MeshBasicMaterial({ color: r[1], transparent: true, opacity: r[4], depthWrite: false }));
      ring.rotation.set(r[2], r[3], 0); globe.add(ring); self.rings.push(ring);
      // dashed data ring alongside
      var pts = []; for (var q = 0; q <= 240; q++) { var aa = q / 240 * Math.PI * 2; pts.push(new T.Vector3(Math.cos(aa) * (r[0] + 0.12), Math.sin(aa) * (r[0] + 0.12), 0)); }
      var dg = new T.BufferGeometry().setFromPoints(pts);
      var dl = new T.Line(dg, new T.LineDashedMaterial({ color: r[1], dashSize: 0.12 + idx * 0.05, gapSize: 0.22, transparent: true, opacity: r[4] * 0.9, depthWrite: false }));
      dl.computeLineDistances(); ring.add(dl);
    });
    // scanning band
    this.scan = new T.Mesh(new T.TorusGeometry(1, 0.02, 6, 160), new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.7, depthWrite: false }));
    this.scan.rotation.x = Math.PI / 2; spin.add(this.scan);
    // halo
    var hc = document.createElement("canvas"); hc.width = hc.height = 128; var hx = hc.getContext("2d");
    var gr = hx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(31,91,255,0.35)"); gr.addColorStop(0.45, "rgba(34,211,238,0.14)"); gr.addColorStop(1, "rgba(34,211,238,0)");
    hx.fillStyle = gr; hx.fillRect(0, 0, 128, 128);
    var halo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(hc), transparent: true, depthWrite: false }));
    halo.scale.set(R * 4.4, R * 4.4, 1); halo.position.z = -1; globe.add(halo);

    // network arcs with travelling heads
    this.arcs = [];
    var headGeo = new T.SphereGeometry(0.06, 10, 10);
    for (i = 0; i < 9; i++) {
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(49 * 3), 3));
      var line = new T.Line(g, new T.LineBasicMaterial({ color: i % 3 === 0 ? 0x7c3aed : 0x1f5bff, transparent: true, opacity: 0.85, depthWrite: false }));
      var head = new T.Mesh(headGeo, new T.MeshBasicMaterial({ color: 0x22d3ee }));
      var endA = new T.Mesh(headGeo, new T.MeshBasicMaterial({ color: 0x1f5bff, transparent: true })), endB = endA.clone();
      endB.material = endA.material.clone();
      spin.add(line, head, endA, endB);
      var arc = { line: line, geo: g, head: head, a: endA, b: endB, t: -i * 0.45, pts: null };
      this.newArc(arc); this.arcs.push(arc);
    }

    /* --- floating metallic shapes & glass cubes --- */
    var chrome = new T.MeshStandardMaterial({ color: 0xdfe6f3, metalness: 1, roughness: 0.18, envMapIntensity: 1.3 });
    var blueMetal = new T.MeshStandardMaterial({ color: 0x5b8cff, metalness: 1, roughness: 0.25, envMapIntensity: 1.2, flatShading: true });
    var violetMetal = new T.MeshStandardMaterial({ color: 0x9b7bff, metalness: 0.95, roughness: 0.3, envMapIntensity: 1.1, flatShading: true });
    var gold = new T.MeshStandardMaterial({ color: 0xf5c46b, metalness: 1, roughness: 0.22, envMapIntensity: 1.2 });
    var glass = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.05, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, clearcoatRoughness: 0.08,
      iridescence: 1, iridescenceIOR: 1.35, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false });
    this.floaters = [];
    var specs = [
      // geometry, material, [x as fraction of half-width, y as fraction of half-height, z], scale
      // All shapes sit on the right-hand side (x >= 0.3) so the conference title and text stay clear.
      [new T.IcosahedronGeometry(0.55, 0), blueMetal, [0.36, 0.86, -2], 1],
      [new T.TorusKnotGeometry(0.34, 0.11, 120, 14), chrome, [0.34, -0.9, -1], 1],
      [new T.OctahedronGeometry(0.5, 0), violetMetal, [0.98, 0.8, -3], 1],
      [new T.DodecahedronGeometry(0.42, 0), gold, [0.97, -0.72, -1.5], 1],
      [new T.TorusGeometry(0.36, 0.13, 18, 48), chrome, [0.62, 0.95, -3], 0.85],
      [new T.SphereGeometry(0.32, 32, 32), chrome, [1.02, 0.12, -4], 1],
      ["cube", glass, [0.84, 0.9, -0.5], 0.85],
      ["cube", glass, [0.72, -0.92, 0.5], 0.7],
      ["cube", glass, [0.42, -0.55, -3], 0.55],
      ["cube", glass, [1.04, -0.3, -2], 0.55]
    ];
    var boxGeo = new T.BoxGeometry(1, 1, 1), edgeGeo = new T.EdgesGeometry(boxGeo);
    specs.forEach(function (s, idx) {
      var obj;
      if (s[0] === "cube") {
        obj = new T.Mesh(boxGeo, s[1]);
        obj.add(new T.LineSegments(edgeGeo, new T.LineBasicMaterial({ color: idx % 2 ? 0x7c3aed : 0x1f5bff, transparent: true, opacity: 0.75 })));
      } else obj = new T.Mesh(s[0], s[1]);
      obj.scale.setScalar(s[3]); obj.userData = { fx: s[2][0], fy: s[2][1], z: s[2][2], ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.5,
        rx: (Math.random() - 0.5) * 0.8, ry: (Math.random() - 0.5) * 0.9 };
      obj.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      scene.add(obj); self.floaters.push(obj);
    });

    /* --- interaction state --- */
    this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.drag = { on: false, x: 0, vx: 0, moved: 0 };
    this.rotY = 0; this.rotVel = 0; this.scrollP = 0;
    this.anim = { t: 0, dur: 2.6, kind: "converge", active: true };
    this.clock = new T.Clock(); this.running = false; this.visible = true;
    this.resize(); this.bind();
  }

  HeroScene.prototype.newArc = function (arc) {
    var T = window.THREE, tg = this.particles ? this.particles.target : null, R = this.R;
    function rp() { var u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); return new T.Vector3(Math.cos(t) * r * R, u * R, Math.sin(t) * r * R); }
    var A = rp(), B = rp(); var tries = 0; while (A.distanceTo(B) < R * 0.9 && tries++ < 8) B = rp();
    var mid = A.clone().add(B).multiplyScalar(0.5); mid.setLength(R * (1.25 + A.distanceTo(B) / R * 0.28));
    var curve = new T.QuadraticBezierCurve3(A, mid, B);
    arc.pts = curve.getPoints(48);
    var arr = arc.geo.attributes.position.array;
    for (var i = 0; i < 49; i++) { arr[i * 3] = arc.pts[i].x; arr[i * 3 + 1] = arc.pts[i].y; arr[i * 3 + 2] = arc.pts[i].z; }
    arc.geo.attributes.position.needsUpdate = true; arc.geo.computeBoundingSphere();
    arc.a.position.copy(A); arc.b.position.copy(B);
    arc.t = Math.min(arc.t, 0);
  };

  HeroScene.prototype.bind = function () {
    var self = this, hero = this.host.closest(".hero") || this.host;
    this._onMove = function (e) {
      var r = hero.getBoundingClientRect();
      self.mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; self.mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (self.drag.on) { var dx = e.clientX - self.drag.x; self.drag.x = e.clientX; self.drag.moved += Math.abs(dx); self.rotVel = dx * 0.0045; }
    };
    this._onDown = function (e) {
      if (e.button !== 0 || e.target.closest("a,button,input,textarea,select,label,.glass,.cb-root,.org-strip")) return;
      self.drag.on = true; self.drag.x = e.clientX; self.drag.moved = 0; hero.classList.add("dragging");
    };
    this._onUp = function (e) {
      if (!self.drag.on) return; self.drag.on = false; hero.classList.remove("dragging");
      if (self.drag.moved < 6) self.burst();
    };
    window.addEventListener("pointermove", this._onMove, { passive: true });
    hero.addEventListener("pointerdown", this._onDown);
    window.addEventListener("pointerup", this._onUp);
    this._onResize = function () { self.resize(); };
    window.addEventListener("resize", this._onResize);
    this._vis = function () { if (document.hidden) self.stop(); else if (self.visible) self.start(); };
    document.addEventListener("visibilitychange", this._vis);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; self.visible ? self.start() : self.stop(); }, { rootMargin: "100px" }).observe(this.host);
    }
  };

  HeroScene.prototype.resize = function () {
    var w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.halfH = Math.tan(this.camera.fov * Math.PI / 360) * this.camera.position.z; this.halfW = this.halfH * this.camera.aspect;
    var wide = this.camera.aspect > 1.35;
    this.gx = wide ? this.halfW * 0.56 : this.halfW * 0.5; this.gy = wide ? 0.55 : 1.2;
    this.globe.scale.setScalar(wide ? Math.min(1.05, this.halfH / 4.9) : 0.82);
    this.particles && (this.particles.mat.uniforms.uPR.value = this.renderer.getPixelRatio());
  };

  HeroScene.prototype.burst = function () {
    var P = this.particles, N = this.N;
    for (var i = 0; i < N; i++) {
      var k = 1.6 + Math.random() * 3.2;
      P.from[i * 3] = P.cur[i * 3]; P.from[i * 3 + 1] = P.cur[i * 3 + 1]; P.from[i * 3 + 2] = P.cur[i * 3 + 2];
      P.mid[i * 3] = P.target[i * 3] * k + (Math.random() - 0.5); P.mid[i * 3 + 1] = P.target[i * 3 + 1] * k + (Math.random() - 0.5); P.mid[i * 3 + 2] = P.target[i * 3 + 2] * k + (Math.random() - 0.5);
      P.delay[i] = Math.random() * 0.25;
    }
    this.anim = { t: 0, dur: 2.0, kind: "burst", active: true };
    this.rotVel += 0.06;
  };
  HeroScene.prototype.setScroll = function (p) { this.scrollP = p; };

  function easeOut3(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOut3(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  HeroScene.prototype.step = function () {
    var dt = Math.min(this.clock.getDelta(), 0.1), t = this.clock.elapsedTime, i, P = this.particles, N = this.N;
    P.mat.uniforms.uTime.value = t;
    // particle convergence / explosion
    if (this.anim.active) {
      this.anim.t += dt; var g = this.anim.t / this.anim.dur, done = true;
      for (i = 0; i < N; i++) {
        var p = Math.max(0, Math.min(1, (g - P.delay[i] / this.anim.dur) / (1 - 0.55 / this.anim.dur)));
        if (p < 1) done = false;
        var ix = i * 3;
        if (this.anim.kind === "converge") {
          var e = easeOut3(p);
          P.cur[ix] = P.start[ix] + (P.target[ix] - P.start[ix]) * e; P.cur[ix + 1] = P.start[ix + 1] + (P.target[ix + 1] - P.start[ix + 1]) * e; P.cur[ix + 2] = P.start[ix + 2] + (P.target[ix + 2] - P.start[ix + 2]) * e;
        } else {
          var A, B, q;
          if (p < 0.28) { q = easeOut3(p / 0.28); A = P.from; B = P.mid; } else { q = easeInOut3((p - 0.28) / 0.72); A = P.mid; B = P.target; }
          P.cur[ix] = A[ix] + (B[ix] - A[ix]) * q; P.cur[ix + 1] = A[ix + 1] + (B[ix + 1] - A[ix + 1]) * q; P.cur[ix + 2] = A[ix + 2] + (B[ix + 2] - A[ix + 2]) * q;
        }
      }
      P.geo.attributes.position.needsUpdate = true;
      if (done) this.anim.active = false;
    }
    var intro = Math.min(1, t / 2.4);
    this.gridMat.opacity = 0.2 * intro;
    // rotation: auto + drag inertia + scroll
    this.rotVel *= 0.94; this.rotY += 0.0022 + this.rotVel;
    this.spin.rotation.y = this.rotY; this.spin.rotation.x = 0.32;
    this.wire1.rotation.y = -t * 0.06; this.wire1.rotation.x = t * 0.03;
    this.wire2.rotation.y = t * 0.04; this.wire2.rotation.z = t * 0.02;
    this.rings[0].rotation.z = t * 0.25; this.rings[1].rotation.z = -t * 0.18; this.rings[2].rotation.z = t * 0.12;
    this.rings.forEach(function (r) { r.scale.setScalar(0.6 + 0.4 * easeOut3(intro)); });
    var sy = Math.sin(t * 0.7) * this.R * 0.92, sr = Math.sqrt(Math.max(0.01, this.R * this.R - sy * sy)) * 1.01;
    this.scan.position.y = sy; this.scan.scale.set(sr, sr, sr); this.scan.material.opacity = 0.55 * intro;
    // arcs
    for (i = 0; i < this.arcs.length; i++) {
      var arc = this.arcs[i]; arc.t += dt;
      var tt = arc.t, draw = Math.max(0, Math.min(1, tt / 1.1)), tail = Math.max(0, Math.min(1, (tt - 1.7) / 0.9));
      var s0 = Math.floor(tail * 48), s1 = Math.floor(draw * 48);
      arc.geo.setDrawRange(s0, Math.max(0, s1 - s0 + 1));
      var hp = arc.pts[Math.min(48, s1)]; arc.head.position.copy(hp); arc.head.visible = tt > 0 && tt < 1.25;
      var pulse = 1 + 0.5 * Math.sin(t * 6 + i);
      arc.a.visible = tt > 0 && tail < 1; arc.b.visible = draw >= 1 && tail < 1;
      arc.a.scale.setScalar(pulse); arc.b.scale.setScalar(pulse);
      if (tt > 2.8) { arc.t = -Math.random() * 0.8; this.newArc(arc); }
    }
    // camera parallax
    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.05; this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.05;
    this.camera.position.x = this.mouse.x * 0.7; this.camera.position.y = -this.mouse.y * 0.45 + this.scrollP * -1.5;
    this.camera.lookAt(0, this.scrollP * -1.5, 0);
    // globe placement (moves up & turns with scroll)
    this.globe.position.set(this.gx, this.gy + this.scrollP * 2.2, 0);
    this.globe.rotation.z = this.scrollP * 0.4;
    // floaters
    var hw = this.halfW, hh = this.halfH;
    for (i = 0; i < this.floaters.length; i++) {
      var o = this.floaters[i], u = o.userData;
      o.position.set(u.fx * hw * 0.95, u.fy * hh * 0.9 + Math.sin(t * u.sp + u.ph) * 0.28 + this.scrollP * (1 + i % 3), u.z);
      o.rotation.x += u.rx * dt; o.rotation.y += u.ry * dt;
      var sIn = easeOut3(Math.max(0, Math.min(1, (t - 0.6 - i * 0.08) / 1.2)));
      o.scale.setScalar(Math.max(0.001, sIn * (o.userData.s0 || (o.userData.s0 = o.scale.x || 1))));
    }
    this.renderer.render(this.scene, this.camera);
  };
  // "Pause animations": draw the current frame and stop.
  function paused() { return document.documentElement.classList.contains("motion-paused"); }
  HeroScene.prototype.start = function () {
    if (this.running) return; this.running = true; this.clock.getDelta();
    var self = this;
    if (!this._mo) { this._mo = true; document.addEventListener("etiesf:motion", function () { if (!paused() && self.visible !== false && !document.hidden) self.start(); }); }
    (function loop() { if (!self.running) return; self.step(); if (paused()) { self.running = false; return; } self.raf = requestAnimationFrame(loop); })();
  };
  HeroScene.prototype.stop = function () { this.running = false; cancelAnimationFrame(this.raf); };

  window.ETIESF_HeroScene = HeroScene;
})();
