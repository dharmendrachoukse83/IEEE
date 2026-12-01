/* ETIESF-2027 — site behaviour. Reads window.CONFIG from config.js. */
(function () {
  "use strict";
  var C = window.CONFIG || {};
  var TZ = "Asia/Kolkata";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  // Wrap [BRACKETED] text in placeholder highlights.
  var phs = function (s) { return esc(s).replace(/\[[^\]]+\]/g, function (m) { return '<span class="ph">' + m + "</span>"; }); };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  if (C.highlightPlaceholders !== false) document.body.classList.add("hl");
  if (C.ieeeApproved === true) $$("[data-ieee]").forEach(function (el) { el.hidden = false; });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- dates ---------- */
  function parse(s, endOfDay) {
    if (typeof s !== "string") return null;
    var v = s.trim();
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return new Date(v + ":00+05:30").getTime();
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + (endOfDay ? "T23:59:59" : "T00:00:00") + "+05:30").getTime();
    return null;
  }
  var hasTime = function (s) { return typeof s === "string" && /T\d{2}:\d{2}$/.test(s.trim()); };
  var fDate = function (ms) { return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(ms); };
  var fDay = function (ms) { return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms); };
  var fTime = function (ms) { return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(ms); };

  var start = parse(C.conferenceStart, false), end = parse(C.conferenceEnd, true), timed = hasTime(C.conferenceStart);
  var dateLine = start ? fDate(start) + (end && fDay(end) !== fDay(start) ? " – " + fDate(end) : "") : "[START DATE – END DATE]";
  var timeLine = start && timed ? fTime(start) + " – " + (end && hasTime(C.conferenceEnd) ? fTime(end) : "[END TIME]") + " IST" : "Session timings to be announced";
  /* ---------- config-driven text: dates, fees, bank, contact ---------- */
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; }
  function fmtKey(s, f) {
    var p = ymd(s); if (!p) return "To Be Announced";
    var mon = f === "short" ? MONTHS[p.m].slice(0, 3) : MONTHS[p.m];
    return f === "dm" ? p.d + " " + mon : p.d + " " + mon + " " + p.y;
  }
  function range(a, b, f) {
    var x = ymd(a), y = ymd(b); if (!x) return "To Be Announced"; if (!y) return fmtKey(a, f);
    var mon = function (m) { return f === "short" ? MONTHS[m].slice(0, 3) : MONTHS[m]; };
    if (x.y === y.y && x.m === y.m) return (x.d === y.d ? "" : x.d + "–") + y.d + " " + mon(y.m) + " " + y.y;
    return x.d + " " + mon(x.m) + " – " + y.d + " " + mon(y.m) + " " + y.y;
  }
  var DLK = {}; (C.deadlines || []).forEach(function (d) { if (d.key) DLK[d.key] = d.date; });
  var B = C.bank || {}, FEES = C.fees || [];
  var feeOf = function (pat) { var f = FEES.filter(function (x) { return pat.test(x.category); })[0]; return f || { member: "", nonMember: "" }; };
  var CFG = {
    confRange: function (f) { return range(C.conferenceStart, C.conferenceEnd, f); },
    email: function () { return C.contactEmail || ""; },
    extraInr: function () { return (C.extraPage || {}).inr || ""; },
    extraUsd: function () { return (C.extraPage || {}).usd || ""; },
    travel: function () { return C.travelSupport || ""; },
    gst: function () { return C.gstNote || ""; },
    pdfExpress: function () { return C.pdfExpressId || "will be announced"; },
    feeSummary: function () {
      var st = feeOf(/student/i), ind = feeOf(/industry/i), fo = feeOf(/foreign/i), at = feeOf(/attendee/i);
      return "Author fees range from " + st.member + " to " + ind.nonMember + " depending on category and IEEE membership; foreign authors pay " + fo.member + " (IEEE member) or " + fo.nonMember + "; attendees pay " + at.member + " or " + at.nonMember + ". One registration covers one paper and one presenting author.";
    }
  };
  $$("[data-cfg]").forEach(function (el) {
    var k = el.getAttribute("data-cfg"), f = el.getAttribute("data-fmt") || "dmy", v;
    if (CFG[k]) v = CFG[k](f); else if (k in DLK) v = fmtKey(DLK[k], f); else return;
    if (k === "gst") { el.hidden = !v; }
    if (v) el.textContent = v;
  });
  $$("a[data-mailto]").forEach(function (a) { if (C.contactEmail) { a.href = "mailto:" + C.contactEmail; a.textContent = C.contactEmail; } });
  $$("[data-bank]").forEach(function (el) {
    var k = el.getAttribute("data-bank"), v = B[k];
    if (v) { el.textContent = v; el.classList.remove("missing"); }
    else if (k === "holder") { el.innerHTML = '<span class="ph">Not yet published: please confirm with the organisers before paying</span>'; }
    else if (k === "swift") { var row = el.closest("[data-bank-row]"); if (row) row.hidden = true; }
  });
  $$("tbody[data-fees]").forEach(function (tb) {
    if (!FEES.length) return;
    tb.innerHTML = FEES.map(function (f) { return '<tr><th scope="row">' + esc(f.category) + "</th><td>" + esc(f.member) + "</td><td>" + esc(f.nonMember) + "</td></tr>"; }).join("");
  });
  $$("[data-contacts]").forEach(function (box) {
    var list = C.contacts || []; if (!list.length) return;
    var st = box.hasAttribute("data-dark") ? ' style="color:#9FE9F5"' : "";
    box.innerHTML = list.map(function (c) {
      var tel = String(c.phone || "").replace(/[^\d+]/g, "");
      return '<div class="contact-person"><strong>' + esc(c.name) + "</strong><br>" +
        (c.email ? '<a href="mailto:' + esc(c.email) + '"' + st + ">" + esc(c.email) + "</a>" : "") +
        (c.email && c.phone ? " · " : "") + (c.phone ? '<a href="tel:' + esc(tel) + '"' + st + ">" + esc(c.phone) + "</a>" : "") + "</div>";
    }).join("");
  });
  /* hide what is not ready yet */
  $$("[data-social]").forEach(function (el) { var u = (C.links || {})[el.getAttribute("data-social")]; if (u && /^https?:\/\//.test(u)) { el.href = u; el.hidden = false; } });
  $$("[data-social-row]").forEach(function (row) { row.hidden = !$$("[data-social]", row).some(function (a) { return !a.hidden; }); });
  $$("[data-pending]").forEach(function (el) { el.hidden = C.showPendingSpeakers !== true; });
  $$("[data-pending-note]").forEach(function (el) { el.hidden = C.showPendingSpeakers === true; });
  $$("[data-draft-schedule]").forEach(function (el) { el.hidden = C.showDraftSchedule !== true; });
  $$("[data-schedule-note]").forEach(function (el) { el.hidden = C.showDraftSchedule === true; });

  $$('[data-conf="dates"]').forEach(function (el) { el.innerHTML = phs(dateLine); });
  $$('[data-conf="time"]').forEach(function (el) { el.innerHTML = phs(timeLine); });

  /* ---------- countdown ---------- */
  var cd = $("#countdown");
  function tick() {
    if (!cd) return;
    var now = Date.now();
    var st = !start ? "tba" : now < start ? "upcoming" : (!end || now <= end) ? "live" : "ended";
    var heading = { tba: "Countdown to the conference", upcoming: "Conference begins in", live: "The conference is in progress", ended: "This edition has concluded" }[st];
    var note = {
      tba: "The countdown starts automatically once the conference date is confirmed.",
      upcoming: start ? "Opens " + fDate(start) + (timed ? ", " + fTime(start) + " IST." : " at SKITM, Indore. Counting to the start of the day (IST); session timings will be announced.") : "",
      live: "Sessions are under way. See the programme for today’s schedule.",
      ended: "Thank you to all authors, speakers and participants. Details of the next edition will be posted here."
    }[st];
    $("#cdHeading").textContent = heading;
    $("#cdNote").textContent = note;
    var tiles = $("#cdTiles");
    tiles.hidden = !(st === "upcoming" || st === "tba");
    var d = start ? Math.max(0, start - now) : 0;
    var vals = st === "upcoming" ? [Math.floor(d / 864e5), pad(Math.floor(d / 36e5) % 24), pad(Math.floor(d / 6e4) % 60), pad(Math.floor(d / 1e3) % 60)] : ["--", "--", "--", "--"];
    $$("[data-u]", tiles).forEach(function (el, i) { el.textContent = vals[i]; });
    tiles.setAttribute("aria-label", st === "upcoming" ? vals[0] + " days, " + vals[1] + " hours, " + vals[2] + " minutes until the conference" : "Countdown not started");
  }
  tick(); setInterval(tick, 1000);

  /* ---------- deadlines ---------- */
  var now0 = Date.now(), nextFound = false;
  var DL = (C.deadlines || []).concat([{ label: "Conference dates", conf: true }]).map(function (d, i) {
    var t = d.conf ? (end || start) : parse(d.date, true), st, lbl;
    var text = d.conf ? (start ? dateLine : "To Be Announced") : (t ? fDate(t) : (d.optional ? "If applicable · To Be Announced" : "To Be Announced"));
    if (!t) { st = "tba"; lbl = "TBA"; }
    else if (now0 > t) { st = "passed"; lbl = d.conf ? "Concluded" : "Closed"; }
    else {
      var days = Math.ceil((t - now0) / 864e5);
      st = nextFound ? "upcoming" : "next"; nextFound = true;
      lbl = d.conf ? (start && now0 >= start ? "Live now" : days + " days to go") : (days <= 1 ? "Closes today" : days + " days left");
    }
    return { n: pad(i + 1), label: d.label, text: text, st: st, lbl: lbl };
  });
  var BAR = { next: "#1F5BFF", passed: "#C6D0E4", upcoming: "#9DB6FF", tba: "#F2D48A" };
  $$("[data-deadlines]").forEach(function (box) {
    var mode = box.getAttribute("data-deadlines"), list = DL;
    if (mode === "home") list = DL;
    if (mode === "footer") list = [DL[1], DL[2], DL[5]];
    box.innerHTML = list.map(function (d) {
      if (mode === "home") return '<li class="card lift dl-card"><div class="row between g8" style="align-items:center"><span class="mono" style="color:#1A4FE6;font-weight:600;font-size:14px">' + d.n + '</span><span class="pill ' + d.st + '">' + esc(d.lbl) + '</span></div><span class="card-title">' + esc(d.label) + '</span><span class="muted">' + esc(d.text) + '</span><span class="bar" aria-hidden="true" style="background:' + BAR[d.st] + '"></span></li>';
      if (mode === "footer") return '<div class="small"><span style="color:#fff;display:block">' + esc(d.label) + "</span>" + esc(d.text) + "</div>";
      return '<li class="card dl-row"><span class="n mono">' + d.n + '</span><span class="l">' + esc(d.label) + '</span><span class="d">' + esc(d.text) + '</span><span class="pill ' + d.st + '">' + esc(d.lbl) + "</span></li>";
    }).join("");
  });
  $$("[data-deadline-note]").forEach(function (el) { el.textContent = C.deadlineNote || ""; el.hidden = !C.deadlineNote; });
  var nx = DL.filter(function (d) { return d.st === "next"; })[0];
  $$("[data-next-label]").forEach(function (el) { el.textContent = nx ? nx.label : DL[1].label; });
  $$("[data-next-text]").forEach(function (el) { el.textContent = nx ? nx.text + " · " + nx.lbl : DL[1].text; });

  /* ---------- notice dialog for links not yet configured ---------- */
  var dlg = $("#noticeDlg");
  function notice(title, body) {
    if (!dlg) return;
    $("#dlgTitle").textContent = title; $("#dlgBody").textContent = body;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  if (dlg) dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  var MSG = {
    registration: ["Online registration opens soon", "Registration opens after acceptance notification (" + fmtKey(DLK.notify) + "). Fees and bank details are on the Registration page. For queries, write to " + (C.contactEmail || "the organisers") + "."],
    submission: ["Paper submission opens " + fmtKey(DLK.open), "The submission portal link will appear here when submissions open on " + fmtKey(DLK.open) + ". Meanwhile, prepare your paper in the IEEE conference format."],
    templateWord: ["IEEE templates", "Use the official IEEE conference templates."],
    templateLatex: ["IEEE templates", "Use the official IEEE conference templates."],
    sponsorBrochure: ["Sponsorship", "Please write to " + (C.contactEmail || "the organisers") + " for sponsorship opportunities and the brochure."],
    social: ["Coming soon", "This account will be linked here soon."],
    privacy: ["Privacy notice", "Details you send through this site are used only to respond to your enquiry or process your registration. The full privacy policy is on the Privacy Policy page."]
  };
  $$("[data-link]").forEach(function (el) {
    var key = el.getAttribute("data-link"), url = (C.links || {})[key];
    if (url && /^https?:\/\/\S+\.\S+/.test(url)) {
      if (el.tagName === "A") { el.href = url; el.target = "_blank"; el.rel = "noopener noreferrer"; }
      else el.addEventListener("click", function () { window.open(url, "_blank", "noopener"); });
    } else {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var m = MSG[key] || MSG[el.getAttribute("data-kind")] || MSG.social;
        notice(m[0], m[1]);
      });
    }
  });

  /* ---------- mobile menu ---------- */
  var mb = $("#menuBtn"), mn = $("#mobileNav");
  if (mb && mn) mb.addEventListener("click", function () {
    var open = mn.classList.toggle("open");
    mb.setAttribute("aria-expanded", open ? "true" : "false");
    mb.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $(".i-open", mb).style.display = open ? "none" : "";
    $(".i-close", mb).style.display = open ? "" : "none";
  });

  /* ---------- schedule ---------- */
  var sc = $("#schedule");
  if (sc) {
    var TYPES = [["all", "All sessions"], ["ceremony", "Ceremonies"], ["keynote", "Keynotes & talks"], ["technical", "Technical sessions"], ["panel", "Panels"], ["workshop", "Workshops"], ["break", "Breaks"]];
    var LBL = { ceremony: "Ceremony", keynote: "Keynote", technical: "Technical", panel: "Panel", workshop: "Workshop", break: "Break" };
    var state = { day: 1, type: "all", q: "" };
    var days = $("#schedDays"), types = $("#schedTypes"), list = $("#schedList"), head = $("#schedHead"), q = $("#schedQ");
    days.innerHTML = [1, 2].map(function (d) { return '<button class="chip" data-day="' + d + '" aria-pressed="' + (d === 1) + '">Day ' + d + "</button>"; }).join("");
    types.innerHTML = TYPES.map(function (t) { return '<button class="chip" data-type="' + t[0] + '" aria-pressed="' + (t[0] === "all") + '">' + t[1] + "</button>"; }).join("");
    function render() {
      var term = state.q.trim().toLowerCase();
      var rows = (C.schedule || []).filter(function (s) {
        return s.day === state.day && (state.type === "all" || s.type === state.type) && (!term || (s.title + " " + s.desc).toLowerCase().indexOf(term) >= 0);
      });
      var dd = start ? fDate(start + (state.day - 1) * 864e5) : "[DATE]";
      head.innerHTML = '<span class="card-title" style="font-size:16px">Day ' + state.day + " · " + phs(dd) + '</span><span class="small muted">' + rows.length + (rows.length === 1 ? " session" : " sessions") + " · times in IST</span>";
      list.innerHTML = rows.length ? rows.map(function (s) {
        return '<div class="sess"><span class="t">' + phs(s.time) + '</span><div class="c"><span class="card-title">' + phs(s.title) + '</span><span class="small muted">' + phs(s.desc) + '</span></div><div class="m"><span class="pill type">' + LBL[s.type] + '</span><span class="small muted"><span class="ph">[HALL / ROOM]</span></span></div></div>';
      }).join("") : '<div class="empty"><span class="card-title">No sessions match these filters</span><button class="btn btn-outline" id="schedReset">Clear filters</button></div>';
      $$("[data-day]", days).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-day") === state.day)); });
      $$("[data-type]", types).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.type)); });
      var r = $("#schedReset"); if (r) r.addEventListener("click", function () { state.type = "all"; state.q = ""; q.value = ""; render(); });
    }
    days.addEventListener("click", function (e) { var b = e.target.closest("[data-day]"); if (b) { state.day = +b.getAttribute("data-day"); render(); } });
    types.addEventListener("click", function (e) { var b = e.target.closest("[data-type]"); if (b) { state.type = b.getAttribute("data-type"); render(); } });
    q.addEventListener("input", function () { state.q = q.value; render(); });
    render();
  }

  /* ---------- contact form ---------- */
  var form = $("#contactForm");
  if (form) {
    var status = $("#formStatus");
    var F = ["name", "email", "subject", "message", "consent"];
    function setErr(k, msg) {
      var input = form.elements[k], e = $("#err-" + k);
      if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (e) e.textContent = msg || "";
    }
    function show(kind, html) { status.className = "alert " + kind; status.innerHTML = html; status.hidden = false; }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = {
        name: form.elements.name.value.trim(), email: form.elements.email.value.trim(),
        subject: form.elements.subject.value.trim(), message: form.elements.message.value.trim(),
        consent: form.elements.consent.checked, website: form.elements.website.value
      };
      var e = {};
      if (!v.name) e.name = "Enter your full name.";
      if (!v.email) e.email = "Enter your email address.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = "Enter a valid email address, like name@example.com.";
      if (!v.subject) e.subject = "Add a subject.";
      if (v.message.length < 20) e.message = "Write at least 20 characters so we can help.";
      if (!v.consent) e.consent = "Please agree to the privacy notice to send your message.";
      F.forEach(function (k) { setErr(k, e[k]); });
      if (v.website) { form.reset(); return; } // honeypot: silently drop bots
      if (Object.keys(e).length) { show("bad", "Please correct the highlighted fields and try again."); var first = form.elements[Object.keys(e)[0]]; if (first) first.focus(); return; }
      if (!C.formEndpoint) {
        var to = C.contactEmail || "";
        var body = v.message + "\n\n— " + v.name + " (" + v.email + ")";
        var href = "mailto:" + to + "?subject=" + encodeURIComponent("[ETIESF-2027] " + v.subject) + "&body=" + encodeURIComponent(body);
        show("warn", "Your email app should now open with this message ready to send to <strong>" + esc(to) + "</strong>. If it does not, please email that address directly.");
        window.location.href = href;
        return;
      }
      var btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = "Sending…";
      fetch(C.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ name: v.name, email: v.email, subject: v.subject, message: v.message }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); show("ok", "Thank you. Your message has been sent; the secretariat will reply by email."); form.reset(); })
        .catch(function () { show("bad", "Sorry, your message could not be sent. Please try again or email the organisers directly."); })
        .finally(function () { btn.disabled = false; btn.textContent = "Send message"; });
    });
  }
})();

/* ---------- "Pause animations" control (WCAG 2.2.2) — remembered on this browser ---------- */
(function () {
  var h = document.documentElement, K = "etiesfMotion";
  function apply(p, save) {
    h.classList.toggle("motion-paused", p); window.ETIESF_PAUSED = p;
    if (save) try { if (p) localStorage.setItem(K, "paused"); else localStorage.removeItem(K); } catch (e) {}
    document.querySelectorAll("[data-motion-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", p ? "true" : "false");
      var l = b.querySelector("span"); if (l) l.textContent = p ? "Play animations" : "Pause animations";
    });
    if (save) try { document.dispatchEvent(new CustomEvent("etiesf:motion", { detail: { paused: p } })); } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-motion-toggle]");
    if (b) apply(!h.classList.contains("motion-paused"), true);
  });
  apply(h.classList.contains("motion-paused"), false);
})();
