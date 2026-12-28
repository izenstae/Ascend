/* ============================================================
   HUB SYNC: one gist, every app's progress
   The hub keeps its own progress, PokerPro's three saved keys and
   the Math 340 store in one private GitHub gist file and merges
   them the way PokerPro does: commutatively and idempotently, so
   devices converge whatever order they sync in. The gist client
   (syncReq, syncFindGist, syncRead, syncWrite) is PokerPro's own
   sync.js with the file name switched; the merges are here.
   Shape of the gist file:
     { v: 1, hub: <hub snapshot>, poker: <PokerPro snapshot>, pokerGame, pokerSim, math340: <Math 340 store>, polymath: <Polymath store>, life: <goals and tasks, sb/life.js>, homework: <problem sets, sb/homework.js>, revlog: <one line per review, src/revlog.js>, devices }
   Polymath has its own top-level key (not a field of hub) because a device still on an older version
   passes unknown top-level keys through, but drops unknown fields inside hub.
   ============================================================ */

/* the two merges that live in their own modules (globals in the page, required in the tests) */
var hsPaceMerge = typeof paceMerge === "function" ? paceMerge : require("./pace.js").paceMerge;
var hsPolyMerge = typeof pmMerge === "function" ? pmMerge : require("./polymath.js").pmMerge;
var hsLifeMerge = typeof lfMerge === "function" ? lfMerge : require("./life.js").lfMerge;

var hsS63Merge = typeof nfMerge === "function" ? nfMerge : require("./s63.js").nfMerge;

var hsHwMerge = typeof hwMerge === "function" ? hwMerge : require("./homework.js").hwMerge;
var hsLogMerge = typeof rlMerge === "function" ? rlMerge : require("../src/revlog.js").rlMerge;
var hsPlanMerge = typeof plMergePlans === "function" ? plMergePlans : require("./planner.js").plMergePlans;

var HS_FILE = "skillbuilder-progress.json";

function hsMaxNum(a, b) { return Math.max(+a || 0, +b || 0); }
function hsMinNum(a, b) { a = +a || 0; b = +b || 0; return !a ? b : !b ? a : Math.min(a, b); }
function hsNewer(a, b, key) { if (!a) return b; if (!b) return a; return (+b[key] || 0) > (+a[key] || 0) ? b : a; }
/* shape guards: a malformed gist (null where an object should be, a string where an array should be)
   must never throw in the merge, or one bad write breaks sync on every device */
function hsIsObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function hsObj(x) { return hsIsObj(x) ? x : {}; }
function hsArr(x) { return Array.isArray(x) ? x : []; }
function hsNum(x) { x = +x; return isFinite(x) ? x : 0; }
function hsObjOf(x) { var out = {}; Object.keys(hsObj(x)).forEach(function (k) { if (hsIsObj(x[k])) out[k] = x[k]; }); return out; }   /* only the object-valued entries */
function hsNumsOf(x) { var out = {}; Object.keys(hsObj(x)).forEach(function (k) { out[k] = hsNum(x[k]); }); return out; }
/* a skill record: the more recently answered copy, with tiebreaks so a graduated skill
   ({box: 1, last: 0}, never answered) is never demoted by a fresh copy, and a tie on
   `last` (or an unanswered side) goes to the higher box, then the more answered, then
   the more correct; a final canonical-string tiebreak keeps the choice order-independent */
function hsNewerSkill(x, y) {
  if (!hsIsObj(x)) return hsIsObj(y) ? y : x; if (!hsIsObj(y)) return x;
  var lx = hsNum(x.last), ly = hsNum(y.last);
  if (lx && ly && lx !== ly) return ly > lx ? y : x;
  var bx = hsNum(x.box), by = hsNum(y.box); if (bx !== by) return by > bx ? y : x;
  var nx = hsNum(x.n), ny = hsNum(y.n); if (nx !== ny) return ny > nx ? y : x;
  var ox = hsNum(x.ok), oy = hsNum(y.ok); if (ox !== oy) return oy > ox ? y : x;
  if (lx !== ly) return ly > lx ? y : x;
  var ax = hsNum(x.at), ay = hsNum(y.at); if (ax !== ay) return ay > ax ? y : x;
  return hsCanon(y) > hsCanon(x) ? y : x;
}
/* a set by key; with a cap the newest by timeOf survive (sorted before capping, so both
   merge orders keep the same members); without timeOf the cap keeps the last ones */
