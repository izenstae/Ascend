/* ============================================================
   UI 4c: goals scored yes or no each day, at #/goals/g/<id>, and
   their form at #/goals/new. The rules and every decision about a
   day are in sb/daygoal.js; this file gathers what was done on a day
   from what is already logged, writes finished days down, and draws.
   Nothing here goes into the open part of the sync file.
   ============================================================ */
var DGU = { since: Date.now(), sel: "", form: null };   /* since: when this window opened; sel: the calendar day that is open */

/* ---- what was done on a day ---- */
/* The light days: a game or trip, a low recovery score, a rating of 4 or 5 the evening before, or one made light by hand. "l|day" is
   the mark left by whichever device knew. It never says why */
function dgLight(k) {
  var m = LIFE.weeks["l|" + k], p = plog[k] || {}, undone = p.rest > 0 && !lightDay(k);
  return lightDay(k) || !!(m && m.l) || !!p.lt && !undone || plGameDay(HUB.plan, plKeyDate(k).getDay(), k) || plReady[k] != null && plReady[k] < 34 || tiredOn(k);
}
/* the bedtime of the night after a day, as minutes from the midnight that ends it: early mornings and late games move it */
function dgBed(k) { var n = lfAdd(k, 1); return plNight(HUB.plan, plKeyDate(n).getDay(), n).went; }
/* a function that gives the facts of a day (see sb/daygoal.js), each day worked out once */
function dgFacts() {
  var did = dayDid(), pages = pmPagesByDay(PM), b = pmActive(PM), per = b ? pmReadPace(PM, b.id).per : PM_PER_PAGE, H = healthAll(), known = HEALTH.deep ? dayKey(HEALTH.deep) : "", less = null, seen = {};
  return function (k) {
    if (seen[k]) return seen[k];
    if (!less) { less = {}; Object.keys(progress).forEach(function (id) { if (!(progress[id] > 1)) return; var d = dayKey(progress[id]), c = id.split(":")[0], x = less[d] || (less[d] = {}); x[c] = (x[c] || 0) + 1; }); }
    var D = did(k), r = H.days[k] || {}, w = Object.keys(H.workouts).filter(function (id) { return H.workouts[id].d === k; }).length, L = (HUB.gstate.planLog || {})[k], c = LIFE.days[k], hw = 0, probs = 0;
    hwSets(HW).forEach(function (s) { var t = s.mins["tick." + k]; hw += Math.max(hwSpent(s, k), t && !t.del ? +t.m || 0 : 0); probs += hwProbs(s).filter(function (p) { return p.r && p.r !== "stuck" && p.d === k; }).length; });
    var school = !!L && Object.keys(L.by || {}).some(function (s) { return dgHas("g:school", s) && L.by[s] > 0; }) || hwSets(HW).some(function (s) { return s.due === k; }) || plDeadlines(HUB.plan, k, 1).some(function (d) { return d.key === k; });
    return seen[k] = { did: D, read: Math.max(0, (D.polymath || 0) - pmDeepOn(PM, k)), pages: pages[k] || 0, hw: hw, probs: probs, less: less[k] || {}, bed: hlOnTime(H.days[lfAdd(k, 1)], dgBed(k)), train: w || (known > k || known === k && k === todayKey() ? 0 : null),
      ci: !!c && !!(c.ok || c.slip || c.next), school: school, light: dgLight(k) };
  };
}
function dgGoals() { return lfGoals(LIFE).filter(dgIs); }
/* today against one goal, or null on a day it does not ask for */
function dgNow(g, facts) {
  var k = todayKey(), x = LIFE.weeks[dgId(g.id, k)] || {}, d = dgDay(g, LIFE.weeks, k, k, false); if (x.h || d === "met") return { s: d, left: [], parts: [], by: x.by || {}, light: !!x.l };
  return d === "today" ? dgScore(dgRuleOn(g, LIFE.weeks, k), (facts || dgFacts())(k), dgIn(g.ease, k)) : null;
}
function dgSee(g, facts) { var x = dgNow(g, facts); return { x: x, S: dgStats(g, LIFE.weeks, todayKey(), !!x && x.s === "met") }; }

/* ---- writing it down ---- */
/* runs after every save, every minute, after a sync and before Home and Goals are drawn */
function dgTick(quiet) {
  if (!LIFE || lifeHold || saveHold) return false;
  var W = LIFE.weeks, today = todayKey(), now = Date.now(), out = {}, met = [];
  if (dgSetup(LIFE, { open: lifeState() === "open" && !!sync.token && sync.state === "on" && sync.at >= DGU.since, used: Object.keys(progress).length > 0 || Object.keys(plog).some(function (k) { return plog[k].s > 0; }) })) { var f = dgFirst(); LIFE.goals[DG_FIRST] = f.goal; Object.assign(out, f.weeks); }
  var G = lfList(LIFE, "goals").filter(function (g) { return dgIs(g) && g.from <= today; });
  if (G.length) {
    var L = (HUB.gstate.planLog || {})[today]; if (!L || L.e) { try { planLog(weekPlan(now), now); } catch (e) { if (window.console) console.error(e); } }   /* what today asks for, before the work on it moves it */
    if (G.some(function (g) { return g.rule.light; })) [today, lfAdd(today, 1)].forEach(function (k, i) {
      var m = W["l|" + k], on = i ? tiredOn(k) : dgLight(k), p = plog[k] || {};
      if (on && !(m && m.l)) out["l|" + k] = lightDay(k) ? { at: now, l: 1, h: 1 } : { at: now, l: 1 };
      else if (m && m.l && m.h && p.rest > 0 && !lightDay(k)) out["l|" + k] = { at: now, l: 0 };   /* made light by hand, and back */
    });
    Object.assign(W, out); var facts = dgFacts();
    G.forEach(function (g) { var u = dgUpdate(g, W, today, facts); if (u[dgId(g.id, today)]) met.push(g); Object.assign(out, u); });
  }
  if (!Object.keys(out).length) return false;
  Object.assign(W, out); lifeSave();
  if (met.length && !quiet) { toast("<b>Today counts.</b> " + esc(met.map(function (g) { return g.title; }).join(", ")), "goal"); if (!lifeEditing()) { if (view === "home") homeRedraw(); else if (view === "goals") lifeRedraw(); } }
  return true;
}
setTimeout(function () { dgTick(); }, 1200); setInterval(dgTick, 60000);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") dgTick(true); });

