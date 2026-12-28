/* Meals, the way there and back, packed days, and the day before an exam (sb/planner.js, sb/school.js, sb/week.js).
   The commitments here are made up; the linked-calendar case goes through the same reader the app uses. */
process.env.TZ = "America/Chicago";
var P = require("../sb/planner.js"), I = require("../sb/ics.js"), n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
function eq(a, b, m) { ok(a === b, m + " (got " + a + ", want " + b + ")"); }
var c = function (name, k, f, t) { return { n: name, k: k, f: f, t: t }; };
var ST = c("STAT 455", "class", "09:50", "11:00"), MA = c("MATH 250", "class", "15:10", "16:20"), PR = c("Practice", "hockey", "17:00", "18:45"), LIFT = c("Lift", "hockey", "12:30", "13:30");
/* January 2027: Mon 11, Wed 13, Fri 15 are class days, Thu 14 has practice, Sat 16 a game, Sun 17 is open */
function plan0(o) { var S = P.plDefault(); S.meals = { b: { at: "07:15", m: 25 }, l: { at: "12:00", m: 30 }, d: { at: "18:00", m: 40 } }; S.early = { from: "2027-01-04", to: "2027-02-13", wake: "07:00" }; S.week = { 0: [], 1: [ST, MA, PR], 2: [LIFT, PR], 3: [ST, MA], 4: [PR], 5: [ST, MA], 6: [c("vs Adrian", "game", "15:00", "17:30")] }; return Object.assign(S, o); }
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


var S = plan0(), WED = "2027-01-13", hm = P.plFmt24, show = function (L) { return L.map(function (b) { return b.n + " " + hm(b.f) + "-" + hm(b.t); }).join(", "); };
function with1(list, o) { var x = plan0(o); x.week[3] = list; return x; }

/* ---- meals ---- */
eq(show(P.plMeals(S, 0, "2027-01-17")), "Breakfast 07:15-07:40, Lunch 12:00-12:30, Dinner 18:00-18:40", "an open day has each meal at its usual time");
eq(show(P.plMeals(with1([c("Seminar", "class", "11:30", "13:00")]), 3, WED).slice(1, 2)), "Lunch 13:10-13:40", "lunch moves clear of a class and the way back from it");
var din = P.plMeals(with1([c("Practice", "hockey", "17:00", "18:45")]), 3, WED)[2]; ok(din.f >= 19 * 60 && din.f < 19.5 * 60, "dinner follows a practice and the way back, inside the recovery time: " + show([din]));
eq(P.plMeals(with1([c("Team lunch", "other", "12:00", "13:00")]), 3, WED).length, 2, "a lunch already in the calendar is not planned twice");
eq(P.plMeals(plan0({ meals: null }), 3, WED).length, 0, "a plan without meals has none"); var off = plan0(); off.meals.l.m = 0; eq(P.plMeals(off, 3, WED).length, 2, "0 minutes turns one off");
eq(P.plFree(S, 0, "2027-01-17")[0].f, 7 * 60 + 40, "the first study window opens after breakfast");

var gd = P.plMeals(with1([c("vs Adrian", "game", "19:00", "21:30")]), 3, WED)[2]; ok(gd.t <= 19 * 60 - 100, "dinner comes well before an evening game: " + show([gd]));

/* the starting times, on a day with a morning and an afternoon class */
var St = plan0({ meals: P.plDefault().meals }); eq(show(P.plMeals(St, 3, WED).slice(0, 2)), "Breakfast 08:30-09:15, Lunch 11:10-12:00", "breakfast before the first class, lunch right after it");
ok(P.plFree(St, 3, WED).map(function (w) { return hm(w.f) + "-" + hm(w.t); }).join().indexOf("07:00-08:30,09:15-09:35,12:00-14:55") === 0, "and study in what is left: " + JSON.stringify(P.plFree(St, 3, WED).map(function (w) { return hm(w.f) + "-" + hm(w.t); })));

eq(show(P.plMeals(St, 4, "2027-01-14")).indexOf("Breakfast 08:30-09:15, Lunch 12:00-12:50"), 0, "Thursday goes by the other days' times"); St.meals.mwf.l.at = "11:40"; eq(hm(P.plMeals(St, 5, "2027-01-15")[1].f) + hm(P.plMeals(St, 4, "2027-01-14")[1].f), "11:4012:00", "each set changes on its own");

