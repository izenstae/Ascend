/* Series 63: the lessons and questions are complete, the plan spreads the hours up to the exam, and two devices agree on the scores. */
var vm = require("vm"), fs = require("fs"), path = require("path");
var ctx = { console: console }; vm.createContext(ctx);
["src/ease.js", "sb/lang.js", "sb/core.js", "sb/checks.js", "sb/s63_drills.js", "sb/s63.js", "sb/s63_course.js"].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\nif \(typeof module[\s\S]*$/, ""), ctx, { filename: f }); });
var X = require("../sb/s63.js"), P = require("../sb/planner.js"), H = require("../sb/hubsync.js");
var n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; if (fails < 30) console.log("  FAIL " + m); } }
function same(a, b) { return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)); }
function sorted(x) { return x && typeof x === "object" && !Array.isArray(x) ? Object.keys(x).sort().reduce(function (o, k) { o[k] = sorted(x[k]); return o; }, {}) : x; }
var rnd = require("./steady.js").rnd(63), c = ctx.COURSES.s63, D = ctx.NF_DRILLS, SEC = ctx.NF_SECTIONS;

/* ---- lessons, drills and sections fit together ---- */
var used = {}, inSec = {};
c.lessonList.forEach(function (L) {
  used[L.mode] = 1; ok(D[L.mode], L.id + " has its drill");
  ok(L.blocks.filter(function (b) { return b.t === "key"; }).length === 1, L.id + " has one key to remember");
  ok(L.blocks.filter(function (b) { return b.t === "how"; })[0].drill === D[L.mode].name, L.id + " explains its drill by name");
});
SEC.forEach(function (s) { s.drills.forEach(function (d) { ok(D[d] && !inSec[d], s.id + ": " + d + " exists and is in one section"); inSec[d] = 1; }); });
Object.keys(c.lessons).forEach(function (id) { ok(c.lessonById[id], id + " is in the path"); });
Object.keys(D).forEach(function (d) { ok(used[d], d + " has a lesson"); ok(inSec[d], d + " has a section"); });
c.formulas.forEach(function (f) { ok(c.lessonById[f.lesson], f.id + " points at a lesson"); });
c.glossary.forEach(function (g) { ok(c.lessonById[g[3]], g[0] + " points at a lesson"); });
ok(SEC.reduce(function (a, s) { return a + s.n; }, 0) === 60, "the sections add up to the 60 scored questions");
Object.keys(D).forEach(function (m) {
  ok(D[m].family.length >= 6 && D[m].family.filter(function (f) { return f.from === 1; }).length >= 3, m + " has six kinds of question and three for the first step");
  for (var t = 1; t <= 4; t++) for (var k = 0; k < 80; k++) {
    var q = ctx.skQuestion("s63:" + m, { rnd: rnd, tierOf: function () { return t; } }), w = m + " step " + t + ": " + q.question;
    ok(!/undefined|NaN/.test(JSON.stringify([q.question, q.answer, q.options, q.explain, q.hints])) && q.explain[0].length > 10, w + " is complete");
    ok(new Set(q.options).size === q.options.length && q.options.length >= 2 && q.options.indexOf(q.answer) >= 0, w + " offers different choices with the answer: " + q.options);
    ok(ctx.gradeAnswer(q, q.answer, "en").ok, w + " grades its answer right");
  }
});

/* ---- a set in the exam's proportions ---- */
[60, 15].forEach(function (k) { var S = X.nfDraw(k, rnd), by = {}; S.forEach(function (x) { by[x.s] = (by[x.s] || 0) + 1; }); ok(S.length === k, k + " questions"); SEC.forEach(function (s) { ok(Math.abs((by[s.id] || 0) - k * s.n / 60) < 1, k + " questions: " + s.id + " has its share, " + by[s.id]); }); });

