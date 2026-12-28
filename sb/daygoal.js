/* ============================================================
   DAYS I DO SOMETHING: a goal scored yes or no each day, from what was done
   A goal of this type is an ordinary goal (sb/life.js) with a `rule`:
     { ..., kind: "days", from, to (or ""), target, rule, vers: [[day, rule id]], pauses: [[from, to or ""]], ease: [[from, to]] }
     rule: { all: true or false (any), conds: [cond], light: { src, amt, unit } or null, days: { k: "every" } | { k: "wd", on: [0..6] } | { k: "n", n: 4 }, two: true }
     cond: { src, amt, unit, plan: 1 when it is asked for only on days with schoolwork planned or due }
     target: days to hit by `to`; with no end date, days to hit each week
   It is the `rule` that makes the type, not `kind`: an older version of the app may change the kind of a goal it does not know,
   and it keeps every field it has never heard of.
   Results are kept in LIFE.weeks, one small record each, because older versions already merge that part record by record:
     "d|<goal>|<day>"  { at, s: "met" | "miss" | "off", l: 1 on a light day, e: 1 in an easier week, p: 1 when school was planned, r: rule id, by: { source: amount }, h: 1 by hand, was }
     "r|<id>"          { at: 1, r: the rule }     named by its own content, so two devices never disagree about one
     "l|<day>"         { at, l: 1 }               a light day, seen on the device that knew why. The reason is never saved
     "s|<name>"        { at: 1 }                  a one-time setup that has run
   A record's `at` is its day plus a rank, not the time it was written, so the newest-wins merge every version already has
   can turn a miss into a met day and never the other way round. A day set by hand carries the real time, which is later than any rank.
   Pure functions: today and the facts of a day are passed in. A day's facts:
     { did: { track: minutes }, read: minutes, pages, hw: minutes, probs, less: { course: n }, bed: true | false | null (the night after the day, so it is known the next morning), train: n | null, ci: true | false, school: planned or due, light }
   ============================================================ */
/* every track: id, name, what it is called in minutes ("10 min of ..."), the keys it has in dayDid(), the groups it is in, and its course when it has lessons.
   A new track joins with one line here. One that has no line yet still counts in "any study" */
var DG_TRACKS = [
  { id: "sv", n: "Swedish", in: ["lang", "svq"], course: "sv" }, { id: "he", n: "Hebrew", in: ["lang"], course: "he" }, { id: "es", n: "Spanish", in: ["lang"], course: "es" },
  { id: "quant", n: "Quant", in: ["svq"], course: "quant" }, { id: "poker", n: "Poker", in: ["games"] }, { id: "chess", n: "Chess", in: ["games"], course: "chess" },
  { id: "math250", n: "MATH 250", keys: ["school:math250"], in: ["school"], course: "math250" }, { id: "stat455", n: "STAT 455", keys: ["school:stat455"], in: ["school"], course: "stat455" },
  { id: "s63", n: "Series 63", keys: ["s63", "project:s63"], in: ["school"], course: "s63" }, { id: "senior", n: "Senior project", keys: ["project:senior"], in: ["school"] }, { id: "due", n: "Assignments", in: ["school"] }
];
var DG_GROUPS = [["study", "Any study", "any study"], ["g:school", "School", "school"], ["g:lang", "Languages", "languages"], ["g:games", "Poker or chess", "poker or chess"], ["g:svq", "Swedish or Quant", "Swedish or Quant"]];
var DG_UNITS = { min: "minutes", pages: "pages", lessons: "lessons", probs: "problems", night: "night", workouts: "workouts", evening: "check-in" };