/* ---- travel ---- */
eq(["class:MATH 250", "hockey:Practice", "hockey:Lift", "other:Gym", "hockey:Film", "other:Team meeting", "class:Lab on Zoom", "game:Bus to Duluth", "other:Dentist"].map(function (x) { return P.plTripKind({ k: x.split(":")[0], n: x.split(":")[1] }) || "-"; }).join(), "class,practice,workout,workout,meeting,meeting,-,-,-", "which way it is, from the kind and the name");
eq(P.plTravel(with1([ST]), 3, WED).map(function (b) { return hm(b.f) + "-" + hm(b.t); }).join(), "09:40-09:50,11:00-11:10", "ten minutes each side of a class");
var far = with1([ST]); far.travel.class = 30; ok(!P.plFree(far, 3, WED).some(function (w) { return w.f < 11 * 60 + 35 && w.t > 9 * 60 + 15; }), "a longer way takes more of the time around it");
eq(P.plTravel(with1([ST, c("Lift", "hockey", "11:15", "12:15")]), 3, WED).length, 3, "events close together share the way between them");
eq(P.plFree(with1([c("Team meeting", "hockey", "14:00", "15:00")]), 3, WED).filter(function (w) { return w.f > 14 * 60; })[0].f, 15 * 60 + 15, "no recovery time after a meeting");
/* from a linked calendar */
var ics = function (name, evs) { return "BEGIN:VCALENDAR\r\nX-WR-CALNAME:" + name + "\r\n" + evs.map(function (e, i) { return "BEGIN:VEVENT\r\nUID:" + name + i + "\r\nSUMMARY:" + e[0] + "\r\nDTSTART:20270113T" + e[1] + "00\r\nDTEND:20270113T" + e[2] + "00\r\nEND:VEVENT\r\n"; }).join("") + "END:VCALENDAR"; };
var Lk = with1([]); Lk.cals = I.icsMerge([], I.icsParse(ics("Schedule", [["CHEM 116", "0950", "1100"], ["Weight room lift", "1300", "1400"], ["Hockey practice", "1530", "1730"], ["Team meeting", "1930", "2000"]])), Date.now());
eq(P.plTravel(Lk, 3, WED).map(function (b) { return hm(b.f) + "-" + hm(b.t); }).join(), "09:40-09:50,11:00-11:10,12:45-13:00,14:00-14:15,15:15-15:30,17:30-17:45,19:20-19:30,20:00-20:10", "events from a linked calendar get their travel time");
eq(P.plMeals(Lk, 3, WED).length, 3, "and the meals go around them: " + show(P.plMeals(Lk, 3, WED)));

/* ---- every mix of a packed week: nothing on top of anything ---- */
var evs = [ST, MA, LIFT, PR, c("Film", "hockey", "13:45", "14:30"), c("Early practice", "hockey", "06:00", "07:30"), c("Team meeting", "other", "19:30", "20:15"), c("Work", "work", "11:30", "12:20"), c("Lab", "class", "13:00", "15:00")], bad = { over: 0, meal: 0, trip: 0, none: 0, tiny: 0 }, placed = 0, days = 0;
for (var mask = 1; mask < 512; mask += 2) {
  var list = evs.filter(function (e, i) { return mask >> i & 1; }), D = with1(list), busy = P.plBusy(D, 3, WED), meals = P.plMeals(D, 3, WED), trips = P.plTravel(D, 3, WED); days++;
  if (meals.length < 3) bad.none++;
  meals.forEach(function (m) { if (busy.some(function (b) { return m.f < b.t && m.t > b.f; }) || trips.some(function (b) { return m.f < b.t && m.t > b.f; })) bad.meal++; if (m.t - m.f < 15) bad.tiny++; });
  var p = day(D, WED, [mathReview(20), mathLesson(true), session()]);
  live(p).forEach(function (b) { P.plSpans(b).forEach(function (s) { placed++; if (busy.concat(meals).some(function (x) { return s.f < x.t && s.t > x.f; })) bad.over++; if (trips.some(function (x) { return s.f < x.t && s.t > x.f; })) bad.trip++; }); });
}
ok(placed > 1000, "the packed days still hold study: " + placed + " pieces in " + days + " days"); eq(bad.over, 0, "no study on an event or a meal"); eq(bad.trip, 0, "none on the way"); eq(bad.meal, 0, "no meal on an event or the way to it"); eq(bad.none, 0, "all three meals on every one of them"); eq(bad.tiny, 0, "none under fifteen minutes");
/* a lesson that fits no single gap is worked in two */
var gaps = with1([c("A", "work", "08:15", "12:00"), c("B", "work", "12:30", "15:00"), c("C", "work", "15:50", "21:00")], { meals: null, travel: null, buffer: 15 }); var gp = day(gaps, WED, [mathLesson(false)]), gl = gp.blocks.filter(function (b) { return b.id === "L1"; })[0];
ok(gl && gl.at && !gl.deferred, "a lesson finds the gaps of a packed day: " + JSON.stringify(gl && (gl.parts || gl.at)));