function hsUnionBy(a, b, keyOf, cap, timeOf) {
  var seen = {}, out = [];
  hsArr(a).concat(hsArr(b)).forEach(function (x) { if (x == null) return; var k = keyOf(x); if (k == null || seen[k]) return; seen[k] = 1; out.push(x); });
  if (timeOf) out.sort(function (x, y) { return (hsNum(timeOf(x)) - hsNum(timeOf(y))) || (String(keyOf(x)) < String(keyOf(y)) ? -1 : String(keyOf(x)) > String(keyOf(y)) ? 1 : 0); });
  if (cap && out.length > cap) out = out.slice(-cap);
  return out;
}
/* the plan ticks: { dayKey: { "skill:kind": true } }; the union of the ticks per day, the newest days kept */
var HS_PLAN_DAYS = 8;
/* what each day planned: { p: minutes, by: { track: minutes }, at, e: an estimate made on an earlier day, t: { block ticked by hand: { s, m } } }.
   The day's own plan beats an estimate; of two, the first opening of the day, or the later estimate. Ticks are a union, as in planDone */
var HS_PLOG_DAYS = 130;   /* long enough that the hours ticked for an exam are still known if it is taken again */
function hsMergePlanLog(a, b) {
  a = hsObj(a); b = hsObj(b);
  var out = {}, keys = {};
  Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (hsIsObj(a[k]) || hsIsObj(b[k])) keys[k] = 1; });
  Object.keys(keys).sort().slice(-HS_PLOG_DAYS).forEach(function (k) {
    var x = hsIsObj(a[k]) ? a[k] : null, y = hsIsObj(b[k]) ? b[k] : null, w;
    if (!x || !y) { out[k] = x || y; return; }
    if (!!x.e !== !!y.e) w = x.e ? y : x;
    else if (hsNum(x.at) !== hsNum(y.at)) w = (hsNum(x.at) < hsNum(y.at)) === !x.e ? x : y;
    else w = hsCanon(Object.assign({}, x, { t: 0 })) >= hsCanon(Object.assign({}, y, { t: 0 })) ? x : y;
    var m = Object.assign({}, w), tx = hsObj(x.t), ty = hsObj(y.t), t = {};
    Object.keys(tx).concat(Object.keys(ty)).forEach(function (f) { var p = tx[f], q = ty[f]; t[f] = !hsIsObj(p) ? q : !hsIsObj(q) ? p : hsNum(q.m) > hsNum(p.m) ? q : p; });
    delete m.t; if (Object.keys(t).length) m.t = t;
    out[k] = m;
  });
  return out;
}
function hsMergePlanDone(a, b) {
  a = hsObj(a); b = hsObj(b);
  var out = {}, keys = {};
  Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (hsIsObj(a[k]) || hsIsObj(b[k])) keys[k] = 1; });
  Object.keys(keys).sort().slice(-HS_PLAN_DAYS).forEach(function (k) {
    var x = hsObj(a[k]), y = hsObj(b[k]), m = {};
    Object.keys(x).concat(Object.keys(y)).forEach(function (f) { if (x[f] || y[f]) m[f] = true; });
    out[k] = m;
  });
  return out;
}
/* when did this hub's settings last move: the game-state stamps and the plan's `at` */
function hsHubStamp(h) { var g = hsObj(h.gstate); return Math.max(hsNum(g.goalAt), hsNum(g.confAt), hsNum(hsObj(h.plan).at)); }
function hsDayMerge(a, b) {
  var out = {};
  Object.keys(a || {}).concat(Object.keys(b || {})).forEach(function (k) {
    var x = (a || {})[k], y = (b || {})[k];
    if (!x) { out[k] = y; return; } if (!y) { out[k] = x; return; }
    var m = {};
    Object.keys(x).concat(Object.keys(y)).forEach(function (f) {
      if (f === "by") { m.by = {}; Object.keys(x.by || {}).concat(Object.keys(y.by || {})).forEach(function (c) { var p = (x.by || {})[c] || {}, q = (y.by || {})[c] || {}; m.by[c] = { s: hsMaxNum(p.s, q.s), n: hsMaxNum(p.n, q.n), ok: hsMaxNum(p.ok, q.ok), x: hsMaxNum(p.x, q.x) }; if (p.r || q.r) m.by[c].r = hsMaxNum(p.r, q.r); }); }
      else if (f === "g") m.g = !!(x.g || y.g);
      else if (f === "r") { m.r = {}; Object.keys(x.r || {}).concat(Object.keys(y.r || {})).forEach(function (c) { m.r[c] = hsMaxNum((x.r || {})[c], (y.r || {})[c]); }); }
      else m[f] = typeof x[f] === "number" || typeof y[f] === "number" ? hsMaxNum(x[f], y[f]) : (x[f] != null ? x[f] : y[f]);
    });
    out[k] = m;
  });
  return out;
}