function dgIs(g) { return !!g && !!g.rule && typeof g.rule === "object" && Array.isArray(g.rule.conds); }
function dgSchoolKey(k) { return /^(school:|project:|s63$|due$)/.test(k); }   /* a course added later is school without a line above */
/* the list to choose from: { id, n: its name, of: "min of ...", units: only the ones that make sense, study: its minutes come from the plan's tracks } */
function dgSources() {
  return DG_GROUPS.map(function (g) { return { id: g[0], n: g[1], of: g[2], units: ["min"], study: true }; }).concat(
    [{ id: "read", n: "Reading", of: "reading", units: ["pages", "min"], study: true }, { id: "lessons", n: "Lessons passed, any course", of: "", units: ["lessons"], study: true }, { id: "hw", n: "Homework", of: "homework", units: ["min", "probs"], study: true }],
    DG_TRACKS.map(function (t) { return { id: t.id, n: t.n, of: t.n, units: t.course ? ["min", "lessons"] : ["min"], study: true }; }),
    [{ id: "bed", n: "In bed on time (WHOOP)", of: "", units: ["night"] }, { id: "train", n: "A workout (WHOOP)", of: "", units: ["workouts"] }, { id: "ci", n: "The evening check-in", of: "", units: ["evening"] }]);
}
function dgSource(id) { return dgSources().filter(function (s) { return s.id === id; })[0] || null; }
function dgOnce(unit) { return unit === "night" || unit === "evening"; }   /* done or not: no amount to choose */
/* does a track's minutes count for this source? */
function dgHas(src, key) {
  if (src === "study") return true; if (src === "g:school") return dgSchoolKey(key); if (src === "read") return key === "polymath"; if (src === "hw") return key.indexOf("school:") === 0;
  return DG_TRACKS.some(function (t) { return (t.id === src || src.indexOf("g:") === 0 && t.in.indexOf(src.slice(2)) >= 0) && (t.keys || [t.id]).indexOf(key) >= 0; });
}

/* ---- rules ---- */
function dgInt(x, lo, hi) { x = Math.round(+x); return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo; }
function dgCond(c) {
  c = c || {}; var s = dgSource(c.src) || dgSource("study"), u = s.units.indexOf(c.unit) >= 0 ? c.unit : s.units[0], out = { src: s.id, amt: dgOnce(u) ? 1 : dgInt(c.amt, 1, u === "min" ? 600 : u === "pages" ? 300 : 40), unit: u };
  if (c.plan && dgHas("g:school", dgKeyOf(s.id))) out.plan = 1;
  return out;
}
function dgKeyOf(src) { var t = DG_TRACKS.filter(function (x) { return x.id === src; })[0]; return src === "g:school" || src === "hw" ? "due" : t ? (t.keys || [t.id])[0] : ""; }
function dgRule(r) {
  r = r || {}; var d = r.days || {}, on = Array.isArray(d.on) ? d.on.map(Number).filter(function (x, i, a) { return x >= 0 && x <= 6 && a.indexOf(x) === i; }).sort() : [];
  var days = d.k === "wd" && on.length && on.length < 7 ? { k: "wd", on: on } : d.k === "n" && +d.n < 7 ? { k: "n", n: dgInt(d.n, 1, 6) } : { k: "every" };
  return { all: r.all !== false, conds: (r.conds && r.conds.length ? r.conds : [{ src: "study", amt: 10, unit: "min" }]).slice(0, 6).map(dgCond), light: r.light ? dgCond({ src: r.light.src, amt: r.light.amt, unit: r.light.unit }) : null, days: days, two: !!r.two && days.k !== "n" };
}
function dgText(x) { return x === null || typeof x !== "object" ? JSON.stringify(x) : Array.isArray(x) ? "[" + x.map(dgText).join() + "]" : "{" + Object.keys(x).filter(function (k) { return x[k] !== undefined; }).sort().map(function (k) { return k + ":" + dgText(x[k]); }).join() + "}"; }
function dgRid(rule) { var s = dgText(rule), a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = (a * 33 ^ s.charCodeAt(i)) >>> 0; b = (b * 31 + s.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); }

/* ---- days ---- */
function dgAdd(k, n) { var p = k.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2] + n, 12); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function dgWd(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12).getDay(); }
function dgSun(k) { return dgAdd(k, -dgWd(k)); }
function dgIn(list, k) { return (Array.isArray(list) ? list : []).some(function (p) { return p && k >= p[0] && (!p[1] || k <= p[1]); }); }
function dgPaused(g) { return (g.pauses || []).some(function (p) { return p && !p[1]; }); }
function dgAsks(rule, k) { return rule.days.k !== "wd" || rule.days.on.indexOf(dgWd(k)) >= 0; }
function dgRid0(g, k) { var id = ""; (g.vers || []).forEach(function (v) { if (!id || v[0] <= k) id = v[1]; }); return id; }
/* the rule in force on a day, from the ones kept */
function dgRuleOn(g, W, k) { var id = dgRid0(g, k), x = W["r|" + id]; return dgRule(x && x.r || g.rule); }
/* the last day that can count */
function dgLast(g) { return g.done && (!g.to || g.done < g.to) ? g.done : g.to || ""; }

