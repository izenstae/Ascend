/* ============================================================
   UI 4c: problem sets. The new-set form, the page a set is worked
   on (timer, checklist, the PDF beside it), the closed-book
   retries and the rehearsals, and what all of it asks of a day.
   The rules are in sb/homework.js; what syncs is the checklist,
   the times and the results. A PDF stays in this browser.
   ============================================================ */
function hwSchool(cid) { return SCHOOL_COURSES.filter(function (sc) { return sc.native === cid; })[0]; }
function hwCode(cid) { var sc = hwSchool(cid); return sc ? sc.code : cid; }
function hwHref(cid, rest) { return "#/c/" + cid + "/homework" + (rest ? "/" + rest : ""); }
function hwSetOf(id) { var s = HW.sets[id]; return s && !s.del ? s : null; }
function hwEdit(id, o) { var s = HW.sets[id]; if (!s) return; Object.assign(s, o, { at: Date.now() }); hwSave(); }

/* ---- what the planner reads ---- */
var hwPlanned = {};   /* { setId: hwSpread } from today */
function hwFree(k) { var wd = plKeyDate(k).getDay(); return plFreeMinutes(HUB.plan, wd, k) * (plGameDay(HUB.plan, wd, k) ? 0.2 : 1); }
function hwPlan(today) {
  hwPlanned = {}; [plHwDays, plHwSame].forEach(function (o) { Object.keys(o).forEach(function (k) { delete o[k]; }); });
  var sets = hwSets(HW).filter(function (s) { return hwSchool(s.c) && s.due >= hwAdd(today, -30); }); if (!sets.length) return;
  var dl = plDeadlines(HUB.plan, hwAdd(today, -7), 60);
  sets.forEach(function (s) {
    var same = hwSame(s, dl, hwCode(s.c)); if (same) plHwSame[same] = s.id;
    if (plPriority(HUB.plan, "school:" + hwSchool(s.c).id) === 0) return;
    var P = hwPlanned[s.id] = hwSpread(HW, s, today, hwFree);
    Object.keys(P.days).forEach(function (k) { plHwDays[k] = (plHwDays[k] || 0) + P.days[k].min; });
    for (var i = 0; i < 14; i++) { var k = hwAdd(today, i), m = hwAloudOn(s, k, today); if (m) plHwDays[k] = (plHwDays[k] || 0) + m; }
  });
}
/* one day of a course's homework: its blocks, and what hwTrade needs. due: the day's reviews when it is a rehearsal (sb/week.js), null for today */
function hwDay(sc, dk, today, exam, due) {
  var c = sc.native, k = "school:" + sc.id, now = dk === today, blocks = [], todo = 0, covers = {}, spent = now ? hwDoneOn(HW, c, today) : 0;
  hwSets(HW).forEach(function (s) {
    if (s.c !== c) return;
    var P = hwPlanned[s.id], T = now ? hwToday(HW, s, today, hwFree) : P && P.days[dk] ? { min: P.days[dk].min, n: P.days[dk].n, left: P.days[dk].n, done: false } : null;
    if (T || hwSpent(s, dk)) Object.keys(hwCovers(s)).forEach(function (t) { covers[hwDrill(COURSES[c], t)] = 1; });
    if (T) {
      var days = hwDays(dk, s.due), late = s.due < today, n = T.done ? T.n : T.left;
      blocks.push({ skill: k, kind: "homework", id: s.id, min: T.done ? Math.max(1, Math.round(T.spent || T.all)) : T.min, done: T.done, label: sc.code + ": " + s.n + (n ? ", " + plural(n, "problem") : ""), href: hwHref(c, s.id), school: true,
        why: (late ? "It was due " + lifeDay(s.due) + "." : "Due " + lifeDay(s.due) + (days > 1 ? ", spread over the days before it so the last problems are done a day early." : ".")) + " It is today's " + sc.code + " practice, not extra." });
      if (!T.done) todo += T.min;
    }
    var a = hwAloudOn(s, dk, today); if (a) { var said = now ? hwSpent(s, today, "aloud") : 0, ok = said >= a - 2; blocks.push({ skill: k, kind: "homework", id: s.id + ":aloud", min: ok ? Math.max(1, Math.round(said)) : Math.max(3, Math.round(a - said)), done: ok, label: sc.code + ": say your " + plural(hwShow(s).length, "problem") + " aloud", href: hwHref(c, s.id), school: true, why: "You present " + (hwShowDay(s) === dk ? "today" : hwDays(dk, hwShowDay(s)) === 1 ? "tomorrow" : "in " + hwDays(dk, hwShowDay(s)) + " days") + ". Standing, without notes." }); if (!ok) todo += a - said; }
  });
  var re = hwRetries(HW, c, dk, today); if (!now) re = re.filter(function (r) { return r.day === dk; });
  if (re.length) blocks.push({ skill: k, kind: "retry", id: "retry", min: re.length * HW_RETRY_MIN, label: sc.code + ": retry " + plural(re.length, "problem") + " you needed help with", href: hwHref(c, "retry"), school: true, why: "Notes closed. One try now shows what stayed; what you solved alone never comes back." });
  var all = due || { n: 0, min: 0 }, other = all;
  if (now) { var ids = dueIds(c), rest = ids.filter(function (id) { return !covers[id.split(":").pop()]; }); all = { n: ids.length, min: dueMinutes(ids) }; other = { n: rest.length, min: dueMinutes(rest) }; }
  return { blocks: blocks, trade: { min: spent + todo, todo: todo, retry: re.length * HW_RETRY_MIN, exam: exam ? exam.days : null, due: all, other: other } };
}
/* the courses that are finished for today: something was done, and nothing required is left */
function schoolDone(plan, key) {
  return SCHOOL_COURSES.filter(function (sc) {
    if (!sc.native) return false;
    var k = "school:" + sc.id, B = plan.blocks.filter(function (b) { return b.skill === k; });
    return minutesOf(plog, sc.native, key) + B.filter(function (b) { return b.marked; }).length > 0 && !B.some(function (b) { return !b.done && !b.deferred && !b.soft; }) && !B.some(function (b) { return b.deferred && (b.need || b.kind === "homework"); });
  }).map(function (sc) { return sc.code; });
}
function clearLine(plan) { return (plan.clear || []).map(function (c) { return "<b>" + esc(c) + " is done for today.</b> "; }).join(""); }
/* a homework block ticked on Today: its minutes are kept by the tick; a set without a checklist remembers them too, so tomorrow does not ask again */
function hwTick(b, key, on) {
  var s = HW.sets[String(b.id).split(":")[0]]; if (!s || /:aloud$/.test(b.id)) return;
  if (on) s.mins["tick." + key] = { d: key, m: b.min, k: "tick", at: Date.now() }; else if (s.mins["tick." + key]) s.mins["tick." + key] = { d: key, m: 0, k: "tick", del: 1, at: Date.now() };
  hwSave();
}