/* ---- the class-day routine ---- */
var Rt = plan0({ meals: P.plDefault().meals }); Rt.week[1] = Rt.week[3] = Rt.week[5] = [ST, MA]; var stl = { skill: "school:stat455", kind: "lesson", id: "S1", min: 18, label: "Lesson", school: true };
var three = ["2027-01-11", "2027-01-13", "2027-01-15"].map(function (dk) { return day(Rt, dk, [mathLesson(true), stl, mathReview(15), session()].map(function (b) { return Object.assign({}, b); })); });
var at = function (p, skill, kind) { var b = live(p).filter(function (x) { return x.skill === skill && (!kind || x.kind === kind) && x.at; })[0]; return b ? b.at.f : null; };
[["school:math250", "lesson"], ["school:stat455", "lesson"], ["sv"], ["quant"], ["school:math250", "review"], ["project:s63"]].forEach(function (k) { var t = three.map(function (p) { return at(p, k[0], k[1]); }); ok(t[0] != null && t[0] === t[1] && t[1] === t[2], k.join(" ") + " has the same slot on Monday, Wednesday and Friday: " + t.map(function (x) { return x == null ? "-" : hm(x); })); });
ok(three[0].routine && !day(Rt, "2027-01-12", []).routine, "Tuesday has no routine"); var o = three[1]; ok(at(o, "school:math250", "lesson") < 8.5 * 60 && at(o, "school:stat455", "lesson") >= 9 * 60 && at(o, "school:stat455", "lesson") < 590 && at(o, "sv") === 720 && at(o, "school:math250", "review") > at(o, "quant") && at(o, "project:s63") > 980, "course work first, the class's lesson before it, Swedish after lunch, reviews before the afternoon class, Series 63 after it");

/* ---- around an exam ---- */
P.plExams["2027-02-08"] = "MATH 250 midterm"; var X = plan0({ projects: [{ id: "senior", n: "Senior project", h: 6 }] });
var eve = day(X, "2027-02-07", [mathReview(20)]), on = day(X, "2027-02-08", [mathReview(20)]), after = day(X, "2027-02-09", [mathReview(20)]);
[eve, on].forEach(function (p, i) { ok(!p.blocks.some(function (b) { return b.kind === "lesson"; }), (i ? "the day of" : "the day before") + " an exam has nothing new"); ok(p.exam === "MATH 250 midterm" && p.examEve === !i, "and the plan says why"); ok(mins(p, is("sv")) >= 15, "Swedish still gets its minutes: " + mins(p, is("sv"))); });
ok(after.blocks.some(function (b) { return b.kind === "lesson" && !b.deferred; }) && !after.exam, "the day after, new lessons are back");
var W = P.plProjectWeek(X, "2027-02-07", "2027-02-07")[0], tot = Object.keys(W.days).reduce(function (a, k) { return a + W.days[k]; }, 0); ok(!W.days["2027-02-07"], "no senior project the day before"); eq(tot + W.short, W.goal, "its hours move to other days: " + JSON.stringify(W.days)); ok(W.short === 0, "and they fit");
delete P.plExams["2027-02-08"];
var vm = require("vm"), ctx = {}; vm.createContext(ctx); vm.runInContext(require("fs").readFileSync(require("path").join(__dirname, "../sb/week.js"), "utf8").replace(/\nif \(typeof module[\s\S]*$/, ""), ctx);
eq(ctx.plSpread([100, 90, 40], [{ min: 20, by: 2 }, { min: 20, by: 2 }], 3, 0, [true, true, false]).n.join(), "0,0,2", "a course's lessons move to the days that are open");

/* ---- saved plans ---- */
var old = { cap: 60, priority: { sv: 3 }, at: 5 }, up = P.plUpgrade(old); ok(up.meals.d.m === 40 && up.travel.class === 10, "a plan saved before this gets the starting times"); var mine = P.plDefault(); mine.meals.l.at = "13:00"; mine.at = 3; eq(P.plMergePlans(mine, old).meals.l.at, "13:00", "and an older version's copy never undoes your own");
console.log("meals: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