/* ---- scoring ---- */
/* what a source has on a day: { v: amount, by: { track: amount } }, or null with no data. One condition counts a minute once: its tracks do not overlap */
function dgHave(c, F) {
  var by = {}, v = 0, did = F.did || {}, less = F.less || {};
  function put(k, n) { if (n > 0) { by[k] = Math.round(n * 10) / 10; v += n; } }
  if (c.src === "bed") return F.bed == null ? null : { v: F.bed ? 1 : 0, by: {} };
  if (c.src === "train") return F.train == null ? null : { v: F.train, by: {} };
  if (c.src === "ci") return { v: F.ci ? 1 : 0, by: {} };
  if (c.unit === "pages") put("polymath", F.pages || 0);
  else if (c.unit === "probs") put("hw", F.probs || 0);
  else if (c.unit === "lessons") { if (c.src === "lessons") Object.keys(less).forEach(function (k) { put(k, less[k]); }); else { var t = DG_TRACKS.filter(function (x) { return x.id === c.src; })[0]; put(t.course, less[t.course] || 0); } }
  else if (c.src === "read") put("polymath", F.read || 0);
  else if (c.src === "hw") put("hw", F.hw || 0);
  else Object.keys(did).forEach(function (k) { if (dgHas(c.src, k)) put(k, did[k]); });
  return { v: v, by: by };
}
function dgPart(c, F) { var h = dgHave(c, F), v = h ? h.v : 0, ok = !!h && v >= c.amt - 0.05; return { c: c, none: !h, v: v, by: h ? h.by : {}, ok: ok, left: ok ? 0 : Math.max(1, Math.ceil(c.amt - v - 0.05)) }; }
/* half of each amount, for an easier week without a light rule */
function dgHalf(rule) { return Object.assign({}, rule, { conds: rule.conds.map(function (c) { return Object.assign({}, c, { amt: Math.max(1, Math.ceil(c.amt / 2)) }); }) }); }
/* one day against one rule, and the only place where it is decided: { s: "met" | "miss" | "off" (nothing was asked) | "none" (no data yet), light, parts, left: what would do it, by }.
   easy: the day is in an easier week */
function dgScore(rule, F, easy) {
  var light = !!rule.light && !!(F.light || easy), out = { s: "miss", light: light, by: {}, parts: [], left: [] };
  function keep(p) { Object.keys(p.by).forEach(function (k) { out.by[p.c.unit === "min" ? k : k + "." + p.c.unit] = p.by[k]; }); }
  if (easy && !rule.light) rule = dgHalf(rule);
  var parts = rule.conds.filter(function (c) { return !c.plan || F.school; }).map(function (c) { return dgPart(c, F); }), ok = parts.filter(function (p) { return p.ok; }), none = parts.some(function (p) { return p.none; });
  var full = parts.length && (rule.all ? ok.length === parts.length : ok.length > 0), l = light ? dgPart(rule.light, F) : null;
  out.parts = l && !full ? [l] : parts;
  if (full || l && l.ok) { out.s = "met"; out.parts.forEach(keep); return out; }
  if (!parts.length && !l) { out.s = "off"; return out; }
  if (l ? l.none : none && !(rule.all && parts.some(function (p) { return !p.ok && !p.none; }))) out.s = "none";
  out.parts.forEach(keep); out.left = out.parts.filter(function (p) { return !p.ok; });
  if (!l && !rule.all) out.left = out.left.sort(function (a, b) { return a.left / a.c.amt - b.left / b.c.amt; }).slice(0, 1);
  return out;
}

/* ---- the record of each finished day ---- */
var DG_RANK = { off: 1, miss: 3, met: 5 };
function dgStamp(k, s, l) { var p = k.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) - 864e5 + (DG_RANK[s] || 0) + (l ? 1 : 0); }
function dgId(gid, k) { return "d|" + gid + "|" + k; }
/* everything there is to write down now: { record id: record }. facts(day) is asked only for days still open to change.
   A day is judged once: later it keeps its light day, its school and its rule, and only more work can change it, from missed to met */