/* ---- the timer. Only this device knows it is running: { id, kind, at (started or resumed), acc (ms before that), other (seconds drills and lessons logged meanwhile), run } ---- */
var HW_RUN = "sb-homework-run", hwRun = null, hwLongRun = 100;
try { hwRun = JSON.parse(STORE.get(HW_RUN) || "null"); } catch (e) {}
function hwRunSave() { try { if (hwRun) STORE.set(HW_RUN, JSON.stringify(hwRun)); else STORE.del(HW_RUN); } catch (e) {} }
/* time the app already counted while the timer ran is not counted again */
function hwRunOther(secs) { if (hwRun && hwRun.run && secs > 0) { hwRun.other = (hwRun.other || 0) + secs; hwRunSave(); } }
function hwRunMin() { return hwRun ? Math.max(0, ((hwRun.acc || 0) + (hwRun.run ? Date.now() - hwRun.at : 0)) / 60000 - (hwRun.other || 0) / 60) : 0; }
function hwStart(id, kind) {
  if (hwRun && (hwRun.id !== id || hwRun.kind !== kind)) hwStop();
  if (!hwRun) hwRun = { id: id, kind: kind, acc: 0, other: 0 }; hwRun.at = Date.now(); hwRun.run = true; hwRunSave();
}
function hwPause() { if (hwRun && hwRun.run) { hwRun.acc = (hwRun.acc || 0) + Date.now() - hwRun.at; hwRun.run = false; hwRunSave(); } }
/* minutes given to homework: into the set, the course's day, the goal and the streak, once */
function hwMinutes(id, m, kind) {
  var s = HW.sets[id]; m = Math.round(m * 10) / 10; if (!s || !(m >= 0.5)) return;
  hwLog(s, m, kind, todayKey(), Date.now()); hwSave();
  var was = hwRun; hwRun = null; logDay(s.c, m * 60, 0, 0); hwRun = was;
  gmGain(s.c, Math.round(m), kind === "aloud" ? "Rehearsal" : "Homework: " + plural(Math.round(m), "minute"));
}
function hwStop(min) { if (!hwRun) return; var r = hwRun, m = min == null ? hwRunMin() : min; hwRun = null; hwRunSave(); hwMinutes(r.id, m, r.kind === "aloud" ? "aloud" : "timer"); }