/* the hub's own snapshot */
function hsEmptyHub() { return { v: 1, epoch: 0, progress: {}, skills: {}, plog: {}, gstate: {}, chess: null, apply: {}, logs: [], plan: null, placed: {}, quant: null, resets: {}, pace: {}, s63: null }; }
/* coerce a hub snapshot to its shape: objects where objects belong, arrays where arrays belong,
   finite numbers for counters, null for the optional parts; unknown keys ride along untouched */
function hsNormHub(h) {
  var out = Object.assign(hsEmptyHub(), hsObj(h));
  out.epoch = hsNum(out.epoch);
  out.progress = hsObj(out.progress);
  out.skills = hsObjOf(out.skills);
  out.plog = hsObjOf(out.plog);
  out.gstate = Object.assign({}, hsObj(out.gstate));
  if (out.gstate.seen != null) out.gstate.seen = hsNumsOf(out.gstate.seen);
  if (out.gstate.calib != null && !hsIsObj(out.gstate.calib)) delete out.gstate.calib;
  if (out.gstate.planDone != null && !hsIsObj(out.gstate.planDone)) delete out.gstate.planDone;
  if (out.gstate.planLog != null && !hsIsObj(out.gstate.planLog)) delete out.gstate.planLog;
  out.apply = hsObjOf(out.apply);
  out.logs = hsArr(out.logs).filter(hsIsObj);
  out.plan = hsIsObj(out.plan) ? out.plan : null;
  out.placed = hsNumsOf(out.placed);
  out.resets = hsNumsOf(out.resets);
  out.pace = hsObjOf(out.pace); Object.keys(out.pace).forEach(function (k) { out.pace[k] = Object.assign({}, { e: 0, a: 0, n: 0, at: 0 }, hsNumsOf(out.pace[k])); });
  if (hsIsObj(out.chess)) { var c = out.chess = Object.assign({}, out.chess); c.d = hsArr(c.d); c.games = hsArr(c.games).filter(hsIsObj); c.ph = hsArr(c.ph); c.puzzle = c.puzzle == null ? 1000 : hsNum(c.puzzle); c.pn = hsNum(c.pn); }
  else out.chess = null;
  if (hsIsObj(out.quant)) { var q = out.quant = Object.assign({}, out.quant); q.runs = hsArr(q.runs).filter(hsIsObj); q.tier = hsNumsOf(q.tier); q.best = hsNumsOf(q.best); }
  else out.quant = null;
  out.s63 = hsS63Merge(out.s63, null);
  return out;
}
function hsMergeHub(a, b) {
  a = hsNormHub(a); b = hsNormHub(b);
  var bg = hsBegunMax(a, b); a = hsBeginHub(a, bg); b = hsBeginHub(b, bg);
  /* a newer epoch (a deliberate wipe) beats everything older */
  if (a.epoch !== b.epoch) { var w = a.epoch > b.epoch ? a : b; return JSON.parse(JSON.stringify(w)); }
  var m = hsEmptyHub(); m.epoch = a.epoch; if (a.begun) m.begun = a.begun;
  /* a passed lesson holds the time it was passed (1 on copies from before stamps), so a later reset can outrank it */
  Object.keys(a.progress).concat(Object.keys(b.progress)).forEach(function (k) { if (a.progress[k] || b.progress[k]) m.progress[k] = Math.max(1, hsMaxNum(a.progress[k], b.progress[k])); });
  Object.keys(a.skills).concat(Object.keys(b.skills)).forEach(function (k) { m.skills[k] = hsNewerSkill(a.skills[k], b.skills[k]); });
  m.plog = hsDayMerge(a.plog, b.plog);
  /* game state: unknown fields last-writer (b), counters max, the goal by its stamp, trophies by first sighting,
     the plan ticks a union per day, the plan day the later, flags by the newer settings stamp and otherwise OR,
     so that merging in either order gives the same result */
  var ga = a.gstate, gb = b.gstate, sa = hsHubStamp(a), sb = hsHubStamp(b);
  m.gstate = Object.assign({}, ga, gb);
  ["spots", "sweeps", "plugged", "peakLevel", "convs", "planStreak", "schoolClear"].forEach(function (k) { if (ga[k] != null || gb[k] != null) m.gstate[k] = hsMaxNum(ga[k], gb[k]); });
  m.gstate.goal = hsNum(gb.goalAt) > hsNum(ga.goalAt) ? gb.goal : hsNum(ga.goalAt) > hsNum(gb.goalAt) ? ga.goal : (ga.goal != null ? ga.goal : gb.goal);
  m.gstate.goalAt = hsMaxNum(ga.goalAt, gb.goalAt);
  m.gstate.seen = {}; var seenA = hsObj(ga.seen), seenB = hsObj(gb.seen);
  Object.keys(seenA).concat(Object.keys(seenB)).forEach(function (k) { m.gstate.seen[k] = hsMinNum(seenA[k], seenB[k]); });
  if (ga.calib || gb.calib) { m.gstate.calib = {}; ["g", "f", "s"].forEach(function (k) { var p = hsArr(hsObj(ga.calib)[k]), q = hsArr(hsObj(gb.calib)[k]); m.gstate.calib[k] = [hsMaxNum(p[0], q[0]), hsMaxNum(p[1], q[1])]; }); }
  if (ga.planDone || gb.planDone) m.gstate.planDone = hsMergePlanDone(ga.planDone, gb.planDone);
  if (ga.planLog || gb.planLog) m.gstate.planLog = hsMergePlanLog(ga.planLog, gb.planLog);
  if (ga.planLast != null || gb.planLast != null) { var pa = String(ga.planLast || ""), pb = String(gb.planLast || ""); m.gstate.planLast = pb > pa ? pb : pa; }
  if (ga.primed != null || gb.primed != null) m.gstate.primed = !!(ga.primed || gb.primed);
  if (ga.conf != null || gb.conf != null) {
    var ca2 = hsNum(ga.confAt), cb2 = hsNum(gb.confAt);
    if (ca2 !== cb2) m.gstate.conf = cb2 > ca2 ? gb.conf : ga.conf;
    else if (sa !== sb && ga.conf != null && gb.conf != null) m.gstate.conf = sb > sa ? gb.conf : ga.conf;
    else m.gstate.conf = ga.conf == null ? gb.conf : gb.conf == null ? ga.conf : !!(ga.conf || gb.conf);
    if (ca2 || cb2) m.gstate.confAt = Math.max(ca2, cb2);
  }
  /* chess: games are a set by time; the move log is the longer one; the puzzle rating follows the more answered */
  var ca = a.chess, cb = b.chess;
  if (ca || cb) {
    ca = ca || { d: [], games: [], puzzle: 1000, pn: 0, ph: [] }; cb = cb || { d: [], games: [], puzzle: 1000, pn: 0, ph: [] };
    var moreP = cb.pn > ca.pn ? cb : ca;
    m.chess = { d: ca.d.length >= cb.d.length ? ca.d : cb.d, games: hsUnionBy(ca.games, cb.games, function (g) { return g.t; }, 60, function (g) { return g.t; }).sort(function (x, y) { return y.t - x.t; }), puzzle: moreP.puzzle, pn: moreP.pn, ph: moreP.ph };
  }
  Object.keys(a.apply).concat(Object.keys(b.apply)).forEach(function (k) {
    var p = a.apply[k], q = b.apply[k];
    if (!p) { m.apply[k] = q; return; } if (!q) { m.apply[k] = p; return; }
    m.apply[k] = { n: hsMaxNum(p.n, q.n), sum: hsMaxNum(p.sum, q.sum), best: hsMaxNum(p.best, q.best), last: hsMaxNum(p.last, q.last), done: Object.assign({}, hsObj(p.done), hsObj(q.done)) };
  });
  m.logs = hsUnionBy(a.logs, b.logs, function (x) { return x.id; }, 2000, function (x) { return x.t; });
  m.plan = hsPlanMerge(a.plan, b.plan); if (m.plan) hsComeBack(m.skills, m.plan.back);
  Object.keys(a.placed).concat(Object.keys(b.placed)).forEach(function (k) { m.placed[k] = hsMaxNum(a.placed[k], b.placed[k]); });
  Object.keys(a.resets).concat(Object.keys(b.resets)).forEach(function (k) { m.resets[k] = hsMaxNum(a.resets[k], b.resets[k]); });
  hsApplyResets(m);
  var rs = hsFirstRestart(a.restart, b.restart); if (rs) { m.restart = rs; hsApplyRestart(m.skills, rs); }
  m.pace = hsPaceMerge(a.pace, b.pace);
  m.s63 = hsS63Merge(a.s63, b.s63);
  var qa = a.quant, qb = b.quant;
  if (qa || qb) {
    qa = qa || { runs: [], tier: {}, best: {} }; qb = qb || { runs: [], tier: {}, best: {} };
    m.quant = { runs: hsUnionBy(qa.runs, qb.runs, function (r) { return r.t + ":" + r.g; }, 2000, function (r) { return r.t; }), tier: {}, best: {} };
    Object.keys(qa.tier).concat(Object.keys(qb.tier)).forEach(function (k) { m.quant.tier[k] = hsMaxNum(qa.tier[k], qb.tier[k]); });
    Object.keys(qa.best).concat(Object.keys(qb.best)).forEach(function (k) { m.quant.best[k] = hsMaxNum(qa.best[k], qb.best[k]); });
  }
  return m;
}