function dgUpdate(g, W, today, facts) {
  var out = {}, last = dgLast(g); if (!dgIs(g) || g.del || !g.from) return out;
  var stop = last && last < today ? last : today;
  for (var k = g.from; k <= stop; k = dgAdd(k, 1)) {
    var id = dgId(g.id, k), was = W[id]; if (was && (was.h || was.s === "met") || dgIn(g.pauses, k)) continue;
    var rid = was && was.r && W["r|" + was.r] ? was.r : dgRid0(g, k), rule = W["r|" + rid] ? dgRule(W["r|" + rid].r) : dgRule(g.rule), F; if (!dgAsks(rule, k)) continue;
    F = Object.assign({}, facts(k)); if (was && !was.s) { rid = dgRid0(g, k); rule = W["r|" + rid] ? dgRule(W["r|" + rid].r) : rule; } else if (was) { F.light = !!was.l || !!(W["l|" + k] || {}).l; F.school = !!was.p; }
    var easy = was && was.s ? !!was.e : dgIn(g.ease, k), x = dgScore(rule, F, easy);
    if (x.s === "none" || k === today && x.s !== "met" || was && was.s && x.s !== "met") continue;
    var rec = { at: Math.max(dgStamp(k, x.s, x.light), was ? (+was.at || 0) + 1 : 0), s: x.s, r: rid };
    if (x.light) rec.l = 1; if (easy) rec.e = 1; if (F.school) rec.p = 1; if (Object.keys(x.by).length) rec.by = x.by;
    out[id] = rec; if (!W["r|" + rid]) out["r|" + rid] = { at: 1, r: rule };
  }
  return out;
}
/* a day set by hand, and taking that back: the record it had returns */
function dgByHand(W, gid, k, s, now) { var was = W[dgId(gid, k)], o = { at: now, s: s, h: 1 }; if (was && was.h) was = was.was; if (was) { o.was = Object.assign({}, was); delete o.was.was; if (was.r) o.r = was.r; } return o; }
function dgUndoHand(W, gid, k, now) { var x = W[dgId(gid, k)]; return x && x.h ? x.was ? Object.assign({}, x.was, { at: now }) : { at: now, s: "" } : null; }

/* what a day of the calendar shows: "out" | "met" | "miss" | "off" (nothing asked) | "rest" (not needed that week) | "paused" | "none" (no data yet) | "today" | "next".
   met: whether today is met by now */
function dgDay(g, W, k, today, met) {
  if (!g.from || k < g.from || g.to && k > g.to) return "out";
  var x = W[dgId(g.id, k)] || {};
  if (x.h) return x.s; if (x.s === "met") return "met"; if (g.done && k > g.done) return "out"; if (dgIn(g.pauses, k)) return "paused";
  var rule = dgRuleOn(g, W, k); if (!dgAsks(rule, k)) return "off";
  if (k > today) return "next"; if (k === today) return met ? "met" : "today";
  return x.s === "miss" ? rule.days.k === "n" ? "rest" : "miss" : x.s === "off" ? "off" : "none";
}
/* where the goal stands. With an end date over all of it, without one over this week; `weeks` has every week so far.
   room: days that can still be met; left: misses still allowed; goal: the target, smaller by the share of days that were paused or asked nothing */