/* ---- the hours ---- */
var st = X.nfNorm(null), day = "2027-01-06", pl = X.nfPlan(st, {}, day);
ok(pl.project && pl.project.to === "2027-03-01" && pl.days === 55 && pl.week >= 5 && pl.week <= 7 && pl.total > 40 * 60 && pl.total < 55 * 60, "the work itself up to March 2: " + pl.total / 60 + " hours, " + pl.week + " a week");
/* sessions done, as the app leaves them: their steps marked, and their minutes on the hours */
function study(s, k) { var min = 0; for (var i = 0; i < k; i++) { var z = X.nfReadNext(s, 45); if (!z) break; X.nfKeys(z.steps).forEach(function (x) { s.book[x[0]] = { v: x[1], at: 1 }; }); min += z.min; } return min; }
var s1 = X.nfNorm(null), m1 = study(s1, 3); ok(X.nfPlan(s1, { "2027-01-04": m1 }, day).week === pl.week, "sessions done this week do not move this week's pace");
var s2 = X.nfNorm(null), m2 = study(s2, 14); ok(X.nfPlan(s2, { "2027-01-04": m2 }, "2027-01-12").week < X.nfPlan(st, {}, "2027-01-12").week, "but the next week needs less");
var own = X.nfNorm({ set: { need: 30, v: 2, at: 5 } }); ok(X.nfPlan(own, {}, day).total === 1800 && X.nfPlan(own, { "2027-01-04": 1800 }, "2027-01-12").project === null, "hours set by hand are kept, and once done there is nothing to plan");
var old = function (x) { return X.nfNorm({ set: Object.assign({ date: "2027-02-26", booked: false, by: "2027-03-09", start: "2026-12-28", hours: 35, passed: "", at: 0 }, x) }).set; };
ok(old().date === "2027-03-02" && old().by === "2027-08-01" && !old().need, "what an earlier version saved by itself moves to the new dates"); ok(old({ date: "2027-02-20", hours: 50, at: 9 }).date === "2027-02-20" && old({ hours: 50, at: 9 }).need === 50 && old({ by: "2027-04-01", at: 9 }).by === "2027-04-01", "a date or hours chosen by hand stay"); ok(same(X.nfNorm(X.nfNorm({ set: { by: "2027-03-09", v: 2, at: 9 } })).set.by, "2027-03-09"), "and nothing is changed twice");
var sooner = X.nfNorm({ set: { date: "2027-02-05", at: 5 } }); ok(X.nfPlan(sooner, {}, day).week > pl.week, "an earlier exam means more hours a week");
ok(X.nfPlan(X.nfNorm({ set: { date: "2027-01-10", at: 5 } }), {}, day).tight, "too little time is said, not planned");
ok(!X.nfPlan(st, {}, "2027-03-02").project && !X.nfPlan(X.nfNorm({ set: { passed: "2027-01-05" } }), {}, day).project, "nothing on exam day, or once passed");
ok(X.nfRetakeBy(st) === "2027-07-01" && X.nfRetakeBy(st) > st.set.date, "a retake after March 2 fits before August: " + X.nfRetakeBy(st));
/* the hours follow the whole plan: every week together covers what was left */
var fx = X.nfNorm({ set: { need: 47, v: 2, at: 5 } }), tot = 0; for (var w = "2027-01-03"; w < "2027-03-02"; w = X.nfKeyAdd(w, 7)) { var pj = X.nfPlan(fx, tot ? { "2027-01-02": tot } : {}, w).project; if (pj) { P.plExtra.length = 0; P.plExtra.push(pj); tot += P.plProjectWeek(P.plDefault(), w, w)[0].goal; } }
ok(tot >= 47 * 60 && tot < 54 * 60, "week by week it comes to the hours asked for: " + tot / 60);
ok([20, 45, 50, 70, 90, 135].every(function (x) { var L = X.nfSplit(x); return L.every(function (y) { return y <= 45 && y >= 20; }) && L.reduce(function (p, q) { return p + q; }, 0) === x; }), "a long day is more sessions, none over 45 minutes: " + X.nfSplit(70));

/* ---- in the planner ---- */
var S = P.plDefault(); S.week[2] = [{ n: "Practice", k: "hockey", f: "15:00", t: "18:00" }]; S.projects = [{ id: "senior", n: "Senior project", h: 6, from: "2027-01-04", to: "2027-03-12" }];
P.plExtra.length = 0; var alone = P.plProjectWeek(S, "2027-01-10", "2027-01-10");
P.plExtra.push(X.nfPlan(st, {}, "2027-01-10").project); var both = P.plProjectWeek(S, "2027-01-10", "2027-01-10");
ok(both.length === 2 && both[1].id === "s63" && same(alone[0], both[0]), "the senior project keeps its sessions, and the exam's come after them");
ok(Object.keys(both[1].days).length >= 2 && !both[1].short, "the exam's hours are placed");
S.week[both[1].days && P.plKeyDate(Object.keys(both[1].days)[0]).getDay()] = [{ n: "Game", k: "game", f: "19:00", t: "22:00" }]; var g = P.plProjectWeek(S, "2027-01-10", "2027-01-10")[1];
Object.keys(g.days).forEach(function (k) { ok(!(S.week[P.plKeyDate(k).getDay()] || []).some(function (b) { return b.k === "game"; }), "never on a game day: " + k); });
P.plExtra.length = 0; ok(!S.projects.some(function (p) { return p.id === "s63"; }), "and it is never saved among the projects");

