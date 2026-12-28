/* The learning protocol's planning rules, on the default settings: who gets time first, the protected minimums, where Quant and hard work may go,
   what counts in the limit, and the in-season cap. Days are checked over many mixes, so a rule cannot hold by luck in one. */
process.env.TZ = "America/Chicago";
var P = require("../sb/planner.js"), n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
function eq(a, b, m) { ok(a === b, m + " (got " + a + ", want " + b + ")"); }
var c = function (name, k, f, t) { return { n: name, k: k, f: f, t: t }; };
var ST = c("STAT 455", "class", "09:50", "11:00"), MA = c("MATH 250", "class", "15:10", "16:20"), PR = c("Practice", "hockey", "17:00", "18:45"), LIFT = c("Lift", "hockey", "12:30", "13:30");
/* January 2027: Mon 11, Wed 13, Fri 15 are class days, Thu 14 has practice, Sat 16 a game, Sun 17 is open */
function plan0(o) { var S = P.plDefault(); S.early = { from: "2027-01-04", to: "2027-02-13", wake: "07:00" }; S.week = { 0: [], 1: [ST, MA, PR], 2: [LIFT, PR], 3: [ST, MA], 4: [PR], 5: [ST, MA], 6: [c("vs Adrian", "game", "15:00", "17:30")] }; return Object.assign(S, o); }
function lesson(id, full) { return { id: id, title: id + " lesson", full: full, href: "#" }; }
function demand(x) {
  return Object.assign({
    sv: { name: "Swedish", due: 20, dueMin: 9, lesson: lesson("sv", 25), drill: { href: "#" }, applies: [{ id: "conv", label: "Swedish: conversation", href: "#", min: 12 }, { id: "listen", label: "Swedish: dictation", href: "#", min: 8 }] },
    quant: { name: "Quant", due: 3, dueMin: 4, lesson: lesson("quant", 25), drill: { href: "#" } },
    s63: { name: "Series 63", due: 4, dueMin: 6, lesson: lesson("s63", 30), drill: { href: "#" } },
    chess: { name: "Chess", due: 4, dueMin: 8, lesson: lesson("chess", 20), drill: { href: "#" }, apply: { href: "#", label: "Chess: play", min: 15 } },
    poker: { name: "Poker", due: 2, dueMin: 5, lesson: lesson("poker", 20), drill: { href: "#" }, apply: { href: "#", label: "Poker: hands", min: 15 } },
    polymath: { name: "Polymath", due: 0, dueMin: 0, word: "recall question", read: { left: 20, keep: 2, goal: 20, done: 0, per: 1.8, title: "Book", href: "#" }, field: { left: 15, by: [], label: "Field practice", href: "#" } } }, x);
}
var hw = function (m) { return { skill: "school:math250", kind: "homework", id: "set1", min: m, label: "Homework 1", school: true }; };
var mathReview = function (m) { return { skill: "school:math250", kind: "review", min: m, total: m, label: "Reviews", school: true }; }, mathLesson = function (need) { return { skill: "school:math250", kind: "lesson", id: "L1", min: 25, label: "Lesson", school: true, need: need }; }, session = function () { return { skill: "project:s63", kind: "project", id: "session", min: 45, label: "Series 63", school: true }; };
function day(S, dk, fixed, o) { o = o || {}; var wd = P.plKeyDate(dk).getDay(); return P.plPlan(S, wd, o.demand || demand(), o.done || {}, dk, Object.assign({ fixed: fixed || [], today: dk }, o)); }
function live(p) { return p.blocks.filter(function (b) { return !b.deferred && !b.done; }); }
function mins(p, f) { return live(p).filter(f).reduce(function (a, b) { return a + b.min; }, 0); }
var is = function () { var ids = [].slice.call(arguments); return function (b) { return ids.indexOf(b.skill) >= 0; }; }, tierOf = function (t) { return function (b) { return P.plTier(b.skill) === t; }; };

