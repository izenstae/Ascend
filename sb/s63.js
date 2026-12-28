/* ============================================================
   SERIES 63, THE PLAN: the exam date, the hours the bought prep
   course still needs, its scores, and what is weak.
   State (HUB.s63), all of it synced:
     set:    { date, booked, by, start, hours, passed, items, at }   the newest copy wins
     read:   { sectionId: { v, at } }                a section watched and read
     scores: { id: { d, s, n, ok, src, by, at } }    s: a section or "all", src: "km" (Knopman) or "own"
     hours:  { id: { d, min, at } }                  time logged by hand, beside the sessions ticked in the plan
     book:   { "1.1": { v, at } }                    a part of the textbook read; "n:1.1" its notes gone over, "r:1" chapter 1 read again,
                                                     "p:tb" the page a file was left on
     kc:     { hash: { m, iv, due, at } }            a Key Concepts card: 0 blank, 1 one check, 2 two checks, and when it comes back
   A removed entry stays as { del: 1, at }, so it cannot come back from another device.
   The hours become a project in the planner (plExtra in planner.js), so they follow
   schoolwork and never land on a game or travel day.
   The book's own words, pages and questions are never here: this file and the site are public. NF_BOOK holds
   only which page each part starts on. The files are opened on the device (s63_book.js, ui/44_s63_book.js).
   Pure functions; the page is ui/46_s63.js.
   ============================================================ */
var NF_PASS = 43 / 60, NF_AIM = 0.8, NF_REVIEW_DAYS = 14, NF_RETAKE_DAYS = 30, NF_WEEK_MAX = 10;
/* what the $200 package lists on knopman.com, December 2026. It can be corrected on the page */
var NF_ITEMS = ["Video lectures", "Textbook", "Question bank", "Flashcards", "Benchmark exams", "Faculty support"];
/* the order to study in: who registers, then securities and the Administrator, then the two big sections closest to the exam */
var NF_ORDER = ["bd", "ag", "ia", "iar", "sec", "rem", "com", "eth"];

function nfIsObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function nfDefault() { return { date: "2027-02-26", booked: false, by: "2027-03-09", start: "2026-12-28", hours: 35, passed: "", items: NF_ITEMS.slice(), at: 0 }; }
function nfDate(x) { return typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(new Date(x + "T12:00:00")); }
function nfNorm(x) {
  x = nfIsObj(x) ? x : {};
  var D = nfDefault(), s = nfIsObj(x.set) ? x.set : {}, set = Object.assign({}, D, s);
  ["date", "by", "start"].forEach(function (k) { if (!nfDate(set[k])) set[k] = D[k]; });
  if (!nfDate(set.passed)) set.passed = "";
  set.booked = !!set.booked; set.hours = isFinite(+set.hours) && s.hours != null ? Math.max(1, Math.min(200, +set.hours)) : D.hours;
  set.items = Array.isArray(set.items) ? set.items.filter(function (i) { return typeof i === "string" && i; }).slice(0, 20) : D.items; set.at = isFinite(+set.at) ? +set.at : 0;
  function map(m, good) { var o = {}; if (nfIsObj(m)) Object.keys(m).forEach(function (k) { var v = m[k]; if (nfIsObj(v) && (v.del || good(v))) o[k] = v; }); return o; }
  return { set: set, read: map(x.read, function () { return true; }), scores: map(x.scores, function (v) { return nfDate(v.d) && +v.n > 0 && +v.ok >= 0 && +v.ok <= +v.n && typeof v.s === "string"; }), hours: map(x.hours, function (v) { return nfDate(v.d) && +v.min > 0; }),
    book: map(x.book, function (v) { return isFinite(+v.v) && v.v != null; }), kc: map(x.kc, function (v) { return v.m >= 0 && v.m <= 2 && nfDate(v.due); }) };
}
function nfCanon(x) { return nfIsObj(x) ? "{" + Object.keys(x).sort().map(function (k) { return k + ":" + nfCanon(x[k]); }).join() + "}" : JSON.stringify(x); }
/* two devices: the newest copy of each entry, whichever order they meet in */
function nfMerge(a, b) {
  if (!nfIsObj(a) && !nfIsObj(b)) return null;
  if (!nfIsObj(a)) return nfNorm(b); if (!nfIsObj(b)) return nfNorm(a);
  a = nfNorm(a); b = nfNorm(b);
  function newer(x, y) { if (!x) return y; if (!y) return x; var p = +x.at || 0, q = +y.at || 0; return p !== q ? (q > p ? y : x) : nfCanon(y) > nfCanon(x) ? y : x; }
  function both(x, y) { var o = {}; Object.keys(x).concat(Object.keys(y)).forEach(function (k) { o[k] = newer(x[k], y[k]); }); return o; }
  return { set: newer(a.set, b.set), read: both(a.read, b.read), scores: both(a.scores, b.scores), hours: both(a.hours, b.hours), book: both(a.book, b.book), kc: both(a.kc, b.kc) };
}
function nfKeyAdd(k, n) { var d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function nfDays(a, b) { return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5); }
function nfLive(m) { return Object.keys(m).filter(function (k) { return !m[k].del; }).map(function (k) { return Object.assign({ id: k }, m[k]); }).sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : (x.at || 0) - (y.at || 0); }); }
function nfRead(st, id) { return !!(st.read[id] && st.read[id].v); }
/* minutes per day logged by hand */
function nfLogged(st) { var o = {}; nfLive(st.hours).forEach(function (h) { o[h.d] = (o[h.d] || 0) + +h.min; }); return o; }
/* worked: { day: minutes }, everything done so far. The pace is set once a week, from what was left on its Sunday, so a session done today does not move the rest of the week */
function nfPlan(st, worked, today) {
  var S = st.set, sun = nfKeyAdd(today, -new Date(today + "T12:00:00").getDay()), from = S.start > sun ? S.start : sun, to = nfKeyAdd(S.date, -1), all = 0, before = 0;
  Object.keys(worked || {}).forEach(function (k) { all += worked[k]; if (k < from) before += worked[k]; });
  var left = Math.max(0, S.hours * 60 - before), days = nfDays(from, to) + 1, over = !!S.passed || today >= S.date;
  var h = over || days < 1 ? 0 : left / 60 / (days / 7), week = Math.min(NF_WEEK_MAX, Math.ceil(h * 2 - 0.05) / 2);
  return { done: all, left: Math.max(0, S.hours * 60 - all), week: week, tight: h > NF_WEEK_MAX, days: nfDays(today, S.date), over: over,
    project: over || !week ? null : { id: "s63", n: "Series 63", h: week, max: 45, from: S.start, to: to } };
}
/* the last day a first try can fall on and still leave time for one retake before `by` */
function nfRetakeBy(st) { return nfKeyAdd(st.set.by, -1 - NF_RETAKE_DAYS); }
/* each section: read or not, the share right over its last three Knopman quizzes, and over this app's own questions. own: { drillId: { ok, n } } */
function nfSections(st, own) {
  var Q = nfLive(st.scores);
  return NF_SECTIONS.map(function (s) {
    var km = Q.filter(function (x) { return x.s === s.id && x.src !== "own"; }).slice(-3), ok = 0, n = 0, o = 0, m = 0;
    km.forEach(function (x) { ok += +x.ok; n += +x.n; });
    s.drills.forEach(function (d) { var r = (own || {})[d]; if (r) { o += r.ok; m += r.n; } });
    Q.filter(function (x) { return x.src === "own" && nfIsObj(x.by) && Array.isArray(x.by[s.id]); }).slice(-1).forEach(function (x) { o += +x.by[s.id][0] || 0; m += +x.by[s.id][1] || 0; });
    var tot = n + m;
    return { id: s.id, name: s.name, n: s.n, read: nfRead(st, s.id), km: n ? ok / n : null, own: m ? o / m : null, seen: tot, score: tot ? (ok + o) / tot : null };
  });
}
/* the weakest first: what more points are to be had there, by the section's weight. Ten answers are needed to judge one */
function nfWeak(rows) { return rows.filter(function (r) { return r.seen >= 10 && r.score < NF_AIM; }).sort(function (a, b) { return b.n * (NF_AIM - b.score) - a.n * (NF_AIM - a.score) || (a.id < b.id ? -1 : 1); }); }
function nfExams(st) { return nfLive(st.scores).filter(function (x) { return x.s === "all"; }); }
/* ready: the last two whole exams at 80% or better */
function nfReady(st) { var E = nfExams(st).slice(-2).map(function (x) { return x.ok / x.n; }); return { n: nfExams(st).length, last: E.length ? E[E.length - 1] : null, avg: E.length ? E.reduce(function (a, b) { return a + b; }, 0) / E.length : null, ok: E.length === 2 && E.every(function (x) { return x >= NF_AIM; }) }; }
/* ---- the textbook, 3rd edition: chapter, its sections here, the page each part starts on, the answers' page, the last page ---- */
var NF_BOOK = [
  { n: 1, name: "Broker-dealers and agents", secs: ["bd", "ag"], from: 13, ans: 36, to: 40, again: true, parts: [["1.1", 14, "What a broker-dealer is"], ["1.2", 19, "What an agent is"], ["1.3", 26, "Registering them"], ["1.4", 30, "Rules once registered"], ["1.5", 34, "Rules for agents"]] },
  { n: 2, name: "Advisers and their representatives", secs: ["ia", "iar"], from: 41, ans: 62, to: 64, parts: [["2.1", 42, "What an adviser is"], ["2.2", 46, "Federal or state"], ["2.3", 52, "What a representative is"], ["2.4", 55, "Registering them"], ["2.5", 57, "Rules once registered"]] },
  { n: 3, name: "Securities and issuers", secs: ["sec"], from: 65, ans: 79, to: 83, parts: [["3.1", 66, "What a security is"], ["3.2", 68, "Registering securities"], ["3.3", 73, "Exempt securities"], ["3.4", 75, "Exempt transactions"], ["3.5", 77, "What the Administrator can do"]] },
  { n: 4, name: "Remedies and the Administrator", secs: ["rem"], from: 85, ans: 99, to: 102, parts: [["4.1", 86, "The Administrator"], ["4.2", 88, "Power over registrations"], ["4.3", 93, "Investigations and penalties"], ["4.4", 97, "Records and examinations"]] },
  { n: 5, name: "Communications", secs: ["com"], from: 103, ans: 123, to: 126, again: true, parts: [["5.1", 104, "Standards"], ["5.2", 106, "Adviser marketing"], ["5.3", 114, "Disclosures to new clients"], ["5.4", 117, "The brochure"], ["5.5", 119, "Margin and options"]] },
  { n: 6, name: "Ethics", secs: ["eth"], from: 127, ans: 159, to: 162, again: true, parts: [["6.1", 128, "Fraud and unethical acts"], ["6.2", 132, "Prohibited practices"], ["6.3", 143, "Standards for advisers"], ["6.4", 149, "Continuity and cybersecurity"], ["6.5", 152, "Fees and compensation"], ["6.6", 156, "Inside information"]] }
];
/* the coach's advice (December 2026): the whole book once, chapters 1, 5 and 6 again, notes gone over within two days, 500 questions, Key Concepts throughout */
var NF_QUESTIONS = 500, NF_CHUNK = 14;
function nfDayOf(at) { var d = new Date(+at); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
/* a chapter ticked among the eight sections counts as read, part by part, unless a part says otherwise */
function nfPart(st, c, id) { var x = st.book[id]; return x && !x.del ? !!x.v : c.secs.every(function (s) { return nfRead(st, s); }); }
function nfChapter(st, c) { return c.parts.every(function (p) { return nfPart(st, c, p[0]); }); }
function nfAgain(st, c) { var x = st.book["r:" + c.n]; return !!(x && x.v); }
/* where a part ends: the page before the next one, or before the chapter's answers */
function nfPartEnd(c, i) { return (c.parts[i + 1] ? c.parts[i + 1][1] : c.ans) - 1; }
/* the next session's reading: parts of one chapter, up to about fourteen pages, or null when the book is read */
function nfReadNext(st) {
  for (var k = 0; k < NF_BOOK.length; k++) {
    var c = NF_BOOK[k], ids = [], from = 0, to = 0;
    for (var i = 0; i < c.parts.length; i++) {
      if (nfPart(st, c, c.parts[i][0])) { if (ids.length) break; continue; }
      if (ids.length && nfPartEnd(c, i) - from + 1 > NF_CHUNK) break;
      if (!ids.length) from = i ? c.parts[i][1] : c.from;
      ids.push(c.parts[i][0]); to = nfPartEnd(c, i);
    }
    if (ids.length) return { c: c, ids: ids, from: from, to: to, last: c.parts.every(function (p) { return ids.indexOf(p[0]) >= 0 || nfPart(st, c, p[0]); }) };
  }
  return null;
}
/* parts read on an earlier day whose notes have not been gone over. After a week they are left alone */
function nfNotes(st, today) {
  var out = []; NF_BOOK.forEach(function (c) { c.parts.forEach(function (p) { var x = st.book[p[0]], n = st.book["n:" + p[0]]; if (!x || !x.v || n && n.v) return; var d = nfDays(nfDayOf(x.at), today); if (d >= 1 && d <= 7) out.push(p[0]); }); });
  return out;
}
/* the practice questions answered in Knopman, from its scores */
function nfAsked(st) { return nfLive(st.scores).reduce(function (a, x) { return a + (x.src === "own" ? 0 : +x.n); }, 0); }
function nfAnd(L) { return L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1]; }
/* parts in a row, said short: 3.1 to 3.4 */
function nfIds(L) { return L.length > 2 && +L[L.length - 1].slice(2) - +L[0].slice(2) === L.length - 1 && L[0][0] === L[L.length - 1][0] ? L[0] + " to " + L[L.length - 1] : nfAnd(L); }
/* what the next session is for. ahead: how many sessions come before it, for the days still to come */
function nfNext(st, rows, today, ahead) {
  var left = nfDays(today, st.set.date), weak = nfWeak(rows), R = nfReady(st);
  function nm(id) { return NF_SECTIONS.filter(function (s) { return s.id === id; })[0].name; }
  if (st.set.passed) return { kind: "done", label: "Passed", why: "Nothing left to do." };
  if (left > 0 && left <= 2) return { kind: "light", label: "Key Concepts, front to back", why: "The last two days: all of Key Concepts once, then the flowcharts. No new material." };
  var B = Object.assign({}, st.book), sim = Object.assign({}, st, { book: B });
  for (var i = 0; i < (ahead || 0); i++) { var z = nfReadNext(sim); if (!z) break; z.ids.forEach(function (id) { B[id] = { v: 1, at: 0 }; }); }
  var rd = nfReadNext(sim), notes = ahead ? [] : nfNotes(st, today), first = notes.length ? "Start with your notes from " + nfIds(notes) + ". " : "";
  if (rd && left > NF_REVIEW_DAYS) return { kind: "read", s: rd.c.secs[0], ids: rd.ids, page: rd.from, label: "read " + nfIds(rd.ids) + ", p. " + rd.from + "–" + rd.to,
    why: first + "Watch the lecture and read these pages in chapter " + rd.c.n + ", taking notes by hand" + (rd.last ? ", then take the chapter quiz in the question bank." : ".") + " Finish with its Key Concepts." };
  var E = nfExams(st), last = E[E.length - 1], gap = last ? Math.max(0, nfDays(last.d, today)) : 99, asked = nfAsked(st), more = asked < NF_QUESTIONS ? " " + asked + " of " + NF_QUESTIONS + " practice questions done." : "";
  var again = NF_BOOK.filter(function (c) { return c.again && !nfAgain(st, c); }).sort(function (a, b) { function lo(c) { return Math.min.apply(null, rows.filter(function (r) { return c.secs.indexOf(r.id) >= 0; }).map(function (r) { return r.seen >= 10 ? r.score : 1; })); } return lo(a) - lo(b) || a.n - b.n; })[0];
  if (gap <= 1 && weak.length) return { kind: "weak", s: weak[0].id, label: "fix " + weak[0].name.toLowerCase(), why: first + "Your weakest section for its size. Go over its notes, then a quiz on it alone." + more };
  if (gap <= 2 && !rd && again) return { kind: "again", ch: again.n, page: again.from, label: "read chapter " + again.n + " again, p. " + again.from + "–" + (again.ans - 1), why: first + "Chapters 1, 5 and 6 carry 70% of the exam, so they are read twice. Then a quiz on it." + more };
  if (gap <= 2 && weak.length) return { kind: "weak", s: weak[0].id, label: "fix " + weak[0].name.toLowerCase(), why: "Your weakest section for its size. Go over its notes, then a quiz on it alone." + more };
  if (R.ok && more) return { kind: "bank", label: "50 mixed questions", why: "Your exams are at 80%. Keep it there up to " + NF_QUESTIONS + " questions, with extra on chapters 1, 5 and 6." + more };
  if (R.ok) return { kind: "final", label: "final benchmark exam", why: "Two exams in a row at 80% or better. Take Knopman's final benchmark, then only light review." };
  var un = NF_BOOK.filter(function (c) { return !nfChapter(sim, c); });
  return { kind: "exam", label: "practice exam", why: first + "A full practice exam in Knopman, timed. Go through every miss before you stop." + more + (un.length ? " Still unread: " + (un.length === 1 ? "chapter " : "chapters ") + nfAnd(un.map(function (c) { return c.n; })) + "." : "") };
}
/* ---- the Key Concepts cards. cards: [{ id, ch }], in the document's order ---- */
/* a card marked: blank comes back tomorrow, one check within three days, two checks after longer and longer, but never later than two days before the exam */
function nfMark(was, m, today, date, now) {
  var iv = m === 0 ? 1 : m === 1 ? Math.min(3, was && was.m === 1 ? was.iv + 1 : 1) : was && was.m === 2 ? Math.min(30, Math.round(was.iv * 2.2)) : 4, due = nfKeyAdd(today, iv), end = nfKeyAdd(date, -2);
  if (due > end && end > today) due = end;
  return { m: m, iv: iv, due: due, at: now };
}
/* { due, fresh }: what is due, and what has not been seen in the chapters begun so far. The last two days ask for everything */
function nfCards(cards, st, today) {
  var K = st.kc, left = nfDays(today, st.set.date), all = left <= NF_REVIEW_DAYS || !nfReadNext(st), open = {};
  NF_BOOK.forEach(function (c) { open[c.n] = all || c.parts.some(function (p) { return nfPart(st, c, p[0]); }); }); open[1] = true;
  function has(x) { var k = K[x.id]; return k && !k.del ? k : null; }
  var due = cards.filter(function (x) { var k = has(x); return k && k.due <= today; }).sort(function (a, b) { return K[a.id].m - K[b.id].m || (K[a.id].due < K[b.id].due ? -1 : K[a.id].due > K[b.id].due ? 1 : 0); });
  return { due: due, fresh: cards.filter(function (x) { return !has(x) && open[x.ch]; }), marks: [0, 1, 2].map(function (m) { return cards.filter(function (x) { var k = has(x); return k && k.m === m; }).length; }) };
}
/* a set of n questions in the exam's proportions: [{ s: section, d: drill }], rnd as in Math.random */
function nfDraw(n, rnd) {
  var tot = 60, want = NF_SECTIONS.map(function (s) { return { s: s, x: n * s.n / tot }; }), out = [], got = 0;
  want.forEach(function (w) { w.k = Math.floor(w.x); got += w.k; });
  want.slice().sort(function (a, b) { return (b.x - b.k) - (a.x - a.k); }).slice(0, n - got).forEach(function (w) { w.k++; });
  want.forEach(function (w) { var at = Math.floor(rnd() * w.s.drills.length); for (var i = 0; i < w.k; i++) out.push({ s: w.s.id, d: w.s.drills[(at + i) % w.s.drills.length] }); });
  for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
var NF_LEVELS = [{ min: 0, name: "Starting", about: "Reading and first quizzes" }, { min: 30, name: "Learning", about: "Lessons passed, first practice exams" }, { min: 60, name: "Close", about: "Practice exams near the passing score" }, { min: 90, name: "Exam ready", about: "Two exams in a row around 80%" }];
/* of 100: lessons passed here 30, the last two whole exams against 80% are 70 */
function nfLevel(st, passed, total) {
  var R = nfReady(st), sc = 30 * (total ? passed / total : 0) + 70 * Math.min(1, (R.avg || 0) / NF_AIM), i = 0;
  if (st.set.passed) return { name: "Passed", about: "You passed the Series 63.", index: NF_LEVELS.length - 1, count: NF_LEVELS.length, score: 100, toNext: 1, detail: [["Lessons passed", passed + " of " + total], ["Practice exams", R.n]] };
  NF_LEVELS.forEach(function (l, k) { if (sc >= l.min) i = k; });
  var nx = NF_LEVELS[i + 1] || null;
  return { name: NF_LEVELS[i].name, about: NF_LEVELS[i].about, index: i, count: NF_LEVELS.length, score: sc, toNext: nx ? (sc - NF_LEVELS[i].min) / (nx.min - NF_LEVELS[i].min) : 1, next: nx,
    detail: [["Lessons passed", passed + " of " + total], ["Practice exams", R.n], ["Last two exams", R.avg == null ? "–" : Math.round(100 * R.avg) + "%"]] };
}
if (typeof module !== "undefined") { if (typeof NF_SECTIONS === "undefined") { global.steppedDrill = global.steppedDrill || function (n) { return { name: n }; }; global.NF_SECTIONS = require("./s63_drills.js").NF_SECTIONS; }
  module.exports = { nfDefault: nfDefault, nfNorm: nfNorm, nfMerge: nfMerge, nfPlan: nfPlan, nfRetakeBy: nfRetakeBy, nfSections: nfSections, nfWeak: nfWeak, nfReady: nfReady, nfNext: nfNext, nfDraw: nfDraw, nfLevel: nfLevel, nfLogged: nfLogged, nfKeyAdd: nfKeyAdd, NF_BOOK: NF_BOOK, nfPart: nfPart, nfChapter: nfChapter, nfReadNext: nfReadNext, nfNotes: nfNotes, nfAsked: nfAsked, nfMark: nfMark, nfCards: nfCards, nfDayOf: nfDayOf }; }