/* a reset stage: "p:<course>:<lesson>" un-passes a lesson passed at or before its stamp, "s:<skill>" drops a skill
   made (`at`) and last answered at or before its stamp; work done after the reset, on any device, survives it */
function hsApplyResets(h) {
  Object.keys(h.resets).forEach(function (k) {
    var t = h.resets[k], id = k.slice(2);
    if (k.indexOf("p:") === 0 && h.progress[id] && (+h.progress[id] || 1) <= t) delete h.progress[id];
    else if (k.indexOf("s:") === 0 && hsIsObj(h.skills[id]) && Math.max(hsNum(h.skills[id].last), hsNum(h.skills[id].at)) <= t) delete h.skills[id];
  });
  return h;
}

/* a track begun again from zero: begun[track] is the moment before which its progress no longer counts. A copy without that mark
   (a device not updated yet, an old backup, or a file last written by an older version, which drops the mark) loses the track's
   old progress before it is merged, so it cannot come back. Lessons passed, skills first made and games played after the moment stay.
   The day log (minutes, answers, XP, streak) is history and is not touched. Inputs are never changed in place. */
function hsBegunMax(a, b) { var x = hsNumsOf(hsObj(a).begun), y = hsNumsOf(hsObj(b).begun), m = {}; Object.keys(x).concat(Object.keys(y)).forEach(function (k) { m[k] = hsMaxNum(x[k], y[k]); }); return m; }
function hsBeginHub(h, T) {
  var had = hsNumsOf(h.begun), todo = Object.keys(T).filter(function (c) { return T[c] > hsNum(had[c]); });
  if (!todo.length) return h;
  var out = Object.assign({}, h, { begun: Object.assign({}, had) });
  todo.forEach(function (c) {
    var t = T[c], keep = function (m, f) { var o = {}; Object.keys(m).forEach(function (k) { if (f(k, m[k])) o[k] = m[k]; }); return o; };
    out.begun[c] = t;
    out.progress = keep(out.progress, function (k, v) { return k.indexOf(c + ":") !== 0 || +v > t; });
    out.skills = keep(out.skills, function (k, s) { return (k.indexOf(c + ":") !== 0 && k.indexOf("rule:" + c + ":") !== 0) || hsNum(s.at) > t; });
    out.apply = keep(out.apply, function (k) { return k.indexOf(c + ":") !== 0; });
    out.placed = keep(out.placed, function (k) { return k !== c; });
    if (c === "chess" && out.chess) { var g = out.chess.games.filter(function (x) { return hsNum(x.t) > t; }); out.chess = g.length ? { d: out.chess.d.filter(function (x) { return hsIsObj(x) && hsNum(x.t) > t; }), games: g, puzzle: 1000, pn: 0, ph: [] } : null; }
  });
  return out;
}
/* PokerPro's three stores, begun again at t. Its course carries the moment as its own wipe stamp, which every version honours;
   the table and the game state have no stamp, so a copy that is unmarked, or whose course is older, loses them too.
   A course whose every study day is after t was started afresh already and only takes the stamp. */
