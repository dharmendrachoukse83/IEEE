/*
 * ETIESF-2027 chat assistant.
 * Runs entirely in the browser: it matches the visitor's question to the topics below and
 * answers from the conference information on this website (dates come from config.js).
 * No server, API key or personal data is used. Edit TOPICS to change or add answers.
 */
(function () {
  "use strict";
  var C = window.CONFIG || {};
  var L = C.links || {};
  var TZ = "Asia/Kolkata";
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fmt = function (d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return "To Be Announced";
    return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T12:00:00+05:30"));
  };
  var confDates = (function () {
    var s = C.conferenceStart || "", e = C.conferenceEnd || "";
    if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return "To Be Announced";
    var a = fmt(s.slice(0, 10)), b = fmt(e.slice(0, 10));
    return a === b || b === "To Be Announced" ? a : a.replace(/ \w+ \d{4}$/, "") + "–" + b;
  })();
  var link = function (href, text) { return '<a href="' + href + '">' + text + "</a>"; };
  var ext = function (url, text) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + text + "</a>"; };
  var mail = function () { var e = C.contactEmail || ""; return '<a href="mailto:' + esc(e) + '">' + esc(e) + "</a>"; };
  var ul = function (items) { return "<ul>" + items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>"; };
  var portal = /^https?:\/\//.test(L.submission || "") ? ext(L.submission, "Open the submission portal") : "The submission portal link will be published on the " + link("call-for-papers.html#submission", "Call for Papers") + " page.";
  var regLink = /^https?:\/\//.test(L.registration || "") ? ext(L.registration, "Register online") : link("registration.html", "See the Registration page");

  var TOPICS = [
    { id: "greet", kw: ["hello", "hi", "hey", "namaste", "good morning", "good evening", "help", "start"],
      a: function () { return "Hello! I can help with <b>dates</b>, <b>paper submission</b>, <b>tracks</b>, <b>fees and payment</b>, <b>travel support</b>, the <b>venue</b> and <b>publication</b>. What would you like to know?"; } },
    { id: "about", kw: ["etiesf", "what is etiesf", "about the conference", "conference", "about conference", "theme", "organiser", "organizer", "host", "sponsor", "ieee mp", "who is organising"],
      a: function () { return "<b>ETIESF-2027</b> is the International Conference on Emerging Technologies and Innovations in Engineering for a Sustainable Future, on <b>" + confDates + "</b>. It is Technically Sponsored by <b>IEEE Madhya Pradesh Section</b> and hosted by <b>Shivajirao Kadam Institute of Technology &amp; Management (SKITM), Indore</b>, in hybrid mode. " + link("about.html", "Read more"); } },
    { id: "dates", kw: ["date", "dates", "deadline", "last date", "when", "schedule", "timeline", "notification", "acceptance", "kab", "closing", "opens", "close"],
      a: function () {
        var rows = (C.deadlines || []).map(function (d) { return esc(d.label) + ": <b>" + fmt(d.date) + "</b>"; });
        rows.push("Conference: <b>" + confDates + "</b>");
        return "Important dates (IST):" + ul(rows) + (C.deadlineNote ? '<span style="font-size:13px;color:#4A5878">' + esc(C.deadlineNote) + "</span> " : "") + link("program.html", "Dates & Program");
      } },
    { id: "submit", kw: ["submit", "submission", "how to submit", "portal", "upload", "send paper", "paper submit", "cmt", "easychair"],
      a: function () { return "Submit an original, unpublished paper in the <b>IEEE conference paper format</b> between <b>" + fmt((C.deadlines[0] || {}).date) + "</b> and <b>" + fmt((C.deadlines[1] || {}).date) + "</b>." + ul(["It must not be under consideration elsewhere.", "Papers are peer reviewed for originality, technical quality, relevance and contribution.", "At least one author of each accepted paper must register and present."]) + portal; } },
    { id: "tracks", kw: ["track", "tracks", "topic", "topics", "scope", "area", "areas", "domain", "theme", "ai", "vlsi", "iot", "renewable", "machine learning"],
      a: function () { return "The conference has three tracks:" + ul(["<b>Track 1:</b> AI-Driven Computing &amp; Future Digital Technologies", "<b>Track 2:</b> Smart Electronics, Intelligent Systems &amp; Future Networks", "<b>Track 3:</b> Sustainable Engineering &amp; Interdisciplinary Innovations"]) + link("call-for-papers.html", "See all topics in each track"); } },
    { id: "format", kw: ["format", "template", "page limit", "pages", "length", "extra page", "word", "latex", "ieee format", "how many pages"],
      a: function () { var ep = C.extraPage || {}; return "Use the <b>IEEE conference paper format</b>. The standard length is <b>6 pages</b>. Each extra page costs <b>" + esc(ep.inr || "") + "</b> (Indian authors) or <b>" + esc(ep.usd || "") + "</b> (international authors). IEEE templates: " + ext("https://www.ieee.org/conferences/publishing/templates.html", "IEEE conference templates") + "."; } },
    { id: "fees", kw: ["fee", "fees", "cost", "price", "charges", "how much", "registration fee", "amount", "rupees", "usd", "dollar", "kitna"],
      a: function () { return "Registration fees (IEEE member / non-member):" + ul((C.fees || []).map(function (f) { return esc(f.category) + ": <b>" + esc(f.member) + " / " + esc(f.nonMember) + "</b>"; })) + (C.gstNote ? esc(C.gstNote) + " " : "") + "One author registration covers one paper and one presenting author. " + link("registration.html", "Full details"); } },
    { id: "register", kw: ["register", "registration", "how to register", "multiple papers", "co-author", "coauthor", "second paper", "additional paper", "attendee"],
      a: function () { return ul(["One author registration covers only <b>one paper and one presenting author</b>.", "Each additional paper must be registered separately.", "If more than one co-author wants to attend and present, each extra person pays the <b>attendee</b> fee.", "Registration deadline: <b>" + fmt((C.deadlines[3] || {}).date) + "</b>."]) + regLink; } },
    { id: "pay", kw: ["pay", "payment", "bank", "account", "ifsc", "neft", "transfer", "upi", "sbi"],
      a: function () { var B = C.bank || {}; var rows = []; if (B.holder) rows.push("Account holder: <b>" + esc(B.holder) + "</b>"); rows.push("Bank: <b>" + esc(B.name) + "</b>", "Account type: " + esc(B.type), "Account number: <b>" + esc(B.number) + "</b>", "IFSC: <b>" + esc(B.ifsc) + "</b>"); if (B.swift) rows.push("SWIFT/BIC: <b>" + esc(B.swift) + "</b>"); rows.push("Branch: " + esc(B.branch)); return "Pay by bank transfer to the Institute's account:" + ul(rows) + (B.holder ? "" : "Please confirm the account holder name with the organisers before paying. ") + "Only pay into this account; the organisers will never ask you to pay into a different account by phone or message. " + link("registration.html#payment", "Payment details"); } },
    { id: "travel", kw: ["travel", "travel support", "reimbursement", "ta", "train", "fare", "3ac", "3rd ac", "allowance"],
      a: function () { return "Authors presenting <b>offline</b> can get travel reimbursement of up to <b>" + esc(C.travelSupport || "") + "</b> towards 3rd AC train fare." + ul(["Only one registered presenter per accepted paper.", "Attendee-only registrations are not eligible.", "Valid travel tickets are required; payment is made after verification.", "The organising committee's decision is final."]) + link("registration.html#travel", "Eligibility and terms"); } },
    { id: "mode", kw: ["online", "offline", "hybrid", "virtual", "remote", "in person", "physical", "mode", "present online"],
      a: function () { return "ETIESF-2027 is <b>hybrid</b> (offline + online). Authors from the <b>Madhya Pradesh region or within 500 km</b> must present in <b>offline mode</b>. Offline presenters may claim " + link("registration.html#travel", "travel support") + "."; } },
    { id: "pub", kw: ["publish", "publication", "xplore", "ieee xplore", "scopus", "index", "indexed", "indexing", "proceedings", "journal", "doi"],
      a: function () { return "All <b>registered and presented</b> papers will be considered for submission to IEEE for possible inclusion in the <b>IEEE Xplore®</b> Digital Library, subject to IEEE's scope, quality and publication requirements. <b>Inclusion is not guaranteed.</b> No other indexing (such as Scopus) has been announced. " + link("call-for-papers.html#publication", "Publication details"); } },
    { id: "venue", kw: ["venue", "where", "location", "address", "map", "reach", "directions", "indore", "skitm", "campus", "how to reach"],
      a: function () { return "Venue: <b>Shivajirao Kadam Institute of Technology &amp; Management (SKITM)</b>, Indore Bypass Road, near Ralamandal, Tillore Village, Indore, Madhya Pradesh 452020. " + ext("https://www.google.com/maps/search/?api=1&query=Shivajirao+Kadam+Institute+of+Technology+and+Management+Indore", "Open in Google Maps") + " · " + link("venue.html", "Travel and accommodation"); } },
    { id: "people", kw: ["speaker", "speakers", "keynote", "chief guest", "invited", "talk"],
      a: function () { return C.showPendingSpeakers ? "Invited keynote speakers are listed on the " + link("speakers.html", "Speakers page") + "." : "Keynote speakers from leading institutions and industry will be announced on the " + link("speakers.html", "Speakers page") + " once confirmed."; } },
    { id: "committee", kw: ["committee", "chair", "general chair", "patron", "organising committee", "organizing committee", "tpc"],
      a: function () { return "The General Chairs are <b>Dr. Sanjay T Purkar</b> (Director, SKITM) and <b>Dr. Jitendra Agrawal</b> (Vice-Chair, IEEE MP Section). " + link("speakers.html#committees", "See all committees"); } },
    { id: "contact", kw: ["contact", "email", "mail", "phone", "call", "number", "query", "whom", "support team", "secretariat"],
      a: function () { var cs = C.contacts || []; return (cs.length ? "You can contact:" + ul(cs.map(function (c) { return "<b>" + esc(c.name) + "</b>: " + '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>, " + '<a href="tel:' + esc(String(c.phone).replace(/[^\d+]/g, "")) + '">' + esc(c.phone) + "</a>"; })) : "Write to the organisers at " + mail() + ". ") + "You can also use the form on the " + link("contact.html", "Contact page") + "."; } },
    { id: "cert", kw: ["certificate", "certificates", "participation certificate", "e-certificate"],
      a: function () { return "Certificates are issued to registered participants, and presentation certificates to authors who present their paper. " + link("call-for-papers.html#presentation", "Presentation and certificates"); } },
    { id: "foreign", kw: ["foreign", "international", "visa", "invitation letter", "abroad", "overseas", "swift"],
      a: function () { var f = (C.fees || []).filter(function (x) { return /foreign/i.test(x.category); })[0]; return "Foreign authors pay " + (f ? "<b>" + esc(f.member) + "</b> (IEEE member) or <b>" + esc(f.nonMember) + "</b>" : "the foreign-author fee") + ". To request a visa invitation letter, write to " + mail() + " with your paper ID. " + link("registration.html#foreign", "Foreign authors"); } },
    { id: "refund", kw: ["refund", "cancel", "cancellation", "money back"],
      a: function () { return "Please see the refund and cancellation policy on the " + link("registration.html#refund", "Registration page") + ", or write to " + mail() + "."; } },
    { id: "plag", kw: ["plagiarism", "similarity", "originality", "crosscheck", "ithenticate", "ai generated", "chatgpt"],
      a: function () { return "Papers must be original. Submissions are screened for similarity with published work, and papers with significant overlap with published work are rejected. Any use of AI-generated content must be disclosed in the acknowledgments. " + link("call-for-papers.html#ethics", "Originality policy"); } },
    { id: "camera", kw: ["camera", "camera-ready", "final paper", "pdf express", "pdf express", "ecopyright", "copyright form"],
      a: function () { return "After acceptance, prepare the final paper as an IEEE Xplore-compatible PDF (checked with IEEE PDF eXpress), complete the IEEE electronic copyright form, and upload both by <b>" + (function () { var d = (C.deadlines || []).filter(function (x) { return x.key === "camera"; })[0]; return d ? fmt(d.date) : "the camera-ready deadline"; })() + "</b>. " + link("call-for-papers.html#final", "Final paper instructions"); } },
    { id: "thanks", kw: ["thank", "thanks", "thank you", "ok", "okay", "great", "bye", "dhanyavad"],
      a: function () { return "You're welcome! Anything else I can help with?"; } }
  ];
  var CHIPS = [["Important dates", "dates"], ["How to submit", "submit"], ["Registration fees", "fees"], ["Payment details", "pay"], ["Travel support", "travel"], ["Publication", "pub"], ["Final paper", "camera"], ["Venue", "venue"], ["Contact", "contact"]];
  var FALLBACK = "Sorry, I couldn't find an answer to that. Try one of the topics below, or write to the organisers at " + mail() + " or use the " + link("contact.html", "Contact page") + ".";

  function match(q) {
    var t = " " + q.toLowerCase().replace(/[^a-z0-9ऀ-ॿ&\s-]/g, " ").replace(/\s+/g, " ") + " ";
    var best = null, score = 0;
    TOPICS.forEach(function (tp) {
      var s = 0;
      tp.kw.forEach(function (k) { if (t.indexOf(" " + k + " ") >= 0 || (k.length > 4 && t.indexOf(k) >= 0)) s += k.split(" ").length + (k.length > 6 ? 0.5 : 0); });
      if (tp.id === "greet" || tp.id === "thanks") s *= 0.6; // prefer a real topic when both appear
      if (s > score) { score = s; best = tp; }
    });
    return best;
  }

  /* ---------- graphics: animated robot mascot ---------- */
  var uid = 0;
  function robot(size, opts) {
    opts = opts || {}; var id = "rb" + (++uid);
    return '<svg class="cb-robot' + (opts.cls ? " " + opts.cls : "") + '" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60A5FA"/><stop offset="1" stop-color="#1F5BFF"/></linearGradient></defs>' +
      '<line x1="32" y1="7" x2="32" y2="15" stroke="#1F5BFF" stroke-width="3" stroke-linecap="round"/>' +
      '<circle class="cb-ant" cx="32" cy="6" r="4.2" fill="#22D3EE"/>' +
      '<rect x="5" y="27" width="6" height="12" rx="3" fill="#1546D6"/><rect x="53" y="27" width="6" height="12" rx="3" fill="#1546D6"/>' +
      '<rect x="10" y="14" width="44" height="38" rx="13" fill="url(#' + id + ')"/>' +
      '<rect x="15" y="21" width="34" height="21" rx="10" fill="#0B1F57"/>' +
      '<g class="cb-eyes"><ellipse class="cb-eye" cx="25.5" cy="30" rx="3.6" ry="4.2" fill="#5EE4F5"/><ellipse class="cb-eye" cx="38.5" cy="30" rx="3.6" ry="4.2" fill="#5EE4F5"/></g>' +
      '<path d="M27 36.5q5 3.6 10 0" fill="none" stroke="#5EE4F5" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="18" cy="47" r="1.6" fill="#BFDBFE"/><circle cx="46" cy="47" r="1.6" fill="#BFDBFE"/>' +
      '</svg>';
  }
  function hero() {
    return '<svg class="cb-hero" viewBox="0 0 240 132" aria-hidden="true">' +
      '<circle cx="120" cy="70" r="54" fill="#EAF0FF"/><circle cx="120" cy="70" r="40" fill="#DCE7FF"/>' +
      '<circle class="cb-orbit" cx="120" cy="70" r="62" fill="none" stroke="#9DB6FF" stroke-width="1.5" stroke-dasharray="4 8"/>' +
      '<g class="cb-orbit-dot"><circle cx="182" cy="70" r="5" fill="#22D3EE"/></g>' +
      '<g class="cb-spark s1"><path d="M40 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FBBF24"/></g>' +
      '<g class="cb-spark s2"><path d="M200 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#7C3AED"/></g>' +
      '<g class="cb-spark s3"><path d="M206 104l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#0EA5C6"/></g>' +
      '<g class="cb-spark s1"><circle cx="34" cy="98" r="3" fill="#1F5BFF"/></g>' +
      '<g class="cb-bubble-g"><rect x="160" y="22" width="44" height="26" rx="10" fill="#1F5BFF"/><path d="M168 46l-6 9 12-7z" fill="#1F5BFF"/>' +
      '<text x="182" y="40" text-anchor="middle" font-family="Manrope,sans-serif" font-size="13" font-weight="800" fill="#fff">Hi!</text></g>' +
      '<g class="cb-bob"><g transform="translate(88 30) scale(1)">' +
        '<g class="cb-arm"><path d="M58 50q14-6 16-22" fill="none" stroke="#1F5BFF" stroke-width="6" stroke-linecap="round"/><circle cx="74" cy="26" r="5" fill="#60A5FA"/></g>' +
        '<rect x="18" y="50" width="28" height="20" rx="8" fill="#1546D6"/><circle cx="32" cy="60" r="4" fill="#5EE4F5" class="cb-ant"/>' +
        robot(64).replace('<svg class="cb-robot" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">', '<g>').replace('</svg>', '</g>') +
      '</g></g></svg>';
  }
  var IC = {
    dates: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    submit: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    fees: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4zM13 5v2M13 17v2M13 11v2',
    travel: 'M8 3h8a4 4 0 0 1 4 4v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a4 4 0 0 1 4-4zM4 11h16M12 3v8M8 22l2-4M16 22l-2-4',
    pub: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
    venue: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
  };
  var TILES = [["dates", "Important dates", "#1F5BFF", "#EAF0FF"], ["submit", "Submit a paper", "#7C3AED", "#F1EBFF"], ["fees", "Fees", "#047857", "#E3F8EE"],
               ["travel", "Travel support", "#B54708", "#FFF4E5"], ["pub", "Publication", "#0E7490", "#E6FAFD"], ["venue", "Venue", "#BE185D", "#FDEBF3"]];
  var tileIcon = function (k, c) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + IC[k] + '"/></svg>'; };

  /* ---------- UI ---------- */
  var root = document.createElement("div");
  root.className = "cb-root";
  root.innerHTML =
    '<div class="cb-greet" id="cbGreet" hidden><button class="cb-greet-x" id="cbGreetX" aria-label="Dismiss">&times;</button>' +
      '<button class="cb-greet-body" id="cbGreetOpen">' + robot(34, { cls: "wave" }) + '<span><b>Hi there!</b> Need help with dates, fees or paper submission?</span></button></div>' +
    '<button class="cb-launch" id="cbLaunch" aria-expanded="false" aria-controls="cbPanel">' +
      '<span class="cb-launch-av">' + robot(38) + '</span><span class="lbl">Ask ETIESF</span><span class="cb-badge" id="cbBadge" hidden>1</span></button>' +
    '<section class="cb-panel" id="cbPanel" role="dialog" aria-label="ETIESF-2027 assistant" hidden>' +
      '<div class="cb-head"><span class="cb-head-fx" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cb-head-av">' + robot(40) + '</span>' +
        '<div><b>ETIESF-2027 Assistant</b><small><span class="cb-live" aria-hidden="true"></span>Online · instant answers</small></div>' +
        '<button class="cb-close" id="cbClose" aria-label="Close assistant"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="cb-log" id="cbLog" aria-live="polite"></div>' +
      '<div class="cb-chips" id="cbChips"></div>' +
      '<form class="cb-form" id="cbForm" autocomplete="off"><label for="cbInput" class="sr-only">Type your question</label>' +
        '<input id="cbInput" type="text" placeholder="Ask about dates, fees, submission…" maxlength="300">' +
        '<button class="cb-send" type="submit" aria-label="Send"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>' +
      '<p class="cb-note">Automated answers. For official confirmation, please contact the organisers.</p></section>';
  document.body.appendChild(root);

  var launch = document.getElementById("cbLaunch"), panel = document.getElementById("cbPanel"), log = document.getElementById("cbLog"),
      chips = document.getElementById("cbChips"), form = document.getElementById("cbForm"), input = document.getElementById("cbInput"),
      greet = document.getElementById("cbGreet"), badge = document.getElementById("cbBadge"), sendBtn = form.querySelector(".cb-send");
  var started = false;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  chips.innerHTML = CHIPS.map(function (c, i) { return '<button type="button" class="cb-chip" style="--i:' + i + '" data-topic="' + c[1] + '">' + c[0] + "</button>"; }).join("");

  function scrollDown() { log.scrollTo ? log.scrollTo({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" }) : (log.scrollTop = log.scrollHeight); }
  function add(cls, html) {
    var row = document.createElement("div"); row.className = "cb-row " + cls;
    if (cls === "bot") row.innerHTML = '<span class="cb-av">' + robot(28) + "</span>";
    var d = document.createElement("div"); d.className = "cb-msg " + cls;
    if (cls === "user") d.textContent = html; else d.innerHTML = html;
    row.appendChild(d); log.appendChild(row); scrollDown();
  }
  function reply(html) {
    var t = document.createElement("div"); t.className = "cb-row bot cb-typing-row"; t.setAttribute("aria-hidden", "true");
    t.innerHTML = '<span class="cb-av thinking">' + robot(28) + '</span><div class="cb-typing"><i></i><i></i><i></i></div>';
    log.appendChild(t); scrollDown();
    setTimeout(function () { t.remove(); add("bot", html); }, reduce ? 150 : 650);
  }
  function ask(text, topicId) {
    var w = log.querySelector(".cb-welcome"); if (w) w.classList.add("compact");
    add("user", text);
    var tp = topicId ? TOPICS.filter(function (x) { return x.id === topicId; })[0] : match(text);
    reply(tp ? tp.a() : FALLBACK);
  }
  function welcome() {
    var w = document.createElement("div"); w.className = "cb-welcome";
    w.innerHTML = hero() + '<h3>Hi! I’m the ETIESF-2027 Assistant</h3><p>Ask me anything about the conference, or pick a topic:</p>' +
      '<div class="cb-tiles">' + TILES.map(function (t, i) {
        return '<button type="button" class="cb-tile" style="--i:' + i + ';--c:' + t[2] + ';--bg:' + t[3] + '" data-topic="' + t[0] + '"><span class="cb-tile-ic">' + tileIcon(t[0], t[2]) + "</span>" + t[1] + "</button>";
      }).join("") + "</div>";
    log.appendChild(w);
    w.addEventListener("click", function (e) { var b = e.target.closest("[data-topic]"); if (b) ask(b.textContent, b.getAttribute("data-topic")); });
  }
  function hideGreet() { greet.hidden = true; badge.hidden = true; }
  function open() {
    hideGreet();
    panel.hidden = false; panel.classList.remove("closing"); launch.setAttribute("aria-expanded", "true"); launch.classList.add("is-open");
    if (!started) { started = true; welcome(); }
    setTimeout(function () { input.focus(); }, 60);
  }
  function close() {
    launch.setAttribute("aria-expanded", "false"); launch.classList.remove("is-open");
    if (reduce) { panel.hidden = true; launch.focus(); return; }
    panel.classList.add("closing");
    setTimeout(function () { panel.hidden = true; panel.classList.remove("closing"); }, 220);
    launch.focus();
  }

  launch.addEventListener("click", function () { panel.hidden ? open() : close(); });
  document.getElementById("cbClose").addEventListener("click", close);
  document.getElementById("cbGreetOpen").addEventListener("click", open);
  document.getElementById("cbGreetX").addEventListener("click", function () { hideGreet(); try { sessionStorage.setItem("cbGreeted", "1"); } catch (e) {} });
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  chips.addEventListener("click", function (e) { var b = e.target.closest("[data-topic]"); if (b) ask(b.textContent, b.getAttribute("data-topic")); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim(); if (!q) return;
    sendBtn.classList.remove("fly"); void sendBtn.offsetWidth; sendBtn.classList.add("fly");
    input.value = ""; ask(q);
  });

  /* greeting bubble: once per browser session, on larger screens only, after the visitor has
     scrolled past the first screen or spent 20 seconds on the page — never over the hero on load */
  var greeted = false; try { greeted = sessionStorage.getItem("cbGreeted") === "1"; } catch (e) {}
  if (!greeted && window.innerWidth >= 768) {
    var shown = false, t0 = Date.now();
    var show = function () {
      if (shown || !panel.hidden) return; shown = true;
      window.removeEventListener("scroll", onScroll); clearTimeout(timer);
      greet.hidden = false; badge.hidden = false;
      try { sessionStorage.setItem("cbGreeted", "1"); } catch (e) {}
    };
    var onScroll = function () { if (window.scrollY > window.innerHeight && Date.now() - t0 > 6000) show(); };
    var timer = setTimeout(show, 20000);
    window.addEventListener("scroll", onScroll, { passive: true });
  }
})();
