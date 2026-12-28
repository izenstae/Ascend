/* ============================================================
   UI 6: today's Quant block, at #/quant/today
   One short block: what is due, then untimed questions mostly of
   the kinds that are slow or missed, then one timed game once the
   answers are sure, or once a week a few realistic estimates. The
   rules are qtBlock in sb/quant.js; this is the screen for them.
   ============================================================ */
var qset = null;      /* the untimed set on screen: { g, of, n, marks, by, q, at, done } */

function qtUntimed() { return tiredOn(todayKey()); }
function qtTodayBlock() {
  var B = qtBlock(HUB.quant, { due: dueIds("quant").length, untimed: qtUntimed(), key: todayKey(), keyFn: dayKey, now: Date.now() });
  /* on a day the plan gives to a lesson, the block is that lesson, after what is due */
  var L = planToday().blocks.filter(function (b) { return b.skill === "quant" && b.kind === "lesson" && !b.done && !b.late; })[0], nx = L && nextLesson(COURSES.quant);
  if (nx) B.steps = B.steps.filter(function (x) { return x.id === "due"; }).concat([{ id: "lesson", title: nx.title, min: L.min - (L.rev || 0), href: "#/c/quant/learn/" + nx.id, done: false }]);
  return B; }
function qtStepText(x) {
  if (x.id === "due") return ["Reviews", plural(x.n, "review") + " due, five minutes at most"];
  if (x.id === "lesson") return ["Lesson", x.title + ", about " + fmtMin(x.min) + " today"];
  if (x.id === "mix") return [qtUntimed() ? "Untimed review" : "Untimed practice", qtWeak(HUB.quant).length ? x.n + " questions, three in four of the kinds you are slowest at or miss" : x.n + " questions of every kind, to find what is slow"];
  if (x.id === "real") return ["This week's estimates", x.n + " realistic numbers: percentages, growth, multiples, chances, expected value"];
  var s = qtAt(x.game, qtStepNow(x.game)).secs; return [qtTitle(qtGame(x.game)), "One timed game, " + (s % 60 ? s + " seconds" : plural(s / 60, "minute"))];
}
function qtDoStep(x) {
  if (x.id === "due") { startSession("due", "quant", null, 5); if (sess) sess.back = "#/quant/today"; return; }
  if (x.id === "lesson") { go(x.href); return; }
  if (x.id === "game") { startQuant(x.game); if (qrun) qrun.block = 1; go("#/quant/" + x.game); return; }
  qset = { g: x.id === "real" ? "real" : "block", of: x.n, n: 0, marks: [], by: {}, step: Math.max(1, qtStepNow("sprint")), weak: qtWeak(HUB.quant).slice(0, 5).map(function (k) { return k.f; }) };
  qsetNext(); route();
}
function drawQuantToday(box) {
  box.innerHTML = '<div class="crumbs"><a href="#/c/quant">Quant</a><span>›</span>Today\'s block</div>';
  if (qset && !qset.done) { var host = el("div", "panel"); host.id = "qhost"; box.appendChild(host); drawQset(host); return; }
  var B = qtTodayBlock(), left = B.steps.filter(function (x) { return !x.done; }), h = el("div", "hero");
  h.innerHTML = '<div class="kick">Quant, one short block</div><h2>' + (left.length ? "10 to 15 minutes" : "Quant is done for today") + "</h2><p>" + (left.length ? "Accuracy first, speed after. Do these in order and stop." : "More in one day adds little. Tomorrow's block adds a lot.") + "</p>";
  if (left.length) h.appendChild(btn("Start: " + (left[0].id === "game" ? qtStepText(left[0])[0] : qtStepText(left[0])[0].toLowerCase()), "go", function () { qtDoStep(left[0]); }));
  box.appendChild(h);
  var l = el("ol", "qsteps"); B.steps.forEach(function (x) { var t = qtStepText(x), li = el("li", x.done ? "done" : x === left[0] ? "now" : ""); li.innerHTML = "<b>" + esc(t[0]) + "</b><span>" + (x.done ? "Done" : esc(t[1])) + "</span>"; l.appendChild(li); }); box.appendChild(l);
  var s = B.solid, why = B.steps.some(function (x) { return x.id === "lesson"; }) ? "" : qtUntimed() ? "No timed game today: yesterday was rated draining." : B.steps.some(function (x) { return x.id === "real"; }) ? "About once a week these take the place of the timed game." : s.ok || B.games ? "" : "A timed game joins once " + QT_SOLID_N + " untimed answers are at least " + pct(QT_SOLID) + " right. " + (s.n ? "So far: " + pct(s.acc) + " of " + s.n + "." : "");
  if (why) box.appendChild(el("p", "pnote", why));
  qtKindsPanel(box);
  var r = el("div", "row"); r.style.marginTop = "14px"; r.appendChild(btn("All games", "ghost", function () { go("#/c/quant/apply"); })); box.appendChild(r);
}
/* accuracy and speed by kind, side by side: they are two things */
function qtKindsPanel(box) {
  var K = qtWeak(HUB.quant).slice(0, 8); if (!K.length) return;
  var max = Math.max.apply(null, K.map(function (x) { return x.secs; })), p = el("div", "panel"); p.style.marginTop = "16px";
  p.innerHTML = '<div class="ph"><h3>What needs work</h3><span>worst first</span></div><div class="qkinds"><div class="hd"><span>Kind</span><span>Right first time</span><span>Seconds</span></div>' + K.map(function (x) { return "<div><span>" + esc(x.f) + "</span><b>" + (x.acc == null ? "–" : pct(x.acc)) + '</b><i><u style="width:' + Math.max(4, Math.round(100 * x.secs / max)) + '%"></u></i><b>' + x.secs.toFixed(1) + "</b></div>"; }).join("") + "</div>"; box.appendChild(p);
}