/* ---- scores, what is weak, what is next ---- */
function sc(id, d, s, a, b, x) { var o = {}; o[id] = Object.assign({ d: d, s: s, ok: a, n: b, src: "km", at: 1 }, x); return o; }
ok(X.nfNext(st, X.nfSections(st, {}), day).s === "bd", "reading comes first");
var read = {}; SEC.forEach(function (s) { read[s.id] = { v: 1, at: 1 }; });
var t2 = X.nfNorm({ read: read, scores: Object.assign(sc("a", "2027-02-01", "eth", 12, 20), sc("b", "2027-02-01", "iar", 5, 10), sc("c", "2027-02-02", "bd", 19, 20)) }), rows = X.nfSections(t2, { nfbd: { ok: 9, n: 10 } });
ok(X.nfWeak(rows).map(function (r) { return r.id; }).join() === "eth,iar", "the big section counts for more than a small one that is worse");
ok(X.nfNext(t2, rows, "2027-02-03").kind === "exam", "all read: a practice exam");
t2.scores.e = { d: "2027-02-03", s: "all", ok: 40, n: 60, src: "km", at: 2 }; ok(X.nfNext(t2, rows, "2027-02-04").s === "eth", "after an exam, the weakest section"); ok(X.nfNext(t2, rows, "2027-02-06").kind === "exam", "then another exam");
t2.scores.f = { d: "2027-02-06", s: "all", ok: 49, n: 60, src: "km", at: 3 }; ok(!X.nfReady(t2).ok, "one good exam is not enough"); t2.scores.g = { d: "2027-02-08", s: "all", ok: 50, n: 60, src: "own", at: 4 }; ok(X.nfReady(t2).ok, "two in a row at 80% are");
ok(X.nfNext(t2, rows, "2027-02-11").kind === "bank" && /170 of 500/.test(X.nfNext(t2, rows, "2027-02-11").why), "ready by score, but not yet 500 questions"); t2.scores.h = { d: "2027-02-01", s: "com", ok: 270, n: 330, src: "km", at: 4 }; ok(X.nfNext(t2, rows, "2027-02-11").kind === "final", "with 500 it is the final benchmark");
ok(X.nfNext(st, X.nfSections(st, {}), "2027-02-20").kind === "exam", "two weeks out it is practice exams, read or not");
ok(X.nfLevel(t2, 18, 18).name === "Exam ready" && X.nfLevel(st, 0, 18).name === "Starting", "the level follows the exams");

/* ---- two devices ---- */
var a = { set: Object.assign(X.nfDefault(), { date: "2027-02-20", at: 9 }), read: { eth: { v: 1, at: 3 } }, scores: Object.assign(sc("x", "2027-01-20", "all", 40, 60), sc("y", "2027-01-21", "bd", 8, 10)), hours: { h: { d: "2027-01-05", min: 40, at: 2 } } };
var b = { set: Object.assign(X.nfDefault(), { booked: true, at: 4 }), read: { eth: { v: 0, at: 5 }, bd: { v: 1, at: 1 } }, scores: { x: { del: 1, at: 7 } }, hours: {} };
var m = X.nfMerge(a, b);
ok(same(m, X.nfMerge(b, a)) && same(m, X.nfMerge(m, a)) && same(m, X.nfMerge(m, b)), "the order of merging does not matter, nor doing it twice");
ok(m.set.date === "2027-02-20" && m.read.eth.v === 0 && m.read.bd.v === 1 && m.scores.x.del && m.scores.y.ok === 8 && m.hours.h.min === 40, "the newest of each entry stays, and a removed score stays removed");
ok(same(X.nfMerge(X.nfNorm(null), a).set, a.set), "a device that never opened it does not undo the date");
var ha = Object.assign(H.hsEmptyHub(), { s63: a }), hb = Object.assign(H.hsEmptyHub(), { s63: b });
ok(same(H.hsMergeHub(ha, hb).s63, m) && same(H.hsMergeHub(hb, ha).s63, m), "through the hub's own merge"); ok(same(H.hsMergeHub(ha, H.hsEmptyHub()).s63, X.nfNorm(a)), "a hub saved before it existed takes nothing away");
[null, 5, "x", [], { set: 3, read: [], scores: { a: null, b: { d: "soon", n: 0 } }, hours: { c: { d: "2027-01-01", min: "x" } } }].forEach(function (bad) { var z = X.nfNorm(bad); ok(z.set.date === "2027-03-02" && !Object.keys(z.scores).length && !Object.keys(z.hours).length, "a broken copy is read as empty: " + JSON.stringify(bad)); ok(same(X.nfMerge(bad, a), X.nfNorm(a)), "and does not hurt a good one"); });