/* ---- results ---- */
var hwUndo = {};   /* what a tap did to the schedule, so a second tap can take it back while the page is open */
/* the drill a lesson's checkpoint asks from */
function hwDrill(c, t) { var L = c.lessonById[t]; return L && c.drills[L.mode] ? L.mode : ""; }
/* the drill a problem counts for: its tag, or the topic of its section that is due soonest */
function hwSkills(set, p) { return hwAbout(set, p).map(function (t) { return hwDrill(COURSES[set.c], t); }).filter(Boolean).map(function (m) { return set.c + ":" + m; }).filter(function (id) { return skills[id]; }).sort(function (a, b) { return skills[a].due - skills[b].due; }); }
function hwTap(id, pid, r) {
  var s = HW.sets[id], p = s.probs[pid], key = id + "/" + pid, day = todayKey(), off = p.r === r && p.d === day;
  if (hwUndo[key]) { Object.keys(hwUndo[key]).forEach(function (k) { skills[k] = hwUndo[key][k]; }); delete hwUndo[key]; delete p.cr; }
  hwMark(s, pid, r, day, Date.now()); p = s.probs[pid];
  if (!off && p.cr !== day) {
    var ids = hwSkills(s, p), keep = {}; if (r === "solo") ids = ids.slice(0, 1); if (r === "help") ids = [];
    ids.forEach(function (k) {
      keep[k] = JSON.parse(JSON.stringify(skills[k])); var now = Date.now(), sk = skills[k];
      if (r === "solo") srsCredit(sk, (skInfo(k) || {}).target || 60, now);
      else if (sk.due > now + SRS_DAY) sk.due = Math.min(sk.due, new Date(new Date(now).setHours(0, 0, 0, 0)).getTime() + 2 * SRS_DAY);   /* stuck: this topic comes back sooner */
    });
    if (ids.length) { hwUndo[key] = keep; p.cr = day; }
  }
  hwSave(); saveSoon();
}
/* where to look when stuck: the lesson, its definitions, a worked example. Never the problem's answer */
function hwHelp(set, p) {
  var c = COURSES[set.c], T = hwAbout(set, p).filter(function (t) { return c.lessonById[t]; }), d = el("div", "hwhelp");
  if (!T.length) { d.innerHTML = "<p>Tag the topic and the lesson for it shows here. " + '<a href="#/c/' + c.id + '/library/glossary">All definitions</a></p>'; return d; }
  T.forEach(function (t) {
    var L = c.lessonById[t], defs = (c.glossary || []).filter(function (g) { return g[3] === t; }).slice(0, 4), ex = (L.blocks || []).some(function (b) { return b.t === "ex"; });
    var x = el("div", "", '<b>' + esc(L.title) + '</b><p>' + L.gist + "</p>" + (defs.length ? "<dl>" + defs.map(function (g) { return "<dt>" + g[0] + "</dt><dd>" + g[2] + "</dd>"; }).join("") + "</dl>" : ""));
    var r = el("div", "row"); r.appendChild(btn("Open the lesson", "ghost sm", function () { go("#/c/" + c.id + "/learn/" + t); }));
    if (ex) r.appendChild(btn("A worked example", "ghost sm", function () { readerAt = "ex"; go("#/c/" + c.id + "/learn/" + t); }));
    if (hwDrill(c, t)) r.appendChild(btn("A similar problem", "ghost sm", function () { hwSimilar(c, t, 1); }));
    x.appendChild(r); d.appendChild(x);
  });
  typeset(d); return d;
}
/* problems of the same type from the drills. n: how many */
function hwSimilar(c, t, n) { clockTouch(); CLOCK.s.sess = 0; sess = { kind: "extra", course: c.id, pool: [c.id + ":" + hwDrill(c, t)], ctx: { last: null, retry: [], idle: 0.6 }, n: 0, ok: 0, secs: 0, cap: n, from: {}, back: curHash }; cp = null; goDrill(); }

/* ============================================================ THE PAGES ============================================================ */
function drawHomework(box, c, arg) {
  if (arg === "new") { drawNewSet(box, c, null); return; }
  if (arg === "retry") { drawRetries(box, c); return; }
  var id = arg, edit = curHash.split("/")[5] === "edit";
  if (id && hwSetOf(id)) { if (edit) drawNewSet(box, c, id); else drawSet(box, c, id); return; }
  var today = todayKey(), S = hwSets(HW).filter(function (s) { return s.c === c.id; }), left = function (s) { return hwProbs(s).filter(function (p) { return !p.r || p.r === "stuck"; }).length; };
  var open = S.filter(function (s) { return !s.done && (s.due >= today || left(s)) && s.due >= hwAdd(today, -14); }), old = S.filter(function (s) { return open.indexOf(s) < 0; }).reverse();
  hwBand(box, c, true);
  open.forEach(function (s) { box.appendChild(hwCard(s)); });
  if (!S.length) box.appendChild(el("p", "pnote", "Add a set with its name and due date. Its time is then planned into the days before it is due, in place of practice."));
  if (old.length) { box.appendChild(el("h3", "sech", "Finished")); old.forEach(function (s) { box.appendChild(hwCard(s)); }); }
}
function hwCard(s) {
  var today = todayKey(), P = hwProbs(s), done = P.filter(function (p) { return p.r && p.r !== "stuck"; }).length, m = hwSpent(s), T = (hwPlanned[s.id] || { days: {} }).days[today], a = el("a", "hwcard"), d = hwDays(today, s.due);
  a.href = hwHref(s.c, s.id);
  a.innerHTML = '<span class="hwdial" style="--p:' + (P.length ? Math.round(100 * done / P.length) : s.done ? 100 : 0) + '"><b>' + (P.length ? done + "<i>/" + P.length + "</i>" : s.done ? "✓" : "?") + '</b></span><span class="hwct"><b>' + esc(s.n) + "</b><span>" + (d < 0 ? "Was due " : "Due ") + lifeDay(s.due) + (m >= 1 ? " · " + fmtMin(m) + " so far" : "") + "</span>" + (T && !s.done && !(hwToday(HW, s, today, hwFree) || {}).done ? "<em>" + (T.n ? plural(T.n, "problem") + ", about " : "") + fmtMin(T.min) + " today</em>" : "") + "</span>";
  return a;
}
/* the strip on the course's own page: the next set, and the button for a new one */
function hwBand(box, c, listed) {
  hwPlan(todayKey());
  var today = todayKey(), S = hwSets(HW).filter(function (s) { return s.c === c.id && !s.done && s.due >= today; }), b = el("div", "hwband"), re = hwRetries(HW, c.id, today, today);
  if (!listed && S[0]) b.appendChild(hwCard(S[0]));
  var r = el("div", "row"); r.appendChild(btn("New problem set", "go", function () { go(hwHref(c.id, "new")); }));
  if (re.length) r.appendChild(btn("Retry " + plural(re.length, "problem"), "ghost", function () { go(hwHref(c.id, "retry")); }));
  b.appendChild(r); box.appendChild(b);
}

