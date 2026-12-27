/* ============================================================
   REVLOG: one line for every review
   { v: 1, r: { skillId: [[day, gap, ok, tenths, minute, box, hint], ...] } }
     day     whole days since 1970, in local time
     gap     days since this item was last answered, -1 for the first time
     ok      1 right, 0 missed (the first answer of the day, which is the honest test of memory)
     tenths  tenths of a second it took
     minute  minutes into the day, so accuracy can be read by the hour
     box     the box it was in when it was asked
     hint    1 when a hint was used
   One entry per item per day keeps it small. The newest RL_MAX entries stay, so it can never grow past a few hundred KB.
   Shared by the hub and PokerPro, which write to the same browser storage. Pure functions: two copies merge into the same
   log whichever comes first.
   ============================================================ */
var RL_KEY = "sb-revlog-v1", RL_MAX = 6000;

function rlNew() { return { v: 1, r: {} }; }
function rlDay(t) { var d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
function rlRow(x) { return Array.isArray(x) && x.length >= 6 && x.every(function (n) { return typeof n === "number" && isFinite(n); }) && x[0] > 0; }
function rlNorm(x) {
  var out = rlNew(), r = x && typeof x === "object" && x.r;
  if (!r || typeof r !== "object" || Array.isArray(r)) return out;
  Object.keys(r).forEach(function (id) { var a = Array.isArray(r[id]) ? r[id].filter(rlRow) : []; if (a.length) out.r[id] = a; });
  return out;
}
/* of two entries for one item and day, the earlier answer; a full tie falls to the text, so the order of merging never matters */
function rlFirst(x, y) { return x[4] !== y[4] ? (x[4] < y[4] ? x : y) : JSON.stringify(x) <= JSON.stringify(y) ? x : y; }
function rlTrim(L, max) {
  var all = [];
  Object.keys(L.r).forEach(function (id) { L.r[id].forEach(function (e) { all.push([e[0], id]); }); });
  if (all.length <= max) return L;
  all.sort(function (a, b) { return b[0] - a[0] || (a[1] < b[1] ? -1 : 1); });
  var out = rlNew(), keep = {};
  all.slice(0, max).forEach(function (a) { keep[a[1] + "|" + a[0]] = 1; });
  Object.keys(L.r).forEach(function (id) { var a = L.r[id].filter(function (e) { return keep[id + "|" + e[0]]; }); if (a.length) out.r[id] = a; });
  return out;
}
function rlMerge(a, b) {
  if (!a && !b) return null;
  a = rlNorm(a); b = rlNorm(b);
  var out = rlNew();
  Object.keys(a.r).concat(Object.keys(b.r)).forEach(function (id) {
    if (out.r[id]) return;
    var by = {};
    (a.r[id] || []).concat(b.r[id] || []).forEach(function (e) { by[e[0]] = by[e[0]] ? rlFirst(by[e[0]], e) : e; });
    out.r[id] = Object.keys(by).sort(function (x, y) { return x - y; }).map(function (d) { return by[d]; });
  });
  return rlTrim(out, RL_MAX);
}
/* one answer. s: the skill as it was before the answer. Only the first of the day is kept. Returns true when it was added */
function rlAdd(L, id, s, ok, secs, hint, now) {
  var day = rlDay(now), a = L.r[id] || [], last = a[a.length - 1];
  if (last && last[0] >= day) return false;
  var d = new Date(now), gap = s && s.last ? Math.max(0, day - rlDay(s.last)) : last ? day - last[0] : -1;
  (L.r[id] = a).push([day, gap, ok ? 1 : 0, Math.max(0, Math.min(6000, Math.round(secs * 10))), d.getHours() * 60 + d.getMinutes(), s ? s.box || 0 : 0, hint ? 1 : 0]);
  return true;
}
/* save beside whatever another tab or PokerPro has written since: merged, never replaced. store: { get, set } */
function rlSave(store, L) {
  var was = null; try { was = JSON.parse(store.get(RL_KEY) || "null"); } catch (e) {}
  var m = rlMerge(was, L); store.set(RL_KEY, JSON.stringify(m)); return m;
}
function rlLoad(store) { try { return rlNorm(JSON.parse(store.get(RL_KEY) || "null")); } catch (e) { return rlNew(); } }
function rlEach(L, fn) { Object.keys(L.r).forEach(function (id) { L.r[id].forEach(function (e) { fn(id, e); }); }); }
function rlCount(L) { var n = 0; rlEach(L, function () { n++; }); return n; }

/* accuracy by the hour, for the best study windows: only answers that were a real test (a day or more since the last one).
   An hour is worked out with its neighbours, and pulled toward the average, so ten lucky answers do not make a best hour.
   null until there are enough answers in enough hours. { avg, n, hours: { hour: { n, acc } }, best: [hours, best first] } */
var RL_HOUR_ALL = 300, RL_HOUR_MIN = 40, RL_HOUR_PULL = 40;
function rlHours(L) {
  var n = [], ok = [], all = 0, right = 0, h;
  for (h = 0; h < 24; h++) { n.push(0); ok.push(0); }
  rlEach(L, function (id, e) { if (e[1] < 1) return; h = Math.floor(e[4] / 60) % 24; n[h]++; ok[h] += e[2]; all++; right += e[2]; });
  if (all < RL_HOUR_ALL) return null;
  var avg = right / all, out = { avg: avg, n: all, hours: {}, best: [] };
  for (h = 0; h < 24; h++) {
    var m = n[h] + ((n[h - 1] || 0) + (n[h + 1] || 0)) / 2, k = ok[h] + ((ok[h - 1] || 0) + (ok[h + 1] || 0)) / 2;
    if (n[h] >= RL_HOUR_MIN) out.hours[h] = { n: n[h], acc: (k + RL_HOUR_PULL * avg) / (m + RL_HOUR_PULL) };
  }
  out.best = Object.keys(out.hours).map(Number).sort(function (a, b) { return out.hours[b].acc - out.hours[a].acc || a - b; });
  return out.best.length >= 3 ? out : null;
}

if (typeof module !== "undefined") module.exports = { RL_KEY: RL_KEY, RL_MAX: RL_MAX, rlNew: rlNew, rlDay: rlDay, rlNorm: rlNorm, rlMerge: rlMerge, rlAdd: rlAdd, rlSave: rlSave, rlLoad: rlLoad, rlEach: rlEach, rlCount: rlCount, rlHours: rlHours };