/* ---- tiers ---- */
eq(["school:math250", "due:x", "project:s63", "s63", "sv", "quant", "chess", "poker", "polymath"].map(P.plTier).join(""), "111122334", "school, then Swedish and Quant, then games, then Polymath");
var S = plan0(), WED = "2027-01-13", short = plan0({ cap: 60 });
var a = day(short, WED, [mathReview(12)]);
ok(mins(a, tierOf(1)) > 0 && mins(a, tierOf(2)) >= 25, "a 60-minute day holds school and the two core skills"); eq(mins(a, tierOf(4)), 0, "and leaves reading out");
var last = 1e9; [180, 150, 120, 90, 60, 40, 25].forEach(function (cap) {
  var p = day(plan0({ cap: cap }), WED, [mathReview(12), mathLesson(true)]);
  if (mins(p, tierOf(4))) ok(mins(p, tierOf(3)) || !demand().chess, "reading only where games have had theirs, cap " + cap);
  if (mins(p, tierOf(3))) ok(mins(p, is("sv")) >= 15 && mins(p, is("quant")) >= 10, "games only where Swedish and Quant have theirs, cap " + cap);
  var opt = mins(p, tierOf(3)) + mins(p, tierOf(4)); ok(opt <= last, "less time, less of the optional work: " + opt); last = opt;
  ok(p.blocks.some(function (b) { return b.id === "L1" && !b.deferred; }), "the lesson the next class needs stays, cap " + cap);
});

/* ---- the protected minimums ---- */
[WED, "2027-01-11", "2027-01-12", "2027-01-14", "2027-01-15", "2027-01-17"].forEach(function (dk) {
  [[], [mathReview(12), mathLesson(false), session()], [hw(30), mathReview(12), session()]].forEach(function (fx) { var p = day(S, dk, fx.map(function (b) { return Object.assign({}, b); }));
    ok(mins(p, is("sv")) >= 15, dk + ": Swedish has fifteen minutes or more, " + mins(p, is("sv"))); var q = mins(p, is("quant")); ok(q >= 10 && q <= 15, dk + ": Quant has ten to fifteen, " + q); });
});
/* tight days take turns, and neither goes more than two days without */
(function () {
  var did = {}, seen = { sv: [], quant: [] }, tightS = plan0({ cap: 90, share: 0 });
  ["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-15", "2027-01-18", "2027-01-19", "2027-01-20"].forEach(function (dk) {
    var p = day(tightS, dk, [hw(50)], { did: Object.assign({}, did) }); ok(p.tight, dk + " is a tight day");
    ok((mins(p, is("sv")) > 0) !== (mins(p, is("quant")) > 0), "it holds one of the two: " + mins(p, is("sv")) + ", " + mins(p, is("quant")));
    ["sv", "quant"].forEach(function (k) { if (mins(p, is(k))) did[k] = dk; seen[k].push(mins(p, is(k)) > 0 ? 1 : 0); });
  });
  ["sv", "quant"].forEach(function (k) { ok(!/00/.test(seen[k].join("")), k + " never waits two days running: " + seen[k].join("")); });
  var began = day(tightS, WED, [hw(50)], { did: { sv: "2027-01-12", quant: "2027-01-10" }, done: { sv: 8 } }); ok(mins(began, is("quant")) === 0, "begun on Swedish this morning, the day stays with it");
})();
/* all of it dropped only on a game, travel or low-recovery day, or when deadlines use the day up */
var g = day(S, "2027-01-16", []); eq(mins(g, is("quant")), 0, "no Quant on a game day"); eq(g.newN, 0, "and nothing new"); ok(g.light && g.budget <= 25, "it is a small day");
P.plReady[WED] = 20; var low = day(S, WED, []); eq(mins(low, is("quant")), 0, "nor on a low-recovery day"); delete P.plReady[WED];
var crowd = day(S, WED, [hw(175)]); eq(crowd.dropped, "deadline", "a deadline that takes the day is the only other reason"); ok(mins(crowd, function (b) { return b.kind !== "homework"; }) <= 5, "and then everything optional goes, but for the pages that keep the streak"); eq(mins(crowd, is("school:math250")), 175, "the homework stays whole");
P.plEasy[WED] = 1; ok(day(S, WED, []).light, "a day made light by hand"); delete P.plEasy[WED];

/* ---- games take turns ---- */
var g1 = day(S, "2027-01-17", [], { did: { chess: "2027-01-15", poker: "2027-01-16" } }), g2 = day(S, "2027-01-17", [], { did: { chess: "2027-01-16", poker: "2027-01-15" } });
ok(mins(g1, is("chess")) > 0 && !mins(g1, is("poker")), "chess after a poker day"); ok(mins(g2, is("poker")) > 0 && !mins(g2, is("chess")), "poker after a chess day");
ok(g1.blocks.some(function (b) { return b.skill === "poker" && b.deferred && /take turns/.test(b.why); }), "the other's reviews wait a day and say why");