/* ---- adding one, or correcting its list ---- */
var hwFile = null;
function drawNewSet(box, c, id) {
  var old = id ? HW.sets[id] : null, today = todayKey(), n = hwSets(HW).filter(function (s) { return s.c === c.id; }).length + 1, src = old ? old.src || "hand" : "book", natives = SCHOOL_COURSES.filter(function (sc) { return sc.native; }); hwFile = null;
  var f = el("form", "panel hwnew"); f.noValidate = true;
  f.innerHTML = "<h2>" + (old ? "Edit " + esc(old.n) : "New problem set") + "</h2>" +
    (!old && natives.length > 1 ? '<div class="chips" id="hwcs" role="group" aria-label="Course">' + natives.map(function (sc) { return '<button type="button" class="chip" data-c="' + sc.native + '" aria-pressed="' + (sc.native === c.id) + '">' + esc(sc.code) + "</button>"; }).join("") + "</div>" : "") +
    '<div class="hwtwo"><div class="field"><label class="f" for="hwn">Name</label><input id="hwn" type="text" maxlength="80" autocomplete="off" value="' + esc(old ? old.n : "Homework " + n) + '"></div><div class="field"><label class="f" for="hwd">Due</label><input id="hwd" type="date" value="' + (old ? old.due : "") + '"></div></div>' +
    '<div class="field"><span class="f" id="hwsl">Where the problems are</span><div class="chips" id="hws" role="group" aria-labelledby="hwsl">' + [["book", "Textbook"], ["pdf", "A PDF"], ["hand", "Neither, or later"]].map(function (x) { return '<button type="button" class="chip" data-s="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
    '<div class="field" id="hwpf"><label class="f" for="hwpdf">The PDF</label><input id="hwpdf" type="file" accept="application/pdf,.pdf"><p class="hint" id="hwps">It stays on this device: not uploaded, not synced.</p></div>' +
    '<div class="field" id="hwlf"><label class="f" for="hwl">Problems</label><div class="chips" id="hwsy"></div><textarea id="hwl" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="2A: 1, 3, 5-9; 2B: 4"></textarea><p class="hint" id="hwp" aria-live="polite"></p></div>' +
    '<div class="row"><button class="act go" type="submit">' + (old ? "Save" : "Add it") + '</button><a class="act ghost" href="' + hwHref(c.id, id || "") + '">Cancel</a></div>';
  box.appendChild(f);
  var q = function (s) { return f.querySelector(s); }, list = q("#hwl"), say = q("#hwp"), parsed = { list: [], bad: [] };
  if (old) list.value = hwLine(hwProbs(old));
  function read() {
    parsed = hwParse(list.value); var secs = {}; parsed.list.forEach(function (p) { if (p.s) secs[p.s] = 1; });
    var L = []; Object.keys(secs).forEach(function (s) { hwTopics(c.id, s).forEach(function (t) { if (c.lessonById[t]) L.push(c.lessonById[t].title); }); });
    say.innerHTML = !list.value.trim() ? "Section and problem numbers are enough. You can also leave it empty and add them later." : (parsed.list.length ? "<b>" + plural(parsed.list.length, "problem") + "</b>: " + esc(hwLine(parsed.list)) + "." + (L.length ? " Linked to " + esc(L.join(", ")) + "." : "") : "No problem numbers yet.") + (parsed.bad.length ? ' <b class="bad">Could not read: ' + esc(parsed.bad.join(", ")) + ".</b>" : "");
  }
  function show() { f.querySelectorAll("#hws .chip").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.s === src); }); q("#hwpf").hidden = src !== "pdf"; q("#hwlf").hidden = src === "hand" && !list.value; read(); }
  f.querySelectorAll("#hws .chip").forEach(function (b) { b.onclick = function () { src = b.dataset.s; show(); }; });
  if (q("#hwcs")) q("#hwcs").onclick = function (e) { var b = e.target.closest("[data-c]"); if (b && b.dataset.c !== c.id) go(hwHref(b.dataset.c, "new")); };
  /* what the syllabus already names, one tap each */
  (c.classes || []).forEach(function (k) { if (!k.hw || old) return; var b = el("button", "chip", "Syllabus: " + esc(k.hw)); b.type = "button"; b.onclick = function () { var t = k.hw.replace("#", ": "); if (list.value.indexOf(t) < 0) list.value = (list.value.trim() ? list.value.trim() + "; " : "") + t; read(); }; q("#hwsy").appendChild(b); });
  list.oninput = read;
  q("#hwpdf").onchange = function () {
    var x = q("#hwpdf").files[0]; hwFile = x || null; if (!x) return; var note = q("#hwps"); note.textContent = "Reading the problem numbers…";
    x.arrayBuffer().then(pdfText).then(function (t) { return hwReadText(t); }, function () { return null; }).then(function (r) {
      if (!f.isConnected || hwFile !== x) return;
      if (r && r.length) { if (!list.value.trim()) list.value = hwLine(r); note.textContent = plural(r.length, "problem") + " found. Check the list below and correct it if it is wrong."; }
      else note.textContent = r ? "No problem numbers could be read, as with a scan. Type them below; the PDF still opens beside the checklist." : "This PDF could not be read here. Type the numbers below.";
      read();
    });
  };
  f.onsubmit = function (e) {
    e.preventDefault(); var name = q("#hwn").value.trim(), due = q("#hwd").value;
    if (!name) { q("#hwn").focus(); return; } if (!/^\d{4}-\d\d-\d\d$/.test(due)) { toast("Pick the day it is due.", ""); q("#hwd").focus(); return; }
    read(); var now = Date.now(), sid = id || "h" + lifeId(), s = old ? HW.sets[id] : HW.sets[sid] = { c: c.id, probs: {}, mins: {}, cal: "", show: "" };
    Object.assign(s, { n: name, due: due, src: src, at: now }); hwSetList(s, parsed.list, now); hwSave();
    var go2 = function () { hwPlan(today); go(hwHref(c.id, sid)); if (!old) { var dl = Object.keys(plHwSame).filter(function (k) { return plHwSame[k] === sid; })[0]; toast("<b>" + esc(name) + " added.</b> " + (dl ? "It is the same as one on your calendar, so its time is planned once." : "Its time is in your plan."), "goal"); } };
    if (hwFile) pdfPut(sid, hwFile).then(go2, function () { toast("The PDF could not be kept on this device. The set is saved.", ""); go2(); }); else go2();
  };
  show(); if (!old) q("#hwd").focus({ preventScroll: true });
}

