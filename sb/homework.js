/* ============================================================
   HOMEWORK: problem sets that take the place of practice
   One store, `sb-homework-v1`, synced under its own top-level key so a device on an older version passes it through:
     { v: 1, sets: { id: { c: course id, n: name, due: day key, src: "book" | "pdf" | "hand", at, del, cal, show,
         probs: { pid: { s: section, k: number, t: topic, r: "solo" | "help" | "stuck", d: day, h: 1 once help was needed,
                         pres: 1 (one of the three presented), re: [[day, 1 or 0]] (retries), at, del } },
         mins:  { sid: { d: day, m: minutes, k: "timer" | "hand" | "aloud", at } } } } }
     cal: the calendar deadline this set is the same as ("-" for none; empty: found by its date and name)
     show: the day the three problems are presented (empty: the day it is due)
   Only section and problem numbers are kept, never a problem's text, and a PDF never leaves the device it was attached on.
   Merging is per problem and per timed stretch, so two devices can work on one set. Pure functions: today is always passed in.
   ============================================================ */
var HW_KEY = "sb-homework-v1", HW_SETS = 80;
var HW_PER = 12, HW_PER_TRUST = 6;          /* minutes a problem takes until yours are timed, and how many timed problems outweigh that guess */
var HW_SPLIT = 25;                          /* minutes of a set worth giving a day of its own */
var HW_FULL = 45, HW_REVIEW = 10;           /* a day with this much homework gets no extra drills, and at most this many minutes of overdue reviews */
var HW_RETRY = [2, 7], HW_RETRY_MIN = 5;    /* days until each closed-book retry, and minutes it takes */
var HW_SHOW = 3, HW_ALOUD = 10, HW_ALOUD_DAYS = [3, 1];   /* problems presented; minutes of a rehearsal; days before the presentation */

/* Axler's sections and the lessons (each with a drill) that teach them */
var HW_AXLER = { "1A": ["la_vectors"], "1B": ["la_vs"], "1C": ["la_sub", "la_sum", "la_direct"], "2A": ["la_span", "la_indep"], "2B": ["la_basis"], "2C": ["la_dim"],
  "3A": ["la_maps"], "3B": ["la_null", "la_ftlm"], "3C": ["la_matrix", "la_matmul"], "3D": ["la_inv", "la_iso"], "3E": ["la_quot"], "4": ["la_poly"],
  "5A": ["la_eig"], "5B": ["la_minpoly"], "5C": ["la_upper"], "5D": ["la_diag"], "5E": ["la_commute"], "6A": ["la_inner", "la_cs"], "6B": ["la_gs"], "6C": ["la_proj"],
  "7A": ["la_adj", "la_sa"], "7B": ["la_spectral"] };
function hwTopics(c, s) { return c === "math250" && HW_AXLER[s] || []; }
/* the lessons one problem is about: its tag, or its section's */
function hwAbout(set, p) { return p.t ? [p.t] : hwTopics(set.c, p.s); }

function hwNew() { return { v: 1, sets: {} }; }
function hwIs(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function hwMap(x) { var o = {}; if (hwIs(x)) Object.keys(x).forEach(function (k) { if (hwIs(x[k])) o[k] = x[k]; }); return o; }
function hwNorm(x) {
  var out = hwNew(), S = hwMap(hwIs(x) ? x.sets : null);
  Object.keys(S).forEach(function (id) { out.sets[id] = Object.assign({}, S[id], { probs: hwMap(S[id].probs), mins: hwMap(S[id].mins) }); });
  return out;
}
function hwText(x) { return x === null || typeof x !== "object" ? JSON.stringify(x) : Array.isArray(x) ? "[" + x.map(hwText).join() + "]" : "{" + Object.keys(x).sort().map(function (k) { return k + ":" + hwText(x[k]); }).join() + "}"; }
function hwLater(x, y) { if (!x) return y; if (!y) return x; var a = +x.at || 0, b = +y.at || 0; return a !== b ? (a > b ? x : y) : hwText(x) >= hwText(y) ? x : y; }
function hwEach(a, b) { var o = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { o[k] = hwLater(a[k], b[k]); }); return o; }
function hwMerge(a, b) {
  if (!a && !b) return null;
  a = hwNorm(a); b = hwNorm(b);
  var out = hwNew();
  Object.keys(a.sets).concat(Object.keys(b.sets)).forEach(function (id) {
    var x = a.sets[id], y = b.sets[id]; if (out.sets[id]) return;
    if (!x || !y) { out.sets[id] = x || y; return; }
    var top = hwLater(Object.assign({}, x, { probs: 0, mins: 0 }), Object.assign({}, y, { probs: 0, mins: 0 }));
    out.sets[id] = Object.assign({}, top, { probs: hwEach(x.probs, y.probs), mins: hwEach(x.mins, y.mins) });
  });
  var ids = Object.keys(out.sets);
  if (ids.length > HW_SETS) ids.sort(function (p, q) { var c = String(out.sets[q].due || ""), d = String(out.sets[p].due || ""); return c < d ? -1 : c > d ? 1 : p < q ? -1 : 1; }).slice(HW_SETS).forEach(function (id) { delete out.sets[id]; });
  return out;
}