/* ---- the untimed set ---- */
function qsetNext() {
  var S = qset; if (S.g === "real") S.q = qtReal(Math.random, S.n);
  else { var last = S.q && S.q.q; for (var i = 0; i < 20; i++) { S.q = qtSlow(qtAt("sprint", S.step).set, Math.random, S.weak); if (S.q.q !== last) break; } }
  S.at = Date.now(); S.shown = null;
}
function drawQset(host) {
  var S = qset, q = S.q;
  host.innerHTML = '<div class="ph"><h3>' + (S.g === "real" ? "Realistic estimates" : "Untimed practice") + "</h3><span>" + (S.n + (S.shown ? 0 : 1)) + " of " + S.of + '</span></div><div class="qask sm" id="qask">' + esc(q.q) + "</div>";
  if (S.shown) {
    host.appendChild(el("p", "qwhy", "<b>" + esc(qtNum(Math.round(q.a * 100) / 100)) + ".</b> You said " + esc(S.shown) + ".<br>" + esc(q.expl) + (QT_TIPS[q.kind] ? "<br>" + esc(QT_TIPS[q.kind]) : "")));
    var nx = btn("Next", "go", qsetGo), rw = el("div", "row"); rw.style.justifyContent = "center"; rw.appendChild(nx); host.appendChild(rw); setTimeout(function () { nx.focus(); }, 30); return;
  }
  var f = el("form", "qform"), w = el("div", "qentry"), inp = el("input"); f.noValidate = true; inp.id = "qinp"; inp.type = "text"; inp.inputMode = "decimal"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "Your answer"); w.appendChild(inp);
  if (S.g === "real" || q.a < 0) { var ng = el("button", "qneg", "±"); ng.type = "button"; ng.setAttribute("aria-label", "Change the sign"); ng.onpointerdown = ng.onmousedown = function (e) { e.preventDefault(); }; ng.onclick = function () { inp.value = /^[-−]/.test(inp.value) ? inp.value.slice(1) : "-" + inp.value; inp.focus(); }; w.appendChild(ng); }
  f.appendChild(w); var r = el("div", "row"); r.style.justifyContent = "center"; var go1 = btn("Answer", "go"); go1.type = "submit"; r.appendChild(go1); r.appendChild(btn("Stop here", "ghost", function () { qsetEnd("stopped"); })); f.appendChild(r);
  f.onsubmit = function (e) { e.preventDefault(); if (inp.value.trim()) qsetAnswer(inp.value); }; host.appendChild(f);
  host.appendChild(el("p", "hint", S.g === "real" ? "Round first, then work it out. Close is right: within about 5%." : "No clock. Take the time to be right.")); host.lastChild.style.textAlign = "center";
  setTimeout(function () { inp.focus(); }, 30);
}
function qsetAnswer(v) {
  var S = qset, q = S.q, ok = qtCheck(q, v), f = S.g === "real" ? q.kind : qtFine(q), b = S.by[f] = S.by[f] || [0, 0, 0], secs = Math.min(60, (Date.now() - S.at) / 1000);
  b[0]++; b[1] += Math.round(secs * 10); if (!ok) b[2]++; S.n++; S.marks.push(ok ? 1 : 0); S.secs = (S.secs || 0) + secs;
  if (S.g !== "real" && qtClimb(S.marks)) { qsetEnd("errors"); return; }
  if (!ok) { S.shown = v; qsetDraw(); return; }
  if (S.g === "real") { S.shown = v; qsetDraw(); return; }
  qsetGo();
}
function qsetDraw() { var h = $("qhost"); if (h) drawQset(h); }
function qsetGo() { if (qset.n >= qset.of) { qsetEnd(); return; } qsetNext(); qsetDraw(); }
function qsetEnd(why) {
  var S = qset, R = qtLogSet(HUB.quant, S.g, S.by, Date.now()); S.done = 1; qset = null;
  if (R.n) { logDay("quant", S.secs || 0, 0, 0); gmGain("quant", Math.max(1, Math.round(R.ok * 0.8)), null); saveSoon(); gmCheckTrophies(); }
  route();
  if (R.n) toast(why === "errors" ? "<b>Stopped early.</b> Errors were climbing, and tired practice teaches the wrong thing. What you did is counted." : "<b>" + R.ok + " of " + R.n + " right.</b>", "");
}