/* ---- working on one ---- */
var hwOpenHelp = {}, hwTickId = 0;
function drawSet(box, c, id) {
  var today = todayKey(), s = HW.sets[id], P = hwProbs(s), now = Date.now(); hwPlan(today);
  var T = hwToday(HW, s, today, hwFree), done = P.filter(function (p) { return p.r && p.r !== "stuck"; }).length, all = P.length && done === P.length || s.done, on = hwRun && hwRun.id === id, spent = hwSpent(s, today), total = hwSpent(s);
  var top = el("section", "hwtop flood");
  top.innerHTML = '<div class="hwh"><h2>' + esc(s.n) + "</h2><p>" + (s.due < today ? "Was due " : "Due ") + lifeDay(s.due) + (P.length ? ". " + done + " of " + plural(P.length, "problem") + " done" : "") + (total >= 1 ? ", " + fmtMin(total) + " in all" : "") + "." + (all ? "" : T ? T.done ? " <b>Today's part is finished.</b>" : " <b>Today: " + (T.n ? plural(T.left, "problem") + ", about " : "about ") + fmtMin(T.min) + ".</b>" : " Nothing is planned for today.") + '</p></div><div class="hwclock"><b id="hwc" aria-live="off"></b><span id="hwcs2"></span></div>';
  var bar = el("div", "hwbar", P.map(function (p) { return '<i class="' + (p.r || "") + '"></i>'; }).join("")); top.appendChild(bar);
  var r = el("div", "row"); top.appendChild(r); box.appendChild(top);
  function clock() { var m = on ? hwRunMin() : 0, t = Math.floor(m * 60); $("hwc").textContent = on ? (t >= 3600 ? Math.floor(t / 3600) + ":" : "") + ("0" + Math.floor(t / 60) % 60).slice(-2) + ":" + ("0" + t % 60).slice(-2) : fmtMin(spent < 1 ? 0 : spent).replace(/^1 min$/, spent < 1 ? "0 min" : "1 min"); $("hwcs2").textContent = on ? (hwRun.run ? hwRun.kind === "aloud" ? "saying it aloud" : "working" : "paused") : "today"; }
  function again() { hwPlan(today); var y = window.scrollY; route(); window.scrollTo(0, y); }
  if (on) {
    r.appendChild(hwRun.run ? btn("Pause", "", function () { hwPause(); again(); }) : btn(PLAY + "Go on", "go", function () { hwStart(id, hwRun.kind); again(); }));
    r.appendChild(btn("Stop and save", hwRun.run ? "go" : "", function () {
      var m = hwRunMin(); if (m <= hwLongRun) { hwStop(); again(); return; }
      /* left running? the person says how long it was */
      hwPause(); var f = el("form", "hwlong", '<label for="hwlm">The timer ran for ' + fmtMin(m) + ". How many minutes did you work?</label><input id=\"hwlm\" type=\"number\" inputmode=\"numeric\" min=\"0\" max=\"" + Math.ceil(m) + '" value="' + Math.min(60, Math.round(m)) + '">'); var b = btn("Save", "go", null); b.type = "submit"; f.appendChild(b); f.onsubmit = function (e) { e.preventDefault(); hwStop(Math.max(0, Math.min(m, +f.querySelector("input").value || 0))); again(); }; r.replaceWith(f); f.querySelector("input").select();
    }));
  } else {
    r.appendChild(btn(PLAY + "Start", "go", function () { hwStart(id, "work"); again(); }));
    if (hwShow(s).length) r.appendChild(btn("Say them aloud", "", function () { hwStart(id, "aloud"); again(); }));
    var hf = el("form", "hwhand"), sure = false; hf.innerHTML = '<label class="sronly" for="hwm">Minutes worked away from the app</label><input id="hwm" type="number" inputmode="numeric" min="1" max="240" placeholder="min">'; var hb = btn("Add minutes", "", null); hb.type = "submit"; hf.appendChild(hb);
    hf.onsubmit = function (e) { e.preventDefault(); var m = Math.round(+hf.querySelector("input").value); if (!(m >= 1 && m <= 240)) { hf.querySelector("input").focus(); return; } if (m > 120 && !sure) { sure = true; hb.textContent = "Yes, " + m + " minutes"; return; } hwMinutes(id, m, "hand"); again(); }; hf.querySelector("input").oninput = function () { sure = false; hb.textContent = "Add minutes"; }; r.appendChild(hf);
  }
  clock(); clearInterval(hwTickId); if (on && hwRun.run) hwTickId = setInterval(function () { if (!top.isConnected) clearInterval(hwTickId); else clock(); }, 1000);
  var plan = planToday(); if ((plan.clear || []).indexOf(hwCode(c.id)) >= 0) box.appendChild(el("p", "hwclear", TICK + "<span><b>" + esc(hwCode(c.id)) + " is done for today.</b> No more practice is planned for it.</span>"));
  var dl = Object.keys(plHwSame).filter(function (k) { return plHwSame[k] === id; })[0];
  if (dl) { var m = el("p", "pnote", "Matched with <b>" + esc(dl.replace(/@\d{4}-\d\d-\d\d$/, "").indexOf("-") > 0 || /@/.test(dl) ? (plDeadlines(HUB.plan, hwAdd(today, -7), 60).filter(function (d) { return d.id === dl; })[0] || { n: "a calendar deadline" }).n : dl) + "</b> on your calendar, so its time is planned once. "); m.appendChild(btn("They are different", "ghost sm", function () { hwEdit(id, { cal: "-" }); again(); })); box.appendChild(m); }

  var cols = el("div", "hwcols"), main = el("section"), side = el("section", "hwpdf"); cols.appendChild(main); cols.appendChild(side); box.appendChild(cols);
  if (!P.length) {
    var none = el("div", "panel", "<p>No checklist yet. The plan sets an hour aside until you add the problem numbers.</p>"), nr = el("div", "row"); nr.appendChild(btn("Add the problems", "go", function () { go(hwHref(c.id, id + "/edit")); })); nr.appendChild(btn(s.done ? "Not finished after all" : "The whole set is finished", "ghost", function () { hwEdit(id, { done: s.done ? "" : today }); again(); })); none.appendChild(nr); main.appendChild(none);
  }
  var pres = hwShow(s).length, sec = null;
  P.forEach(function (p) {
    if (p.s !== sec) { sec = p.s; var T2 = hwTopics(c.id, p.s).filter(function (t) { return c.lessonById[t]; }); if (p.s) main.appendChild(el("h3", "hwsec", "<b>" + esc(p.s) + "</b>" + T2.map(function (t) { return ' <a href="#/c/' + c.id + "/learn/" + t + '">' + esc(c.lessonById[t].title) + "</a>"; }).join(""))); }
    var d = el("div", "hwp " + (p.r || "")), name = (p.s ? p.s + "." : "Problem ") + p.k;
    d.innerHTML = '<div class="hwpr"><b class="hwk">' + esc(p.k) + '</b><div class="hwr" role="group" aria-label="' + esc(name) + '"></div></div>';
    var g = d.querySelector(".hwr");
    [["solo", "Solved alone"], ["help", "Needed help"], ["stuck", "Stuck"]].forEach(function (x) { var b = el("button", x[0], x[1]); b.type = "button"; b.setAttribute("aria-pressed", p.r === x[0]); b.onclick = function () { hwTap(id, p.id, x[0]); hwOpenHelp[id + p.id] = x[0] === "stuck" && HW.sets[id].probs[p.id].r === "stuck"; again(); }; g.appendChild(b); });
    var star = el("button", "hwstar", '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h14v9H3zM10 12v2M6 18l4-4 4 4"/></svg>'); star.type = "button"; star.setAttribute("aria-pressed", !!p.pres); star.title = p.pres ? "You present this one" : "Present this one at the whiteboard"; star.setAttribute("aria-label", star.title + ": " + name);
    star.onclick = function () { var x = s.probs[p.id]; if (!x.pres && pres >= HW_SHOW) { toast("Three are marked already. Unmark one first.", ""); return; } s.probs[p.id] = Object.assign({}, x, { pres: x.pres ? 0 : 1, at: Date.now() }); hwSave(); again(); }; d.firstChild.appendChild(star);
    if (!hwTopics(c.id, p.s).length || p.t) { var sel = el("select", "hwtag"); sel.setAttribute("aria-label", "Topic of " + name); sel.innerHTML = '<option value="">Topic (optional)</option>' + c.lessonList.filter(function (L) { return passable(L) && hwDrill(c, L.id); }).map(function (L) { return '<option value="' + L.id + '"' + (p.t === L.id ? " selected" : "") + ">" + esc(L.title) + "</option>"; }).join(""); sel.onchange = function () { s.probs[p.id] = Object.assign({}, s.probs[p.id], { t: sel.value, at: Date.now() }); hwSave(); again(); }; d.appendChild(sel); }
    if (p.r === "stuck" || hwOpenHelp[id + p.id]) { var h = el("details", "hwstuck", "<summary>Where to look</summary>"); h.open = !!hwOpenHelp[id + p.id]; h.ontoggle = function () { hwOpenHelp[id + p.id] = h.open; }; h.appendChild(hwHelp(s, p)); d.appendChild(h); }
    main.appendChild(d);
  });
  if (P.length) {
    var pr = el("div", "hwpres"); pr.innerHTML = '<label for="hwsd">' + (pres ? plural(pres, "problem") + " to present on" : "Mark the three you present with the board icon. Presentation day") + '</label><input id="hwsd" type="date" value="' + hwShowDay(s) + '">' + (pres ? "<span>Short rehearsals go in your plan three days before and the day before.</span>" : ""); pr.querySelector("input").onchange = function (e) { hwEdit(id, { show: e.target.value === s.due ? "" : e.target.value }); again(); }; main.appendChild(pr);
  }
  var more = el("div", "row hwmore"), ed = el("a", "act ghost sm", "Edit name, date or list"); ed.href = hwHref(c.id, id + "/edit"); more.appendChild(ed);
  var sure2 = false, del = btn("Delete this set", "ghost sm", function () { if (!sure2) { sure2 = true; del.textContent = "Delete it? Its minutes stay counted"; return; } hwEdit(id, { del: 1 }); if (hwRun && hwRun.id === id) { hwRun = null; hwRunSave(); } pdfDrop(id); toast("Deleted.", ""); go(hwHref(c.id)); }); more.appendChild(del); main.appendChild(more);
  pdfGet(id).then(function (x) { if (!side.isConnected) return; if (x) drawPdf(side, id, x); else if (s.src === "pdf") pdfMissing(side, id); else cols.classList.add("one"); }, function () { if (s.src === "pdf") pdfMissing(side, id); else cols.classList.add("one"); });
}

