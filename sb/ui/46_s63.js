/* ============================================================
   UI 9: Series 63. The exam plan (the date, the bought course's
   hours, scores, sections) and the exam-shaped practice sets.
   The model is sb/s63.js; the hours reach the calendar as a
   project (plExtra in sb/planner.js).
   ============================================================ */
function nfWorked() { return plWorked.s63 || {}; }
function nfOwn() {
  var o = {}; NF_SECTIONS.forEach(function (s) { s.drills.forEach(function (d) { var k = skills["s63:" + d]; if (!k) return; var r = srsRecent(k, 10); if (r.n) o[d] = { ok: Math.round(r.acc * r.n), n: r.n }; }); });
  return o;
}
function nfRows() { return nfSections(HUB.s63, nfOwn()); }
function nfNow() { return nfPlan(HUB.s63, nfWorked(), todayKey()); }
/* drawn again where the reader was, on the same control */
function nfSave() {
  var y = window.scrollY, id = (document.activeElement || {}).id;
  projectWorked(); saveSoon(); route(); window.scrollTo(0, y);
  if (id && $(id)) $(id).focus({ preventScroll: true });
}
function nfSet(k, v) { HUB.s63.set[k] = v; HUB.s63.set.at = Date.now(); nfSave(); }
function nfId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function nfDay(k, long) { return plKeyDate(k).toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }); }
function nfPc(x) { return x == null ? "–" : Math.round(100 * x) + "%"; }

/* a labelled field */
function nfField(id, label, node, css) { var w = el("div", "field"); w.style.cssText = "margin:0;" + (css || ""); w.innerHTML = '<label class="f" for="' + id + '">' + label + "</label>"; node.id = id; w.appendChild(node); return w; }
function nfInput(type, v, o) { var i = el("input"); i.type = type; if (v != null) i.value = v; Object.keys(o || {}).forEach(function (k) { i[k] = o[k]; }); return i; }