/* ---- what the plan and the reminders ask ---- */
/* the day after a miss, for a goal that says never two: a test for the block that would keep it, or null */
function dgLead(key) {
  if (!LIFE || key !== todayKey()) return null; var facts = null, out = null;
  dgGoals().forEach(function (g) { if (out || !g.rule.two || g.from >= key) return; facts = facts || dgFacts(); var s = dgSee(g, facts), p = s.S.yest && s.x && s.x.s === "miss" ? dgSmall(s.x) : null, src = p && dgSource(p.c.src); if (src && src.study) out = p.c; });
  return out && function (b) { return b.kind !== "step" && (out.unit === "lessons" ? b.kind === "lesson" && (out.src === "lessons" || dgHas(out.src, b.skill)) : out.src === "hw" ? b.kind === "homework" : dgHas(out.src, b.skill)); };
}
/* for sb/remind.js: what a day still needs. Bedtime has its own reminder, and it and the check-in are not something an evening reminder can help with */
function dgRemind() {
  var today = todayKey(), facts = dgFacts(), G = dgGoals().filter(function (g) { return dgRuleOn(g, LIFE.weeks, today).conds.some(function (c) { return c.src !== "bed" && c.src !== "ci"; }); });
  return function (k) {
    var L = G.map(function (g) {
      if (dgDay(g, LIFE.weeks, k, today, false) !== (k === today ? "today" : "next")) return null;
      if (!g.to || g.rule.days.k === "n") { var w = dgSee(g, facts).S.weeks.slice(-1)[0]; if (w && k <= lfAdd(w.sun, 6) && w.met >= (g.rule.days.k === "n" ? g.rule.days.n : w.of)) return null; }
      if (k > today) return [g, "Today needs " + dgJoin(dgRuleOn(g, LIFE.weeks, k).conds.map(function (c) { return dgAmount(c); }), g.rule.all ? "and" : "or") + "."];
      var x = dgNow(g, facts); return x && x.s === "miss" ? [g, dgLeft(x).replace(/^./, function (c) { return c.toUpperCase(); }) + "."] : null;
    }).filter(Boolean);
    return L.length ? [L.length > 1 ? L.length + " goals are still open today" : L[0][0].title, L.map(function (x) { return L.length > 1 ? x[0].title + ": " + x[1] : x[1]; }).join(" "), L.length > 1 ? "#/goals" : "#/goals/g/" + L[0][0].id] : null;
  };
}

