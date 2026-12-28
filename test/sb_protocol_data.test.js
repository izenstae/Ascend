/* The saved data of the learning protocol: the review log, the homework store, the one-time new defaults, and syncing with
   old data and with a device still on the old version. */
var R = require("../src/revlog.js"), W = require("../sb/homework.js"), P = require("../sb/planner.js"), H = require("../sb/hubsync.js");
require("vm").runInThisContext(require("fs").readFileSync(__dirname + "/../src/sync.js", "utf8").replace(/\nif \(typeof module[\s\S]*$/, ""));   /* as the page loads it */
var n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
function copy(x) { return JSON.parse(JSON.stringify(x)); }
function same(a, b) { return H.hsCanon(a) === H.hsCanon(b); }
var DAY = 864e5, T = new Date(2027, 0, 12, 9, 30).getTime();

/* ---- the review log ---- */
var L = R.rlNew();
ok(R.rlAdd(L, "sv:w:1", { box: 0, last: 0 }, true, 4.26, false, T), "a first review is logged");
ok(!R.rlAdd(L, "sv:w:1", { box: 0, last: T }, false, 2, false, T + 6e4), "a second answer the same day is not: the first is the test of memory");
R.rlAdd(L, "sv:w:1", { box: 1, last: T }, false, 9, true, T + 3 * DAY);
ok(JSON.stringify(L.r["sv:w:1"][0].slice(1)) === "[-1,1,43,570,0,0]", "new, right, 4.3 seconds, 9:30, box 0: " + JSON.stringify(L.r["sv:w:1"][0]));
ok(L.r["sv:w:1"][1][1] === 3 && L.r["sv:w:1"][1][2] === 0 && L.r["sv:w:1"][1][6] === 1, "three days later, missed, with a hint");
var A = R.rlNew(), B = R.rlNew();
R.rlAdd(A, "x", null, true, 1, false, T); R.rlAdd(B, "x", null, false, 1, false, T + 36e5); R.rlAdd(B, "y", null, true, 1, false, T);
ok(same(R.rlMerge(A, B), R.rlMerge(B, A)) && R.rlMerge(A, B).r.x.length === 1 && R.rlMerge(A, B).r.x[0][2] === 1, "two devices on one day: the earlier answer, whichever syncs first");
ok(same(R.rlMerge(R.rlMerge(A, B), B), R.rlMerge(A, B)), "merging again changes nothing");
var big = R.rlNew(); for (var i = 0; i < 400; i++) for (var d = 0; d < 20; d++) R.rlAdd(big, "id" + i, null, true, 5, false, T + d * DAY);
var m = R.rlMerge(big, null);
ok(R.rlCount(m) === R.RL_MAX && JSON.stringify(m).length < 250000, "bounded: " + R.rlCount(m) + " entries, " + JSON.stringify(m).length + " bytes");
ok(Object.keys(m.r).every(function (k) { return m.r[k][m.r[k].length - 1][0] === R.rlDay(T + 19 * DAY); }), "the oldest go first");
ok(same(R.rlNorm({ r: { a: "x", b: [[1, 2]], c: [[5, 1, 1, 2, 3, 4, 0]] } }).r, { c: [[5, 1, 1, 2, 3, 4, 0]] }), "a damaged log is cleaned, not thrown on");
ok(R.rlMerge(null, null) === null, "no log stays no log");
var store = {}, S = { get: function (k) { return store[k] || null; }, set: function (k, v) { store[k] = v; } };
R.rlSave(S, A); R.rlSave(S, B); ok(R.rlLoad(S).r.y && R.rlLoad(S).r.x[0][2] === 1, "saving merges with what another tab wrote");
var HR = R.rlNew(); ok(R.rlHours(HR) === null, "no best hour without data");
for (i = 0; i < 100; i++) [[8, 10], [14, 6], [20, 8]].forEach(function (h) { R.rlAdd(HR, "h" + h[0] + i, { box: 1, last: T - 3 * DAY }, i % 10 < h[1], 5, false, new Date(2027, 0, 12, h[0], 5).getTime()); });
ok(R.rlHours(HR) && R.rlHours(HR).best.join() === "8,20,14", "accuracy by the hour, best first: " + JSON.stringify(R.rlHours(HR)));

/* ---- the one-time new defaults ---- */
var old = { cap: 60, hockeyCap: 40, heavyCap: 30, gap: 5, at: 77, priority: { sv: 1, he: 3, es: 2, chess: 0, poker: 3, quant: 1, polymath: 1 }, lastNew: { sv: "2027-01-02" }, week: { 1: [{ n: "MATH 250", k: "class", f: "15:10", t: "16:20" }] } };
var up = P.plUpgrade(copy(old));
ok(up.pv === P.PL_VERSION && up.cap === 180 && up.hockeyCap === 120 && up.seasonCap === 180 && up.gap === 10, "the old defaults move to the new ones");
ok(up.heavyCap === 30, "a limit changed by hand is kept");
ok(up.priority.sv === 3 && up.priority.quant === 3 && up.priority.he === 0 && up.priority.es === 0, "Swedish and Quant up, Hebrew and Spanish paused");
ok(up.priority.chess === 0 && up.priority.poker === 3 && up.priority.polymath === 1, "the other priorities stay as they were");
ok(up.at === 77 && up.week[1].length === 1 && up.lastNew.sv === "2027-01-02", "its stamp, week and memory are untouched");
var later = Object.assign(copy(up), { cap: 90, at: 100 }); later.priority.es = 2;
ok(same(P.plUpgrade(copy(later)), later), "a change made in Settings afterwards is never overwritten");
ok(P.plUpgrade(null) === null, "no plan stays no plan");
ok(P.plDefault().priority.he === 0 && P.plDefault().cap === 180, "a new device starts on the new defaults");

/* two devices, one on the old version */
function mrg(a, b) { var x = P.plMergePlans(copy(a), copy(b)), y = P.plMergePlans(copy(b), copy(a)); ok(same(x, y), "plans merge the same in either order"); return x; }
ok(mrg(old, old).cap === 180, "two old copies become a new one");
ok(mrg(later, old).cap === 90 && mrg(later, old).priority.es === 2, "an old copy never undoes a newer choice");
var oldNew = Object.assign(copy(old), { at: 500, hockeyCap: 55 }), mm = mrg(later, oldNew);
ok(mm.hockeyCap === 55 && mm.at === 500, "a change made since on the old version is taken");
ok(mm.priority.es === 2 && mm.priority.he === 0 && mm.priority.sv === 3 && mm.pv === P.PL_VERSION, "but not its old priorities");
var tie = Object.assign(copy(old), { at: 100 }); ok(mrg(later, tie).cap === 90, "on a tie the updated copy wins");

/* ---- a language taken off pause ---- */
var day0 = new Date(2027, 1, 1).getTime(), sk = {};
for (i = 0; i < 200; i++) sk["es:w:" + i] = { box: 2, due: day0 - 20 * DAY, last: 5, n: 3 };
sk["rule:es:es_a"] = { box: 1, due: 9, last: 5 }; sk["sv:w:1"] = { box: 2, due: 9, last: 5 }; sk["es:w:late"] = { box: 2, due: day0 + 90 * DAY, last: 5 };
var back = { es: { at: day0 + 5, day: day0, days: 28 } }, k1 = copy(sk), moved = H.hsComeBack(k1, back), per = {};
Object.keys(k1).forEach(function (id) { if (id.indexOf("es") >= 0 && id !== "es:w:late") per[(k1[id].due - day0) / DAY] = (per[(k1[id].due - day0) / DAY] || 0) + 1; });
ok(moved === 201 && Object.keys(per).length > 20 && Math.max.apply(null, Object.keys(per).map(function (d) { return per[d]; })) < 25, "its overdue reviews spread over the four weeks: busiest day " + Math.max.apply(null, Object.keys(per).map(function (d) { return per[d]; })));
ok(k1["sv:w:1"].due === 9 && k1["es:w:late"].due === day0 + 90 * DAY && k1["es:w:3"].box === 2, "other tracks, later dates and boxes are untouched");
ok(H.hsComeBack(k1, back) === 0, "and it happens once");

/* ---- the homework store ---- */
var hw = W.hwNew(); hw.sets.h1 = { c: "math250", n: "Homework 1", due: "2027-01-13", src: "book", at: 10, probs: {}, mins: {} };
W.hwSetList(hw.sets.h1, W.hwParse("2A: 1, 4, 5, 13").list, 10);
var h2 = copy(hw); W.hwMark(hw.sets.h1, "2A.1", "solo", "2027-01-11", 20); W.hwLog(hw.sets.h1, 25, "timer", "2027-01-11", 21); W.hwMark(h2.sets.h1, "2A.4", "stuck", "2027-01-11", 22); W.hwLog(h2.sets.h1, 10, "hand", "2027-01-11", 23);
var hm = W.hwMerge(hw, h2);
ok(same(hm, W.hwMerge(h2, hw)) && same(W.hwMerge(hm, h2), hm), "homework merges the same in either order, and once");
ok(hm.sets.h1.probs["2A.1"].r === "solo" && hm.sets.h1.probs["2A.4"].r === "stuck" && W.hwDoneOn(hm, "math250", "2027-01-11") === 35, "both devices' ticks and minutes are kept");
var gone = copy(hm); gone.sets.h1.del = 1; gone.sets.h1.at = 99; ok(W.hwSets(W.hwMerge(gone, hm)).length === 0, "a set deleted on one device stays deleted");
W.hwSetList(hm.sets.h1, W.hwParse("2A: 1, 4").list, 50); ok(W.hwProbs(W.hwMerge(hm, h2).sets.h1).length === 2, "a problem taken off the list does not come back from the other device");

/* ---- the whole file ---- */
var oldFile = { v: 1, hub: { epoch: 0, progress: { "sv:sv_v1": 5 }, skills: { "sv:w:1": { box: 3, last: 10, due: 20 } }, plan: old, plog: {}, gstate: {} } };
var newFile = { v: 1, hub: { epoch: 0, progress: {}, skills: {}, plan: later, plog: {}, gstate: {} }, homework: hm, revlog: A };
var F = H.hsMergeAll(newFile, oldFile);
ok(same(F, H.hsMergeAll(oldFile, newFile)), "old and new files merge the same in either order");
ok(F.homework.sets.h1 && F.revlog.r.x && F.hub.plan.cap === 90 && F.hub.progress["sv:sv_v1"] && F.hub.skills["sv:w:1"].box === 3, "nothing on either side is lost");
/* the old version keeps top-level keys it does not know, and picks a plan by its stamp alone */
var viaOld = Object.assign(copy(F), { hub: Object.assign(copy(F.hub), { plan: Object.assign(copy(old), { at: 100 }) }) });
var backHere = H.hsMergeAll(newFile, viaOld); ok(backHere.homework.sets.h1 && backHere.hub.plan.priority.es === 2 && backHere.hub.plan.cap === 90, "a round trip through the old version keeps homework, the log and the settings");
var badFile = H.hsMergeAll({ homework: "x", revlog: [1], hub: { plan: "no" } }, newFile); ok(badFile.homework.sets.h1 && badFile.revlog.r.x, "a damaged side never breaks the merge");

console.log("sb_protocol_data: " + (n - fails) + "/" + n); process.exit(fails ? 1 : 0);