function drawExamPlan(box) {
  projectWorked(); var st = HUB.s63, S = st.set, today = todayKey(), P = nfNow(), rows = nfRows(), tb = nfTodayBlock(today), nx = nfNext(st, rows, today, null, tb && tb.min), R = nfReady(st);
  drawExamHead(box, st, P, nx, R, today);
  var g = el("div", "grid2 nfgrid"); g.appendChild(nfHoursPanel(P, today)); g.appendChild(nfScorePanel(st, R, today)); box.appendChild(g);
  box.appendChild(nfSectionPanel(st, rows));
  var g2 = el("div", "grid2 nfgrid"); g2.appendChild(nfDatePanel(st, today)); g2.appendChild(nfItemsPanel(S)); box.appendChild(g2);
}
function drawExamHead(box, st, P, nx, R, today) {
  var S = st.set, h = el("div", "nfhead flood"), total = Math.max(1, nfDays(S.start, S.date)), at = Math.max(0, Math.min(100, 100 * nfDays(S.start, today) / total)), rev = Math.max(0, 100 * (total - NF_REVIEW_DAYS) / total);
  if (S.passed) { h.innerHTML = '<div class="nfbig"><b>✓</b><span>passed ' + esc(nfDay(S.passed)) + '</span></div><div class="nfwhat"><h2>You passed the Series 63</h2><p>Its sessions are out of your plan. The lessons stay here for review.</p></div>'; box.appendChild(h); return; }
  var gone = P.days < 0;
  if (!KM) kmLoad();
  h.innerHTML = '<div class="nfbig"><b>' + (gone ? "?" : P.days) + "</b><span>" + (gone ? "the date has passed" : (P.days === 1 ? "day" : "days") + " to " + esc(nfDay(S.date))) + (S.booked ? ", booked" : ", not booked yet") + '</span></div><div class="nfwhat"><h2>' + (gone ? "How did it go?" : P.days === 0 ? "Exam day" : "Next: " + esc(nx.label)) + "</h2><p>" + (gone ? "Mark it passed below, or set the date of the next try. A retake takes 30 days." : P.days === 0 ? "65 questions in 75 minutes. Answer every one: a guess costs nothing." : (nx.est ? "<b>About " + nx.est + " min.</b> " : "") + esc(nx.why)) + "</p></div>" +
    (gone ? "" : '<div class="nftrack" role="img" aria-label="Reading until two weeks before the exam, then practice exams"><i class="nfdone" style="width:' + at.toFixed(1) + '%"></i><i class="nfturn" style="left:' + rev.toFixed(1) + '%"></i><i class="nfme" style="left:' + at.toFixed(1) + '%"></i></div><div class="nfends"><span>Watch, read and quiz each section</span><span>Practice exams</span></div>');
  if (!gone && P.days > 0) { var r = nfActs(st, nx, today); if (r.childNodes.length) h.querySelector(".nfwhat").appendChild(r); h.querySelector(".nfwhat").appendChild(nfDoneForm(nx)); }
  box.appendChild(h);
}
/* today's next Series 63 session in the plan, or nothing */
function nfTodayBlock(today) { return planToday(Date.now()).blocks.filter(function (b) { return b.skill === "project:s63" && !b.done && !b.marked && !b.deferred && b.min >= 10; })[0]; }
/* the minutes the days before the exam could give it at most, everything else in the plan included. Kept until the day, the plan or the work changes */
var nfFitMemo = { id: "", min: 0 };
function nfFits() {
  var today = todayKey(), S = HUB.s63.set, P = nfNow(), days = Math.min(63, nfDays(today, S.date)), id = [today, S.date, S.start, HUB.plan.at, JSON.stringify(HUB.plan.priority), Math.round(P.left / 30)].join("|"), room = nfRoom;
  if (days < 1 || !plExtra.length) return null;
  if (nfFitMemo.id !== id) {
    var m = 0; nfMost = NF_WEEK_MAX;
    try { projectWorked(); weekPlan(Date.now(), days, true).rows.forEach(function (r) { r.plan.blocks.forEach(function (b) { if (b.skill === "project:s63" && !b.done && !b.deferred) m += b.min; }); }); } finally { nfMost = 0; projectWorked(); nfRoom = room; }
    nfFitMemo = { id: id, min: m };
  }
  return nfFitMemo.min;
}
function nfFitLine(node) {
  var m = nfFits(), left = nfNow().left; if (m == null || left < 60) return;
  var short = m < left * 0.95, h = function (x) { return plHours(Math.round(x / 30) * 30); };
  node.hidden = false; node.className = "nffit" + (short ? " short" : "");
  node.innerHTML = short ? "<b>Not all of it fits yet.</b> Beside everything else in your plan, about " + h(m) + " of the " + h(left) + " left fit before " + esc(nfDay(HUB.s63.set.date)) + ". A higher daily limit, a lower priority for another skill, or a later exam date makes room. <a href=\"#/calendar/settings\">Change the plan ›</a>"
    : "<b>It fits.</b> Beside everything else in your plan there is room for all " + h(left) + " before " + esc(nfDay(HUB.s63.set.date)) + ".";
}
/* a session finished, with the minutes it really took. It ticks today's session in the plan, or goes on the hours when there is none, and the time teaches the plan your pace.
   Time the reader and the cards logged today is part of those minutes, so it is not counted twice */