/* ---- in words ---- */
function dgDate(k, wd) { return plKeyDate(k).toLocaleDateString(undefined, wd ? { weekday: "long", month: "long", day: "numeric" } : { month: "long", day: "numeric" }); }
function dgTodaySay(g, v) {
  if (v.S.soon) return "Starts " + dgDate(g.from); if (g.done) return "Ended " + lifeDay(g.done); if (v.S.over) return "Finished " + dgDate(g.to); if (dgPaused(g)) return "Paused";
  return "Today: " + (!v.x ? "a day off" : v.x.s === "none" && v.x.parts.some(function (p) { return p.c.src === "bed"; }) ? "in bed by " + plFmt((dgBed(todayKey()) + 1440) % 1440) : dgLeft(v.x));
}
function dgCountSay(g, S) { return S.have + " of " + plural(S.goal, "day") + (g.to ? "" : " this week"); }
function dgPaceSay(S) { return S.over ? S.reached ? "target reached" : "target missed" : S.reached ? "target reached" : S.lost ? "target out of reach" : plural(S.left, "miss", "misses") + " left, " + (S.behind ? plural(S.behind, "day") + " behind pace" : "on pace"); }
function dgBar(S) { return '<span class="gb"><i style="width:' + Math.round(100 * Math.min(1, S.goal ? S.have / S.goal : 0)) + '%"></i></span>'; }
/* where to go to do it */
function dgStart(c) {
  var id = c.src, go1 = { study: "#/home", "g:school": "#/school", "g:lang": "#/c/sv", "g:svq": "#/c/sv", "g:games": "#/c/chess", read: "#/polymath", lessons: "#/skills", hw: "#/school", ci: "#/goals/checkin", train: "#/health/training", bed: "#/health/sleep", senior: "#/school", due: "#/calendar/forecast" }[id];
  return go1 || trackHref(id);
}
/* the line on the front page, and the way back in after a miss */
function drawDayLine(p, g, facts) {
  var v = dgSee(g, facts), S = v.S, a = el("a", "gline gday" + (v.x && v.x.s === "met" ? " met" : "")); a.href = "#/goals/g/" + g.id; paint(a, "goal:" + g.id);
  a.innerHTML = '<span class="pg" aria-hidden="true">' + (v.x && v.x.s === "met" ? TICK : lifeGlyph(g.id)) + '</span><span class="gt"><b>' + esc(g.title) + '</b><strong>' + esc(dgTodaySay(g, v)) + "</strong><small>" + (S.soon ? esc(dgSay(g.rule)) : esc(dgCountSay(g, S) + ", " + dgPaceSay(S))) + "</small>" + (S.soon ? "" : dgBar(S)) + "</span>"; p.appendChild(a);
  drawDayAfter(p, g, v, true);
}
/* yesterday was missed: the smallest thing first. Two in a row: said once, with an easier day. A target gone: said plainly, with a new one */
function drawDayAfter(p, g, v, small) {
  if (g.done || v.S.soon || dgPaused(g)) return; var S = v.S, open = v.x && v.x.s === "miss", s = open && g.rule.two && S.yest ? dgSmall(v.x) : null, d = el("div", "gafter"), r = el("div", "row");
  if (s) {
    d.appendChild(el("p", "", S.two ? "<b>Two missed in a row.</b> It happens, and the goal goes on. An easier day is a good way back." : "<b>Yesterday was missed.</b> Start with the smallest part: " + esc(dgAmount(s.c, s.left)) + "."));
    var a = el("a", "act go" + (small ? " sm" : ""), "Start: " + esc(dgAmount(s.c, s.left))); a.href = dgStart(s.c); r.appendChild(a);
    if (S.two && g.rule.light && !v.x.light) r.appendChild(btn("Make today a light day", small ? "sm" : "", function () { lightSet(todayKey(), true); dgTick(true); lifeRedraw(); }));
  }
  if (S.lost) { d.appendChild(el("p", "", "<b>" + plural(S.goal, "day") + (g.to ? "" : " this week") + " can no longer be reached.</b> The most is now " + (S.have + S.room) + (S.have ? ", and the " + S.have + " you have still count." : "."))); if (g.to) { var n = el("a", "act" + (small ? " sm" : ""), "Set a new target"); n.href = "#/goals/edit/" + g.id; r.appendChild(n); } }
  if (r.children.length) d.appendChild(r); if (d.children.length) p.appendChild(d);
}
/* the big card on the Goals page */
function drawDayCard(grid, g, facts) {
  var v = dgSee(g, facts), S = v.S, c = el("section", "gbig gdayc"); paint(c, "goal:" + g.id);
  c.innerHTML = '<div class="gtop"><div class="cg" aria-hidden="true">' + lifeGlyph(g.id) + "</div><span>" + esc(lifeArea(g.area)[1]) + '</span><h2><a href="#/goals/g/' + g.id + '">' + esc(g.title) + "</a></h2>" + (S.soon ? "" : '<div class="gb"><i style="width:' + Math.round(100 * Math.min(1, S.goal ? S.have / S.goal : 0)) + '%"></i></div>') + '<strong class="gnow">' + esc(dgTodaySay(g, v)) + "</strong><b>" + (S.soon ? esc(dgSay(g.rule)) : esc(dgCountSay(g, S) + ". " + dgPaceSay(S).replace(/^./, function (x) { return x.toUpperCase(); }) + ".")) + "</b></div>";
  var b = el("div", "gbody"); if (!S.soon) b.appendChild(dgStrip(g, v)); drawDayAfter(b, g, v); lfSteps(LIFE, g.id).filter(function (s) { return !s.done; }).forEach(function (s) { b.appendChild(lifeStepRow(s)); });
  var r = el("div", "row"); [["#/goals/g/" + g.id, "See every day"], ["#/goals/edit/" + g.id, "Change"]].forEach(function (x) { var a = el("a", "act ghost sm", x[1]); a.href = x[0]; r.appendChild(a); }); b.appendChild(r); c.appendChild(b); grid.appendChild(c);
}