function dgStats(g, W, today, met) {
  var end = g.to || dgAdd(dgSun(today > g.from ? today : g.from), 6), last = dgLast(g), wk = {}, order = [], seq = [], S = { met: 0, light: 0, miss: 0, none: 0, paused: 0, all: 0, over: !!last && last < today, soon: today < g.from, weeks: [], pairs: [] };
  for (var k = g.from; k <= end; k = dgAdd(k, 1)) {
    var s = dgDay(g, W, k, today, met), sun = dgSun(k), w = wk[sun], rule = dgRuleOn(g, W, k), n = rule.days.k === "n" ? rule.days.n : 7; if (!w) { w = wk[sun] = { sun: sun, met: 0, days: 0, left: 0, none: 0, gone: 0, n: n }; order.push(w); }
    if (s === "off" && !(W[dgId(g.id, k)] || {}).s) continue;   /* a weekday the goal does not ask for */
    w.n = Math.max(w.n === 7 ? 0 : w.n, n) || 7;
    if (s === "paused" || s === "off" || s === "out") { w.gone++; if (s === "paused") S.paused++; continue; }
    w.days++; if (s === "met") { w.met++; if ((W[dgId(g.id, k)] || {}).l) S.light++; } else if (s === "none") { w.none++; S.none++; } else if (s === "today" || s === "next") w.left++; else if (s === "miss") S.miss++;
    if (k <= today) seq.push([k, s]);
  }
  /* a week of "n days a week" holds n of its days at most */
  order.forEach(function (w) { w.of = Math.min(w.n, w.days); w.room = Math.max(0, Math.min(w.left + w.none, w.n < 7 ? w.n - w.met : 7)); w.whole = Math.min(w.n, w.days + w.gone); });
  var sum = function (f, l) { return (l || order).reduce(function (a, w) { return a + w[f]; }, 0); }, tgt = Math.max(1, +g.target || 1);
  S.met = sum("met"); S.all = sum("whole"); S.days = sum("of");
  S.weeks = order.filter(function (w) { return w.sun <= today; }).map(function (w) { return { sun: w.sun, met: w.met, of: g.to ? w.of : Math.min(tgt, w.of), room: w.room, open: dgAdd(w.sun, 6) >= today }; });
  if (g.to) { S.goal = S.all ? Math.min(S.days, Math.ceil(tgt * S.days / S.all - 1e-9)) : 0; S.room = sum("room"); S.have = S.met; }
  else { var c = order[order.length - 1] || { met: 0, room: 0, of: 0 }; S.goal = Math.min(tgt, c.of); S.room = c.room; S.have = c.met; }
  S.left = S.have + S.room - S.goal; S.reached = S.goal > 0 && S.have >= S.goal; S.lost = S.left < 0 && !S.over;
  /* on pace: the target spread evenly over the days that are finished */
  var done = g.to ? order.reduce(function (a, w) { return a + (dgAdd(w.sun, 6) < today ? w.of : Math.min(w.of, w.days - w.left)) - w.none; }, 0) : (function (w) { return w ? Math.min(w.of, w.days - w.left) - w.none : 0; })(order[order.length - 1]), all = g.to ? S.days : (order[order.length - 1] || {}).of || 0;
  S.behind = all ? Math.max(0, Math.floor(S.goal * done / all + 1e-9) - S.have) : 0;
  /* the run, and two misses in a row. A paused day, or one with no data, is not a miss */
  var i = seq.length - 1; if (i >= 0 && seq[i][1] === "today") i--;
  S.yest = i >= 0 && seq[i][0] < today && seq[i][1] === "miss" ? seq[i][0] : ""; S.two = !!S.yest && i > 0 && seq[i - 1][1] === "miss";
  var pairs = seq; seq = seq.filter(function (x) { return x[1] !== "none"; });
  for (S.run = seq.length && seq[seq.length - 1][1] === "met" ? 1 : 0, i = seq.length - 2; i >= 0 && (S.run || seq[seq.length - 1][1] === "today") && seq[i][1] === "met"; i--) S.run++;
  for (i = 1; i < pairs.length; i++) if (pairs[i][1] === "miss" && pairs[i - 1][1] === "miss") S.pairs.push([pairs[i - 1][0], pairs[i][0]]);
  return S;
}
/* the days a goal will have: { all, by hand of the week }. For the form, as it is typed */
function dgSpan(rule, from, to) { var n = 0, w = {}; if (!from || !to || to < from) return 0; for (var k = from; k <= to; k = dgAdd(k, 1)) if (dgAsks(rule, k)) { var s = dgSun(k); w[s] = (w[s] || 0) + 1; } Object.keys(w).forEach(function (s) { n += rule.days.k === "n" ? Math.min(rule.days.n, w[s]) : w[s]; }); return n; }
function dgPerWeek(rule) { return rule.days.k === "n" ? rule.days.n : rule.days.k === "wd" ? rule.days.on.length : 7; }