function nfFinish(nx, steps, took) {
  clockTouch(); nfTime(1); var today = todayKey(), b = nfTodayBlock(today), t = ((HUB.gstate.planLog || {})[today] || {}).t || {}, claimed = 0, own = 0, was = nfPace(HUB.s63), tid = "t:" + nfId();
  Object.keys(t).forEach(function (f) { if (t[f] && t[f].s === "project:s63") claimed += +t[f].c || 0; }); nfLive(HUB.s63.hours).forEach(function (h) { if (h.d === today) { claimed += +h.c || 0; if (h.src !== "read") own += +h.min; } });
  var app = Math.max(0, planLogged(today, { skill: "project:s63" }) - own - claimed), c = Math.min(app, took), net = Math.round(took - c), pg = 0, n = 0;
  steps.forEach(function (x) { if (x.k === "p") pg += x.to - x.from + 1; if (x.k === "v") n++; });
  if ((pg || n) && !steps.some(function (x) { return x.k === "q"; })) HUB.s63.book[tid] = { v: took, n: n, pg: pg, at: Date.now() };
  if (b && (HUB.gstate.planLog || {})[today]) planMark(Object.assign({}, b, { min: net, app: c, steps: steps, label: "Series 63: " + (steps.length ? nfSay(steps) : nx.label), took: tid }));
  else { nfDo(steps); if (net > 0) HUB.s63.hours[nfId()] = { d: today, min: net, c: c, at: Date.now() }; }
  var p = nfPace(HUB.s63), v = function (x) { return (Math.round(x * 10) / 10) + " min"; };
  toast("<b>" + took + " min.</b> " + (pg && Math.abs(p.page - was.page) >= 0.05 ? "Your pace is now " + v(p.page) + " a page, and the plan is timed by it." : n && !pg && Math.abs(p.video - was.video) >= 0.05 ? "Videos now count as " + v(p.video) + " each." : "It is on your hours."), "goal");
  projectWorked(); nfSave();
}
/* the two things to say when a session is over: how far, and how long */
function nfDoneForm(nx) {
  var f = el("form", "row nfform nfdid"), S = nx.steps || [], pages = S.filter(function (x) { return x.k === "p"; }), c = NF_BOOK[(nx.ch || 1) - 1], to = null, m = nfInput("number", "", { min: 1, max: 600, placeholder: "min", required: true, inputMode: "numeric" });
  if (pages.length) { to = nfInput("number", nx.to, { min: nx.page, max: c.ans - 1, inputMode: "numeric", required: true }); f.appendChild(nfField("nf_to", "I got to page", to, "width:120px")); }
  f.appendChild(nfField("nf_took", "It took me (min)", m, "width:140px"));
  var b = btn("Done", "go"); b.type = "submit"; f.appendChild(b);
  f.onsubmit = function (e) { e.preventDefault(); var v = Math.round(+m.value), p = to ? Math.round(+to.value) : 0; if (!(v > 0 && v <= 600)) { m.focus(); return; } if (to && p !== nx.to) S = nfReadNext(HUB.s63, NF_SIT, Math.max(nx.page, Math.min(c.ans - 1, p))).steps; nfFinish(nx, S, v); };
  return f;
}
/* what can be done about the next session, from here */
function nfActs(st, nx, today) {
  var r = el("div", "row"), tb = KM && KM.tb, C = kcNow(), notes = nfNotes(st, today);
  if (nx.page && tb) r.appendChild(btn("Open page " + nx.page, "go", function () { go("#/c/s63/book/tb/" + (nx.page + tb.off)); }));
  if (KM && !Object.keys(KM).length) r.appendChild(btn("Add your Knopman files", "go", function () { go("#/c/s63/book"); }));
  if (nx.kind === "light" && KM && KM.fc) r.appendChild(btn("Flowcharts", "", function () { go("#/c/s63/book/fc/1"); }));
  if (notes.length) r.appendChild(btn("Notes from " + nfIds(notes) + " gone over", "", function () { notes.forEach(function (id) { kmBook("n:" + id, 1); }); gmGain("s63", 5, "Notes gone over"); nfSave(); }));
  if (C && C.due.length + C.fresh.length) r.appendChild(btn("Key Concepts" + (C.due.length ? ": " + C.due.length + " due" : ""), "", function () { kcStart(0); }));
  return r;
}
function nfHoursPanel(P, today) {
  var p = el("div", "panel"), S = HUB.s63.set, W = plProjectWeek(HUB.plan, P.project && P.project.from > today ? P.project.from : today, today).filter(function (x) { return x.id === "s63"; })[0], pctDone = Math.min(100, 100 * P.done / Math.max(1, P.total)), T = nfWork(HUB.s63), pc = nfPace(HUB.s63);
  var days = W ? Object.keys(W.days).sort().filter(function (k) { return !(k === today && nfWorked()[k] > 0); }) : [];
  p.innerHTML = '<div class="ph"><h3>Knopman hours</h3><span>' + plHours(Math.round(P.done)) + " of " + (S.need ? "" : "about ") + plHours(Math.round(P.total / 30) * 30) + '</span></div><div class="pbar"><span style="width:' + pctDone.toFixed(0) + '%"></span></div>' +
    (P.over ? "" : '<p class="pnote">' + (P.week ? "<b>" + P.week + " hours a week</b> is the pace that gets it all done. The sessions are in your calendar, after schoolwork and never on a game or travel day." : "The hours are done. What is left is practice exams and rest.") + (P.tight ? " That is the most it will plan: at this pace the hours will not all fit, so move the date or lower the hours." : "") + "</p>") +
    (days.length ? '<div class="clist">' + days.map(function (k) { return "<div><span>" + (k === today ? "Today" : esc(nfDay(k, true))) + "</span><b>" + fmtMin(W.days[k]) + (nfSplit(W.days[k]).length > 1 ? "<small> in " + nfSplit(W.days[k]).length + " sessions</small>" : "") + "</b></div>"; }).join("") + "</div>" : "") + (W && W.short >= 15 ? '<p class="pnote">' + plHours(Math.round(W.short)) + " of this week's hours have no free time.</p>" : "");
  if (P.project) { var fit = el("p", "nffit"); fit.hidden = true; p.appendChild(fit); setTimeout(function () { if (fit.isConnected) nfFitLine(fit); }, 60); }
  if (!P.over) { var bits = [["Videos", T.video, "about " + Math.round(pc.video) + " min each"], ["Reading", T.read, "about " + (Math.round(pc.page * 10) / 10) + " min a page"], ["Chapters 1, 5 and 6 again", T.again, "half that a page"], ["Practice questions", T.ask, "2 min each with the misses, a guess"], ["Notes and Key Concepts", T.recall, "a guess"]].filter(function (x) { return x[1] >= 1; }), dt = el("details", "nfwork");
    dt.innerHTML = "<summary>What is left: about " + plHours(Math.round(T.total / 30) * 30) + '</summary><div class="clist">' + bits.map(function (x) { return "<div><span>" + x[0] + "<small>" + x[2] + "</small></span><b>" + plHours(Math.round(x[1] / 5) * 5) + "</b></div>"; }).join("") + '</div><p class="pnote">' + (S.need ? "Your plan uses the " + S.need + " hours you set below. Clear that box to use this total." : pc.own ? "Timed at your own pace, from the sessions you have finished." : "It starts from the time 1.1 and 1.2 took you, and moves with every session you finish.") + "</p>"; p.appendChild(dt); }
  var f = el("div", "row nfform"), m = nfInput("number", "", { min: 5, max: 600, step: 5, placeholder: "min" }), d = nfInput("date", today, { max: today });
  f.appendChild(nfField("nf_min", "Minutes", m, "width:92px")); f.appendChild(nfField("nf_day", "Day", d, "width:150px"));
  f.appendChild(btn("Log time", "go sm", function () { var v = Math.round(+m.value); if (!(v > 0) || !d.value) { m.focus(); return; } HUB.s63.hours[nfId()] = { d: d.value, min: Math.min(600, v), at: Date.now() }; nfSave(); }));
  p.appendChild(el("p", "pnote", "A session ticked off in today's plan counts by itself, and so does time in the reader and the cards. Log only what you did on top of that.")); p.appendChild(f);
  var L = nfLive(HUB.s63.hours).slice(-4).reverse();
  if (L.length) { var l = el("div", "clist"); L.forEach(function (x) { l.appendChild(nfGone("<span>" + esc(nfDay(x.d)) + (x.src === "read" ? "<small>read in Ascend</small>" : "") + "</span>", Math.round(x.min) + " min", "Remove " + Math.round(x.min) + " minutes on " + nfDay(x.d), function () { HUB.s63.hours[x.id] = { del: 1, at: Date.now() }; nfSave(); })); }); p.appendChild(l); }
  return p;
}
/* a row with something to take away again */
function nfGone(left, right, label, fn) { var r = el("div"); r.innerHTML = left; var b = el("b", "", right + " "), x = btn("×", "ghost sm", fn); x.setAttribute("aria-label", label); b.appendChild(x); r.appendChild(b); return r; }
function nfScorePanel(st, R, today) {
  var p = el("div", "panel"), E = nfExams(st);
  p.innerHTML = '<div class="ph"><h3>Scores</h3><span>pass at 72%, aim for 80%</span></div>' + (E.length ? '<div class="nfbars" role="img" aria-label="Practice exams: ' + E.slice(-10).map(function (x) { return nfPc(x.ok / x.n); }).join(", ") + '">' + E.slice(-10).map(function (x) { var v = x.ok / x.n; return '<div title="' + esc(nfDay(x.d)) + ", " + (x.src === "own" ? "Ascend" : "Knopman") + '"><b>' + nfPc(v) + '</b><i class="' + (v >= NF_AIM ? "hi" : v >= NF_PASS ? "mid" : "lo") + '" style="height:' + Math.max(4, 100 * v).toFixed(0) + '%"></i></div>'; }).join("") + "</div>" : "") +
    '<p class="pnote">' + (R.ok ? "<b>Two exams in a row at 80% or better.</b> You are ready." : E.length ? "Two whole exams in a row at 80% or better means you are ready." : "Add each Knopman quiz and practice exam here. They decide which section your next session is for.") + "</p>";
  var asked = nfAsked(st); p.innerHTML += '<div class="nfasked"><span>Knopman questions</span><b>' + asked + " of " + NF_QUESTIONS + '</b></div><div class="pbar"><span style="width:' + Math.min(100, 100 * asked / NF_QUESTIONS).toFixed(0) + '%"></span></div><p class="pnote">Your coach asks for at least ' + NF_QUESTIONS + " at 75 to 80%, with extra on chapters 1, 5 and 6. Quizzes you add below are counted.</p>";
  var f = el("div", "row nfform"), s = el("select"), ok = nfInput("number", "", { min: 0, max: 200, placeholder: "e.g. 47" }), n = nfInput("number", "", { min: 1, max: 200, placeholder: "60" }), d = nfInput("date", today, { max: today });
  [["all", "Whole practice exam"]].concat(NF_SECTIONS.map(function (x) { return [x.id, x.name]; })).forEach(function (x) { var o = el("option", "", esc(x[1])); o.value = x[0]; s.appendChild(o); });
  f.appendChild(nfField("nf_what", "What", s, "flex:1 1 210px")); f.appendChild(nfField("nf_ok", "Right", ok, "width:88px")); f.appendChild(nfField("nf_n", "Questions", n, "width:92px")); f.appendChild(nfField("nf_d", "Day", d, "width:150px"));
  f.appendChild(btn("Add score", "go sm", function () {
    var a = Math.round(+ok.value), b = Math.round(+n.value || 60);
    if (ok.value === "" || !(a >= 0) || !(b > 0) || a > b || !d.value) { toast("Right answers cannot be more than the questions.", ""); ok.focus(); return; }
    st.scores[nfId()] = { d: d.value, s: s.value, ok: a, n: b, src: "km", at: Date.now() }; gmGain("s63", 5, "Score added"); nfSave();
  }));
  p.appendChild(f);
  var L = nfLive(st.scores).slice(-5).reverse();
  if (L.length) { var l = el("div", "clist"); L.forEach(function (x) { var nm = x.s === "all" ? "Whole exam" : (NF_SECTIONS.filter(function (y) { return y.id === x.s; })[0] || { name: "Quiz" }).name; l.appendChild(nfGone("<span>" + esc(nm) + "<small>" + esc(nfDay(x.d)) + (x.src === "own" ? ", in Ascend" : ", Knopman") + "</small></span>", x.ok + " of " + x.n, "Remove the score of " + nfDay(x.d), function () { st.scores[x.id] = { del: 1, at: Date.now() }; nfSave(); })); }); p.appendChild(l); }
  return p;
}
function nfSectionPanel(st, rows) {
  var p = el("div", "panel nfsecs"), weak = nfWeak(rows).map(function (r) { return r.id; });
  p.innerHTML = '<div class="ph"><h3>The eight sections</h3><span>largest first, with its questions out of 60</span></div><p class="pnote">Tick a section once you have watched and read it, or tick its parts under <a href="#/c/s63/book">Your book</a>. A section is judged after ten answers.</p>';
  rows.forEach(function (r) {
    var d = el("div", "nfsec" + (r.read ? " on" : "")), id = "nf_r_" + r.id;
    d.innerHTML = '<input type="checkbox" id="' + id + '"' + (r.read ? " checked" : "") + '><label for="' + id + '"><b>' + esc(r.name) + "</b><small>" + "chapter " + NF_BOOK.filter(function (c) { return c.secs.indexOf(r.id) >= 0; })[0].n + " · " + r.n + " questions · Knopman " + nfPc(r.km) + " · Ascend " + nfPc(r.own) + (weak.indexOf(r.id) >= 0 ? ' · <em>weak</em>' : "") + '</small><span class="nfbar"><i class="' + (r.score == null ? "" : r.score >= NF_AIM ? "hi" : r.score >= NF_PASS ? "mid" : "lo") + '" style="width:' + (r.score == null ? 0 : 100 * r.score).toFixed(0) + '%"></i></span></label>';
    d.querySelector("input").onchange = function () { var on = this.checked, c = NF_BOOK.filter(function (x) { return x.secs.indexOf(r.id) >= 0; })[0]; st.read[r.id] = { v: on ? 1 : 0, at: Date.now() }; if (c.secs.every(function (s) { return nfRead(st, s) === on; })) c.parts.forEach(function (p) { if (st.book[p[0]] && !!st.book[p[0]].v !== on) kmBook(p[0], on ? 1 : 0); }); nfSave(); };
    var b = btn("Practise", "ghost sm", function () { startNf("sec", 10, r.id); }); b.setAttribute("aria-label", "Practise " + r.name); d.appendChild(b);
    p.appendChild(d);
  });
  return p;
}
function nfDatePanel(st, today) {
  var p = el("div", "panel"), S = st.set, safe = nfRetakeBy(st), late = S.date > safe, f = el("div", "row nfform");
  p.innerHTML = '<div class="ph"><h3>The exam</h3><span>change anything here</span></div>';
  function put(id, label, type, key, css, o) { var i = nfInput(type, S[key], o); i.onchange = function () { var v = type === "number" ? +i.value : i.value; if (!v) { i.value = S[key]; return; } nfSet(key, type === "number" ? Math.max(1, Math.min(200, v)) : v); }; f.appendChild(nfField(id, label, i, css)); }
  put("nf_date", "Exam date", "date", "date", "width:160px"); put("nf_by", "Must be passed before", "date", "by", "width:160px"); put("nf_start", "Start studying", "date", "start", "width:160px"); var hi = nfInput("number", S.need || "", { min: 1, max: 200, placeholder: "about " + Math.round(nfNow().total / 60) }); hi.onchange = function () { nfSet("need", hi.value ? Math.max(1, Math.min(200, +hi.value)) : 0); }; f.appendChild(nfField("nf_hours", "Hours, if you want to set them", hi, "width:220px"));
  p.appendChild(f);
  var c = el("label", "nfcheck"), k = nfInput("checkbox"); k.id = "nf_booked"; k.checked = S.booked; k.onchange = function () { nfSet("booked", k.checked); }; c.appendChild(k); c.appendChild(document.createTextNode(" It is booked")); p.appendChild(c);
  p.appendChild(el("p", "pnote", (S.date >= S.by ? "<b>This date is not before " + esc(nfDay(S.by)) + ".</b> " : "") + (late ? "If you fail, the next try has to wait 30 days. To leave room for one before " + esc(nfDay(S.by)) + ", sit by <b>" + esc(nfDay(safe)) + "</b>." : "A first try on this date leaves room for one retake before " + esc(nfDay(S.by)) + ".") + ' Knopman recommends 30 to 40 hours in all; the plan adds up your own. If a firm has not enrolled you, you enroll with <a href="https://www.finra.org/registration-exams-ce/qualification-exams/series63" target="_blank" rel="noopener">FINRA</a>: $147, and then 120 days to sit it.'));
  p.appendChild(btn(S.passed ? "Not passed after all" : "I passed", S.passed ? "ghost sm" : "sm", function () { if (!S.passed) { gmGain("s63", 100, "Series 63 passed"); nfSet("passed", today); } else nfSet("passed", ""); }));
  return p;
}
function nfItemsPanel(S) {
  var p = el("div", "panel"), l = el("div", "clist"), f = el("div", "row nfform"), i = nfInput("text", "", { placeholder: "e.g. Class recording", maxLength: 80 });
  p.innerHTML = '<div class="ph"><h3>Your Knopman package</h3><a href="https://knopman.com/series-63" target="_blank" rel="noopener">Open Knopman ›</a></div><p class="pnote">What the $200 package lists on their site. Correct it if yours is different. Where Ascend and Knopman differ on a rule, go with Knopman.</p>';
  S.items.forEach(function (x, k) { l.appendChild(nfGone("<span>" + esc(x) + "</span>", "", "Remove " + x, function () { nfSet("items", S.items.filter(function (_, j) { return j !== k; })); })); });
  p.appendChild(l);
  var add = function () { if (!i.value.trim()) { i.focus(); return; } nfSet("items", S.items.concat([i.value.trim()])); };
  i.onkeydown = function (e) { if (e.key === "Enter") add(); };
  f.appendChild(nfField("nf_item", "Something else it includes", i, "flex:1 1 180px")); f.appendChild(btn("Add", "ghost sm", add)); p.appendChild(f);
  return p;
}