/* ---- new lessons ---- */
[WED, "2027-01-17", "2027-01-14"].forEach(function (dk) { var p = day(plan0({ cap: 300, share: 0 }), dk, [mathLesson(false)]), L = p.blocks.filter(function (b) { return b.kind === "lesson" && !b.deferred && !b.school; }); ok(L.length <= 2, dk + ": two new lessons outside school at most, " + L.length); ok(L.every(function (b, i) { return L.slice(i + 1).every(function (x) { return x.skill !== b.skill; }); }), "never two in one skill"); });

/* ---- everything counts in the limit ---- */
var full = day(S, WED, [hw(60), mathReview(12), session()]); ok(full.todo <= 180 && full.outside === 0, "homework and Series 63 are inside the three hours: " + full.todo); eq(full.over, 0, "and it is not over");
var q0 = day(S, WED, [], { done: { quant: 14 }, demand: demand({ quant: { name: "Quant", due: 0, dueMin: 0, lesson: null, drill: { href: "#" } } }) }), qn = day(S, WED, []); eq(q0.doneTotal, 14, "minutes on timed Quant games count in the day"); eq(mins(q0, is("quant")), 0, "and are the day's Quant block"); ok(q0.doneTotal + q0.todo <= q0.budget, "inside the same limit"); ok(mins(qn, is("quant")) >= 10, "which was there before them");
var senior = day(plan0({ projects: [{ id: "thesis", n: "Senior project", h: 6, from: "2027-01-01", to: "2027-06-01" }] }), WED, [{ skill: "project:thesis", kind: "project", id: "session", min: 60, label: "Senior project", school: true }]); eq(senior.outside, 60, "the senior project is the one thing outside it");
/* the order things are dropped in as homework grows: reading, games, then tier 2 */
var gone = {}; [0, 30, 60, 90, 110, 125, 140, 155, 170, 180].forEach(function (m, i) { var p = day(S, WED, m ? [hw(m)] : []); [[4, "read"], [3, "games"], [2, "core"]].forEach(function (t) { if (!mins(p, tierOf(t[0])) && gone[t[1]] == null) gone[t[1]] = i; }); });
ok(gone.read <= gone.games && gone.games <= gone.core, "dropped in order: " + JSON.stringify(gone));

/* ---- in season ---- */
var I = plan0({ season: true }), s1 = day(I, "2027-01-13", [hw(120), mathReview(12), mathLesson(false), session()]), non = mins(s1, function (b) { return !P.plDeadline(b); });
ok(non <= 180, "in season everything without a deadline shares three hours: " + non); eq(mins(s1, P.plDeadline), 120, "and the homework is on top, whole"); ok(s1.todo > 180, "so the day can be longer than the limit"); eq(s1.over, 0, "without being over it");
I.seasonCap = 90; ok(mins(day(I, "2027-01-13", [hw(120), session()]), function (b) { return !P.plDeadline(b); }) <= 90, "the cap can be changed in the settings");
eq(P.plDefault().seasonCap, 180, "three hours to begin with"); eq(P.plDefault().cap, 180, "like a normal day");