/* ============================================================
   How drained are you? One optional question after the last block.
   The answer stays in this browser: it is in no backup and no sync.
   ============================================================ */
var TIRED_KEY = "sb-tired-v1", TIRED_HIGH = 4;
function tiredAll() { try { var x = JSON.parse(STORE.get(TIRED_KEY) || "null"); return hsIsObj(x) ? x : {}; } catch (e) { return {}; } }
function tiredSet(k, n) { var T = tiredAll(); if (n) T[k] = n; else delete T[k]; Object.keys(T).sort().slice(0, -200).forEach(function (d) { delete T[d]; }); storeKeep(TIRED_KEY, JSON.stringify(T)); }
/* the day before was rated 4 or 5 */
function tiredOn(k) { return (tiredAll()[plKeyAdd(k, -1)] || 0) >= TIRED_HIGH; }
/* three high days in a row, up to and including day k */
function tiredRun(k) { var T = tiredAll(); return [0, -1, -2].every(function (i) { return (T[plKeyAdd(k, i)] || 0) >= TIRED_HIGH; }); }

/* ---- light days. plog[day].rest goes up by one with each press, and an odd number is a light day, so two devices merge
   to the last press. plog[day].lt marks a day the calendar itself made light. Neither says why, and neither breaks a streak ---- */
function lightDay(k) { return !!((plog[k] || {}).rest % 2); }
function lightSet(k, on) { if (lightDay(k) === !!on) return; var d = plog[k] || (plog[k] = { s: 0, n: 0, ok: 0, x: 0, by: {} }); d.rest = (d.rest || 0) + 1; saveSoon(); }
function lightFill() { Object.keys(plEasy).forEach(function (k) { delete plEasy[k]; }); Object.keys(plog).forEach(function (k) { if (lightDay(k)) plEasy[k] = 1; }); }
/* mark the light days of the past week, for the streak: also the ones when the app was never opened */
function lightMark(key) {
  for (var i = 0; i < 8; i++) { var k = plKeyAdd(key, -i); if (plog[k] && plog[k].lt) continue; if (plBudget(HUB.plan, plKeyDate(k).getDay(), k).light) { if (!plog[k]) plog[k] = { s: 0, n: 0, ok: 0, x: 0, by: {} }; plog[k].lt = 1; saveSoon(); } }
}
function drawTired(box, plan, todo) {
  var k = todayKey(), T = tiredAll(), t1 = plKeyAdd(k, 1), last = T[plKeyAdd(k, -1)], p;
  if (!T[k] && last && tiredRun(plKeyAdd(k, -1)) && !lightDay(k)) {
    p = el("div", "tired", "<b>Three draining days in a row.</b><span>A light day today would help more than another full one. It keeps your streak.</span>"); p.appendChild(btn("Make today light", "", function () { lightSet(k, true); homeRedraw(); })); box.appendChild(p); return;
  }
  if (todo.length || !(plan.doneTotal > 0)) return;
  p = el("div", "tired"); p.innerHTML = "<b>" + (T[k] ? "You said " + T[k] + " of 5." : "How drained are you?") + "</b><span>" + (T[k] >= TIRED_HIGH ? "Tomorrow has a third less optional work, no new optional lessons and no timed games." : T[k] ? "Tomorrow stays as planned." : "Optional. 1 is fresh, 5 is empty. It stays on this device.") + "</span>";
  var r = el("div", "tpick"); r.setAttribute("role", "group"); r.setAttribute("aria-label", "How drained are you, 1 to 5");
  [1, 2, 3, 4, 5].forEach(function (n) { var b = btn(String(n), T[k] === n ? "on" : "ghost", function () { tiredSet(k, T[k] === n ? 0 : n); homeRedraw(); }); b.setAttribute("aria-pressed", T[k] === n ? "true" : "false"); r.appendChild(b); });
  p.appendChild(r);
  if (tiredRun(k) && !lightDay(t1)) p.appendChild(btn("Three in a row: make tomorrow light", "ghost", function () { lightSet(t1, true); homeRedraw(); }));
  box.appendChild(p);
}