/* ---- the sets: a whole exam, fifteen mixed, or one section ---- */
/* a mixed set gives a third of its questions to the weakest sections, once there is something to go by; a practice exam keeps the exam's proportions */
function nfMix(n) {
  var set = nfDraw(n, Math.random), weak = nfWeak(nfRows()).slice(0, 2); if (!weak.length) return set;
  for (var i = 0; i < n; i += 3) { var S = NF_SECTIONS.filter(function (s) { return s.id === weak[(i / 3) % weak.length].id; })[0]; set[i] = { s: S.id, d: S.drills[(Math.random() * S.drills.length) | 0] }; }
  return set;
}
function startNf(kind, n, sec) {
  var set = sec ? NF_SECTIONS.filter(function (s) { return s.id === sec; }).map(function (s) { return Array.apply(null, Array(n)).map(function (_, i) { return { s: sec, d: s.drills[i % s.drills.length] }; }); })[0] : kind === "mix" ? nfMix(n) : nfDraw(n, Math.random), seq = set.map(function (x) { return "s63:" + x.d; });
  clockTouch(); CLOCK.s.sess = 0;
  sess = { kind: "apply", applyKind: kind, course: "s63", pool: seq, seq: seq, secOf: set.map(function (x) { return x.s; }), by: {}, ctx: { last: null, retry: [], idle: 1 }, n: 0, ok: 0, secs: 0, cap: n, limit: kind === "mock" ? 75 : 0, from: {} };
  cp = null; goDrill();
}
/* each answer of a set, by section; a whole exam finished is a score like Knopman's */
function nfAnswered(ok) { if (!sess || !sess.secOf) return; var s = sess.secOf[sess.n - 1], b = sess.by[s] || (sess.by[s] = [0, 0]); b[1]++; if (ok) b[0]++; }
function nfSetEnd(S) { if (S.applyKind === "mock" && S.n >= S.cap) HUB.s63.scores[nfId()] = { d: todayKey(), s: "all", ok: S.ok, n: S.n, src: "own", by: S.by, at: Date.now() }; }
function drawNfApply(box) {
  var A = HUB.apply || {}, g = el("div", "scen");
  [["mix", 15, "15 mixed questions", "In the exam's proportions, with a third from your weakest sections. Each is explained as you answer. About 15 minutes."], ["mock", 60, "Practice exam", "60 questions in the exam's proportions, 75 minutes, 43 to pass. The score goes on your exam plan when you finish it."]].forEach(function (x) {
    var a = el("a"), r = A["s63:" + x[0]]; a.href = "#/c/s63/apply"; a.innerHTML = "<b>" + x[2] + "</b><span>" + x[3] + '</span><div class="sc">' + (r && r.n ? plural(r.n, "time") + ", average " + pct(r.sum / r.n) + ", best " + pct(r.best) : "not yet tried") + "</div>"; a.onclick = function (e) { e.preventDefault(); startNf(x[0], x[1]); }; g.appendChild(a);
  });
  box.appendChild(g);
  box.appendChild(el("p", "pnote", "These questions are Ascend's own, written from the public rules, so they are extra practice. Knopman's practice and benchmark exams are the better guide to your real score. One section at a time: use Practise on the <a href=\"#/c/s63/exam\">exam plan</a>."));
}