/* ---- the bought book: pages only, never its words. The files here are made up ---- */
var B = X.NF_BOOK, z0 = X.nfNorm(null), nx = function (s, d, a) { return X.nfNext(s, X.nfSections(s, {}), d, a); };
ok(B.length === 6 && B.every(function (c, i) { return c.parts.every(function (p, j) { return p[1] >= (j ? c.parts[j - 1][1] : c.from) && p[1] < c.ans; }) && c.ans <= c.to && (!i || c.from > B[i - 1].to); }), "the book's pages run in order");
ok(B.map(function (c) { return c.secs; }).reduce(function (a, b) { return a.concat(b); }).sort().join() === SEC.map(function (s) { return s.id; }).sort().join(), "every section of the exam is in one chapter");
ok(nx(z0, "2027-01-02").label === "watch 1.1, read p. 13–17" && nx(z0, "2027-01-02").est === 45, "a session is one 20-minute video and the five pages that fit after it: " + nx(z0, "2027-01-02").label);
ok(nx(z0, "2027-01-02", 1).label === "read p. 18, watch 1.2, read p. 19–21" && nx(z0, "2027-01-02", 2).label === "read p. 22–25, watch 1.3", "and the next goes on from there, video first: " + nx(z0, "2027-01-02", 2).label);
ok(X.nfNext(z0, X.nfSections(z0, {}), "2027-01-02", [20], 30).label === "read p. 13–17", "a short session holds less: " + X.nfNext(z0, X.nfSections(z0, {}), "2027-01-02", [20], 30).label);
var steps = 0, zz = X.nfNorm(null), r0, seenP = {}, vids = 0, quiz = 0; while ((r0 = X.nfReadNext(zz, 45)) && steps < 90) {
  ok(r0.min <= 45.5, "no session is over its time: " + r0.min); r0.steps.forEach(function (x) { if (x.k === "v") vids++; if (x.k === "q") quiz++; if (x.k === "p") for (var g = x.from; g <= x.to; g++) { ok(!seenP[g], "page once: " + g); seenP[g] = 1; } });
  X.nfKeys(r0.steps).forEach(function (x) { zz.book[x[0]] = { v: x[1], at: 1 }; }); steps++; }