function hsBeginPoker(x, t, marked) {
  var p = hsIsObj(x.poker) ? x.poker : null, old = !!p && hsNum(p.epoch) < t;
  var out = { poker: x.poker, pokerGame: x.pokerGame, pokerSim: x.pokerSim };
  if (!t || (marked && !old)) return out;
  if (old) {
    var d = new Date(t), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2), days = Object.keys(hsObj(p.plog));
    if (days.length && days.every(function (k) { return k > day; })) { out.poker = Object.assign({}, p, { epoch: t }); return out; }
    var log = {}; days.forEach(function (k) { var e = hsObj(p.plog[k]); log[k] = { s: hsNum(e.s), n: hsNum(e.n), ok: hsNum(e.ok) }; });
    out.poker = Object.assign({}, p, { epoch: t, statsEpoch: hsMaxNum(p.statsEpoch, t), progress: {}, skills: {}, stats: null, table: null, openLayer: 0, plog: log });
  }
  if (hsIsObj(x.pokerGame)) { out.pokerGame = { seen: {} }; ["goal", "goalAt", "conf"].forEach(function (k) { if (x.pokerGame[k] != null) out.pokerGame[k] = x.pokerGame[k]; }); }
  if (hsIsObj(x.pokerSim)) out.pokerSim = Object.assign({}, x.pokerSim, { career: null, level: null });
  return out;
}

