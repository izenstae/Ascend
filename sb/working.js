/* ============================================================
   IS IT WORKING? The numbers behind the panel on Progress.
   Pure functions over the review log, the day log and the ratings.
   "Before" and "after" are the days on either side of `at`, the day
   the new rules reached this plan (plan.pvAt), 8 weeks at most each.
   Recall after 30 days has no "before": nothing was logged then. It
   is compared with its own first four weeks instead.
   ============================================================ */
var WK_SPAN = 56, WK_GAP = 30, WK_FAIR = 40, WK_DROP = 5;

/* answers without a hint, on items not seen for `gap` days or more, from day `a` up to but not including `b` (rlDay numbers) */
function wkRecall(L, gap, a, b) {
  var o = { n: 0, ok: 0 }; rlEach(L, function (id, e) { if (e[1] >= gap && !e[6] && e[0] >= a && e[0] < b) { o.n++; o.ok += e[2]; } });
  o.pct = o.n ? 100 * o.ok / o.n : null; return o;
}
/* the first four weeks that have such answers, against the last four. null until they no longer overlap */
function wkTrend(L, today) {
  var first = Infinity; rlEach(L, function (id, e) { if (e[1] >= WK_GAP && !e[6] && e[0] < first) first = e[0]; });
  if (first + 56 > today + 1) return null;
  var a = wkRecall(L, WK_GAP, first, first + 28), b = wkRecall(L, WK_GAP, today - 27, today + 1), fair = a.n >= WK_FAIR && b.n >= WK_FAIR;
  return { first: a, last: b, fair: fair, drop: fair ? a.pct - b.pct : null, stricter: fair && a.pct - b.pct > WK_DROP };
}
/* minutes of review for each item still right after a week or more. secs: review seconds in the same days */
function wkCost(L, secs, a, b) { var ids = {}; rlEach(L, function (id, e) { if (e[1] >= 7 && e[2] && !e[6] && e[0] >= a && e[0] < b) ids[id] = 1; }); var n = Object.keys(ids).length; return { items: n, min: n >= 10 ? secs / 60 / n : null }; }
/* share of the planned minutes done, track by track, so extra time on one never hides another. log: planLog; did(day): { track: minutes } */
function wkDone(log, did, days) {
  var p = 0, d = 0, n = 0;
  days.forEach(function (k) { var x = log && log[k]; if (!x || x.e || !(x.p > 0)) return; var r = did(k); n++; Object.keys(x.by || {}).forEach(function (t) { p += x.by[t]; d += Math.min(x.by[t], r[t] || 0); }); });
  return { days: n, pct: p ? 100 * d / p : null };
}
function wkMean(map, days) { var a = days.map(function (k) { return map[k]; }).filter(function (x) { return x > 0; }); return { n: a.length, avg: a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null }; }

if (typeof module !== "undefined") { if (typeof rlEach === "undefined") global.rlEach = require("../src/revlog.js").rlEach;
  module.exports = { WK_SPAN: WK_SPAN, WK_FAIR: WK_FAIR, wkRecall: wkRecall, wkTrend: wkTrend, wkCost: wkCost, wkDone: wkDone, wkMean: wkMean }; }