/* ---- the calendar ---- */
/* state: [sign, word]. The sign says it without the colour */
var DG_SHOW = { met: ["✓", "Met"], light: ["◐", "Met on a light day"], miss: ["✕", "Missed"], paused: ["=", "Paused"], none: ["?", "No data yet"], today: ["•", "Today"], next: ["", "Upcoming"], off: ["–", "Not asked for"], rest: ["–", "Not needed"], out: ["", ""] };
function dgShown(g, k, met) { var s = dgDay(g, LIFE.weeks, k, todayKey(), met), x = LIFE.weeks[dgId(g.id, k)] || {}; return s === "met" && x.l ? "light" : s; }
/* the last two weeks in a row of small marks */
function dgStrip(g, v) {
  var d = el("div", "dgs"), today = todayKey(), h = "", say = []; for (var i = 13; i >= 0; i--) { var k = lfAdd(today, -i), s = dgShown(g, k, !!v.x && v.x.s === "met"); if (s === "out") continue; h += '<i class="' + s + '">' + DG_SHOW[s][0] + "</i>"; say.push(lifeDay(k) + " " + DG_SHOW[s][1].toLowerCase()); }
  d.innerHTML = h; d.setAttribute("role", "img"); d.setAttribute("aria-label", "The last days: " + say.join(", ")); return d;
}
function drawDayCal(box, g, met) {
  var end = g.to || lfAdd(lfWeek(todayKey() > g.from ? todayKey() : g.from), 6), today = todayKey(), used = {}, m = g.from.slice(0, 7), list = [];
  while (m <= end.slice(0, 7)) { list.push(m); m = lfAdd(m + "-28", 7).slice(0, 7); }
  if (!g.to) list = list.slice(-6);
  var w = el("div", "dgcal"); list.forEach(function (m) {
    var s = el("section"), h = "<h4>" + plKeyDate(m + "-01").toLocaleDateString(undefined, { month: "long", year: "numeric" }) + '</h4><div class="dgm">' + ["S", "M", "T", "W", "T", "F", "S"].map(function (x) { return '<em aria-hidden="true">' + x + "</em>"; }).join(""); s.innerHTML = h + "</div>"; var grid = s.lastChild, pad = lfWeekday(m + "-01");
    for (var k = m + "-01"; k.slice(0, 7) === m; k = lfAdd(k, 1)) {
      var st = dgShown(g, k, met), x = LIFE.weeks[dgId(g.id, k)] || {}, c = st === "out" ? el("span", "out") : el("button", st + (k === today ? " now" : "")); used[st] = 1; if (pad) { c.style.gridColumnStart = pad + 1; pad = 0; }
      c.innerHTML = "<b>" + +k.slice(8) + "</b>" + (st === "out" ? "" : "<i aria-hidden=\"true\">" + DG_SHOW[st][0] + "</i>" + (x.h ? "<u aria-hidden=\"true\"></u>" : ""));
      if (st !== "out") { c.type = "button"; c.id = "dg_" + k; c.setAttribute("aria-label", dgDate(k, true) + ": " + DG_SHOW[st][1] + (x.h ? ", set by hand" : "")); c.setAttribute("aria-pressed", DGU.sel === k); (function (k) { c.onclick = function () { DGU.sel = DGU.sel === k ? "" : k; lifeRedraw("dg_" + k); }; })(k); }
      grid.appendChild(c);
    }
    w.appendChild(s);
  });
  box.appendChild(w);
  box.appendChild(el("div", "dgkey", Object.keys(DG_SHOW).filter(function (s) { return s !== "out" && (used[s] || s === "met" || s === "miss" || s === "light" && g.rule.light); }).map(function (s) { return '<span><i class="' + s + '" aria-hidden="true">' + DG_SHOW[s][0] + "</i>" + DG_SHOW[s][1] + "</span>"; }).join("") + '<span><i class="hand" aria-hidden="true"><u></u></i>Set by hand</span>'));
}
/* one day: what it was, why, and the way to correct it */
function dgWhy(by) {
  return Object.keys(by || {}).map(function (id) { var p = id.split("."), n = by[id], name = p[0] === "hw" ? "homework" : p[0] === "polymath" ? "reading" : p[0] === "s63" ? "Series 63" : trackName(p[0]); return p[1] === "pages" ? plural(n, "page") : p[1] === "probs" ? plural(n, "homework problem") : p[1] === "lessons" ? plural(n, "lesson") + " in " + name : Math.round(n) + " min of " + name; }).join(", ");
}
function drawDayOne(box, g, k, facts) {
  var W = LIFE.weeks, x = W[dgId(g.id, k)] || {}, today = todayKey(), now = k === today ? dgNow(g, facts) : null, s = dgShown(g, k, !!now && now.s === "met"), p = el("div", "dgone"), r = el("div", "row"), rule = x.r && W["r|" + x.r] ? dgRule(W["r|" + x.r].r) : dgRuleOn(g, W, k), by = dgWhy(x.by || now && now.by), one = function (h) { p.appendChild(el("p", "", h)); };
  p.setAttribute("role", "status"); p.innerHTML = "<h4>" + dgDate(k, true) + "</h4><b>" + DG_SHOW[s][1] + (x.h ? ", set by hand" : "") + "</b>";
  if (k === today && now && s === "today") one(esc(dgLeft(now).replace(/^./, function (c) { return c.toUpperCase(); })) + "." + (by ? " So far: " + esc(by) + "." : ""));
  else if (by) one((s === "miss" ? "Done that day: " : "Counted: ") + esc(by) + ".");
  else if (s === "miss" && rule.conds.length === 1 && rule.conds[0].src === "bed") one("Asleep more than " + HL_LATE + " minutes after the bedtime in your plan."); else if (s === "miss") one("Nothing that this rule asks for was logged."); else if (s === "none") one("Nothing has come from WHOOP for this day. It is scored once it does, or you can set it yourself."); else if (s === "off") one("Nothing was asked that day."); else if (s === "paused") one("The goal was paused, so the day counts neither way.");
  if (s !== "next" && s !== "paused") { one("<small>" + (x.l || now && now.light ? "A light day. " : "") + (x.e ? "An easier week. " : "") + (x.s && !x.p && rule.conds.some(function (c) { return c.plan; }) && !x.h ? "No schoolwork was planned or due. " : "") + "The rule that day: " + esc(dgSay(rule)) + "</small>"); }
  if (k <= today && s !== "paused") {
    if (x.h) r.appendChild(btn("Undo: go back to what was logged", "ghost sm", function () { W[dgId(g.id, k)] = dgUndoHand(W, g.id, k, Date.now()); lifeSave(); dgTick(true); lifeRedraw("dg_" + k); }));
    else { var is = s === "met" || s === "light"; r.appendChild(btn(is ? "Mark this day as missed" : "I did it, away from Ascend", "ghost sm", function () { W[dgId(g.id, k)] = dgByHand(W, g.id, k, is ? "miss" : "met", Date.now()); lifeSave(); lifeRedraw("dg_" + k); })); }
    p.appendChild(r);
  }
  box.appendChild(p);
}