/* ---- placement, over many mixes ---- */
var bad = { quantAfterMath: 0, quantLast: 0, before: 0, dayRead: 0, brk: 0, wind: 0, busy: 0, part: 0, qlen: 0 }, seenQ = 0, seenRead = 0, days = 0, H = { avg: 0.8, n: 900, hours: { 9: { n: 200, acc: 0.8 }, 11: { n: 200, acc: 0.75 }, 13: { n: 200, acc: 0.95 }, 19: { n: 300, acc: 0.7 } }, best: [13, 9, 11, 19] };
["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-15", "2027-01-16", "2027-01-17"].forEach(function (dk) { [0, 20, 45, 60, 90, 130].forEach(function (h) { [0, 1, 2, 3].forEach(function (v) { [0, 11 * 60 + 5, 16 * 60 + 25, 19 * 60].forEach(function (from) { [null, H].forEach(function (hours) {
  var T = plan0({ season: v === 3 }), wd = P.plKeyDate(dk).getDay(), fx = [].concat(h ? [hw(h)] : [], v ? [mathReview(12), mathLesson(v === 2)] : [], v > 1 ? [session()] : []), p = day(T, dk, fx, { from: from, hours: hours }); days++;
  var night = P.plNight(T, wd, dk), busy = P.plBusy(T, wd, dk), at = []; live(p).forEach(function (b) { P.plSpans(b).forEach(function (s) { at.push({ f: s.f, t: s.t, b: b, y: P.plType(b) }); }); }); at.sort(function (x, y) { return x.f - y.f; });
  at.forEach(function (x, i) {
    var prev = at[i - 1];
    if (prev && x.f - prev.t < 10) bad.brk++;
    if (x.t > night.end || x.f < from) bad.wind++;
    if (busy.some(function (z) { return x.f < z.t && x.t > z.f; })) bad.busy++;
    if (x.t - x.f > 50 && from < 16 * 60) bad.part++;
    if (P.plEffort(x.b) && !P.plDeadline(x.b) && busy.some(function (z) { return (z.k === "hockey" || z.k === "game") && x.f < z.f && x.t > z.f - 60; })) bad.before++;
    if (x.y === "read" && wd > 0 && wd < 6) { seenRead++; if (x.f < night.end - 120) bad.dayRead++; }
    if (x.y !== "quant") return; seenQ++;
    if (x.t - x.f > 15) bad.qlen++;
    if (prev && prev.y === "math" && x.f - prev.t < 30) bad.quantAfterMath++;
    if (busy.some(function (z) { return /MATH|STAT/.test(z.n) && x.f >= z.t && x.f - z.t < 30 && !(prev && prev.f >= z.t && prev.y !== "math"); })) bad.quantAfterMath++;
    if (i === at.length - 1 && x.t > 18 * 60 || x.t > night.end - 120) bad.quantLast++;
  });
}); }); }); }); });
ok(seenQ > 300 && seenRead > 50, "the mixes put Quant and evening reading on many days: " + seenQ + ", " + seenRead + " of " + days);
eq(bad.quantAfterMath, 0, "Quant never right after math, stats or homework, classes included"); eq(bad.quantLast, 0, "nor last at night"); eq(bad.qlen, 0, "one block of fifteen minutes at most"); eq(bad.before, 0, "nothing demanding in the hour before hockey, lifting or a game");
eq(bad.dayRead, 0, "no weekday daytime reading"); eq(bad.brk, 0, "ten minutes between blocks"); eq(bad.wind, 0, "nothing in the wind-down or before now"); eq(bad.busy, 0, "nothing on top of a commitment"); eq(bad.part, 0, "long work is split");
/* the weekend reads whenever there is time */
var sun = day(S, "2027-01-17", []), rd = live(sun).filter(function (b) { return b.kind === "read"; })[0]; ok(rd && rd.at && rd.at.f < P.plNight(S, 0, "2027-01-17").end - 120, "on a Sunday reading may sit in the day");
/* after 45 minutes of math Quant keeps to ten */
ok(live(day(S, WED, [hw(45)])).filter(is("quant")).every(function (b) { return b.min <= 10; }), "ten minutes of Quant after 45 of math"); eq(mins(day(S, "2027-01-17", [], { demand: demand({ quant: { name: "Quant", due: 9, dueMin: 30, lesson: null, drill: { href: "#" } } }) }), is("quant")), 15, "fifteen on a day with none");
ok(live(day(S, WED, [], { math: 50 })).filter(is("quant")).every(function (b) { return b.min <= 10; }), "math already done counts");
/* a few due Quant reviews are always on the plan, or listed with the reason they are not */
var SUN = "2027-01-17", tight90 = plan0({ cap: 90, share: 0 }), qOf = function (p) { return p.blocks.filter(is("quant")); }, qd = function (due, m, o) { return { demand: demand({ quant: Object.assign({ name: "Quant", due: due, dueMin: m, lesson: lesson("quant", 25), drill: { href: "#" }, sit: { href: "#/quant/today" } }, o) }) }; };
var qs2 = live(day(S, SUN, [], qd(3, 4))).filter(is("quant")); ok(qs2.length === 1 && /^3 reviews, then mental math/.test(qs2[0].label), "a block with no lesson names its reviews: " + qs2.map(function (b) { return b.label; }));
var alone = function (o) { o.demand.sv.lesson = null; o.demand.s63.lesson = null; return o; };
var qa = qOf(day(S, SUN, [], alone(qd(3, 4)))); ok(qa.length === 1 && qa[0].kind === "lesson" && qa[0].rev === 4 && /^3 reviews, then /.test(qa[0].label) && qa[0].href === "#/quant/today" && qa[0].min <= 15, "three reviews go first inside the lesson's block: " + qa.map(function (b) { return b.label + " " + b.min; }));
var qb = qOf(day(S, SUN, [], alone(qd(3, 4, { due: 0, dueMin: 0 })))); ok(qb.length === 1 && !qb[0].rev && !/review/.test(qb[0].label), "none due, none named");
var qg = live(day(S, SUN, [], Object.assign({ done: { quant: 14 } }, qd(8, 9)))).filter(is("quant")); ok(qg.length === 1 && qg[0].kind === "review" && qg[0].min === 5, "games filled the block, and the due reviews still get five minutes");
var qh = day(S, SUN, [], Object.assign({ done: { quant: 14 } }, qd(8, 9, { reviewed: 5 }))); ok(!live(qh).some(is("quant")) && qOf(qh).some(function (b) { return b.owed && b.deferred; }), "once: what is left then waits, and is listed");
[[day(S, "2027-01-16", [], qd(3, 4)), /light day/i, "a game day"], [day(tight90, WED, [hw(50)], Object.assign({ did: { sv: "2027-01-10", quant: "2027-01-12" } }, qd(3, 4))), /Swedish has it/, "a tight day"], [day(plan0({ cap: 60, share: 0 }), WED, [hw(60)], qd(3, 4)), /deadline/, "a day full of homework"]].forEach(function (x) { var w = qOf(x[0]).filter(function (b) { return b.deferred; }); ok(w.length === 1 && x[1].test(w[0].why) && /first in its next block/.test(w[0].why), x[2] + " lists them and says why: " + w.map(function (b) { return b.why; })); });
[40, 60, 90, 120, 180, 300].forEach(function (cap) { [0, 30, 60, 100].forEach(function (m) { ["2027-01-11", WED, "2027-01-14", "2027-01-16", SUN].forEach(function (dk) { [300, 776, 1000, 1290].forEach(function (from) { [2, 4, 9, 30].forEach(function (dm) { [{}, { quant: 9 }, { quant: 14 }, { sv: 8 }].forEach(function (done) {
  var p = day(plan0({ cap: cap }), dk, m ? [hw(m)] : [], Object.assign({ from: from, done: done }, qd(5, dm))), miss = ["sv", "quant", "s63", "chess", "poker"].filter(function (id) { return !p.blocks.some(function (b) { return b.skill === id && (b.kind === "review" || b.rev); }); });
  if (miss.length) ok(false, "due reviews unsaid: " + [miss, cap, m, dk, from, dm, JSON.stringify(done)]);
}); }); }); }); }); }); ok(true, "every mix names what is due");
/* no review waits for good: three days, then ahead of optional work; a week, then a few minutes on any day */
var lateD = function (days, m) { return { demand: demand({ chess: { name: "Chess", due: 6, dueMin: m || 9, overdue: days, lesson: lesson("chess", 20), drill: { href: "#" }, apply: { href: "#", label: "Chess: play", min: 15 } } }), did: { chess: "2027-01-12", poker: "2027-01-02" } }; }, chR = function (p) { return live(p).filter(function (b) { return b.skill === "chess" && b.kind === "review"; }); };
eq(chR(day(S, WED, [session()], lateD(2))).length, 0, "two days late, chess still waits its turn"); var w3 = chR(day(S, WED, [session()], lateD(3))); ok(w3.length === 1 && w3[0].min >= 9 && /Waiting for 3 days/.test(w3[0].why), "three days late, its reviews are on, whoever's turn it is");
var few = plan0({ cap: 75, share: 0 }), f3 = day(few, WED, [session()], lateD(4)); ok(chR(f3).length === 1, "hours that can move make room for them"); ok(f3.todo <= f3.budget, "inside the limit");
var fullD = plan0({ cap: 60, share: 0 }), f6 = day(fullD, WED, [hw(60)], lateD(6)), f7 = day(fullD, WED, [hw(60)], lateD(7, 30)); eq(chR(f6).length, 0, "a day full of homework can still refuse at six days"); ok(chR(f7).length === 1 && chR(f7)[0].min === 5, "but not after a week: five minutes"); ok(live(f7).some(is("school:math250")), "and the homework is whole");
var stop7 = day(S, SUN, [], Object.assign(lateD(8, 90))); ok(!live(stop7).some(function (b) { return b.kind === "lesson" && !b.school; }), "nothing new outside school while a pile has waited a week");
/* chess and poker: what is due comes before the lesson or the game, and a rescued review is not also listed as waiting */
["chess", "poker"].forEach(function (g) { var o = g === "chess" ? "poker" : "chess", swapped = 0, seen = 0, twice = 0;
  [120, 180, 300].forEach(function (cap) { [WED, "2027-01-14", SUN].forEach(function (dk) { [300, 776, 1000].forEach(function (from) { [undefined, H].forEach(function (hrs) { [0, 4].forEach(function (late) {
    var d = {}, h = {}; h[g] = "2027-01-02"; h[o] = "2027-01-12"; d[g] = { name: g, due: 3, dueMin: 5, lesson: lesson(g, 20), drill: { href: "#" }, apply: { href: "#", label: "play", min: 15 } }; d[o] = Object.assign({}, d[g], { overdue: late, lesson: null });
    var B = day(plan0({ cap: cap }), dk, [], { demand: demand(d), did: h, from: from, hours: hrs }).blocks, mine = B.filter(function (b) { return b.skill === g && b.at && !b.deferred; }), rv = mine.filter(function (b) { return b.kind === "review"; })[0], ot = mine.filter(function (b) { return b.kind !== "review"; })[0];
    if (rv && ot) { seen++; if (ot.at.f < rv.at.f) swapped++; } if (B.filter(function (b) { return b.skill === o && b.kind === "review"; }).length > 1) twice++;
  }); }); }); }); });
  ok(seen > 5, g + ": days with both: " + seen); eq(swapped, 0, g + ": the reviews come first"); eq(twice, 0, o + ": one line for its reviews, not two"); });
