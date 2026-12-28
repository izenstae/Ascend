/* ============================================================
   UI 9b: the bought Series 63 files. They are added on each
   device, kept in that browser's own storage (IndexedDB), and
   read there: a reader, a search inside them, and the Key
   Concepts as cards. Nothing of them is uploaded, synced, put in
   the backup or in this repository. What syncs is numbers: parts
   read, the page a file was left on, a mark per card (by hash).
   The rules are in sb/s63.js and sb/s63_book.js. This file comes before 45_more.js,
   which draws the first page, so that its variables are set by then.
   ============================================================ */
var KM_DB = "sb-knopman", KM_V = 1, KM = null, kmLoading = null, kmBusy = "";   /* KM: { kind: { name, kind, b, n, off, text: [], cards: [], w } } */
function kmSay(f) { return KM_KINDS[f.kind] || f.name; }
function kmLoad() {
  return kmLoading || (kmLoading = pdfDb("readonly", function (s) { return s.getAll(); }, KM_DB).then(function (L) { KM = {}; (L || []).forEach(function (f) { if (f && f.kind) KM[f.kind] = f; }); }, function () { KM = {}; }).then(kmDraw));
}
/* the page drawn again where it was, unless a book page or a card is open on it */
function kmDraw() { if (!/^#\/c\/s63(\/exam|\/book(\/.*)?)?$/.test(curHash) || document.querySelector(".kmpage, #kchost")) return; var y = window.scrollY; route(); window.scrollTo(0, y); }
function kmBook(id, v) { HUB.s63.book[id] = { v: v, at: Date.now() }; }
/* one part ticked or unticked. A whole chapter also ticks its sections, which the scores and the plan go by */
function nfPartSet(c, ids, on) {
  var st = HUB.s63, was = c.parts.map(function (p) { return nfPart(st, c, p[0]); }), now = Date.now();
  c.parts.forEach(function (p, i) { var v = ids.indexOf(p[0]) >= 0 ? on : was[i]; if (v !== was[i] || st.book[p[0]] || ids.indexOf(p[0]) >= 0) { if (!st.book[p[0]] || !!st.book[p[0]].v !== v) kmBook(p[0], v ? 1 : 0); } else if (was[i]) st.book[p[0]] = { v: 1, at: 1 }; });
  if (!on) ids.forEach(function (id) { ["w:", "u:"].forEach(function (k) { if ((st.book[k + id] || {}).v) kmBook(k + id, 0); }); });
  var all = c.parts.every(function (p) { return !!(st.book[p[0]] || {}).v; }); c.secs.forEach(function (s) { if (nfRead(st, s) !== all) st.read[s] = { v: all ? 1 : 0, at: now }; });
  if (on) gmGain("s63", 5 * ids.length, all ? "Chapter " + c.n + " read" : nfIds(ids) + " read");
}

/* a session's steps done: its videos, pages and quiz are marked. Returns what was there before, for nfUndo */
function nfDo(steps) {
  var B = HUB.s63.book, was = [];
  nfKeys(steps).forEach(function (x) { var o = B[x[0]]; was.push([x[0], o && !o.del ? +o.v || 0 : 0]); if (/^\d\./.test(x[0])) nfPartSet(NF_BOOK[x[0][0] - 1], [x[0]], true); else { kmBook(x[0], x[1]); if (/^r:/.test(x[0])) gmGain("s63", 20, "Chapter " + x[0].slice(2) + " read again"); } });
  return was;
}
function nfUndo(was) { was.slice().reverse().forEach(function (x) { if (/^\d\./.test(x[0])) { if (!x[1]) nfPartSet(NF_BOOK[x[0][0] - 1], [x[0]], false); } else kmBook(x[0], x[1]); }); }

/* ---- adding the files ---- */
async function kmRead(name, b) {
  var d = await pdfOpen(b), pages = [];
  try { for (var i = 1; i <= d.numPages; i++) { var pg = await d.getPage(i), t = await pg.getTextContent(); pages.push({ w: pg.getViewport({ scale: 1 }).width, items: t.items.filter(function (x) { return x.str; }).map(function (x) { return { s: x.str, x: x.transform[4], y: x.transform[5], w: x.width }; }) }); pg.cleanup(); } } finally { d.destroy(); }
  var kind = kmKind(name, pages) || "x" + kmHash(name.toLowerCase());
  return { v: KM_V, name: name, kind: kind, b: b, n: pages.length, off: kind === "tb" ? kmOffset(pages) : 0, text: pages.map(kmText), cards: kind === "kc" ? kmCards(pages) : [], at: Date.now() };
}
async function kmAdd(files) {
  if (kmBusy) return; var bad = [], got = [], L = Array.prototype.slice.call(files); await kmLoad();
  for (var i = 0; i < L.length; i++) {
    kmBusy = "Reading " + L[i].name + (L.length > 1 ? ", " + (i + 1) + " of " + L.length : "") + "…"; var s = $("kmbusy"); if (s) { s.textContent = kmBusy; s.hidden = false; }
    try { var f = await kmRead(L[i].name, await L[i].arrayBuffer()); await pdfDb("readwrite", function (o) { return o.put(f, f.kind); }, KM_DB); KM[f.kind] = f; got.push(f); } catch (e) { bad.push(L[i].name); }
  }
  kmBusy = ""; if (got.length) storeAsk();
  if (got.length) toast("<b>" + esc(nfAnd(got.map(kmSay))) + (got.length > 1 ? " are" : " is") + " in.</b> On this device only.", "goal");
  if (bad.length) toast("Could not read or keep " + esc(bad.join(", ")) + ". Is it a PDF?", "");
  kmDraw();
}
function kmPicker(label, css) {
  var l = el("label", "act " + (css || "")), i = el("input"); i.type = "file"; i.multiple = true; i.accept = "application/pdf,.pdf"; i.id = "kmfiles"; i.className = "kmfile"; l.appendChild(document.createTextNode(label)); l.appendChild(i);
  i.onchange = function () { if (i.files.length) kmAdd(i.files); }; return l;
}
function kmDrop(node) {
  node.ondragover = function (e) { e.preventDefault(); node.classList.add("over"); }; node.ondragleave = function () { node.classList.remove("over"); };
  node.ondrop = function (e) { e.preventDefault(); node.classList.remove("over"); if (e.dataTransfer.files.length) kmAdd(e.dataTransfer.files); }; return node;
}

/* ============================================================ THE BOOK TAB ============================================================ */
function drawNfBook(box, arg) {
  if (!KM) { box.appendChild(el("p", "pnote", "Opening your files…")); kmLoad(); return; }
  var parts = curHash.split("/");
  if (arg === "cards") { drawKc(box); return; }
  if (arg && KM[arg]) { drawKmReader(box, KM[arg], +parts[5] || 0); return; }
  kcRun = null; if (arg) { kmHome(box); return; }
  var F = Object.keys(KM).map(function (k) { return KM[k]; }), ord = ["tb", "kc", "fc", "ad"]; F.sort(function (a, b) { return (ord.indexOf(a.kind) + 9) % 9 - (ord.indexOf(b.kind) + 9) % 9; });
  var busy = el("p", "pnote", esc(kmBusy)); busy.id = "kmbusy"; busy.setAttribute("role", "status"); busy.hidden = !kmBusy;
  if (!F.length) {
    var z = kmDrop(el("div", "kmdrop flood")); z.innerHTML = "<h2>Put your Knopman files here</h2><p>Choose all the PDFs at once: the textbook, Key Concepts, the flowcharts. They are kept on this device only. Ascend never uploads, syncs or publishes them, so add them once on each device you study on.</p>";
    z.appendChild(kmPicker("Choose the PDFs")); z.appendChild(busy); box.appendChild(z);
  } else {
    if (KM.kc && KM.kc.cards.length) box.appendChild(kcBand());
    var g = el("div", "kmshelf"); F.forEach(function (f) { g.appendChild(kmTile(f)); }); box.appendChild(g);
    box.appendChild(kmFinder(F));
  }
  box.appendChild(nfChapters());
  if (F.length) {
    var p = kmDrop(el("div", "panel")); p.innerHTML = '<div class="ph"><h3>The files on this device</h3><span>never uploaded or synced</span></div><p class="pnote">Your other devices need the files too: open this page there and choose the same PDFs. What you have read, your place and your card marks sync by themselves.</p>';
    var l = el("div", "clist"); F.forEach(function (f) { l.appendChild(nfGone("<span>" + esc(f.name) + "<small>" + kmAbout(f) + "</small></span>", plural(f.n, "page"), "Remove " + f.name + " from this device", function () { pdfDb("readwrite", function (s) { return s.delete(f.kind); }, KM_DB).catch(function () {}); delete KM[f.kind]; nfSave(); toast("Removed from this device. Your marks are kept.", ""); })); }); p.appendChild(l);
    p.appendChild(kmPicker("Add or replace a file", "ghost sm")); p.appendChild(busy); box.appendChild(p);
  }
}
/* nothing to show at this address: the page of all files instead */
function kmHome(box) { history.replaceState(null, "", "#/c/s63/book"); curHash = "#/c/s63/book"; drawCourse(box, "s63", "book"); }
function kmAbout(f) { return f.kind === "ad" ? "corrections to an older edition" : f.kind === "kc" && !f.cards.length ? "no cards could be read from it; it still opens" : f.kind === "kc" ? plural(f.cards.length, "card") : esc(kmSay(f)); }
function kmPlace(f) { var x = HUB.s63.book["p:" + f.kind]; return x && x.v >= 1 && x.v <= f.n ? x.v : 0; }
function kmTile(f) {
  var at = kmPlace(f), a = el("a", "kmtile" + (f.kind === "tb" ? " big" : "")); a.href = "#/c/s63/book/" + f.kind;
  a.innerHTML = "<b>" + esc(kmSay(f)) + "</b><span>" + (at > 1 ? "Continue on page " + kmNo(f, at) : plural(f.n, "page")) + '</span><i style="width:' + (100 * at / f.n).toFixed(0) + '%"></i>'; return a;
}
/* a page as the book numbers it */
function kmNo(f, p) { return p > f.off ? String(p - f.off) : ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"][p - 1] || String(p); }
function kmFinder(F) {
  var p = el("div", "panel kmfind"), i = nfInput("search", "", { placeholder: "e.g. notice filing", autocomplete: "off" }), out = el("div", "kmhits"); i.id = "km_q"; out.setAttribute("aria-live", "polite");
  p.innerHTML = '<label class="f" for="km_q">Find it in your files</label>'; p.appendChild(i); p.appendChild(out);
  i.oninput = function () {
    out.innerHTML = ""; var q = i.value.trim(), n = 0; if (q.length < 3) return;
    F.forEach(function (f) { kmFind(f.text, q).slice(0, 5).forEach(function (h) { n++; var a = el("a"); a.href = "#/c/s63/book/" + f.kind + "/" + h.p; a.innerHTML = "<b>" + esc(kmSay(f)) + ", p. " + kmNo(f, h.p) + "</b><span>" + esc(h.bit[0]) + "<mark>" + esc(h.bit[1]) + "</mark>" + esc(h.bit[2]) + "</span>"; out.appendChild(a); }); });
    if (!n) out.innerHTML = '<p class="pnote">Not in your files. Try fewer words.</p>';
  };
  return p;
}
/* the book as a climb: chapters, their parts, and the second reading of 1, 5 and 6 */
function nfChapters() {
  var st = HUB.s63, nx = nfReadNext(st), pace = nfPace(st), wrap = el("div", "kmchs"), tb = KM && KM.tb;
  NF_BOOK.forEach(function (c) {
    var on = c.parts.filter(function (p) { return nfPart(st, c, p[0]); }).length, q = NF_SECTIONS.reduce(function (a, s) { return a + (c.secs.indexOf(s.id) >= 0 ? s.n : 0); }, 0), d = el("details", "kmch" + (on === c.parts.length ? " done" : "")); d.open = !!nx && nx.c === c;
    d.innerHTML = '<summary><span class="kmn">' + c.n + "</span><b>" + esc(c.name) + "<small>" + q + " of 60 questions · p. " + c.from + "–" + (c.ans - 1) + (c.again ? " · read twice" : "") + "</small></b><em>" + on + " of " + c.parts.length + "</em></summary>";
    var l = el("div", "kmparts");
    c.parts.forEach(function (p, i) {
      var r = el("div"), id = "km_" + p[0].replace(".", "_"), has = nfPart(st, c, p[0]);
      r.innerHTML = '<input type="checkbox" id="' + id + '"' + (has ? " checked" : "") + '><label for="' + id + '"><b>' + p[0] + "</b> " + esc(p[2]) + (has ? "" : "<small>" + (nfSeen(st, p[0]) ? "video watched, " : "video " + Math.round(pace.video) + " min, ") + (nfUpTo(st, c, i) >= nfFrom(c, i) ? "read to p. " + nfUpTo(st, c, i) + ", " : "") + "reading about " + Math.round((nfPartEnd(c, i) - nfUpTo(st, c, i)) * pace.page) + " min</small>") + "</label>" + (tb ? '<a href="#/c/s63/book/tb/' + (p[1] + tb.off) + '" aria-label="Open ' + p[0] + ' in the textbook">p. ' + p[1] + "–" + nfPartEnd(c, i) + "</a>" : "<span>p. " + p[1] + "–" + nfPartEnd(c, i) + "</span>");
      r.firstChild.onchange = function () { nfPartSet(c, [p[0]], this.checked); nfSave(); }; l.appendChild(r);
    });
    var z = el("div"); z.innerHTML = "<i></i><span>Answers to the pop quizzes, and the chapter checklist</span>" + (tb ? '<a href="#/c/s63/book/tb/' + (c.ans + tb.off) + '">p. ' + c.ans + "–" + c.to + "</a>" : "<span>p. " + c.ans + "–" + c.to + "</span>"); l.appendChild(z);
    if (c.again) { var a = el("div"), aid = "km_r" + c.n; a.innerHTML = '<input type="checkbox" id="' + aid + '"' + (nfAgain(st, c) ? " checked" : "") + '><label for="' + aid + '"><b>Second reading</b></label><span>after the whole book</span>'; a.firstChild.onchange = function () { kmBook("r:" + c.n, this.checked ? 1 : 0); if (!this.checked && (st.book["ru:" + c.n] || {}).v) kmBook("ru:" + c.n, 0); if (this.checked) gmGain("s63", 20, "Chapter " + c.n + " read again"); nfSave(); }; l.appendChild(a); }
    d.appendChild(l); wrap.appendChild(d);
  });
  return wrap;
}

/* ============================================================ THE READER ============================================================ */
var kmDoc = null, kmAt = null;   /* kmDoc: { kind, at, d: the open PDF }; kmAt: the reader on screen */
function kmOpen(f) { if (kmDoc && kmDoc.kind === f.kind && kmDoc.at === f.at) return kmDoc.p; if (kmDoc) kmDoc.p.then(function (d) { d.destroy(); }, function () {}); kmDoc = { kind: f.kind, at: f.at, p: pdfOpen(f.b) }; return kmDoc.p; }
function drawKmReader(box, f, page) {
  var R = kmAt = { f: f, p: Math.min(f.n, Math.max(1, page || kmPlace(f) || 1)), zoom: 1, run: 0 }, top = el("div", "kmbar"), v = el("div", "kmpage"), under = el("div", "kmunder"), foot = el("div", "kmbar kmfoot");
  history.replaceState(null, "", "#/c/s63/book/" + f.kind); curHash = "#/c/s63/book/" + f.kind;
  top.innerHTML = '<a class="act ghost sm" href="#/c/s63/book">‹ Your files</a><h2>' + esc(kmSay(f)) + "</h2>";
  var sel = null; if (f.kind === "tb") { sel = el("select"); sel.setAttribute("aria-label", "Go to a part"); NF_BOOK.forEach(function (c) { var g = document.createElement("optgroup"); g.label = "Chapter " + c.n + ": " + c.name; c.parts.concat([["Answers", c.ans, "pop quizzes " + c.n]]).forEach(function (p) { var o = el("option", "", esc(p[0] + " " + p[2])); o.value = p[1] + f.off; g.appendChild(o); }); sel.appendChild(g); }); sel.onchange = function () { turn(+sel.value); }; top.appendChild(sel); }
  var z = btn("Larger", "ghost sm", function () { R.zoom = R.zoom === 1 ? 1.5 : R.zoom === 1.5 ? 2.2 : 1; z.textContent = R.zoom === 2.2 ? "Fit" : "Larger"; paintPage(); }); top.appendChild(z);
  var prev = btn("‹ Back", "", function () { turn(R.p - 1); }), next = btn("Next ›", "go", function () { turn(R.p + 1); }), no = nfInput("number", "", { min: 1, max: f.n - f.off }), of = el("span"); no.setAttribute("aria-label", "Page"); no.onchange = function () { if (no.value) turn(Math.round(+no.value) + f.off); };
  var mid = el("div", "kmno"); mid.appendChild(no); mid.appendChild(of); foot.appendChild(prev); foot.appendChild(mid); foot.appendChild(next);
  v.tabIndex = 0; v.setAttribute("role", "group"); v.setAttribute("aria-label", kmSay(f) + ", one page at a time"); box.appendChild(top); box.appendChild(v); box.appendChild(foot); box.appendChild(under);
  function turn(p) { p = Math.min(f.n, Math.max(1, p || 1)); if (p === R.p) { no.value = Math.max(1, p - f.off); return; } clockTouch(); if (f.kind === "tb") spent(R.p - f.off, p > R.p); R.dir = p > R.p ? 1 : -1; R.p = p; nfTime(120); R.t0 = nfClock(); show(); if (top.getBoundingClientRect().top < -40) top.scrollIntoView({ block: "start" }); }
  R.turn = turn; R.el = v; R.t0 = nfClock();
  /* a page left after real reading: its time teaches the plan your pace, and the next session starts after it */
  function spent(no, on) {
    var W = kmWhere(no), s = nfClock() - R.t0, st = HUB.s63, k = "s:" + no; if (!W || s < 45 || nfPart(st, W.c, W.part[0])) return;
    kmBook(k, Math.round(Math.min(1200, s + ((st.book[k] || {}).v || 0))));
    if (on && no === nfUpTo(st, W.c, W.i) + 1 && no < nfPartEnd(W.c, W.i)) kmBook("u:" + W.part[0], no);
  }
  function show() {
    kmBook("p:" + f.kind, R.p); saveSoon(); prev.disabled = R.p === 1; next.disabled = R.p === f.n; no.value = Math.max(1, R.p - f.off); of.textContent = "of " + (f.n - f.off);
    var P = f.kind === "tb" ? kmWhere(R.p - f.off) : null;
    if (sel) { var best = ""; Array.prototype.forEach.call(sel.options, function (o) { if (+o.value <= R.p) best = o.value; }); sel.value = best || sel.options[0].value; }
    under.innerHTML = "";
    if (P) {
      var end = nfPartEnd(P.c, P.i) === R.p - f.off, has = nfPart(HUB.s63, P.c, P.part[0]);
      if (end && !has) under.appendChild(btn("I have read " + P.part[0], "go", function () { nfPartSet(P.c, [P.part[0]], true); saveSoon(); show(); }));
      else under.appendChild(el("p", "pnote", has ? "✓ " + P.part[0] + " is read." : P.part[0] + " ends on page " + nfPartEnd(P.c, P.i) + (nfUpTo(HUB.s63, P.c, P.i) >= nfFrom(P.c, P.i) ? ". You have read up to page " + nfUpTo(HUB.s63, P.c, P.i) : "") + "."));
      if (KM.kc && KM.kc.cards.length && (end || has)) { var k = btn("Key Concepts for chapter " + P.c.n, "ghost", function () { kcStart(P.c.n); }); under.appendChild(k); }
      under.appendChild(btn("Quiz answers, p. " + P.c.ans, "ghost sm", function () { turn(P.c.ans + f.off); }));
    }
    paintPage();
  }
  async function paintPage() {
    var run = ++R.run, d;
    try {
      d = await kmOpen(f); var pg = await d.getPage(R.p), t = f.kind === "fc" ? null : await pg.getTextContent(); if (run !== R.run || !v.isConnected) return;
      /* the margins are cut off, so the words are as large as the screen allows */
      var one = pg.getViewport({ scale: 1 }), small = f.kind === "tb" && v.clientWidth < 560, x0 = 0, x1 = one.width; if (t && t.items.length) { var X = t.items.filter(function (i) { return i.str.trim() && !(small && (i.transform[4] > one.width * 0.8 || i.transform[4] + i.width < one.width * 0.27)); });   /* on a phone the notes in the outer margin go too: they only name the chapter */ if (X.length) { x0 = Math.max(0, Math.min.apply(null, X.map(function (i) { return i.transform[4]; })) - 16); x1 = Math.min(one.width, Math.max.apply(null, X.map(function (i) { return i.transform[4] + i.width; })) + 16); if (x1 - x0 < one.width * (small ? 0.45 : 0.7)) { x0 = 0; x1 = one.width; } } }
      var room = v.clientWidth || 600, wide = Math.min(room, 860) * R.zoom, dpr = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1)), sc = Math.min(2600, wide * dpr) / (x1 - x0), vp = pg.getViewport({ scale: sc, offsetX: -x0 * sc }), cv = el("canvas");
      cv.width = Math.round((x1 - x0) * sc); cv.height = Math.round(vp.height); cv.style.width = wide + "px"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Page " + kmNo(f, R.p)); await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      if (run !== R.run || !v.isConnected) return; if (R.dir) cv.className = R.dir > 0 ? "fwd" : "bwd"; R.dir = 0; v.innerHTML = ""; v.appendChild(cv); v.scrollLeft = 0; v.dataset.page = R.p;
      if (R.p < f.n) d.getPage(R.p + 1).catch(function () {});
    } catch (e) { if (run === R.run && v.isConnected) v.innerHTML = '<p class="pnote">This page could not be shown. Add the file again under Your files.</p>'; }
  }
  /* a swipe turns the page while it fits the screen */
  var tx = null, ty = 0; v.ontouchstart = function (e) { tx = e.touches.length === 1 && R.zoom === 1 ? e.touches[0].clientX : null; ty = e.touches[0].clientY; };
  v.ontouchend = function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && !(window.visualViewport && window.visualViewport.scale > 1.05)) turn(R.p + (dx < 0 ? 1 : -1)); };
  show();
}
/* the part a book page belongs to */
function kmWhere(no) { for (var k = 0; k < NF_BOOK.length; k++) { var c = NF_BOOK[k]; if (no < c.from || no >= c.ans) continue; var i = 0; c.parts.forEach(function (p, j) { if (p[1] <= no) i = j; }); return { c: c, i: i, part: c.parts[i] }; } return null; }