/* ---- the goal's page ---- */
function drawDayPage(box, g) {
  dgTick(true); g = LIFE.goals[g.id]; var facts = dgFacts(), v = dgSee(g, facts), S = v.S, today = todayKey(), met = !!v.x && v.x.s === "met", steps = lfSteps(LIFE, g.id); paint(box, "goal:" + g.id); box.classList.add("tinted");
  box.innerHTML = '<div class="crumbs"><a href="#/goals">Goals</a><span>›</span>' + esc(g.title) + '</div><div class="vhead"><div class="cg" aria-hidden="true">' + lifeGlyph(g.id) + "</div><div><h1>" + esc(g.title) + "</h1><p>" + esc(dgSay(g.rule)) + "</p></div></div>";
  var top = el("section", "dgtop" + (met ? " met" : "")); top.innerHTML = '<div class="dgbig"><b>' + S.have + "</b><span>of " + plural(S.goal, "day") + (g.to ? "" : "<br>this week") + "</span></div><div class=\"dgsay\"><h2>" + esc(dgTodaySay(g, v)) + "</h2>" + (S.soon ? "<p>" + plural(S.goal, "day") + " of " + S.days + " by " + (g.to ? dgDate(g.to) : "the end of each week") + ", so " + plural(S.left, "miss", "misses") + " are fine. Nothing counts before it starts.</p>" : "<p>" + esc(dgPaceSay(S).replace(/^./, function (c) { return c.toUpperCase(); })) + ".</p>") + dgBar(S) +
    '<small>' + [S.run > 1 ? plural(S.run, "day") + " in a row now" : "", g.to ? "" : plural(S.met, "day") + " met since " + dgDate(g.from), S.light ? plural(S.light, "light day") : "", S.goal < g.target && g.to ? "the target went from " + g.target + " to " + S.goal + " for days that were paused or asked nothing" : ""].filter(Boolean).join(" · ") + "</small></div>"; box.appendChild(top);
  drawDayAfter(top, g, v);
  var cal = el("section", "panel dgpanel"); cal.innerHTML = '<div class="sech2"><h3>Every day</h3><span>tap one to see why</span></div>'; if (DGU.sel && dgShown(g, DGU.sel, met) !== "out") drawDayOne(cal, g, DGU.sel, facts); drawDayCal(cal, g, met); box.appendChild(cal);
  if (!g.to && S.weeks.length > 1) { var wk = el("section", "panel"); wk.style.marginTop = "18px"; wk.innerHTML = '<div class="sech2"><h3>Week by week</h3></div><div class="gweeks">' + S.weeks.slice(-8).map(function (x) { return '<div><b>' + x.met + '</b><span><i class="' + (x.met >= x.of ? "met" : "") + '" style="height:' + Math.round(100 * x.met / 7) + '%"></i></span><small>' + worldDate(x.sun) + "</small></div>"; }).join("") + "</div>"; box.appendChild(wk); }
  var r = el("div", "row"); r.style.marginTop = "18px"; function link(h, t) { var a = el("a", "act ghost", t); a.href = h; r.appendChild(a); }
  link("#/goals/edit/" + g.id, "Change"); link("#/goals/new/copy/" + g.id, "Duplicate");
  if (!g.done && !S.soon && !S.over) r.appendChild(btn(dgPaused(g) ? "Start again" : "Pause", "ghost", function () { var on = !dgPaused(g); lifePut("goals", g.id, { pauses: dgPause(g, today, on) }); toast(on ? "<b>Paused.</b> Days count neither way until you start again." : "<b>Back on.</b> Today counts.", ""); lifeRedraw(); }));
  r.appendChild(btn(g.done ? "Open it again" : "End goal", "ghost", function () { lifePut("goals", g.id, g.done ? { done: "", pauses: dgReopen(g, today) } : { done: today }); lifeRedraw(); })); box.appendChild(r);
  if (steps.length) { var b = el("section", "panel"); b.style.marginTop = "18px"; b.innerHTML = '<div class="sech2"><h3>Steps</h3></div>'; steps.forEach(function (s) { b.appendChild(lifeStepRow(s)); }); box.appendChild(b); }
  if (g.kind !== "days" && LIFE_KINDS.some(function (k) { return k[0] === g.kind; }) && g.on < g.from) drawGoalWeeks(box, g, lfWeek(lfAdd(g.from, -1)), "Before it counted days");
}

