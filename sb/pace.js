/* ============================================================
   PACE: how long the work really takes
   The estimates used to count each answer once and assume it was
   right. A due word or rule takes one right recall (two when new) and
   a problem type three problems, the last of them right (src/srs.js),
   so the honest figure is the expected number of answers at your own
   accuracy, times what one answer costs you (thinking, typing, the
   confidence prompt, reading the working).
   On top of that sits a factor per track, learned from finished
   sessions: actual minutes over estimated minutes, recent sessions
   counting most. HUB.pace holds it: { key: { e, a, n, at } }.
   Pure functions, tested by test/sb_pace.test.js.
   ============================================================ */
var PACE_PRIOR = 1.25;        /* before any session is measured, lean long */
var PACE_PRIOR_MIN = 10;      /* minutes of evidence the starting guess is worth */
var PACE_CARD_MIN = 0.9;      /* a Math 340 card until it is right, before the factor */
var PACE_MAX_ANSWERS = 16;    /* a sitting never spends more than this on one skill */

/* the chance of a right answer, from recent history, pulled toward a cautious start. A slow right answer is a right answer */
function paceClean(s, target, kind) {
  var p0 = paceFact(kind) ? 0.8 : 0.72, h = (s && s.hist || []).slice(-10);
  var ok = h.filter(function (x) { return x >= 0; }).length;
  return Math.max(0.35, Math.min(0.97, (ok + 4 * p0) / (h.length + 4)));
}
function paceFact(kind) { return kind === "rule" || kind === "word" || kind === "fact"; }
/* expected answers to finish one review, with `run` already in hand. A drill: three problems, the last one right.
   A fact: one right recall, or two in a row while it is new */
function paceAnswers(p, need, run, fact) {
  run = Math.max(0, Math.min(run || 0, need - 1));
  return Math.min(PACE_MAX_ANSWERS, fact ? (Math.pow(p, -need) - Math.pow(p, -run)) / (1 - p) : need - 1 - run + 1 / p);
}
/* minutes to clear one due skill, before the track's factor */
function paceSkill(s, target, kind) {
  target = target || 10;
  var p = paceClean(s, target, kind), box = s ? s.box : 0, fact = paceFact(kind), n = paceAnswers(p, fact ? (box === 0 ? 2 : 1) : 3, s ? s.run : 0, fact);
  var each = s && s.n ? s.secs / s.n : target * 0.8;
  return n * (each + (kind === "rule" ? 10 : 6) + 15 * (1 - p)) / 60;
}

function paceFactor(P, key) {
  var r = P && P[key], e = r ? +r.e || 0 : 0, a = r ? +r.a || 0 : 0;
  return Math.max(0.5, Math.min(4, (a + PACE_PRIOR_MIN * PACE_PRIOR) / (e + PACE_PRIOR_MIN)));
}
/* one finished piece of work: estimated and actual minutes. Weighted by its size; older work fades */
function paceLearn(P, key, est, act, now) {
  if (!(act >= 0.5) || !(est > 0)) return;
  est = Math.max(0.5, est);
  var r = P[key] || { e: 0, a: 0, n: 0, at: 0 }, w = Math.min(30, est), ratio = Math.max(0.4, Math.min(5, act / est));
  P[key] = { e: r.e * 0.8 + w, a: r.a * 0.8 + w * ratio, n: r.n + 1, at: now };
}
/* two devices: the copy with more sessions behind it, then the later one */
function paceMerge(a, b) {
  var out = {}; a = a || {}; b = b || {};
  Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
    var x = a[k], y = b[k]; if (!x || !y) { out[k] = x || y; return; }
    var d = (y.n - x.n) || (y.at - x.at) || (y.a - x.a) || (y.e - x.e); out[k] = d > 0 ? y : x;
  });
  return out;
}
/* the most pressing items that fit in `mins`: longest overdue first, always at least one */
function paceFit(ids, mins, dueOf, minOf) {
  var out = [], t = 0;
  ids.slice().sort(function (x, y) { return dueOf(x) - dueOf(y); }).some(function (id) { var m = minOf(id); if (out.length && t + m > mins) return true; out.push(id); t += m; return false; });
  return out;
}

/* a block going worse than usual: the last ten answers at least 25 points under the usual accuracy of this track, and at most six right.
   marks: 1 right, 0 missed, in order. usual: { n, ok } from the days before, or null. Returns [right, of, usual share] or null */
var PACE_DROP = 0.25;
function paceDrop(marks, usual) {
  var last = marks.slice(-10), ok = last.reduce(function (a, x) { return a + x; }, 0);
  if (last.length < 10 || !usual || usual.n < 40 || ok > 6) return null;
  var u = usual.ok / usual.n; return ok / 10 <= u - PACE_DROP ? [ok, 10, u] : null;
}
if (typeof module !== "undefined") module.exports = { paceDrop: paceDrop, PACE_PRIOR: PACE_PRIOR, PACE_CARD_MIN: PACE_CARD_MIN, paceClean: paceClean, paceAnswers: paceAnswers, paceSkill: paceSkill, paceFactor: paceFactor, paceLearn: paceLearn, paceMerge: paceMerge, paceFit: paceFit };