/* a restarted schedule: { at, day, days }. `day` is the local midnight the schedule starts again from, `days` how many days
   the backlog is spread over. Whatever was due before `day` comes back on one of those days, picked from the skill's id, so every
   device lands on the same date whatever order they sync in, and an old copy arriving later is moved again, not brought back.
   Only `due` moves: boxes, history and scores stay. Nothing scheduled after the restart is ever due before `day`, so this
   never touches it. A skill never put on the schedule (due 0) is left alone. */
function hsRestart(x) { return hsIsObj(x) && hsNum(x.day) > 0 ? { at: hsNum(x.at), day: hsNum(x.day), days: Math.max(1, Math.round(hsNum(x.days))) } : null; }
function hsRestartDue(id, r) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return r.day + (h % r.days) * 864e5; }
/* move the backlog in a map of skills; returns how many moved. Records are replaced, not changed in place: a merge shares them with its inputs */
function hsApplyRestart(skills, r) {
  var n = 0; if (!r) return n;
  Object.keys(skills).forEach(function (id) { var s = skills[id]; if (!hsIsObj(s) || !(hsNum(s.due) > 0) || s.due >= r.day) return; skills[id] = Object.assign({}, s, { due: hsRestartDue(id, r) }); n++; });
  return n;
}
/* a track taken off pause: plan.back[track] = { at, day, days }. What came due while it was paused returns over several weeks, the
   way a restart does (same dates on every device, only `due` moves), and only in that track */
function hsComeBack(skills, back) {
  var n = 0;
  Object.keys(hsObj(back)).forEach(function (c) {
    var r = hsRestart(back[c]); if (!r) return;
    var mine = {}; Object.keys(skills).forEach(function (id) { if (id.indexOf(c + ":") === 0 || id.indexOf("rule:" + c + ":") === 0) mine[id] = skills[id]; });
    var k = hsApplyRestart(mine, r); n += k; if (k) Object.keys(mine).forEach(function (id) { skills[id] = mine[id]; });
  });
  return n;
}
/* two devices that each restarted: the first one stands, so opening the second does not push the reviews back again */
function hsFirstRestart(a, b) { a = hsRestart(a); b = hsRestart(b); if (!a || !b) return a || b; return a.at !== b.at ? (a.at < b.at ? a : b) : hsCanon(a) <= hsCanon(b) ? a : b; }