/* ---- day keys ---- */
function hwDate(k) { var p = String(k).split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
function hwAdd(k, n) { var d = hwDate(k); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function hwDays(a, b) { return Math.round((hwDate(b) - hwDate(a)) / 864e5); }

/* ---- the checklist ---- */
/* "2A: 1, 3, 5-9; 2B: 4" -> { list: [{ s, k }], bad: [what could not be read] }. Sections are optional; "5-9 odd" and "5a" work */
var HW_RANGE = 60;
function hwSec(s) { return s.replace(/[\s§]/g, "").replace(/^(\d+)\.([A-Za-z])$/, "$1$2").toUpperCase(); }
function hwParse(text) {
  var out = { list: [], bad: [] }, seen = {}, sec = "";
  function put(k) { var id = sec + "." + k; if (seen[id]) return; seen[id] = 1; out.list.push({ s: sec, k: k }); }
  String(text || "").replace(/[–—−]/g, "-").replace(/[,\s]+(?=(?:§|sec(?:tion)?\.?\s*)?\d{1,2}\.?[A-Za-z]\s*:)/gi, ";").split(/[;\n\r]+/).forEach(function (part) {
    part = part.trim(); if (!part) return;
    var head = /^(?:axler|book)?[\s,]*(?:§|sec(?:tion|s)?\.?|ch(?:apter|ap)?\.?)?\s*(\d{1,2}\s*\.?\s*[A-Za-z]|\d{1,2}(?:\.\d{1,2})?)\s*(?::|#|(?:problems?|exercises?|ex\.?|prob\.?|nos?\.?)(?=[\s\d#:]))/i.exec(part) || /^(?:axler|book|§|sec(?:tion)?\.?)?\s*(\d{1,2}\.?[A-Z])\s+(?=\d)/.exec(part);
    if (head) { sec = hwSec(head[1]); part = part.slice(head[0].length); }
    part = part.replace(/\b(problems?|exercises?|prob\.?|numbers?|nos?\.|and|ex\.)/gi, " ").replace(/[#&]/g, " ").replace(/(\d)\s*(?:-|\bto\b)\s*(\d)/gi, "$1-$2");
    var last = null;
    part.split(/[,\s:]+/).forEach(function (w) {
      if (!w) return; w = w.replace(/[.)]+$/, "").replace(/^\(/, "").replace(/\(([a-z])$/i, "$1");
      var m = /^(\d{1,3})-(\d{1,3})$/.exec(w);
      if (m) { var a = +m[1], b = +m[2]; if (b < a || b - a > HW_RANGE) { out.bad.push(w); last = null; return; } last = { at: out.list.length, sec: sec }; for (; a <= b; a++) put(String(a)); return; }
      if (/^(odds?|evens?)$/i.test(w) && last) { var odd = /^o/i.test(w) ? 1 : 0; out.list = out.list.filter(function (p, i) { var keep = i < last.at || +p.k % 2 === odd; if (!keep) delete seen[p.s + "." + p.k]; return keep; }); last = null; return; }
      last = null;
      if (/^\d{1,3}[a-z]?$/i.test(w) && +/^\d+/.exec(w)[0] > 0) put(w.toLowerCase()); else out.bad.push(w);
    });
  });
  return out;
}
/* problem numbers from the text of a PDF, or [] when there are none to read (a scan, for example).
   First "2A: 1, 4" or "2A #1, 4, 5" anywhere; then "Problem 2A.5"; then lines that start 1. 2. 3. and count up */
function hwReadText(text) {
  text = String(text || "").replace(/[–—−]/g, "-");
  var out = [], seen = {}, m;
  function put(s, k) { var id = s + "." + k; if (!seen[id]) { seen[id] = 1; out.push({ s: s, k: k }); } }
  var re = /\b(\d{1,2}\s?\.?\s?[A-F])\s*(?::|#|\(?(?:problems?|exercises?)\b\s*#?)\s*(\d{1,3}(?!\d|\s?\.?\s?[A-F]\b)(?:\s*-\s*\d{1,3}(?!\d|\s?\.?\s?[A-F]\b))?(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+)#?\d{1,3}(?!\d|\s?\.?\s?[A-F]\b)(?:\s*-\s*\d{1,3}(?!\d|\s?\.?\s?[A-F]\b))?)*)/g;
  while ((m = re.exec(text))) hwParse(hwSec(m[1]) + ": " + m[2]).list.forEach(function (p) { put(p.s, p.k); });
  re = /\b(?:problems?|exercises?)\s+(\d{1,2}[A-F])[. #\t]+(\d{1,3})\b/gi;
  while ((m = re.exec(text))) put(hwSec(m[1]), String(+m[2]));
  re = /\b(?:problems?|exercises?)\s+(\d{1,3}(?:\s*(?:,|and|-)\s*(?:and\s+)?\d{1,3})*)\s*(?:,|in|from|of)*\s*(?:section|§)\s*(\d{1,2}\.?[A-F])\b/gi;
  while ((m = re.exec(text))) hwParse(hwSec(m[2]) + ": " + m[1]).list.forEach(function (p) { put(p.s, p.k); });
  if (out.length) return out;
  var next = 1, sec = "", all = [];
  text.split(/\n/).forEach(function (line) {
    var h = /^\s*(?:§|section|exercises?|axler)\s*(\d{1,2}\.?[A-F])\b/i.exec(line); if (h) { sec = hwSec(h[1]); next = 1; }
    var q = /^\s*(?:problem|exercise|question)\s*#?(\d{1,2})\b/i.exec(line) || /^\s*[(#]?(\d{1,2})[.):]\s/.exec(line + " ");
    if (q && +q[1] >= next && +q[1] <= next + 12) { all.push([sec, q[1]]); next = +q[1] + 1; }
  });
  if (all.length >= 2 || all.length && /problem|exercise|question/i.test(text)) all.forEach(function (x) { put(x[0], String(+x[1])); });
  return out;
}
/* the list as one line to edit: "2A: 1, 3, 5-9; 2B: 4" */
function hwLine(list) {
  var by = [], at = {};
  list.forEach(function (p) { var s = p.s || ""; if (!at[s]) by.push(at[s] = { s: s, k: [] }); at[s].k.push(p.k); });
  return by.map(function (g) {
    var out = [], i = 0;
    while (i < g.k.length) { var j = i; while (/^\d+$/.test(g.k[j]) && g.k[j + 1] === String(+g.k[j] + 1)) j++; if (j - i >= 2) { out.push(g.k[i] + "-" + g.k[j]); i = j + 1; } else out.push(g.k[i++]); }
    return (g.s ? g.s + ": " : "") + out.join(", ");
  }).join("; ");
}
function hwPid(p) { return (p.s || "p") + "." + p.k; }
/* put a corrected list on a set: results on problems that stay are kept, dropped ones are marked, never forgotten by a merge */
function hwSetList(set, list, now) {
  var want = {}; list.forEach(function (p) { want[hwPid(p)] = p; });
  Object.keys(set.probs).forEach(function (id) { var p = set.probs[id]; if (!want[id] && !p.del) set.probs[id] = Object.assign({}, p, { del: 1, at: now }); });
  Object.keys(want).forEach(function (id) { var p = set.probs[id]; if (!p) set.probs[id] = { s: want[id].s || "", k: String(want[id].k), at: now }; else if (p.del) { p = Object.assign({}, p, { at: now }); delete p.del; set.probs[id] = p; } });
  return set;
}
function hwNum(k) { return parseInt(k, 10) || 0; }
function hwProbs(set) {
  return Object.keys(set.probs).filter(function (id) { return !set.probs[id].del; }).map(function (id) { return Object.assign({ id: id }, set.probs[id]); })
    .sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : hwNum(a.k) - hwNum(b.k) || (a.k < b.k ? -1 : 1); });
}
function hwSets(H) { return Object.keys(H.sets).filter(function (id) { var s = H.sets[id]; return !s.del && s.due; }).map(function (id) { return Object.assign({ id: id }, H.sets[id]); }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : a.id < b.id ? -1 : 1; }); }

/* one tap. Tapping the same answer again takes it back */
function hwMark(set, pid, r, day, now) {
  var p = set.probs[pid]; if (!p) return null;
  var q = Object.assign({}, p, { at: now });
  if (p.r === r && p.d === day) { delete q.r; delete q.d; if (r !== "solo" && !q.re) delete q.h; }
  else { q.r = r; q.d = day; if (r !== "solo") q.h = 1; }
  return set.probs[pid] = q;
}

/* ---- minutes ---- */
function hwLog(set, m, kind, day, now, sid) { set.mins[sid || "m" + now.toString(36)] = { d: day, m: Math.round(m * 10) / 10, k: kind, at: now }; }
function hwSpent(set, day, kind) { return Object.keys(set.mins).reduce(function (a, k) { var x = set.mins[k]; return a + (x.del || day && x.d !== day || x.k === "tick" || kind && (kind === "aloud") !== (x.k === "aloud") ? 0 : +x.m || 0); }, 0); }
/* minutes of homework in a course on a day, rehearsals included */
function hwDoneOn(H, c, day) { return hwSets(H).reduce(function (a, s) { return a + (c && s.c !== c ? 0 : hwSpent(s, day)); }, 0); }
/* minutes a problem takes in this course, from the days before today, so today's share does not move while it is being worked */
function hwPer(H, c, today) {
  var m = 0, n = 0;
  hwSets(H).forEach(function (s) {
    if (s.c !== c) return;
    var days = {}; Object.keys(s.mins).forEach(function (k) { var x = s.mins[k]; if (!x.del && x.k !== "aloud" && x.d < today) days[x.d] = (days[x.d] || 0) + (+x.m || 0); });
    hwProbs(s).forEach(function (p) { if (p.r && p.d < today) n++; });
    Object.keys(days).forEach(function (d) { m += days[d]; });
  });
  return Math.max(4, Math.min(45, n ? (HW_PER * HW_PER_TRUST + m) / (HW_PER_TRUST + n) : HW_PER));
}

/* the last day to work on a set: the day before it is due, or today when that has gone by */
function hwLast(set, today) { var d = hwAdd(set.due, -1); return d < today ? (set.due >= today ? today : d) : d; }
/* problems still to do as today began: never marked, marked today, or stuck on earlier */
function hwOpen(set, today) { return hwProbs(set).filter(function (p) { return !p.r || p.d >= today || p.r === "stuck"; }); }
/* one set over its days. free(day): free minutes. Days worth less than HW_SPLIT are not used, the freest are, and the work follows their free time.
   A set with no checklist yet asks for an hour in all, less what has been worked. { need, per, days: { day: { min, n } } } */
var HW_BLIND = 60;
function hwSpread(H, set, today, free) {
  var last = hwLast(set, today), out = { need: 0, per: hwPer(H, set.c, today), days: {} };
  if (last < today) return out;
  var open = hwOpen(set, today), blind = !hwProbs(set).length, before = 0, days = [], k;
  if (blind) { Object.keys(set.mins).forEach(function (s) { var x = set.mins[s]; if (!x.del && x.d < today) before += +x.m || 0; }); if (set.done) return out; }
  out.need = blind ? Math.max(0, HW_BLIND - before) : open.length * out.per;
  if (out.need < 1) return out;
  for (k = today; k <= last; k = hwAdd(k, 1)) days.push({ k: k, f: Math.max(0, free(k)) });
  var n = Math.max(1, Math.min(days.length, Math.floor(out.need / HW_SPLIT)));
  var pick = days.slice().sort(function (a, b) { return b.f - a.f || (a.k < b.k ? -1 : 1); }).slice(0, n).sort(function (a, b) { return a.k < b.k ? -1 : 1; });
  var tot = pick.reduce(function (a, d) { return a + d.f; }, 0), left = blind ? Math.round(out.need) : open.length;
  pick.forEach(function (d, i) {
    var share = tot ? d.f / tot : 1 / pick.length, m = i === pick.length - 1 ? left : Math.min(left, blind ? Math.round(out.need * share / 5) * 5 : Math.max(1, Math.round(open.length * share)));
    left -= m; if (m > 0) out.days[d.k] = blind ? { min: m, n: 0 } : { min: Math.round(m * out.per), n: m };
  });
  return out;
}
/* what is left of today's share: { min, n, all (today's share), done } or null when the set asks for nothing today */
function hwToday(H, set, today, free) {
  var P = hwSpread(H, set, today, free), d = P.days[today]; if (!d) return null;
  var ticked = hwProbs(set).filter(function (p) { return p.r && p.d === today; }).length, spent = hwSpent(set, today, "work"), n = Math.max(0, d.n - ticked);
  var done = set.done || (d.n ? n === 0 || spent >= d.min : spent >= d.min - 2);
  return { all: d.min, n: d.n, left: n, done: !!done, min: done ? 0 : Math.max(5, Math.round(d.n ? Math.min(n * P.per, d.min - spent) : d.min - spent)), spent: spent, per: P.per };
}
/* the lessons this set is about on the days still to come and today */
function hwCovers(set) { var o = {}; hwProbs(set).forEach(function (p) { hwAbout(set, p).forEach(function (t) { o[t] = 1; }); }); return o; }

/* ---- making it stick: only what needed help comes back ---- */
/* the day a problem's next closed-book retry is due, or null. Two in a row right and it is finished; a miss starts again at two days */
function hwRetryDay(set, p, today) {
  if (!p.h || !p.r || !p.d) return null;
  if (p.r === "stuck" && hwLast(set, today) >= today && set.due > today) return null;   /* still being worked on in the set itself */
  var re = Array.isArray(p.re) ? p.re : [], n = 0; for (var i = re.length - 1; i >= 0 && re[i][1]; i--) n++;
  if (n >= HW_RETRY.length) return null;
  return hwAdd(re.length ? re[re.length - 1][0] : p.d, HW_RETRY[n]);
}
/* retries due by a day, oldest first, no more than the ten minutes hold. max: minutes left for them */
function hwRetries(H, c, day, today, max) {
  var out = [];
  hwSets(H).forEach(function (s) { if (c && s.c !== c) return; hwProbs(s).forEach(function (p) { var d = hwRetryDay(s, p, today); if (d && d <= day) out.push({ set: s.id, name: s.n, c: s.c, p: p, day: d }); }); });
  out.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : hwPid(a.p) < hwPid(b.p) ? -1 : 1; });
  return out.slice(0, Math.floor((max == null ? HW_REVIEW : max) / HW_RETRY_MIN));
}
function hwRetried(set, pid, ok, day, now) { var p = set.probs[pid]; if (!p) return; set.probs[pid] = Object.assign({}, p, { re: (p.re || []).filter(function (x) { return x[0] !== day; }).concat([[day, ok ? 1 : 0]]).slice(-8), at: now }); }

/* ---- the three presented at the board ---- */
function hwShow(set) { return hwProbs(set).filter(function (p) { return p.pres; }); }
function hwShowDay(set) { return set.show || set.due; }
/* does a day hold a rehearsal: three days before the presentation and the day before it, or the first day left when both have gone by */
function hwAloudOn(set, day, today) {
  var n = hwShow(set).length, at = hwShowDay(set); if (!n || day >= at && !(day === at && today === at && !hwSpent(set, null, "aloud"))) return 0;
  if (day === at) return Math.round(HW_ALOUD * n / HW_SHOW);
  return HW_ALOUD_DAYS.some(function (d) { return hwAdd(at, -d) === day; }) ? Math.max(4, Math.round(HW_ALOUD * n / HW_SHOW)) : 0;
}

/* ---- an hour of homework takes the place of an hour of practice ----
   items: a course's items for the day (sb/school.js). o: { min: minutes of homework done and planned that day, todo: of those, the ones still to do,
   retry: minutes of retries that day, exam: days until the course's exam (or null), other: { n, min } reviews due on topics the homework does not cover,
   due: { n, min } all reviews due }.
   With HW_FULL minutes or more: no drills and no whiteboard, and at most HW_REVIEW minutes of reviews and retries together, only on other topics.
   With less: minute for minute, first extra practice, then timed sets, then drills, then reviews on the topics it covers. Lessons always stay */
function hwTrade(items, o) {
  if (!(o.min > 0)) return items;
  var near = o.exam != null && o.exam <= 14, full = o.min >= HW_FULL, out = items.map(function (x) { return Object.assign({}, x); });
  var rank = function (x) { return x.kind === "lesson" || x.kind === "homework" ? 9 : x.soft ? 0 : x.id === "timed" ? 1 : x.kind === "review" ? 3 : 2; };
  if (full) return out.filter(function (x) {
    var r = rank(x); if (r === 9) return true;
    if (r === 1) return near;   /* exam practice stays in the two weeks before, inside the same limit */
    if (r !== 3) return false;
    var m = Math.min(Math.round(o.other.min), HW_REVIEW - (o.retry || 0)); if (!(o.other.n > 0) || m < 3) return false;
    x.min = m; x.cap = HW_REVIEW - (o.retry || 0); x.total = Math.round(o.other.min); x.label = "Review " + o.other.n + " skill" + (o.other.n === 1 ? "" : "s") + " the homework does not cover"; x.why = "Ten minutes at most today: the homework is the practice."; return true;
  });
  var left = o.min;
  out.slice().sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (x) {
    var r = rank(x); if (r === 9 || r === 1 && near) return;
    var most = r === 3 ? Math.max(0, x.min - o.other.min) : x.min, cut = Math.min(most, r ? left : Math.min(left, o.todo)); if (cut <= 0) return;
    left -= cut; x.min = Math.round(x.min - cut); if (r === 3) x.most = x.min, x.why = "The homework practises the rest of what is due.";
  });
  return out.filter(function (x) { return x.kind === "lesson" || x.min >= (x.kind === "review" ? 3 : 5); });
}

/* ---- the same homework on a linked calendar ---- */
function hwWords(s) { return String(s || "").toLowerCase().replace(/\b(hw|pset|p-set|problem set|homework set|assignment|problems)\b/g, "homework").replace(/[^a-z0-9]+/g, " ").trim(); }
function hwNums(s) { return (hwWords(s).replace(/\b(math|stat)\s*\d{3}\b/g, " ").match(/\d+/g) || []).filter(function (n) { return n.length < 3; }); }
/* deadlines: from plDeadlines. code: the course's code ("MATH 250"). The id of the one that is this set, or null */
function hwSame(set, deadlines, code) {
  if (set.cal === "-") return null;
  if (set.cal) return set.cal;
  var mine = hwWords(set.n), nums = hwNums(set.n), num = (/\d{3}/.exec(code || "") || [""])[0], best = null, top = 0;
  deadlines.forEach(function (d) {
    if (d.type === "exam" || d.type === "quiz" || Math.abs(hwDays(d.key, set.due)) > 1) return;
    var w = hwWords(d.n), all = w + " " + hwWords(d.cal), dn = hwNums(d.n), other = /\b(math|stat|econ|hist|phys|chem|biol|engl|psyc|govt|phil|cmsc)\s*(\d{3})\b/.exec(all), score = 0;
    if (other && num && other[2] !== num && all.indexOf(num) < 0) return;   /* another course's homework */
    if (nums.length && dn.length && !nums.some(function (n) { return dn.indexOf(n) >= 0; })) return;   /* homework 3 is not homework 4 */
    if (w === mine) score = 5; else if (mine && (w.indexOf(mine) >= 0 || mine.indexOf(w) >= 0)) score = 4;
    else if (/homework/.test(w) && num && all.indexOf(num) >= 0) score = 3;
    else if (/homework/.test(w) && /homework/.test(mine) && nums.length && dn.length) score = 2;
    if (score && d.key === set.due) score += 0.5;
    if (score > top) { top = score; best = d.id; }
  });
  return best;
}

if (typeof module !== "undefined") module.exports = { HW_KEY: HW_KEY, HW_AXLER: HW_AXLER, HW_FULL: HW_FULL, HW_REVIEW: HW_REVIEW, HW_PER: HW_PER, hwNew: hwNew, hwNorm: hwNorm, hwMerge: hwMerge, hwParse: hwParse, hwReadText: hwReadText, hwLine: hwLine, hwSetList: hwSetList, hwPid: hwPid, hwProbs: hwProbs, hwSets: hwSets,
  hwMark: hwMark, hwLog: hwLog, hwSpent: hwSpent, hwDoneOn: hwDoneOn, hwPer: hwPer, hwSpread: hwSpread, hwToday: hwToday, hwCovers: hwCovers, hwRetryDay: hwRetryDay, hwRetries: hwRetries, hwRetried: hwRetried, hwAloudOn: hwAloudOn, hwSame: hwSame, hwTrade: hwTrade, hwLast: hwLast, hwShowDay: hwShowDay, hwAdd: hwAdd, hwDays: hwDays, hwTopics: hwTopics, hwAbout: hwAbout, hwShow: hwShow };