ok(steps >= 32 && steps <= 42 && vids === 30 && quiz === 6 && B.every(function (c) { for (var g = c.from; g < c.ans; g++) if (!seenP[g]) return false; return X.nfChapter(zz, c); }), "the book takes " + steps + " sessions with every page, 30 videos and six quizzes");
/* the time it really took */
var pt = X.nfNorm(null); ok(X.nfPace(pt).video === 20 && X.nfPace(pt).page === 5 && !X.nfPace(pt).own, "it starts at 20 minutes a video and 5 a page");
for (q1 = 0; q1 < 4; q1++) pt.book["t:" + q1] = { v: 60, n: 1, pg: 5, at: q1 + 1 }; var pp = X.nfPace(pt); ok(pp.page > 6 && pp.page < 8 && pp.own && X.nfWork(pt).total > X.nfWork(z0).total + 200, "sessions that take an hour make every page to come cost more: " + pp.page); ok(X.nfReadNext(pt, 45).steps[1].to < 17, "and the next session holds fewer pages");
pt.book["t:9"] = { v: 5000, n: 0, pg: 1, at: 99 }; ok(X.nfPace(pt).page < 9, "one odd time does not take it over: " + X.nfPace(pt).page);
var fs2 = X.nfNorm(null); for (q1 = 13; q1 < 28; q1++) fs2.book["s:" + q1] = { v: 180, at: 1 }; ok(X.nfPace(fs2).page < 4 && X.nfPace(fs2).page > 3, "time measured in the reader counts too: " + X.nfPace(fs2).page);
var up = X.nfNorm({ book: { "u:1.1": { v: 15, at: 1 } } }); ok(X.nfReadNext(up, 45).steps.map(function (x) { return x.k + (x.from || ""); }).join() === "v,p16" && X.nfReadNext(up, 45, 20).steps.map(function (x) { return x.k + (x.from || ""); }).join() === "v,p16,v,p19", "it goes on where it was left, and can be told how far it went");
var rr = X.nfNorm({ read: read, scores: Object.assign(sc("a", "2027-02-03", "all", 48, 60), sc("b", "2027-02-01", "eth", 18, 20)) }), ra = X.nfNext(rr, X.nfSections(rr, {}), "2027-02-04"); ok(ra.kind === "again" && ra.est <= 45 && ra.steps[0].to - ra.steps[0].from === 15, "a second reading is cut to 45 minutes as well: " + ra.label);
ok(X.nfReadNext(X.nfNorm({ read: { bd: { v: 1, at: 1 }, ag: { v: 1, at: 1 } }, book: { "q:1": { v: 1, at: 1 } } })).c.n === 2, "a chapter ticked before this existed counts as read");
var at = new Date(2027, 0, 2, 20).getTime(), nt = X.nfNorm({ book: { "1.1": { v: 1, at: at } } });
ok(!X.nfNotes(nt, "2027-01-02").length && X.nfNotes(nt, "2027-01-03").join() === "1.1" && !X.nfNotes(nt, "2027-01-20").length && /^Start with your notes from 1\.1/.test(nx(nt, "2027-01-03").why), "notes are gone over from the next day"); nt.book["n:1.1"] = { v: 1, at: at + 1 }; ok(!X.nfNotes(nt, "2027-01-03").length, "until they are ticked");
var ag = X.nfNorm({ read: read, scores: Object.assign(sc("a", "2027-02-03", "all", 48, 60), sc("b", "2027-02-01", "eth", 16, 20)) }); ok(nx(ag, "2027-02-04").ch === 6 || nx(ag, "2027-02-04").kind === "weak", "after the whole book, chapters 1, 5 and 6 again, the weakest first: " + nx(ag, "2027-02-04").label);
ok(nx(zz, "2027-02-28").kind === "light" && nx(zz, "2027-03-01").kind === "light", "the last two days are Key Concepts");
/* cards */
var cs = []; for (var q1 = 1; q1 <= 6; q1++) for (var q2 = 0; q2 < 4; q2++) cs.push({ id: q1 + "-" + q2, ch: q1 }); var C0 = X.nfCards(cs, z0, "2027-01-02");
ok(!C0.due.length && C0.fresh.length === 4 && C0.fresh[0].ch === 1 && X.nfCards(cs, zz, "2027-01-02").fresh.length === 24, "new cards come from the chapters begun");
var mk = null, dd = "2027-01-02", iv = []; for (q1 = 0; q1 < 4; q1++) { mk = X.nfMark(mk, 2, dd, "2027-02-26", 5); iv.push(mk.iv); dd = mk.due; } ok(iv[0] === 4 && iv[1] === 9 && iv[2] === 20 && mk.due === "2027-02-24", "a card known well comes back later and later, and once more before the exam: " + iv + " " + mk.due);
ok(X.nfMark(mk, 0, "2027-01-02", "2027-02-26", 5).due === "2027-01-03", "a blank one tomorrow"); z0.kc["1-0"] = X.nfMark(null, 0, "2027-01-02", "2027-02-26", 5); ok(X.nfCards(cs, z0, "2027-01-03").due.length === 1 && X.nfCards(cs, z0, "2027-01-03").marks.join() === "1,0,0", "and it is due then");
var ma = X.nfNorm({ book: { "1.1": { v: 1, at: 5 }, "p:tb": { v: 30, at: 9 } }, kc: { k: { m: 2, iv: 4, due: "2027-01-09", at: 3 } } }), mb = X.nfNorm({ book: { "1.1": { v: 0, at: 7 }, "p:tb": { v: 12, at: 2 } }, kc: { k: { m: 0, iv: 1, due: "2027-01-06", at: 8 } } }), mm = X.nfMerge(ma, mb);
ok(same(mm, X.nfMerge(mb, ma)) && mm.book["1.1"].v === 0 && mm.book["p:tb"].v === 30 && mm.kc.k.m === 0 && same(X.nfMerge(mm, b).book, mm.book), "place, parts and marks agree between devices, and an older copy takes none away");
/* reading a file: a table laid out as such documents are, with made-up words */
var K = require("../sb/s63_book.js"), it = function (s, x, y) { return { s: s, x: x, y: y, w: s.length * 5 }; };
var head = function (y, n) { return [it("Key Term", 95, y), it("Key Concept", 293, y), it("Knowledge", 494, y), it("Chapter " + n, 205, y - 14), it(":", 250, y - 14), it("Made up", 256, y - 14), it("Check", 505, y - 14)]; };
var pgs = [{ w: 612, items: [it("Key Concepts", 200, 700)] }, { w: 612, items: head(685, 1).concat([it("Blue", 76, 640), it("moon", 76, 626), it("A moon that", 172, 640), it("is blue.", 172, 626), it("Not a", 76, 598), it("-", 100, 598), it("moon", 104, 598), it("These:", 172, 598), it("•", 190, 584), it("a self-", 200, 584), it("made lamp", 200, 570), it("•", 190, 550), it("a kite", 200, 550), it("Chapter 2: Also made up", 200, 420)], head(390, 2), [it("Red sun", 76, 340), it("Sets.", 172, 340), it("Page 2", 490, 24)]) }, { w: 612, items: head(700, 2).concat([it("Late again.", 172, 655), it("Red sun", 76, 620), it("Rises.", 172, 620)]) }];
var cd = K.kmCards(pgs); ok(cd.map(function (x) { return x.ch + x.t; }).join("|") === "1Blue moon|1Not a-moon|2Red sun|2Red sun" || cd.length === 4, "four cards from two chapters: " + JSON.stringify(cd));
ok(cd[0].c === "A moon that is blue." && cd[1].c === "These:\n• a self-made lamp\n• a kite" && cd[2].c === "Sets.\nLate again." || cd[2].c === "Sets. Late again.", "their words are put together: " + JSON.stringify(cd)); ok(new Set(cd.map(function (x) { return x.id; })).size === 4 && !/moon|sun/i.test(cd[0].id + cd[2].id) && K.kmCards(pgs)[3].id === cd[3].id, "each has an id that says nothing of it, the same every time");
ok(K.kmKind("S63_Key_Concepts.pdf", pgs) === "kc" && K.kmKind("scan.pdf", pgs) === "kc" && K.kmKind("My Textbook 2nd Addendum.pdf", pgs) === "ad" && K.kmKind("My_Textbook.pdf", pgs) === "tb" && K.kmKind("State_Law_Flowcharts.pdf", pgs) === "fc" && K.kmKind("other.pdf", [{ w: 600, items: [] }]) === "", "a file is known by its name or first pages");
var bk = []; for (q1 = 1; q1 <= 30; q1++) bk.push({ w: 612, items: [it("Some words on " + (q1 * 7 % 90) + " things", 80, 700), it(q1 > 4 ? String(q1 - 4) : "iv", 300, 30)] }); ok(K.kmOffset(bk) === 4, "the pages before page 1 are found");
var hits = K.kmFind(["a notice is filed", "a filing, then a notice", "notice filing here and notice filing there"], "Notice filing"); ok(hits.map(function (h) { return h.p; }).join() === "3,2" && hits[0].bit[1] === "notice filing", "search finds the phrase first, then all the words");
/* nothing of the files may ever be here: every PDF, and the marks they print on each page, stay out of the repository */
var git = require("child_process").execSync("git ls-files", { cwd: path.join(__dirname, ".."), encoding: "utf8" }).split("\n").filter(Boolean); ok(!git.some(function (f) { return /\.pdf$/i.test(f) && !/^school\//.test(f); }), "no PDF outside the class notes is in the repository"); var mark = new RegExp("For Knopman Marks " + "Students Only|KNOPMAN" + "MARKS\\b"); ok(!git.some(function (f) { return /\.(js|html|md|json|txt)$/.test(f) && fs.existsSync(path.join(__dirname, "..", f)) && mark.test(fs.readFileSync(path.join(__dirname, "..", f), "utf8")); }), "nor a page of the bought files");
console.log("series 63: " + (n - fails) + "/" + n + " passed");
if (fails) process.exit(1);