/* the Math 340 store: cards by the later review, practice by the more attempts, misses and exams as sets, activity per day max */
function hsNormM340(s) {
  if (!hsIsObj(s)) return null;
  var out = Object.assign({}, s);
  out.cards = hsObjOf(out.cards); out.practice = hsObjOf(out.practice);
  out.misses = hsArr(out.misses).filter(hsIsObj); out.exams = hsArr(out.exams).filter(hsIsObj);
  out.sheet = hsArr(out.sheet).filter(function (id) { return id != null && typeof id !== "object"; });
  out.activity = hsNumsOf(out.activity);
  return out;
}
function hsMergeM340(a, b) {
  a = hsNormM340(a); b = hsNormM340(b);
  if (!a) return b || null; if (!b) return a;
  var m = { v: 2, cards: {}, practice: {}, misses: [], exams: [], sheet: [], activity: {} };
  Object.keys(a.cards).concat(Object.keys(b.cards)).forEach(function (k) {
    var x = a.cards[k], y = b.cards[k];
    if (!x) { m.cards[k] = y; return; } if (!y) { m.cards[k] = x; return; }
    m.cards[k] = (y.seen || 0) > (x.seen || 0) || ((y.seen || 0) === (x.seen || 0) && (y.due || 0) > (x.due || 0)) ? y : x;
  });
  Object.keys(a.practice).concat(Object.keys(b.practice)).forEach(function (k) {
    var x = a.practice[k], y = b.practice[k];
    m.practice[k] = !x ? y : !y ? x : (y.attempts || 0) > (x.attempts || 0) ? y : x;
  });
  m.misses = hsUnionBy(a.misses, b.misses, function (x) { return x.key; }, 60, function (x) { return x.at; });
  m.exams = hsUnionBy(a.exams, b.exams, function (x) { return x.at; }, 20, function (x) { return x.at; });
  var sh = {}; a.sheet.concat(b.sheet).forEach(function (id) { sh[id] = 1; }); m.sheet = Object.keys(sh).sort();
  Object.keys(a.activity).concat(Object.keys(b.activity)).forEach(function (k) { m.activity[k] = hsMaxNum(a.activity[k], b.activity[k]); });
  return m;
}

