/* ============================================================
   FSRS: personal review timing for words, facts and rule cards
   The published FSRS-5 formulas with their default weights (the
   open-spaced-repetition project). Each item has
     S  stability: days until the chance of recall is 90%
     D  difficulty, 1 to 10
   and both are worked out by replaying the item's review log, so
   nothing new is stored and switching it off loses nothing: the
   boxes keep moving underneath and are the fallback.
   Grades here: missed = again, right with a hint = hard, right = good.
   ============================================================ */
var FS_W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
var FS_F = 19 / 81, FS_C = -0.5, FS_MAX = 365, FS_KEEP = 90, FS_FAIR = 300;

function fsRecall(days, S) { return Math.pow(1 + FS_F * Math.max(0, days) / S, FS_C); }
/* days until recall falls to `keep` (0.80 to 0.95) */
function fsGap(S, keep) { return Math.max(1, Math.min(FS_MAX, Math.round(S / FS_F * (Math.pow(keep, 1 / FS_C) - 1)))); }
function fsKeep(x) { x = +x; return (x >= 80 && x <= 95 ? x : FS_KEEP) / 100; }
function fsD(d) { return Math.max(1, Math.min(10, d)); }
function fsD0(g) { return fsD(FS_W[4] - Math.exp(FS_W[5] * (g - 1)) + 1); }
function fsGrade(e) { return !e[2] ? 1 : e[6] ? 2 : 3; }
/* one review `gap` days after the last. m: { S, D } or null for the first */
function fsStep(m, g, gap) {
  if (!m) return { S: FS_W[g - 1], D: fsD0(g) };
  var R = fsRecall(gap, m.S), W = FS_W, S;
  if (g === 1) S = Math.min(m.S, W[11] * Math.pow(m.D, -W[12]) * (Math.pow(m.S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
  else S = m.S * (1 + (11 - m.D) * Math.pow(m.S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * (g === 2 ? W[15] : 1) * Math.exp(W[8]));
  var D = m.D - W[6] * (g - 3) * (10 - m.D) / 9;
  return { S: Math.max(0.1, S), D: fsD(W[7] * fsD0(4) + (1 - W[7]) * D) };
}
/* an item that was on the schedule before the log began starts from its box: the gap of that box stands in for its stability */
function fsStart(e, days) { return e[5] > 0 ? { S: Math.max(1, days[e[5]] || 1), D: fsD0(3) } : null; }
/* replay the log of one item. each(entry, predicted recall): called for every answer that came a day or more after the last */
function fsReplay(rows, days, each) {
  var m = null;
  (rows || []).forEach(function (e, i) {
    if (!i) m = fsStart(e, days);
    var gap = Math.max(0, e[1]); if (m && gap >= 1 && each) each(e, fsRecall(gap, m.S));
    m = fsStep(m, fsGrade(e), gap);
  });
  return m;
}
/* the next gap in days for an item, or null when there is no log to go by */
function fsNext(rows, days, keep) { var m = fsReplay(rows, days); return m ? fsGap(m.S, keep) : null; }

/* which one predicts better? Both are asked, before each logged answer, how likely it was to be right. The boxes make their claim
   through the gap they set: 90% on the day it is due. loss: the average surprise (log loss), lower is better; off: how far the average
   claim is from what happened, in points. isFact(id): only what this timing would be used for */
function fsCompare(L, days, isFact) {
  var out = { n: 0, ok: 0, fs: { loss: 0, sum: 0 }, box: { loss: 0, sum: 0 } }, add = function (o, p, y) { p = Math.max(0.01, Math.min(0.99, p)); o.sum += p; o.loss -= Math.log(y ? p : 1 - p); };
  Object.keys(L && L.r || {}).forEach(function (id) {
    if (!isFact(id)) return;
    fsReplay(L.r[id], days, function (e, p) { out.n++; out.ok += e[2]; add(out.fs, p, e[2]); add(out.box, fsRecall(e[1], Math.max(1, days[e[5]] || 1)), e[2]); });
  });
  if (!out.n) return Object.assign(out, { fair: false, better: null });
  ["fs", "box"].forEach(function (k) { out[k].loss /= out.n; out[k].off = 100 * (out[k].sum - out.ok) / out.n; });
  out.fair = out.n >= FS_FAIR; out.better = !out.fair || Math.abs(out.fs.loss - out.box.loss) < 0.005 ? null : out.fs.loss < out.box.loss ? "fs" : "box";
  return out;
}

if (typeof module !== "undefined") module.exports = { FS_W: FS_W, FS_KEEP: FS_KEEP, FS_FAIR: FS_FAIR, FS_MAX: FS_MAX, fsRecall: fsRecall, fsGap: fsGap, fsKeep: fsKeep, fsStep: fsStep, fsReplay: fsReplay, fsNext: fsNext, fsCompare: fsCompare };