/* ============================================================ THE KEY CONCEPTS CARDS ============================================================ */
var kcRun = null, KC_SIT = 15, KC_NEW = 10;   /* { list, i, n, open, again: [], got: [blank, one, two] } */
var KC_MARKS = [["Blank", "Did not know it"], ["✓", "Somewhat sure"], ["✓✓", "Could apply it"]];
function kcNow() { return KM && KM.kc ? nfCards(KM.kc.cards, HUB.s63, todayKey()) : null; }
function kcBand() {
  var C = kcNow(), N = KM.kc.cards.length, seen = C.marks[0] + C.marks[1] + C.marks[2], n = Math.min(KC_SIT, C.due.length + Math.min(KC_NEW, C.fresh.length)), d = el("div", "kcband flood"); function W(k) { return k ? "flex:" + k : "display:none"; }
  d.innerHTML = "<div><h2>Key Concepts</h2><p>" + (C.due.length ? plural(C.due.length, "card") + " due" : seen ? "Nothing due" : N + " cards, straight from your file") + (C.fresh.length ? ", " + C.fresh.length + " new from the chapters you have started" : "") + '.</p></div><div class="kcbar" role="img" aria-label="' + C.marks[2] + " with two checks, " + C.marks[1] + " with one, " + C.marks[0] + ' blank"><i class="m2" style="' + W(C.marks[2]) + '"></i><i class="m1" style="' + W(C.marks[1]) + '"></i><i class="m0" style="' + W(C.marks[0]) + '"></i><i style="' + W(N - seen) + '"></i></div><div class="kckey"><span>✓✓ ' + C.marks[2] + "</span><span>✓ " + C.marks[1] + "</span><span>blank " + C.marks[0] + "</span><span>not seen " + (N - seen) + "</span></div>";
  var r = el("div", "row"); if (n) r.appendChild(btn("Go through " + plural(n, "card"), "go", function () { kcStart(0); }));
  NF_BOOK.forEach(function (c) { if (KM.kc.cards.some(function (x) { return x.ch === c.n; })) { var b = btn("Ch. " + c.n, "ghost sm", function () { kcStart(c.n); }); b.setAttribute("aria-label", "All cards of chapter " + c.n); r.appendChild(b); } });
  d.appendChild(r); return d;
}
/* ch: every card of that chapter; 0: what is due, then a few new ones */
function kcStart(ch) {
  var C = kcNow(); if (!C) return; var L = ch ? KM.kc.cards.filter(function (x) { return x.ch === ch; }) : C.due.slice(0, KC_SIT); if (!ch) L = L.concat(C.fresh.slice(0, Math.min(KC_NEW, KC_SIT - L.length)));
  if (!L.length) return; kcRun = { list: L.slice(), i: 0, n: L.length, open: false, got: [0, 0, 0], done: 0 };
  if (curHash !== "#/c/s63/book/cards") go("#/c/s63/book/cards"); else if ($("kchost")) kcPaint(); else route();
}
function drawKc(box) {
  if (!KM.kc || !KM.kc.cards.length) { kmHome(box); return; }
  if (!kcRun) { kcStart(0); if (!kcRun) kmHome(box); return; }
  var host = el("div", "kc"); host.id = "kchost"; box.appendChild(host); kcPaint();
}
function kcPaint() {
  var h = $("kchost"), R = kcRun; if (!h || !R) return; h.innerHTML = "";
  if (R.i >= R.list.length) {
    nfTime(20); var C = kcNow(), d = el("div", "cpdone"); d.innerHTML = "<h3>" + plural(R.n, "card") + "</h3><p>" + R.got[2] + " could be applied, " + R.got[1] + " somewhat sure, " + R.got[0] + " blank at first. Each comes back when it is due, and all of them before the exam.</p>";
    var r = el("div", "row"), more = C.due.length + C.fresh.length; if (more) r.appendChild(btn("More cards", "go", function () { kcStart(0); })); r.appendChild(btn("Your files", "ghost", function () { kcRun = null; go("#/c/s63/book"); })); d.appendChild(r); h.appendChild(d); R.over = true; r.firstChild.focus({ preventScroll: true }); return;
  }
  var x = R.list[R.i], top = el("div", "kctop"); top.innerHTML = '<a class="act ghost sm" href="#/c/s63/book">‹ Your files</a><div class="pbar"><span style="width:' + (100 * R.i / R.list.length).toFixed(0) + '%"></span></div><span>' + (R.i + 1) + " of " + R.list.length + " · chapter " + x.ch + "</span>"; h.appendChild(top);
  var c = el("div", "kccard" + (R.open ? " open" : "")); c.appendChild(el("h2", "", esc(x.t)));
  if (R.open) { c.appendChild(el("div", "kcans", x.c.split("\n").map(function (l) { var b = /^([•◦▪●o]|\d{1,2}\.)\s*/.exec(l); return b ? '<p class="li' + (/^[o◦]/.test(l) ? " sub" : "") + '"><i>' + (/\d/.test(b[1]) ? b[1] : "•") + "</i>" + esc(l.slice(b[0].length)) + "</p>" : "<p>" + esc(l) + "</p>"; }).join(""))); }
  else c.appendChild(el("p", "kcask", "Say what you know about it, out loud. Then look."));
  h.appendChild(c); var r2 = el("div", R.open ? "kcm" : "row");
  if (!R.open) { var s = btn("Show it", "go", kcShow); r2.appendChild(s); }
  else KC_MARKS.forEach(function (m, k) { var b = el("button", "m" + k, "<b>" + m[0] + "</b><span>" + m[1] + "</span>"); b.type = "button"; b.onclick = function () { kcMark(k); }; r2.appendChild(b); });
  h.appendChild(r2);
  if (R.open) { var a = el("p", "pnote", '<a href="#/c/s63/book/kc/' + x.p + '">See it on its page</a>, with any table. Keys: 1, 2, 3.'); h.appendChild(a); c.tabIndex = -1; c.focus({ preventScroll: true }); } else r2.firstChild.focus({ preventScroll: true });
}
function kcShow() { kcRun.open = true; kcPaint(); }
function kcMark(m) {
  var R = kcRun, x = R.list[R.i], K = HUB.s63.kc; clockTouch(); nfTime(120);
  if (!x.again) { K[x.id] = nfMark(K[x.id], m, todayKey(), HUB.s63.set.date, Date.now()); R.got[m]++; gmGain("s63", 1, null); }
  if (m === 0) R.list.push(Object.assign({}, x, { again: true }));   /* a blank one comes round once more at the end, until it is known */
  R.i++; R.open = false; saveSoon(); kcPaint();
}
document.addEventListener("keydown", function (e) {
  if (view !== "c" || e.metaKey || e.ctrlKey || e.altKey || e.target.matches && e.target.matches("input, textarea, select")) return;
  if (curHash === "#/c/s63/book/cards" && kcRun && !kcRun.over && $("kchost")) { if (kcRun.open && "123".indexOf(e.key) >= 0 && e.key.length === 1) { e.preventDefault(); if (!e.repeat) kcMark(+e.key - 1); } return; }
  if (kmAt && kmAt.el.isConnected && kmAt.zoom === 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); kmAt.turn(kmAt.p + (e.key === "ArrowRight" ? 1 : -1)); }
});

/* ---- time in the reader and the cards counts as Knopman hours, once it is worth saying ---- */
var nfFlushed = 0;
function nfClock() { return nfFlushed + (CLOCK.s.nfbook || 0); }   /* seconds in the reader and the cards since the app was opened */
function nfTime(least) {
  var s = CLOCK.s.nfbook || 0; if (s < least) return; CLOCK.s.nfbook = 0; nfFlushed += s; logDay("s63", s, 0, 0);
  var id = "r" + todayKey() + "." + ((sync.device || {}).id || "0"), x = HUB.s63.hours[id]; HUB.s63.hours[id] = { d: todayKey(), min: Math.round(10 * ((x && !x.del ? +x.min : 0) + s / 60)) / 10, src: "read", at: Date.now() }; projectWorked(); saveSoon();
}
window.addEventListener("pagehide", function () { clockTouch(); nfTime(10); saveNow(); });