/* the whole gist file */
var HS_KEYS = ["v", "hub", "poker", "pokerGame", "pokerSim", "math340", "polymath", "life", "homework", "revlog", "devices"];
function hsEmpty() { return { v: 1, hub: hsEmptyHub(), poker: null, pokerGame: null, pokerSim: null, math340: null, polymath: null, life: null, homework: null, revlog: null, devices: {} }; }
/* coerce a gist file to its shape; keys this version does not know are kept so a newer schema round-trips */
function hsNorm(x) {
  var out = Object.assign(hsEmpty(), hsObj(x));
  out.hub = hsNormHub(out.hub);
  out.poker = hsIsObj(out.poker) ? out.poker : null;
  out.pokerGame = hsIsObj(out.pokerGame) ? out.pokerGame : null;
  out.pokerSim = hsIsObj(out.pokerSim) ? out.pokerSim : null;
  out.math340 = hsNormM340(out.math340);
  out.polymath = hsIsObj(out.polymath) ? out.polymath : null;
  out.life = hsIsObj(out.life) ? out.life : null;
  out.homework = hsIsObj(out.homework) ? out.homework : null;
  out.revlog = hsIsObj(out.revlog) ? out.revlog : null;
  out.devices = hsObjOf(out.devices);
  return out;
}
function hsMergeAll(a, b) {
  a = hsNorm(a); b = hsNorm(b);
  var bt = hsNum(hsBegunMax(a.hub, b.hub).poker);
  a = Object.assign({}, a, hsBeginPoker(a, bt, hsNum(hsObj(a.hub.begun).poker) >= bt)); b = Object.assign({}, b, hsBeginPoker(b, bt, hsNum(hsObj(b.hub.begun).poker) >= bt));
  var out = hsEmpty();
  /* unknown top-level keys ride along: whichever side has one, the remote (b) when both do */
  Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (HS_KEYS.indexOf(k) < 0) out[k] = b[k] !== undefined ? b[k] : a[k]; });
  out.hub = hsMergeHub(a.hub, b.hub);
  out.poker = a.poker && b.poker ? syncMerge(syncNorm(a.poker), syncNorm(b.poker)) : (a.poker || b.poker || null);
  /* PokerPro keeps its own skills, on the hub's restart */
  if (out.poker && hsRestart(out.hub.restart)) { out.poker = Object.assign({}, out.poker, { skills: hsObjOf(out.poker.skills) }); hsApplyRestart(out.poker.skills, hsRestart(out.hub.restart)); }
  out.pokerGame = hsMergePokerGame(a.pokerGame, b.pokerGame);
  out.pokerSim = hsMergePokerSim(a.pokerSim, b.pokerSim);
  out.math340 = hsMergeM340(a.math340, b.math340);
  out.polymath = hsPolyMerge(a.polymath, b.polymath);
  out.life = hsLifeMerge(a.life, b.life);
  out.homework = hsHwMerge(a.homework, b.homework);
  out.revlog = hsLogMerge(a.revlog, b.revlog);
  out.devices = syncMergeDevices(a.devices, b.devices);
  return out;
}
function hsMergePokerGame(a, b) {
  if (!hsIsObj(a)) return hsIsObj(b) ? b : null; if (!hsIsObj(b)) return a;
  var m = Object.assign({}, a, b);
  ["spots", "sweeps", "plugged", "peakLevel"].forEach(function (k) { m[k] = hsMaxNum(a[k], b[k]); });
  m.goal = hsNum(b.goalAt) > hsNum(a.goalAt) ? b.goal : hsNum(a.goalAt) > hsNum(b.goalAt) ? a.goal : (a.goal != null ? a.goal : b.goal); m.goalAt = hsMaxNum(a.goalAt, b.goalAt);
  m.seen = {}; var sa = hsNumsOf(a.seen), sb = hsNumsOf(b.seen);
  Object.keys(sa).concat(Object.keys(sb)).forEach(function (k) { m.seen[k] = hsMinNum(sa[k], sb[k]); });
  if (a.calib || b.calib) { m.calib = {}; ["g", "f", "s"].forEach(function (k) { var p = hsArr(hsObj(a.calib)[k]), q = hsArr(hsObj(b.calib)[k]); m.calib[k] = [hsMaxNum(p[0], q[0]), hsMaxNum(p[1], q[1])]; }); }
  return m;
}
/* the table: PokerPro's own table merge handles career and level; settings follow the newer copy */
function hsMergePokerSim(a, b) {
  if (!hsIsObj(a)) return hsIsObj(b) ? b : null; if (!hsIsObj(b)) return a;
  var t = syncTableMerge({ career: a.career, level: a.level }, { career: b.career, level: b.level });
  return { set: (+b.at || 0) > (+a.at || 0) ? b.set : (a.set || b.set), career: t.career, level: t.level, at: hsMaxNum(a.at, b.at) };
}
/* key-order independent, devices left out: to tell whether a merge changed anything */
function hsCanon(x) {
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(hsCanon).join(",") + "]";
  return "{" + Object.keys(x).filter(function (k) { return k !== "devices" && x[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ":" + hsCanon(x[k]); }).join(",") + "}";
}

if (typeof module !== "undefined") module.exports = { HS_FILE: HS_FILE, hsEmptyHub: hsEmptyHub, hsNormHub: hsNormHub, hsMergeHub: hsMergeHub, hsMergeM340: hsMergeM340, hsEmpty: hsEmpty, hsNorm: hsNorm, hsMergeAll: hsMergeAll, hsDayMerge: hsDayMerge, hsCanon: hsCanon, hsMergePokerGame: hsMergePokerGame, hsUnionBy: hsUnionBy, hsNewerSkill: hsNewerSkill, hsBeginHub: hsBeginHub, hsBeginPoker: hsBeginPoker, hsRestart: hsRestart, hsApplyRestart: hsApplyRestart, hsComeBack: hsComeBack, hsMergePlanDone: hsMergePlanDone };
