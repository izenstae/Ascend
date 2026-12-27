/* Problem sets: the typed list, the text of a PDF, the days they are spread over, the same set on a calendar, minutes counted once,
   an hour of homework in place of an hour of practice, and only what needed help coming back (sb/homework.js). */
process.env.TZ = "America/Chicago";
var H = require("../sb/homework.js"), P = require("../sb/planner.js"), n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
function eq(a, b, m) { ok(JSON.stringify(a) === JSON.stringify(b), m + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")"); }
var line = function (t) { return H.hwLine(H.hwParse(t).list); };
/* ---- a typed list ---- */
eq(line("2A: 1, 3, 5-9; 2B: 4"), "2A: 1, 3, 5-9; 2B: 4", "sections, commas and ranges"); eq(H.hwParse("2A: 1, 3, 5-9; 2B: 4").list.length, 8, "eight problems");
eq(line("2A #1, 4, 5, 13"), "2A: 1, 4, 5, 13", "as the syllabus writes it"); eq(line("2.A: 1–3; 2B 4"), "2A: 1-3; 2B: 4", "a long dash, a dot, no colon"); eq(line("1, 2 and 7"), "1, 2, 7", "no section"); eq(line("2A: 1-9 odd"), "2A: 1, 3, 5, 7, 9", "odd ones"); eq(line("2A: 3, 3, 3"), "2A: 3", "once each");
eq(H.hwParse("2A: 1, two").bad, ["two"], "what cannot be read is named"); eq(H.hwParse("2A: 9-3").list.length, 0, "a backwards range is not guessed at"); eq(H.hwParse("").list, [], "nothing typed is nothing");
eq(H.hwTopics("math250", "2A"), ["la_span", "la_indep"], "Axler's sections lead to their lessons");
var C = require("fs").readFileSync(require("path").join(__dirname, "../sb/la_course1.js"), "utf8") + require("fs").readFileSync(require("path").join(__dirname, "../sb/la_course2.js"), "utf8"); Object.keys(H.HW_AXLER).forEach(function (s) { H.HW_AXLER[s].forEach(function (t) { ok(C.indexOf('"' + t + '"') > 0, t + " is a lesson"); }); });
/* ---- a PDF's text ---- */
eq(H.hwLine(H.hwReadText("MATH 250 Homework 2\nDo Problems 2A: 1, 4, 5, 13 and 2B: 3, 6.")), "2A: 1, 4, 5, 13; 2B: 3, 6", "a list in a sentence"); eq(H.hwLine(H.hwReadText("Problem Set\n1. Show that\n2. Prove\n3. Find")), "1-3", "numbered problems");
eq(H.hwReadText(""), [], "a scan has no text"); eq(H.hwReadText("  \n \n"), [], "or only blank lines"); eq(H.hwReadText("Lawrence University, West Hall 226, 3:10 pm"), [], "and other numbers are not problems");
/* ---- a set ---- */
function set(o, list) { var s = Object.assign({ c: "math250", n: "Homework 3", due: "2027-01-20", src: "book", at: 1, cal: "", show: "", probs: {}, mins: {} }, o); return H.hwSetList(s, H.hwParse(list || "2A: 1-8").list, 1); }
function store(s) { var h = H.hwNew(); [].concat(s).forEach(function (x, i) { h.sets["s" + i] = x; }); return h; }
var flat = function () { return 200; }, S0 = set(), h0 = store(S0), sp = H.hwSpread(h0, S0, "2027-01-14", flat);
ok(Object.keys(sp.days).every(function (k) { return k <= "2027-01-19"; }), "the last problems are a day before it is due: " + Object.keys(sp.days)); eq(Object.keys(sp.days).reduce(function (a, k) { return a + sp.days[k].n; }, 0), 8, "every problem has a day"); ok(Object.keys(sp.days).length >= 3, "over several days");
var packed = H.hwSpread(h0, S0, "2027-01-14", function (k) { return k === "2027-01-16" ? 400 : 30; }); ok(packed.days["2027-01-16"] && Object.keys(packed.days).every(function (k) { return packed.days[k].n <= packed.days["2027-01-16"].n; }), "the freest day takes the most");
var tom = set({ due: "2027-01-15" }), ht = store(tom), T = H.hwToday(ht, tom, "2027-01-14", function () { return 20; }); eq([T.n, T.min], [8, 96], "due tomorrow on a packed day: all of it is today's");
eq(H.hwToday(h0, set({ due: "2027-01-01" }), "2027-01-14", flat), null, "a set long past asks for nothing"); var blind = H.hwSetList(set({}), [], 2); blind.probs = {}; ok(H.hwSpread(store(blind), blind, "2027-01-14", flat).need === 60, "with no list yet an hour is set aside");
/* ---- marks ---- */
H.hwMark(tom, "2A.1", "solo", "2027-01-14", 5); H.hwMark(tom, "2A.2", "help", "2027-01-14", 6); H.hwMark(tom, "2A.3", "stuck", "2027-01-14", 7); T = H.hwToday(ht, tom, "2027-01-14", flat); eq(T.left, 5, "three marked, five left"); eq(T.min, 60, "and the time with them");
H.hwMark(tom, "2A.1", "solo", "2027-01-14", 8); ok(!tom.probs["2A.1"].r, "the same tap again takes it back"); H.hwMark(tom, "2A.1", "solo", "2027-01-14", 9);
/* ---- minutes, once ---- */
H.hwLog(tom, 30, "timer", "2027-01-14", 100); H.hwLog(tom, 20, "hand", "2027-01-14", 101); tom.mins["tick.2027-01-14"] = { d: "2027-01-14", m: 60, k: "tick", at: 102 };
eq(H.hwSpent(tom, "2027-01-14"), 50, "the timer and the hand entry; a tick on the plan adds nothing"); eq(H.hwDoneOn(ht, "math250", "2027-01-14"), 50, "for the course"); eq(H.hwDoneOn(ht, "stat455", "2027-01-14"), 0, "and no other");
var twice = H.hwMerge(ht, JSON.parse(JSON.stringify(ht))); eq(H.hwDoneOn(twice, "math250", "2027-01-14"), 50, "two devices with the same entry count it once");
/* ---- in place of practice ---- */
var items = function () { return [{ kind: "review", min: 25, total: 30, label: "r" }, { kind: "lesson", id: "L", min: 25 }, { kind: "apply", id: "timed", min: 25 }, { kind: "apply", id: "board", min: 10 }, { kind: "practice", min: 12 }, { kind: "apply", id: "more", soft: true, min: 30 }]; };
var ids = function (l) { return l.map(function (x) { return (x.id || x.kind) + x.min; }).join(); }, o = function (m, x) { return Object.assign({ min: m, todo: m, retry: 0, exam: null, due: { n: 9, min: 30 }, other: { n: 4, min: 14 } }, x); };
eq(ids(H.hwTrade(items(), o(60))), "review10,L25", "sixty minutes: no drills, no timed set, ten minutes of other reviews, and the lesson"); eq(ids(H.hwTrade(items(), o(45))), "review10,L25", "forty-five is enough for that"); eq(ids(H.hwTrade(items(), o(60, { other: { n: 0, min: 0 } }))), "L25", "nothing at all when the homework covers what is due");
eq(ids(H.hwTrade(items(), o(60, { retry: 10 }))), "L25", "retries sit inside those ten minutes"); eq(ids(H.hwTrade(items(), o(60, { exam: 5 }))), "review10,L25,timed25", "exam practice may stay in the two weeks before");
eq(ids(H.hwTrade(items(), o(30))), "review25,L25,timed25,board10,practice12", "thirty minutes replace the extra practice first"); eq(ids(H.hwTrade(items(), o(44))), "review25,L25,timed11,board10,practice12", "then the timed set"); eq(ids(H.hwTrade(items(), o(0))), ids(items()), "a day with no homework is practice as usual");
var sum = function (l) { return l.reduce(function (a, x) { return a + x.min; }, 0); }; [10, 20, 30, 40, 44].forEach(function (m) { eq(sum(items()) - sum(H.hwTrade(items(), o(m))) >= m - 5, true, m + " minutes of homework take " + m + " of practice away"); });
/* in the plan: the total does not grow */
var St = P.plDefault(), plan = function (hw) { var its = [{ kind: "review", min: 25, total: 30, label: "Reviews" }, { kind: "practice", min: 30, label: "Drills" }, { kind: "apply", id: "timed", min: 25, label: "Timed" }], fx = (hw ? H.hwTrade(its, o(hw)) : its).map(function (x) { return Object.assign({ skill: "school:math250", school: true }, x); }); if (hw) fx.push({ skill: "school:math250", kind: "homework", id: "s0", min: hw, label: "Homework", school: true }); return P.plPlan(St, 3, {}, {}, "2027-01-20", { fixed: fx, today: "2027-01-20" }); };
var a = plan(0), b = plan(60); ok(b.todo <= a.todo, "sixty minutes of homework: the day is no longer than without, " + b.todo + " and " + a.todo); ok(!b.blocks.some(function (x) { return x.kind === "practice"; }) && a.blocks.some(function (x) { return x.kind === "practice" && !x.deferred; }), "drills go, and come back on a day without"); eq(b.outside, 0, "and it is inside the daily limit");
/* ---- the same set on a calendar ---- */
var dl = [{ id: "d1", n: "MATH 250 Homework 3", key: "2027-01-20", type: "homework", cal: "Canvas" }, { id: "d2", n: "STAT 455 Homework 3", key: "2027-01-20", type: "homework", cal: "Canvas" }, { id: "d3", n: "MATH 250 Homework 4", key: "2027-01-20", type: "homework", cal: "Canvas" }, { id: "d4", n: "MATH 250 Midterm", key: "2027-01-20", type: "exam", cal: "Canvas" }];
eq(H.hwSame(S0, dl, "MATH 250"), "d1", "found by course, number and date"); eq(H.hwSame(S0, dl.slice(1), "MATH 250"), null, "not another course's, another number or an exam"); eq(H.hwSame(Object.assign({}, S0, { cal: "-" }), dl, "MATH 250"), null, "nor once they are said to be different"); eq(H.hwSame(S0, [Object.assign({}, dl[0], { key: "2027-01-27" })], "MATH 250"), null, "nor a week later");
var I = require("../sb/ics.js"), Sc = P.plDefault(); Sc.cals = I.icsMerge([], I.icsParse("BEGIN:VCALENDAR\r\nX-WR-CALNAME:Canvas\r\nBEGIN:VEVENT\r\nUID:h3\r\nSUMMARY:MATH 250 Homework 3\r\nDTSTART:20270120T235900\r\nDTEND:20270120T235900\r\nEND:VEVENT\r\nEND:VCALENDAR", "x", "2027-01-14"), 1);
var one = P.plDueAll(Sc, "2027-01-14"); eq(one.length, 1, "the calendar's own block"); P.plHwSame[one[0].id] = 1; eq(P.plDueAll(Sc, "2027-01-14").length, 0, "is gone once the set is the same homework"); delete P.plHwSame[one[0].id];
/* ---- only what needed help comes back ---- */
var R = function (day) { return H.hwRetries(ht, "math250", day, day).map(function (x) { return x.p.id; }); };
eq(R("2027-01-15"), [], "not the next day"); eq(R("2027-01-16"), ["2A.2", "2A.3"], "two days later, the ones with help"); ok(H.hwRetries(ht, "math250", "2027-01-30", "2027-01-30").length <= 2, "ten minutes at most");
H.hwRetried(tom, "2A.2", 1, "2027-01-16", 200); eq(R("2027-01-17"), ["2A.3"], "a good one rests"); ok(R("2027-01-23").indexOf("2A.2") >= 0, "a week"); H.hwRetried(tom, "2A.2", 1, "2027-01-23", 201); ok(R("2027-02-20").indexOf("2A.2") < 0, "and is then finished"); H.hwRetried(tom, "2A.3", 0, "2027-01-16", 202); ok(R("2027-01-18").indexOf("2A.3") >= 0, "a miss comes back in two days"); ok(R("2027-02-20").indexOf("2A.1") < 0, "solved alone never comes back");
/* ---- the three presented ---- */
["2A.1", "2A.2", "2A.3"].forEach(function (k) { S0.probs[k].pres = 1; }); eq(["2027-01-16", "2027-01-17", "2027-01-18", "2027-01-19"].map(function (d) { return H.hwAloudOn(S0, d, "2027-01-14"); }), [0, 10, 0, 10], "rehearsed three days before and the day before"); H.hwLog(S0, 10, "aloud", "2027-01-17", 300); eq(H.hwDoneOn(h0, "math250", "2027-01-17"), 10, "and the minutes count as homework");
/* ---- what is kept ---- */
ok(!/pdf|text|title/i.test(Object.keys(S0).concat(Object.keys(S0.probs["2A.1"])).join()), "no PDF and no problem text in the store"); var ui = require("fs").readFileSync(require("path").join(__dirname, "../sb/ui/42_homework.js"), "utf8"); ok(!/STORE\.set\([^)]*pdf/i.test(ui) && !/fetch\(/.test(ui), "a PDF goes to this browser's own database and nowhere else"); ok(!/\u2014|&mdash;/.test(ui), "no em-dash");
console.log("homework: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