/* ---- closed-book retries ---- */
var hwTry = null;
function drawRetries(box, c) {
  var today = todayKey(), R = hwRetries(HW, c.id, today, today);
  if (!R.length) { hwTry = null; box.appendChild(el("div", "hero", '<h2>No retries today</h2><p>Only problems you needed help with come back, two days later and again a week after that.</p>')); return; }
  var x = R[0], s = HW.sets[x.set], key = x.set + "/" + x.p.id, T = hwAbout(s, x.p).filter(function (t) { return hwDrill(c, t); }), p = el("div", "hero hwtry");
  p.innerHTML = "<h2>" + esc((x.p.s ? x.p.s + "." : "Problem ") + x.p.k) + "</h2><p>From " + esc(x.name) + ". Close your notes and write the solution again from the problem alone. Five minutes is enough to see what stayed." + (R.length > 1 ? " One more after this." : "") + "</p>";
  var r = el("div", "row");
  if (!hwTry || hwTry.key !== key) { r.appendChild(btn(PLAY + "Start", "go", function () { hwTry = { key: key, at: Date.now() }; route(); })); if (T.length) r.appendChild(btn("Use a similar problem instead", "", function () { hwTry = { key: key, at: Date.now(), drill: 1 }; hwSimilar(c, T[0], 2); })); }
  else [["I had it", 1, "go"], ["Not yet", 0, ""]].forEach(function (g) { r.appendChild(btn(g[0], g[2], function () { var m = Math.min(10, (Date.now() - hwTry.at) / 60000); hwRetried(s, x.p.id, g[1], today, Date.now()); hwSave(); if (!hwTry.drill && m >= 0.5) hwMinutes(x.set, m, "retry"); hwTry = null; toast(g[1] ? "<b>It stayed.</b> " + ((HW.sets[x.set].probs[x.p.id].re || []).length > 1 ? "This one is finished." : "Once more in a week.") : "It comes back in two days.", g[1] ? "goal" : ""); hwPlan(today); route(); })); });
  p.appendChild(r); box.appendChild(p);
}