/* ---- in words ---- */
function dgAmount(c, n) {
  n = n == null ? c.amt : n; var s = dgSource(c.src), one = n === 1;
  if (c.unit === "night") return "in bed on time"; if (c.unit === "evening") return "the evening check-in"; if (c.unit === "workouts") return one ? "a workout" : n + " workouts";
  if (c.unit === "pages") return n + (one ? " page" : " pages"); if (c.unit === "probs") return n + " homework " + (one ? "problem" : "problems");
  if (c.unit === "lessons") return n + " " + (s.of ? s.of + " " : "") + (one ? "lesson" : "lessons") + " passed"; return n + " min of " + s.of;
}
function dgJoin(l, w) { return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " " + w + " " + l[l.length - 1]; }
var DG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/* the whole rule as plain sentences */
function dgSay(rule) {
  var parts = rule.conds.map(function (c) { return (c.unit === "min" || c.unit === "pages" ? "at least " : "") + dgAmount(c); }), D = rule.days, sch = rule.conds.filter(function (c) { return c.plan; });
  var when = D.k === "wd" ? "every " + dgJoin(D.on.map(function (d) { return DG_DAYS[d]; }), "and") : D.k === "n" ? "on " + D.n + (D.n === 1 ? " day" : " days") + " a week" : "every day", s = dgJoin(parts, rule.all ? "and" : "or") + ", " + when;
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (sch.length) s += sch.length === rule.conds.length ? ", when schoolwork is planned or due" : "; the " + dgJoin(sch.map(function (c) { return dgSource(c.src).of; }), "and") + " part only when schoolwork is planned or due";
  if (rule.light) s += "; on a light day, " + dgAmount(rule.light) + (rule.light.amt > 1 && rule.light.unit !== "min" ? " are enough" : " is enough"); if (rule.two) s += "; never miss two in a row";
  return s + ".";
}
/* "10 min of Swedish or Quant left" */
function dgLeft(x) { if (x.s === "met") return "done"; if (x.s === "off") return "nothing asked today"; var need = x.left.filter(function (p) { return !p.none; }); return need.length ? dgJoin(need.map(function (p) { return dgAmount(p.c, p.left); }), "and") + " left" : "no data yet"; }
/* the smallest thing that is left, to begin with after a miss */
function dgSmall(x) { return x.left.filter(function (p) { return !p.none; }).sort(function (a, b) { return a.left - b.left; })[0] || null; }

/* ---- the first goal, added by itself once ---- */
var DG_FIRST = "showup-2027", DG_SETUP = "s|first-goal-1";
function dgShowRule() { return dgRule({ all: true, conds: [{ src: "g:school", amt: 15, unit: "min", plan: 1 }, { src: "g:svq", amt: 10, unit: "min" }], light: { src: "study", amt: 10, unit: "min" }, days: { k: "every" }, two: true }); }
function dgFirst() {
  var r = dgShowRule(), id = dgRid(r), g = { id: DG_FIRST, title: "Show up every day, never miss two in a row", area: "learning", kind: "days", ref: "", n: 0, on: "2026-12-28", from: "2027-01-04", to: "2027-03-17", target: 60, rule: r, vers: [["2027-01-04", id]], ord: 1, done: "", at: 1 }, W = {};
  W["r|" + id] = { at: 1, r: r }; W[DG_SETUP] = { at: 1 }; return { goal: g, weeks: W };
}
/* o: { open: the goals here are unlocked and synced, used: there is saved progress }. The fixed id and the oldest possible stamp mean that an edit or a removal on any device wins */
function dgSetup(L, o) { return !!o.open && !!o.used && !L.weeks[DG_SETUP] && !L.goals[DG_FIRST]; }