/* the best hours, once they are known */
var early = day(S, "2027-01-17", [mathLesson(false)]), learned = day(S, "2027-01-17", [mathLesson(false)], { hours: H }), when = function (p) { return p.blocks.filter(function (b) { return b.id === "L1"; })[0].at.f; };
ok(when(early) < 9 * 60, "until there is data the hardest work takes the first good window"); ok(when(learned) >= 12.5 * 60 && when(learned) < 14 * 60, "then the hour you are most accurate in: " + P.plFmt(when(learned)));

/* ---- a tired day ---- */
var t0 = day(S, "2027-01-17", [mathReview(12)]), t1 = day(S, "2027-01-17", [mathReview(12)], { tired: true }), opt = function (p) { return mins(p, function (b) { return !b.school; }); };
ok(opt(t1) <= opt(t0) * 0.72 && opt(t1) >= opt(t0) * 0.5, "optional work is cut by about a third: " + opt(t0) + " to " + opt(t1)); ok(!live(t1).some(function (b) { return b.kind === "lesson" && !b.school; }), "nothing new that is optional"); ok(live(t1).filter(is("quant")).every(function (b) { return b.untimed && b.min <= 10; }), "Quant is short and untimed"); eq(mins(t1, is("school:math250")), 12, "school is not cut");

/* ---- Series 63 ---- */
var P63 = { id: "s63", n: "Series 63", h: 4, max: 45, from: "2027-01-01", to: "2027-02-25" }, W63 = P.plProjectWeek(plan0({ projects: [P63] }), "2027-01-11", "2027-01-10")[0];
ok(Object.keys(W63.days).every(function (k) { return W63.days[k] <= 45; }), "sessions of 45 minutes or less while the week holds them: " + JSON.stringify(W63.days)); eq(Object.keys(W63.days).reduce(function (x, k) { return x + W63.days[k]; }, 0), W63.goal, "and all the hours have a day");
var app = day(S, WED, [session()], { done: { s63: 20 } }); eq(mins(app, is("project:s63")), 25, "twenty minutes in the app come off the session");
console.log("plan rules: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