/* ============================================================ MAKING ONE ============================================================ */
/* what to start from */
function drawDayPick(box) {
  lifeBack(box, "New goal", "Start from one of these and save it as it is, or change anything first. Each day is a yes or a no, from what you already log.");
  dgMany(box); var g = el("div", "dgt");
  dgTemplates().forEach(function (t) { var a = el("a", "", "<b>" + esc(t[1]) + "</b><span>" + esc(t[2]) + "</span><small>" + esc(dgSay(t[3].rule)) + "</small>"); a.href = "#/goals/new/days/" + t[0]; a.style.setProperty("--tc", "var(--k-" + ({ learning: "sv", body: "he", life: "life" }[t[3].area]) + ")"); g.appendChild(a); });
  var own = el("a", "own", "<b>Build my own</b><span>Choose what counts, on which days, and how many days to hit.</span>"); own.href = "#/goals/new/days"; g.appendChild(own); box.appendChild(g);
  box.appendChild(el("p", "pnote", 'Rather count something else? <a href="#/goals/new/steps">Steps to tick off, lessons a week or study minutes a week</a>.'));
}
function dgMany(box) { var n = dgGoals().filter(function (g) { return !dgPaused(g); }).length; if (n >= 3) box.appendChild(el("p", "dgmany", "<b>You have " + n + " of these going.</b> Finishing or pausing one first makes the next one easier to keep. You can still add it.")); }

