/* ============================================================
   SERIES 63, THE PLAN: the exam date, the hours the bought prep
   course still needs, its scores, and what is weak.
   State (HUB.s63), all of it synced:
     set:    { date, booked, by, start, hours, need, passed, items, at, v }   the newest copy wins. need: hours asked for by hand, or 0
                                                     to add them up from what is left. (hours is what versions before that used)
     read:   { sectionId: { v, at } }                a section watched and read
     scores: { id: { d, s, n, ok, src, by, at } }    s: a section or "all", src: "km" (Knopman) or "own"
     hours:  { id: { d, min, at } }                  time logged by hand, beside the sessions ticked in the plan
     book:   { "1.1": { v, at } }                    a part of the textbook read; "n:1.1" its notes gone over, "r:1" chapter 1 read again,
                                                     "p:tb" the page a file was left on; "w:1.1" its video watched, "u:1.1" read up to this page,
                                                     "ru:1" the second reading's page, "q:1" the chapter quiz done, "s:14" seconds given to
                                                     that page in the reader, "t:id" minutes a session really took { v, n: videos, pg: pages }
     kc:     { hash: { m, iv, due, at } }            a Key Concepts card: 0 blank, 1 one check, 2 two checks, and when it comes back
   A removed entry stays as { del: 1, at }, so it cannot come back from another device.
   The hours become a project in the planner (plExtra in planner.js), so they follow
   schoolwork and never land on a game or travel day.
   The book's own words, pages and questions are never here: this file and the site are public. NF_BOOK holds
   only which page each part starts on. The files are opened on the device (s63_book.js, ui/44_s63_book.js).
   Pure functions; the page is ui/46_s63.js.
   ============================================================ */
var NF_PASS = 43 / 60, NF_AIM = 0.8, NF_REVIEW_DAYS = 14, NF_RETAKE_DAYS = 30, NF_WEEK_MAX = 10, NF_SIT = 45;
/* what the work takes, in minutes, until your own times say otherwise (nfPace). A video and a page: measured on 1.1 and 1.2 in December 2026.
   The rest are guesses: a second reading at half the time, a question with going over it, notes and Key Concepts per part and at the end */
var NF_VIDEO = 20, NF_PAGE = 5, NF_AGAIN = 0.5, NF_ASK = 2, NF_WARM = 5, NF_RECALL = 10, NF_LAST = 90, NF_QUIZ = 40;
/* what the $200 package lists on knopman.com, December 2026. It can be corrected on the page */
var NF_ITEMS = ["Video lectures", "Textbook", "Question bank", "Flashcards", "Benchmark exams", "Faculty support"];
/* the order to study in: who registers, then securities and the Administrator, then the two big sections closest to the exam */
var NF_ORDER = ["bd", "ag", "ia", "iar", "sec", "rem", "com", "eth"];

function nfIsObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function nfDefault() { return { date: "2027-03-02", booked: false, by: "2027-08-01", start: "2026-12-28", hours: 35, need: 0, v: 2, passed: "", items: NF_ITEMS.slice(), at: 0 }; }
function nfDate(x) { return typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(new Date(x + "T12:00:00")); }
function nfNorm(x) {
  x = nfIsObj(x) ? x : {};
  var D = nfDefault(), s = nfIsObj(x.set) ? x.set : {}, set = Object.assign({}, D, s);
  ["date", "by", "start"].forEach(function (k) { if (!nfDate(set[k])) set[k] = D[k]; });
  if (!nfDate(set.passed)) set.passed = "";
  /* saved before version 2: March 9 was the last day to book, not to pass, and 35 hours was this file's own guess. Hours or an exam date chosen by hand stay */
  if (s.v !== 2) { if (set.by === "2027-03-09") set.by = D.by; if (!+s.at && set.date === "2027-02-26") set.date = D.date; set.need = s.hours != null && isFinite(+s.hours) && +s.hours !== 35 ? +s.hours : 0; set.v = 2; }
  set.need = +set.need > 0 ? Math.max(1, Math.min(200, +set.need)) : 0;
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
/* what one video and one page take: the first figures, pulled toward the times you gave and what the reader measured, newer sessions counting more */
function nfPace(st) {
  var B = st.book, T = Object.keys(B).filter(function (k) { return k.indexOf("t:") === 0 && !B[k].del && B[k].v > 0; }).map(function (k) { return B[k]; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 15);
  var v = NF_VIDEO * 2, vn = 2, p = NF_PAGE * 10, pn = 10, w = 1;
  T.forEach(function (x) { if (!(x.pg > 0) && x.n > 0) { v += w * x.n * Math.max(5, Math.min(60, x.v / x.n)); vn += w * x.n; } w *= 0.9; });
  var vid = v / vn; w = 1;
  T.forEach(function (x) { if (x.pg > 0) { p += w * x.pg * Math.max(1, Math.min(15, (x.v - vid * (x.n || 0)) / x.pg)); pn += w * x.pg; } w *= 0.9; });
  Object.keys(B).forEach(function (k) { if (k.indexOf("s:") === 0 && B[k].v >= 60) { p += Math.min(15, B[k].v / 60); pn++; } });
  return { video: vid, page: p / pn, own: T.length > 0 || pn > 10 };
}
/* minutes still to do, by kind of work */
function nfWork(st) {
  var P = nfPace(st), o = { video: 0, read: 0, again: 0, ask: Math.max(0, NF_QUESTIONS - nfAsked(st)) * NF_ASK, recall: NF_LAST };
  NF_BOOK.forEach(function (c) {
    c.parts.forEach(function (p, i) { if (nfPart(st, c, p[0])) return; if (!nfSeen(st, p[0])) o.video += P.video; o.read += (nfPartEnd(c, i) - nfUpTo(st, c, i)) * P.page; o.recall += NF_RECALL; });
    if (c.again && !nfAgain(st, c)) o.again += (c.ans - 1 - nfAgainTo(st, c)) * P.page * NF_AGAIN;
  });
  o.total = o.video + o.read + o.again + o.ask + o.recall; return o;
}
/* worked: { day: minutes }, everything done so far. The pace is set once a week, from what was left on its Sunday, so a session done today does not move the rest of the week.
   What is left is the work itself, or the hours asked for by hand less those done */
function nfPlan(st, worked, today) {
  var S = st.set, sun = nfKeyAdd(today, -new Date(today + "T12:00:00").getDay()), from = S.start > sun ? S.start : sun, to = nfKeyAdd(S.date, -1), all = 0, before = 0;
  Object.keys(worked || {}).forEach(function (k) { all += worked[k]; if (k < from) before += worked[k]; });
  var now = S.need ? Math.max(0, S.need * 60 - all) : nfWork(st).total, left = S.need ? Math.max(0, S.need * 60 - before) : now ? now + all - before : 0, days = nfDays(from, to) + 1, over = !!S.passed || today >= S.date;
  var h = over || days < 1 ? 0 : left / 60 / (days / 7), week = Math.min(NF_WEEK_MAX, Math.ceil(h * 2 - 0.05) / 2);
  return { done: all, left: now, total: S.need ? S.need * 60 : all + now, week: week, tight: h > NF_WEEK_MAX, days: nfDays(today, S.date), over: over,
    project: over || !week ? null : { id: "s63", n: "Series 63", h: week, max: NF_SIT, from: S.start, to: to } };
}
/* a day's minutes as sessions of 45 or less, the first as long as it can be, none under 20 */
function nfSplit(min) { var out = []; while (min > NF_SIT) { var m = Math.min(NF_SIT, Math.max(20, min - 20)); out.push(m); min -= m; } out.push(min); return out; }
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
var NF_QUESTIONS = 500;
function nfDayOf(at) { var d = new Date(+at); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
/* a chapter ticked among the eight sections counts as read, part by part, unless a part says otherwise */
function nfPart(st, c, id) { var x = st.book[id]; return x && !x.del ? !!x.v : c.secs.every(function (s) { return nfRead(st, s); }); }
function nfChapter(st, c) { return c.parts.every(function (p) { return nfPart(st, c, p[0]); }); }
function nfAgain(st, c) { var x = st.book["r:" + c.n]; return !!(x && x.v); }
/* where a part ends: the page before the next one, or before the chapter's answers */
function nfPartEnd(c, i) { return (c.parts[i + 1] ? c.parts[i + 1][1] : c.ans) - 1; }
function nfSeen(st, id) { var x = st.book["w:" + id]; return !!(x && x.v); }
/* the last page read of a part, and of a chapter's second reading. The page before it starts when none is */
function nfFrom(c, i) { return i ? c.parts[i][1] : c.from; }
function nfUpTo(st, c, i) { var x = st.book["u:" + c.parts[i][0]], v = x ? +x.v : 0, f = nfFrom(c, i); return v >= f && v < nfPartEnd(c, i) ? v : f - 1; }
function nfAgainTo(st, c) { var x = st.book["ru:" + c.n], v = x ? +x.v : 0; return v >= c.from && v < c.ans - 1 ? v : c.from - 1; }
/* the chapter quiz comes after its last part, until it is ticked or a Knopman score in one of its sections, or a whole exam, is added. A chapter ticked without its parts is left alone */
function nfQuizzed(st, c) { var x = st.book["q:" + c.n]; return !!(x && x.v) || !c.parts.some(function (p) { return st.book[p[0]]; }) || nfLive(st.scores).some(function (y) { return y.s === "all" || y.src !== "own" && c.secs.indexOf(y.s) >= 0; }); }
/* the next session: what fits in it, in order. Each part is its video, then its pages, and a part can go on in the next session. A chapter ends with its quiz.
   steps: { k: "v" a video, "p" pages, "q" the quiz; id; from, to; end: the part is finished; min }. to: stop at this page instead of at the time. null when the book is read */
function nfReadNext(st, min, to) {
  var P = nfPace(st), begun = NF_BOOK.some(function (c) { return c.parts.some(function (p) { return nfPart(st, c, p[0]) || nfSeen(st, p[0]); }); }), warm = begun ? NF_WARM : 0, room = (min || NF_SIT) - warm, S = [];
  for (var k = 0; k < NF_BOOK.length; k++) {
    var c = NF_BOOK[k], full = false;
    for (var i = 0; i < c.parts.length && !full; i++) {
      var id = c.parts[i][0], end = nfPartEnd(c, i); if (nfPart(st, c, id)) continue;
      var a = nfUpTo(st, c, i) + 1; if (to && a > to) break;
      if (!nfSeen(st, id)) { if (!to && S.length && room < P.video - 0.5) break; S.push({ k: "v", id: id, min: P.video }); room -= P.video; }
      var n = to ? Math.min(end, to) - a + 1 : Math.min(end - a + 1, Math.floor(room / P.page + 0.05)); if (n < 1 && !S.length) n = 1;
      if (n < 1) break;
      S.push({ k: "p", id: id, from: a, to: a + n - 1, end: a + n - 1 === end, min: n * P.page }); room -= n * P.page; full = a + n - 1 < end;
    }
    /* the last few pages of a chapter leave room for its quiz the same day */
    if (S.length && !to && room >= NF_QUIZ * 0.6 && S[S.length - 1].end && S[S.length - 1].id === c.parts[c.parts.length - 1][0] && !nfQuizzed(st, c)) { var qm = Math.min(room, NF_QUIZ); S.push({ k: "q", id: String(c.n), min: qm }); }
    if (!S.length && !to && c.parts.every(function (p) { return nfPart(st, c, p[0]); }) && !nfQuizzed(st, c)) S.push({ k: "q", id: String(c.n), min: Math.min(room, NF_QUIZ) });
    if (S.length) return { c: c, steps: S, warm: warm, min: warm + S.reduce(function (x, y) { return x + y.min; }, 0), last: !c.parts.some(function (p) { return !nfPart(st, c, p[0]) && !S.some(function (y) { return y.end && y.id === p[0]; }); }) };
  }
  return null;
}
/* what a finished session leaves in `book`: [key, value] in order */
function nfKeys(steps) {
  var o = []; steps.forEach(function (s) { if (s.k === "v") o.push(["w:" + s.id, 1]); if (s.k === "q") o.push(["q:" + s.id, 1]); if (s.k === "p") { o.push(["u:" + s.id, s.to]); if (s.end) o.push([s.id, 1]); } if (s.k === "r") { o.push(["ru:" + s.id, s.to]); if (s.end) o.push(["r:" + s.id, 1]); } });
  return o;
}
function nfPp(a, b) { return "p. " + a + (b > a ? "–" + b : ""); }
/* a session said short: watch 1.1, read p. 13–17. Pages in a row are one stretch */
function nfSay(steps) {
  var L = [], last = null;
  steps.forEach(function (s) { if (last && last.k === s.k && s.k === "p") { last.to = s.to; return; } last = Object.assign({}, s); L.push(last); });
  return L.map(function (s) { return s.k === "v" ? "watch " + s.id : s.k === "q" ? "chapter " + s.id + " quiz" : (s.k === "r" ? "read again, " : "read ") + nfPp(s.from, s.to); }).join(", ");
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
/* what the next session is for. ahead: the minutes of the sessions that come before it, for the days still to come (or how many, of 45). min: how long this one is */
function nfNext(st, rows, today, ahead, min) {
  if (typeof ahead === "number") ahead = Array.apply(null, Array(ahead)).map(function () { return NF_SIT; }); ahead = ahead || []; min = min || NF_SIT;
  var left = nfDays(today, st.set.date), weak = nfWeak(rows), R = nfReady(st);
  function nm(id) { return NF_SECTIONS.filter(function (s) { return s.id === id; })[0].name; }
  if (st.set.passed) return { kind: "done", label: "Passed", why: "Nothing left to do." };
  if (left > 0 && left <= 2) return { kind: "light", label: "Key Concepts, front to back", why: "The last two days: all of Key Concepts once, then the flowcharts. No new material." };
  var B = Object.assign({}, st.book), sim = Object.assign({}, st, { book: B });
  for (var i = 0; i < ahead.length; i++) { var z = nfReadNext(sim, ahead[i]); if (!z) break; nfKeys(z.steps).forEach(function (x) { B[x[0]] = { v: x[1], at: 0 }; }); }
  var rd = nfReadNext(sim, min), notes = ahead.length ? [] : nfNotes(st, today), first = notes.length ? "Start with your notes from " + nfIds(notes) + ". " : "";
  if (rd && left > NF_REVIEW_DAYS) {
    var Z = rd.steps, q = Z[0].k === "q", vs = Z.filter(function (x) { return x.k === "v"; }), ps = Z.filter(function (x) { return x.k === "p"; }), pg = ps.reduce(function (a, x) { return a + x.to - x.from + 1; }, 0), P = nfPace(st), m = function (x) { return Math.round(x) + " min"; };
    var warm = first || (rd.warm ? "Start with five minutes of Key Concepts. " : "");
    return { kind: q ? "quiz" : "read", s: rd.c.secs[0], ch: rd.c.n, steps: Z, page: ps.length ? ps[0].from : 0, to: ps.length ? ps[ps.length - 1].to : 0, est: Math.round(rd.min), label: nfSay(Z),
      why: warm + (q ? "Take the chapter " + rd.c.n + " quiz in the question bank, about " + Math.max(8, Math.round((rd.min - rd.warm) / NF_ASK)) + " questions, and go over every miss. Add the score on the exam plan." : (vs.length ? (vs.length > 1 ? vs.length + " videos" : "The video") + " about " + m(P.video * vs.length) : "") + (vs.length && pg ? ", then " : "") + (pg ? pg + (pg > 1 ? " pages" : " page") + " at about " + (Math.round(P.page * 2) / 2) + " min" + (pg > 1 ? " each" : "") : "") + ", notes by hand." + (rd.last ? " That finishes chapter " + rd.c.n + (Z[Z.length - 1].k === "q" ? ". Then take its quiz in the question bank and add the score here." : ": its quiz is next.") : "")) };
  }
  var E = nfExams(st), last = E[E.length - 1], gap = last ? Math.max(0, nfDays(last.d, today)) : 99, asked = nfAsked(st), more = asked < NF_QUESTIONS ? " " + asked + " of " + NF_QUESTIONS + " practice questions done." : "";
  var again = NF_BOOK.filter(function (c) { return c.again && !nfAgain(st, c); }).sort(function (a, b) { function lo(c) { return Math.min.apply(null, rows.filter(function (r) { return c.secs.indexOf(r.id) >= 0; }).map(function (r) { return r.seen >= 10 ? r.score : 1; })); } return lo(a) - lo(b) || a.n - b.n; })[0];
  if (gap <= 1 && weak.length) return { kind: "weak", s: weak[0].id, label: "fix " + weak[0].name.toLowerCase(), why: first + "Your weakest section for its size. Go over its notes, then a quiz on it alone." + more };
  if (gap <= 2 && !rd && again) {
    var ra = nfAgainTo(st, again) + 1, rp = nfPace(st).page * NF_AGAIN, rt = Math.min(again.ans - 1, ra + Math.max(1, Math.floor((min - NF_WARM) / rp + 0.05)) - 1), rs = [{ k: "r", id: String(again.n), from: ra, to: rt, end: rt === again.ans - 1, min: (rt - ra + 1) * rp }];
    return { kind: "again", ch: again.n, steps: rs, page: ra, to: rt, est: Math.round(NF_WARM + rs[0].min), label: "chapter " + again.n + " again, " + nfPp(ra, rt), why: first + "Chapters 1, 5 and 6 carry 70% of the exam, so they are read twice." + (rs[0].end ? " Then a quiz on it." : "") + more };
  }
  if (gap <= 2 && weak.length) return { kind: "weak", s: weak[0].id, label: "fix " + weak[0].name.toLowerCase(), why: "Your weakest section for its size. Go over its notes, then a quiz on it alone." + more };
  if (R.ok && more) return { kind: "bank", label: "50 mixed questions", why: "Your exams are at 80%. Keep it there up to " + NF_QUESTIONS + " questions, with extra on chapters 1, 5 and 6." + more };
  if (R.ok) return { kind: "final", label: "final benchmark exam", why: "Two exams in a row at 80% or better. Take Knopman's final benchmark, then only light review." };
  var un = NF_BOOK.filter(function (c) { return !nfChapter(sim, c); });
  return { kind: "exam", label: "practice exam", why: first + "A practice exam in Knopman, timed at 75 minutes, so it takes two sessions: go through every miss in the second. When there is only one today, stop the clock halfway, but sit at least one in a single go." + more + (un.length ? " Still unread: " + (un.length === 1 ? "chapter " : "chapters ") + nfAnd(un.map(function (c) { return c.n; })) + "." : "") };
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
  module.exports = { nfDefault: nfDefault, nfNorm: nfNorm, nfMerge: nfMerge, nfPlan: nfPlan, nfRetakeBy: nfRetakeBy, nfSections: nfSections, nfWeak: nfWeak, nfReady: nfReady, nfNext: nfNext, nfDraw: nfDraw, nfLevel: nfLevel, nfLogged: nfLogged, nfKeyAdd: nfKeyAdd, NF_BOOK: NF_BOOK, nfPart: nfPart, nfChapter: nfChapter, nfReadNext: nfReadNext, nfPace: nfPace, nfWork: nfWork, nfSplit: nfSplit, nfKeys: nfKeys, nfUpTo: nfUpTo, nfNotes: nfNotes, nfAsked: nfAsked, nfMark: nfMark, nfCards: nfCards, nfDayOf: nfDayOf }; }