/* ---- making and changing one ---- */
/* [id, name, a line about it, the goal it fills in] */
function dgTemplates() {
  var one = function (src, amt, unit) { return [{ src: src, amt: amt, unit: unit }]; };
  return [["show", "Show up every day", "A little school and a little Swedish or Quant, less on a light day.", { title: "Show up every day", area: "learning", target: 6, rule: dgShowRule() }],
    ["skill", "Practice one skill", "Ten minutes of the one thing you want to get better at.", { title: "Practice Swedish", area: "learning", target: 5, rule: { conds: one("sv", 10, "min"), light: { src: "sv", amt: 5, unit: "min" }, two: true } }],
    ["read", "Read", "A few pages, most days.", { title: "Read most days", area: "learning", target: 5, rule: { conds: one("read", 10, "pages"), light: { src: "read", amt: 2, unit: "pages" } } }],
    ["sleep", "Get to bed on time", "Asleep within 30 minutes of the bedtime in your plan, counted from WHOOP. Waking up in the night does not matter.", { title: "Get to bed on time", area: "body", target: 5, rule: { conds: one("bed", 1, "night") } }],
    ["train", "Train", "A workout on some days of the week, counted from WHOOP.", { title: "Train four days a week", area: "body", target: 4, rule: { conds: one("train", 1, "workouts"), days: { k: "n", n: 4 } } }],
    ["evening", "Evening check-in", "Close the day with its three lines.", { title: "Check in every evening", area: "life", target: 6, rule: { conds: one("ci", 1, "evening"), two: true } }]].map(function (t) { t[3].rule = dgRule(t[3].rule); return t; });
}
/* what an existing goal would be as days */
function dgGuess(g) {
  var c = g.kind === "course" ? { src: g.ref, amt: 1, unit: "lessons" } : g.kind === "read" ? { src: "read", amt: 10, unit: "pages" } : g.kind === "sleep" ? { src: "bed", amt: 1, unit: "night" } : g.kind === "train" ? { src: "train", amt: 1, unit: "workouts" } : { src: g.kind === "study" && g.ref || "study", amt: 10, unit: "min" };
  if (!dgSource(c.src)) c = { src: "study", amt: 10, unit: "min" };
  return { title: g.title, area: g.area, target: g.kind === "read" || g.kind === "sleep" || g.kind === "train" ? Math.max(1, Math.min(7, g.n)) : 5, rule: dgRule({ conds: [c] }) };
}
/* the fields to save. f: { title, area, from, to, target, rule }; old: the goal being changed, or null.
   A changed rule starts today and leaves the days before it alone. A goal of another kind keeps its title, its kind and its history */
function dgSaved(f, old, today) {
  var rule = dgRule(f.rule), id = dgRid(rule), was = dgIs(old) ? old : null, begun = !!was && was.from <= today, from = begun ? was.from : f.from || today; if (old && !was && from < today) from = today;
  var to = f.to && f.to >= from ? f.to : "", most = to ? dgSpan(rule, from, to) : dgPerWeek(rule), vers = [[from, id]], W = {};
  if (begun) { vers = (was.vers || []).slice(); if (!vers.length || dgRid0(was, today) !== id) vers = vers.filter(function (v) { return v[0] < today; }).concat([[today, id]]); }
  W["r|" + id] = { at: 1, r: rule };
  return { weeks: W, goal: Object.assign({ title: f.title, area: f.area, from: from, to: to, target: dgInt(f.target, 1, Math.max(1, most)), rule: rule, vers: vers }, old ? {} : { kind: "days", ref: "", n: 0, on: today, done: "", pauses: [], ease: [] }) };
}
function dgPause(g, today, on) {
  var P = (g.pauses || []).map(function (p) { return p.slice(); });
  if (on) { if (!dgPaused(g)) P.push([today, ""]); return P; }
  return P.map(function (p) { return p[1] ? p : [p[0], dgAdd(today, -1)]; }).filter(function (p) { return p[1] >= p[0]; });
}
/* opened again after it was ended: the days between are a pause, not misses */
function dgReopen(g, today) { var a = dgAdd(g.done, 1), b = dgAdd(today, -1); return b >= a ? (g.pauses || []).concat([[a, b]]) : g.pauses || []; }

if (typeof module !== "undefined") module.exports = { DG_TRACKS: DG_TRACKS, DG_FIRST: DG_FIRST, DG_SETUP: DG_SETUP, dgIs: dgIs, dgSources: dgSources, dgSource: dgSource, dgHas: dgHas, dgRule: dgRule, dgRid: dgRid, dgScore: dgScore, dgUpdate: dgUpdate, dgByHand: dgByHand, dgUndoHand: dgUndoHand, dgDay: dgDay, dgStats: dgStats, dgSpan: dgSpan, dgPerWeek: dgPerWeek, dgSay: dgSay, dgLeft: dgLeft, dgSmall: dgSmall, dgFirst: dgFirst, dgShowRule: dgShowRule, dgSetup: dgSetup, dgTemplates: dgTemplates, dgGuess: dgGuess, dgSaved: dgSaved, dgPause: dgPause, dgPaused: dgPaused, dgReopen: dgReopen, dgId: dgId, dgStamp: dgStamp, dgAdd: dgAdd };