/* f: what the form holds: { title, area, from, to, target, rule }. g: the goal being changed */
function drawDayForm(box, g, start) {
  var today = todayKey(), old = g && dgIs(g), begun = old && g.from <= today, f = DGU.form = Object.assign({ title: "", area: "learning", from: today, to: "", target: 5, rule: dgRule({ conds: [{ src: "sv", amt: 10, unit: "min" }] }) }, JSON.parse(JSON.stringify(start || {}))), lit = f.rule.light || { src: f.rule.conds[0].src, amt: 5, unit: f.rule.conds[0].unit }, days = f.rule.days, wd = days.on || [1, 2, 3, 4, 5], per = days.n || 4;
  lifeBack(box, g ? old ? "Change goal" : "Count it by days" : "New goal", begun ? "A new rule counts from today on. The days before keep the result they have." : g ? "It keeps its title and its history. Days count from the day it starts." : ""); if (!g) dgMany(box);
  var form = el("form", "panel lform dgf"), title = lifeInput("Practice Swedish", f.title, 90), area = lifeSelect(LIFE_AREAS, f.area), two = el("div", "grid2"); form.appendChild(lifeField("gtitle", "Goal", title)); two.appendChild(lifeField("garea", "Part of life", area)); form.appendChild(two); title.oninput = function () { f.title = title.value; }; area.onchange = function () { f.area = area.value; };
  function part(name) { var s = el("fieldset", "", "<legend>" + name + "</legend>"); form.appendChild(s); return s; }
  function num(v, max, label, fn) { var i = el("input"); i.type = "number"; i.inputMode = "numeric"; i.min = 1; i.max = max; i.value = v; i.setAttribute("aria-label", label); i.oninput = function () { fn(Math.max(1, Math.round(+i.value) || 1)); say(); }; return i; }
  function pick(opts, v, label, fn) { var s = lifeSelect(opts, v); s.setAttribute("aria-label", label); s.onchange = function () { fn(s.value); }; return s; }
  function check(on, label, fn) { var l = el("label", "dgck"), i = el("input"); i.type = "checkbox"; i.checked = on; i.onchange = function () { fn(i.checked); }; l.appendChild(i); l.appendChild(el("span", "", label)); return l; }
  var SRC = dgSources();
  /* source, amount and unit. Only the units that make sense, and no amount for a yes or no */
  function condRow(c, id, redraw) {
    var r = el("div", "dgc"), src = pick(SRC.map(function (s) { return [s.id, s.n]; }), c.src, "What counts", function (v) { c.src = v; var s = dgSource(v); if (s.units.indexOf(c.unit) < 0) { c.unit = s.units[0]; c.amt = c.unit === "min" || c.unit === "pages" ? 10 : 1; } if (!dgHas("g:school", dgKeyOf(v))) delete c.plan; redraw(); }); src.id = id; r.appendChild(src); var s = dgSource(c.src);
    if (!dgOnce(c.unit)) { r.appendChild(num(c.amt, 600, "How much", function (v) { c.amt = v; })); r.appendChild(s.units.length > 1 ? pick(s.units.map(function (u) { return [u, DG_UNITS[u]]; }), c.unit, "Unit", function (v) { c.unit = v; c.amt = v === "min" || v === "pages" ? 10 : 1; redraw(); }) : el("span", "dgu", DG_UNITS[c.unit])); }
    return r;
  }
  var P1 = part("What counts"), P2 = part("Which days"), P3 = part("Dates and target"), P4 = part("When a day is hard"), out = el("div", "dgout"); out.setAttribute("aria-live", "polite"); form.appendChild(out);
  function clear(p) { while (p.children.length > 1) p.removeChild(p.lastChild); }
  function what(focus) {
    clear(P1); if (f.rule.conds.length > 1) P1.appendChild(pick([["1", "All of these, on the same day"], ["", "Any one of these"]], f.rule.all ? "1" : "", "How they join", function (v) { f.rule.all = !!v; say(); }));
    f.rule.conds.forEach(function (c, i) {
      var r = condRow(c, "gc" + i, function () { what("gc" + i); }); if (f.rule.conds.length > 1) { var x = el("button", "tdel", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove this condition"); x.onclick = function () { f.rule.conds.splice(i, 1); what("gc0"); }; r.appendChild(x); } P1.appendChild(r);
      if (dgHas("g:school", dgKeyOf(c.src))) P1.appendChild(check(!!c.plan, "Only on days when schoolwork is planned or due", function (on) { if (on) c.plan = 1; else delete c.plan; say(); }));
    });
    if (f.rule.conds.length < 6) P1.appendChild(btn("Add another condition", "ghost sm", function () { f.rule.conds.push({ src: "study", amt: 10, unit: "min" }); what("gc" + (f.rule.conds.length - 1)); })); if (focus && $(focus)) $(focus).focus({ preventScroll: true }); say();
  }
  function when(focus) {
    clear(P2); var k = f.rule.days.k, s = pick([["every", "Every day"], ["wd", "On chosen weekdays"], ["n", "A number of days a week"]], k, "Which days", function (v) { var was = dgPerWeek(dgRule(f.rule)); f.rule.days = v === "wd" ? { k: v, on: wd } : v === "n" ? { k: v, n: per } : { k: v }; if (!f.to) f.target = Math.max(1, Math.min(dgPerWeek(dgRule(f.rule)), v === "n" ? 7 : Math.round(f.target * dgPerWeek(dgRule(f.rule)) / was))); when("gdays"); aim(); hard(); }); s.id = "gdays"; P2.appendChild(s);
    if (k === "wd") { var ch = el("div", "chips"); ch.setAttribute("role", "group"); ch.setAttribute("aria-label", "Weekdays"); PL_DAYS_SHORT.forEach(function (n, d) { var b = el("button", "chip", n); b.type = "button"; b.id = "gwd" + d; b.setAttribute("aria-pressed", wd.indexOf(d) >= 0); b.onclick = function () { var next = wd.indexOf(d) >= 0 ? wd.filter(function (x) { return x !== d; }) : wd.concat([d]).sort(); if (!next.length) return; wd = f.rule.days.on = next; if (!f.to) f.target = Math.min(f.target, wd.length); when("gwd" + d); aim(); }; ch.appendChild(b); }); P2.appendChild(ch); }
    if (k === "n") { var r = el("div", "dgc"); r.appendChild(num(per, 6, "Days a week", function (v) { per = f.rule.days.n = Math.min(6, v); if (!f.to) f.target = per; aim(); })); r.appendChild(el("span", "dgu", "days a week, any days")); P2.appendChild(r); }
    if (focus && $(focus)) $(focus).focus({ preventScroll: true }); say();
  }
  var from = el("input"), to = el("input"), tg = el("input"), ft, note = el("p", "pnote dgnote"); from.type = to.type = "date"; tg.type = "number"; tg.min = 1; tg.inputMode = "numeric"; from.value = f.from; to.value = f.to; from.disabled = begun; if (!begun) from.min = today;
  var g3 = el("div", "grid2 dg3"); g3.appendChild(lifeField("gfrom", begun ? "Started" : "Starts", from)); g3.appendChild(lifeField("gto", "Ends (optional)", to)); ft = lifeField("gtarget", "", tg); g3.appendChild(ft); P3.appendChild(g3); P3.appendChild(note);
  function total() { return f.to ? dgSpan(dgRule(f.rule), f.from, f.to) : dgPerWeek(dgRule(f.rule)); }
  function aim() { var n = Math.max(1, total()); f.target = Math.max(1, Math.min(n, f.target)); tg.value = f.target; tg.max = n; aimSay(); }
  function aimSay() { var n = total(), bad = f.to && f.to < f.from; ft.querySelector("label").textContent = f.to ? "Days to hit" : "Days to hit each week"; ft.hidden = !f.to && f.rule.days.k === "n"; note.textContent = bad ? "The end is before the start." : f.to ? plural(n, "day") + " in all, so " + plural(Math.max(0, n - f.target), "miss", "misses") + " allowed." : f.rule.days.k === "n" ? "No end date: each week is counted by itself." : "No end date: each week is counted by itself, with " + plural(Math.max(0, n - f.target), "miss", "misses") + " allowed out of " + plural(n, "day") + "."; }
  from.onchange = function () { f.from = from.value || today; aim(); say(); }; tg.oninput = function () { f.target = Math.max(1, Math.min(Math.max(1, total()), Math.round(+tg.value) || 1)); aimSay(); }; tg.onblur = function () { tg.value = f.target; };
  to.onchange = function () { var was = total(), n; f.to = to.value; n = total(); f.target = Math.max(1, Math.round(f.target * n / Math.max(1, was))); aim(); say(); };   /* the same share of the days */
  function hard(focus) {
    clear(P4); var on = check(!!f.rule.light, "A smaller minimum on light days: a game, travel, low recovery, or the day after a drained one", function (x) { f.rule.light = x ? lit : null; hard("glight"); }); on.querySelector("input").id = "glight"; P4.appendChild(on);
    if (f.rule.light) P4.appendChild(condRow(f.rule.light, "glsrc", function () { hard("glsrc"); }));
    if (f.rule.days.k !== "n") P4.appendChild(check(!!f.rule.two, "Never miss two in a row: after a miss, the smallest part comes first the next day", function (x) { f.rule.two = x; say(); })); if (focus && $(focus)) $(focus).focus({ preventScroll: true }); say();
  }
  /* the rule in a sentence, and what the last two weeks would have been */
  var facts = dgFacts(), W14 = {};
  function say() {
    var R = dgRule(f.rule), h = "", n = 0, all = 0, words = [];
    for (var i = 14; i > 0; i--) { var k = lfAdd(today, -i), s = "off"; if (dgAsks(R, k)) { var x = dgScore(R, facts(k)); s = x.s === "met" && x.light ? "light" : x.s === "miss" && R.days.k === "n" ? "rest" : x.s; } if (s === "met" || s === "light") n++; if (s !== "off" && s !== "none") all++; words.push(dgDate(k) + " " + DG_SHOW[s][1].toLowerCase()); h += '<div><i class="' + s + '">' + DG_SHOW[s][0] + "</i><small>" + plKeyDate(k).toLocaleDateString(undefined, { weekday: "narrow" }) + "</small></div>"; }
    out.innerHTML = "<p class=\"dgrule\">" + esc(dgSay(R)) + '</p><h4>Preview: the last 14 days</h4><div class="dgs wide" role="img" aria-label="' + esc(words.join(", ")) + '">' + h + '</div><p class="pnote">It would have been met on ' + n + " of " + plural(all, "day") + ". This is only a preview: these days do not count.</p>";
  }
  what(); when(); hard(); aim();
  var r = el("div", "row"), save = btn(g ? "Save" : "Add goal", "go", null); save.type = "submit"; r.appendChild(save); var c = el("a", "act ghost", "Cancel"); c.href = g ? "#/goals/g/" + g.id : "#/goals"; r.appendChild(c);
  if (g) { var d = btn("Remove goal", "danger", function () { if (!d.dataset.armed) { d.dataset.armed = "1"; d.textContent = "Its days go too. Click again"; return; } lifePut("goals", g.id, { del: true }); go("#/goals"); }); r.appendChild(d); } form.appendChild(r);
  form.onsubmit = function (e) {
    e.preventDefault(); if (!f.title.trim()) { title.focus(); return; } if (f.to && f.to < f.from) { to.focus(); return; } if (f.to && !begun && total() < 1) { to.focus(); return; }
    if (begun) dgTick(true);   /* the days so far, by the rule they were lived under */
    var x = dgSaved(Object.assign({}, f, { title: f.title.trim(), target: !f.to && f.rule.days.k === "n" ? f.rule.days.n : f.target }), g && LIFE.goals[g.id], todayKey()); Object.keys(x.weeks).forEach(function (k) { if (!LIFE.weeks[k]) LIFE.weeks[k] = x.weeks[k]; });
    var id = g ? g.id : lifeId(); lifePut("goals", id, Object.assign(x.goal, g ? {} : { ord: Date.now() })); dgTick(true); toast(g ? "<b>Saved.</b>" : "<b>Goal added.</b> It counts by itself from what you log.", "goal"); DGU.sel = ""; go("#/goals/g/" + id);
  };
  box.appendChild(form); if (!g && !f.title) title.focus();
}
/* #/goals/new and what is behind it, and #/goals/edit for this type. True when it drew the page */
function drawDayRoute(box, parts) {
  var g = LIFE.goals[parts[1]], t;
  if (parts[0] === "edit" && g && !g.del && (dgIs(g) || parts[2] === "days")) { drawDayForm(box, g, dgIs(g) ? { title: g.title, area: g.area, from: g.from, to: g.to, target: g.target, rule: dgRule(g.rule) } : dgGuess(g)); return true; }
  if (parts[0] !== "new") return false;
  if (!parts[1]) { drawDayPick(box); return true; }
  if (parts[1] === "sleep") parts = ["new", "days", "sleep"];   /* the health page offers it */
  if (parts[1] === "days") { t = dgTemplates().filter(function (x) { return x[0] === parts[2]; })[0]; drawDayForm(box, null, t && t[3]); return true; }
  if (parts[1] === "copy" && dgIs(LIFE.goals[parts[2]])) { t = LIFE.goals[parts[2]]; var day = todayKey(), up = t.from > day; drawDayForm(box, null, { title: t.title, area: t.area, from: up ? t.from : day, to: t.to >= day ? t.to : "", target: t.to && t.to < day ? 5 : t.target, rule: dgRule(t.rule) }); return true; }
  return false;
}
/* the Sunday reset: last week's days, and after a short week an easier one, never catching up */
function drawDayReset(b, g, week) {
  var today = todayKey(), S = dgSee(g).S, w = S.weeks.filter(function (x) { return x.sun === week; })[0]; if (!w || g.from > lfAdd(week, 6)) return "New this week";
  var want = g.to ? Math.round(w.of * S.goal / Math.max(1, S.days)) : w.of, end = lfAdd(lfWeek(today), 6);
  if (dgIn(g.ease, today)) b.appendChild(el("p", "pnote", "<b>This week is an easier one</b>, until " + dgDate(end) + ": " + esc(g.rule.light ? dgAmount(dgRule(g.rule).light) + " is enough each day." : "half of each amount is enough.")));
  else if (w.met < want && !g.done && !S.over && !dgPaused(g)) { b.appendChild(el("p", "pnote", "A short week. There is nothing to catch up on. An easier week can help: " + esc(g.rule.light ? dgAmount(dgRule(g.rule).light) + " each day is enough." : "half of each amount is enough."))); b.appendChild(btn("Make this week easier", "sm", function () { lifePut("goals", g.id, { ease: (g.ease || []).concat([[today, end]]) }); lifeRedraw(); })); }
  return "Last week: " + w.met + " of " + plural(w.of, "day");
}