/* ============================================================ THE PDF, ON THIS DEVICE ONLY ============================================================ */
var PDF_DB = "sb-homework-pdf";
function pdfDb(mode, fn, name) {   /* name: another store of the same shape (the Series 63 files) */
  return new Promise(function (ok, no) {
    if (!window.indexedDB) { no(new Error("no storage")); return; }
    var o = indexedDB.open(name || PDF_DB, 1); o.onupgradeneeded = function () { o.result.createObjectStore("f"); }; o.onerror = function () { no(o.error); };
    o.onsuccess = function () { var db = o.result, t = db.transaction("f", mode), r = fn(t.objectStore("f")); t.oncomplete = function () { db.close(); ok(r.result); }; t.onerror = t.onabort = function () { db.close(); no(t.error); }; };
  });
}
function pdfPut(id, file) { return file.arrayBuffer().then(function (b) { return pdfDb("readwrite", function (s) { return s.put({ name: file.name, b: b }, id); }); }); }
function pdfGet(id) { return pdfDb("readonly", function (s) { return s.get(id); }); }
function pdfDrop(id) { return pdfDb("readwrite", function (s) { return s.delete(id); }).catch(function () {}); }
/* the reader (Mozilla's pdf.js, in pdf/) is loaded the first time a PDF is opened */
var pdfLoading = null;
function pdfLib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return pdfLoading || (pdfLoading = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "pdf/pdf.min.js"; s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "pdf/pdf.worker.min.js"; ok(window.pdfjsLib); }; s.onerror = function () { pdfLoading = null; no(new Error("the PDF reader did not load")); }; document.head.appendChild(s); }));
}
function pdfOpen(buf) { return pdfLib().then(function (L) { return L.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, verbosity: 0 }).promise; }); }
async function pdfText(buf) {
  var d = await pdfOpen(buf), out = "";
  for (var i = 1; i <= Math.min(20, d.numPages); i++) { var t = await (await d.getPage(i)).getTextContent(); out += t.items.map(function (x) { return x.str + (x.hasEOL ? "\n" : ""); }).join("") + "\n"; }
  d.destroy(); return out;
}
function drawPdf(box, id, x) {
  box.innerHTML = '<div class="ph"><h3>' + esc(x.name || "The PDF") + "</h3><span>on this device only</span></div>"; var v = el("div", "pdfv"); v.tabIndex = 0; v.setAttribute("aria-label", "Pages of the PDF"); box.appendChild(v);
  pdfOpen(x.b).then(async function (d) {
    for (var i = 1; i <= d.numPages && v.isConnected; i++) {
      var pg = await d.getPage(i), w = Math.min(1400, (v.clientWidth || 600) * Math.min(2, window.devicePixelRatio || 1)), vp = pg.getViewport({ scale: w / pg.getViewport({ scale: 1 }).width }), cv = el("canvas");
      cv.width = vp.width; cv.height = vp.height; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Page " + i + " of " + d.numPages); v.appendChild(cv); await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    }
    d.destroy();
  }).catch(function () { v.innerHTML = '<p class="pnote">This PDF could not be shown here. The checklist still works.</p>'; });
}
function pdfMissing(box, id) {
  box.innerHTML = '<div class="ph"><h3>The PDF</h3></div><p class="pnote">It is not on this device: PDFs are never synced. Attach it here to see it beside the checklist.</p>';
  var i = el("input"); i.type = "file"; i.accept = "application/pdf,.pdf"; i.setAttribute("aria-label", "Attach the PDF"); i.onchange = function () { if (i.files[0]) pdfPut(id, i.files[0]).then(function () { route(); }, function () { toast("The PDF could not be kept on this device.", ""); }); }; box.appendChild(i);
}
/* the timer, on every other page: one tap back to the set */
function hwChip() {
  var b = $("hwchip"), on = hwRun && hwSetOf(hwRun.id) && curHash.indexOf(hwHref(HW.sets[hwRun.id].c, hwRun.id)) !== 0 && view !== "drill"; if (!b) { if (!on) return; b = el("a", "hwchip"); b.id = "hwchip"; document.body.appendChild(b); }
  b.hidden = !on; if (on) { b.href = hwHref(HW.sets[hwRun.id].c, hwRun.id); b.innerHTML = "<i" + (hwRun.run ? ' class="on"' : "") + "></i>" + esc(HW.sets[hwRun.id].n) + ": " + Math.floor(hwRunMin()) + " min" + (hwRun.run ? "" : ", paused"); }
}
setInterval(hwChip, 30000);
