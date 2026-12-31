/* The planner: free windows around classes and hockey, the daily budget, and a plan that never overloads a day. */
process.env.TZ = "America/Chicago";   /* before any Date use: the forecast is checked across the Nov 1 2026 fall-back */
var P = require("../sb/planner.js");
var fresh = P.plDefault;
/* these cases are about how a limit is applied, not which one, so they keep the small numbers they were written with. Meals and travel are off here for the same reason. The new defaults and the rules of the protocol have a suite of their own, sb_plan_rules.test.js */
var withSleep = function () { return Object.assign(fresh(), { cap: 60, hockeyCap: 40, heavyCap: 45, share: 0, gap: 5, meals: null, travel: null, priority: Object.assign(fresh().priority, { he: 3, es: 3, quant: 2 }) }); };
P = Object.assign({}, P, { plDefault: function () { var S = withSleep(); S.rest = 0; return S; } });   /* and they set their own days; sleep is checked on its own */
var n = 0, fails = 0;
function ok(cond, msg) { n++; if (!cond) { fails++; console.log("  FAIL " + msg); } }
function eq(a, b, msg) { ok(a === b, msg + " (got " + a + ", want " + b + ")"); }

var S = P.plDefault();
S.week[1] = [{ n: "Calculus", k: "class", f: "09:00", t: "10:30" }, { n: "Lab", k: "class", f: "13:00", t: "16:00" }, { n: "Hockey", k: "hockey", f: "19:00", t: "21:00" }];
S.week[2] = [{ n: "Stats", k: "class", f: "10:00", t: "11:00" }];
S.week[3] = [{ n: "A", k: "class", f: "08:00", t: "11:00" }, { n: "B", k: "class", f: "12:00", t: "15:00" }];

/* windows */
var w = P.plFree(S, 1);
eq(w.length, 4, "Monday has four free windows");
eq(P.plFmt24(w[0].f) + "-" + P.plFmt24(w[0].t), "07:00-08:45", "first window ends a buffer before class");
eq(P.plFmt24(w[1].f) + "-" + P.plFmt24(w[1].t), "10:45-12:45", "between classes, buffered both sides");
eq(P.plFmt24(w[3].f) + "-" + P.plFmt24(w[3].t), "21:15-23:00", "after hockey until the sleep cutoff");
eq(P.plFree(S, 0).length, 1, "a free day is one window");
eq(P.plFreeMinutes(S, 0), 16 * 60, "a free day has 16 hours");

/* budget */
eq(P.plBudget(S, 0).minutes, 60, "normal cap on a free day");
eq(P.plBudget(S, 1).minutes, 40, "hockey day cap");
eq(P.plBudget(S, 1).why, "hockey day", "hockey day named");
eq(P.plBudget(S, 3).minutes, 45, "six hours of class is a heavy day");
var tight = P.plDefault(); tight.week[4] = [{ n: "All day", k: "work", f: "07:00", t: "22:50" }];
eq(P.plBudget(tight, 4).minutes, 0, "no free time, no budget");

/* a plan */
var demand = {
  poker: { name: "Poker", due: 12, dueMin: 10, overdue: 0, lesson: { id: "x", title: "SPR", min: 6, href: "#p" }, drill: { href: "#pd" }, apply: { href: "#pp", label: "Play 20 hands", min: 15 }, level: 2 },
  chess: { name: "Chess", due: 0, dueMin: 0, overdue: 0, lesson: { id: "y", title: "Forks", min: 5, href: "#c" }, drill: { href: "#cd" }, apply: { href: "#cp", label: "Play a game", min: 15 }, level: 1 },
  sv:    { name: "Swedish", due: 30, dueMin: 18, overdue: 2, lesson: { id: "z", title: "Verbs", min: 7, href: "#s" }, drill: { href: "#sd" }, apply: { href: "#sp", label: "Conversation", min: 12 }, level: 1 },
  he:    { name: "Hebrew", due: 4, dueMin: 3, overdue: 0, lesson: null, drill: { href: "#hd" }, apply: null, level: 0 }
};
var plan = P.plPlan(S, 0, demand, {}, "2026-10-04");
ok(plan.used <= plan.budget, "plan fits the budget: " + plan.used + " of " + plan.budget);
var kinds = plan.blocks.filter(function (b) { return !b.deferred; }).map(function (b) { return b.kind; });
ok(kinds.indexOf("review") >= 0, "reviews are on the day");
eq(plan.blocks.filter(function (b) { return !b.deferred && b.skill === "sv"; }).length > 0, true, "the core skill has its time before the games");
ok(plan.blocks.filter(function (b) { return b.kind === "lesson"; }).length <= 2, "at most two new lessons a day");
var perSkill = {}; plan.blocks.forEach(function (b) { if (b.kind === "lesson") perSkill[b.skill] = (perSkill[b.skill] || 0) + 1; });
ok(Object.keys(perSkill).every(function (k) { return perSkill[k] === 1; }), "never two new lessons in one skill");
ok(plan.blocks.filter(function (b) { return b.at; }).every(function (b) { return b.at.f >= P.plMins(S.wake) && b.at.t <= P.plMins(S.sleep); }), "every block sits inside the day");
ok(plan.blocks.filter(function (b) { return b.min < 5; }).length === 0, "no block under five minutes");

/* the hockey day is lighter and nothing lands during hockey */
var hp = P.plPlan(S, 1, demand, {}, "2026-10-05");
ok(hp.used <= 40, "hockey day plan within 40: " + hp.used);
ok(hp.blocks.filter(function (b) { return b.at; }).every(function (b) { return b.at.t <= P.plMins("18:45") || b.at.f >= P.plMins("21:15"); }), "nothing during hockey");

/* as the day goes, the plan shrinks */
var later = P.plPlan(S, 0, demand, { sv: 40, poker: 15 }, "2026-10-04");
ok(later.used <= Math.max(0, 60 - 55), "55 minutes done leaves at most 5: " + later.used);

/* rotation: a skill that had its new lesson today does not get another, and this morning's pick stays picked */
var S2 = P.plDefault(); S2.lastNew = { poker: "2026-10-01", chess: "2026-10-03" };
var p2 = P.plPlan(S2, 0, Object.assign({}, demand, { sv: Object.assign({}, demand.sv, { learned: 1 }) }), {}, "2026-10-04");
ok(!p2.blocks.some(function (b) { return b.kind === "lesson" && b.skill === "sv"; }), "Swedish already had its lesson today");
ok(p2.blocks.filter(function (b) { return !b.deferred && (b.skill === "poker" || b.skill === "chess"); }).every(function (b, i, a) { return b.skill === a[0].skill; }), "one of the two games a day, never both");
ok(p2.newN >= 1 && p2.newN <= 2, "a lesson passed today counts toward the two a day");
var S2b = P.plDefault(), am = P.plPlan(S2b, 0, demand, {}, "2026-10-04"), show = function (x) { return x.blocks.map(function (b) { return b.skill + ":" + b.kind; }).join(" "); };
P.plNote(S2b, "2026-10-04", am.blocks);
eq(show(P.plPlan(S2b, 0, demand, {}, "2026-10-04")), show(am), "looking at the plan twice does not change it");

/* priority 0 switches a skill off */
var S3 = P.plDefault(); S3.priority.poker = 0;
var p3 = P.plPlan(S3, 0, demand, {}, "2026-10-04");
ok(!p3.blocks.some(function (b) { return b.skill === "poker"; }), "a skill at priority 0 is left out");

/* note and forecast */
P.plNote(S2, "2026-10-04", [{ skill: "poker", kind: "lesson", min: 6 }]);
ok(S2.lastNew.poker === "2026-10-04", "the rotation remembers today's lesson");
var DAY = 864e5, now = Date.UTC(2026, 9, 4, 12);
var keyOf = function (t) { return new Date(t).toISOString().slice(0, 10); };
var fc = P.plForecast([{ skill: "sv", due: now - DAY }, { skill: "sv", due: now + DAY }, { skill: "he", due: now + 2 * DAY }, { skill: "chess", due: now + 2 * DAY + 3600e3 }], now, 3, keyOf);
eq(fc[0].total, 1, "overdue counts today"); eq(fc[1].by.sv, 1, "tomorrow one Swedish"); eq(fc[2].total, 2, "day after: two");

eq(P.plFmt(570), "9:30am", "time format"); eq(P.plFmt(780), "1pm", "whole hours"); eq(P.plFmt(0), "12am", "midnight");

/* a busy block that crosses midnight is kept, clipped to the day on both sides */
var M = P.plDefault(); M.week[5] = [{ n: "Late hockey", k: "hockey", f: "22:00", t: "02:00" }];
var mb = P.plBusy(M, 5);
eq(mb.length, 2, "a 22:00-02:00 block is two parts on the day");
eq(P.plFmt24(mb[0].f) + "-" + P.plFmt24(mb[0].t), "00:00-02:00", "the early-morning part");
eq(P.plFmt24(mb[1].f) + "-" + P.plFmt24(mb[1].t), "22:00-24:00", "the evening part");
ok(P.plHas(M, 5, "hockey"), "the crossing block still counts as a hockey day");
var mw = P.plFree(M, 5);
eq(mw.length, 1, "one window before the late block");
eq(P.plFmt24(mw[0].f) + "-" + P.plFmt24(mw[0].t), "07:00-21:45", "the window ends a buffer before 22:00");
eq(P.plBudget(M, 5).minutes, 40, "a midnight-crossing hockey block lowers the cap");
var Z = P.plDefault(); Z.week[5] = [{ n: "Zero", k: "class", f: "09:00", t: "09:00" }];
eq(P.plBusy(Z, 5).length, 0, "a zero-length block is dropped, not treated as crossing midnight");

/* a sleep cutoff after midnight extends the day instead of emptying it */
var N = P.plDefault(); N.sleep = "00:30";
eq(P.plSleepMins(N), 24 * 60 + 30, "00:30 is half an hour past midnight");
var nw = P.plFree(N, 0);
eq(nw.length, 1, "a night owl's free day is one window");
eq(nw[0].t, 24 * 60 + 30, "the window runs to the cutoff past midnight");
eq(P.plFreeMinutes(N, 0), 17 * 60 + 30, "17.5 hours free");
eq(P.plBudget(N, 0).minutes, 60, "a late cutoff keeps the normal budget, not 0");
eq(P.plFmt(nw[0].t), "12:30am", "the late cutoff formats as a morning time");
N.week[1] = [{ n: "Late hockey", k: "hockey", f: "22:00", t: "01:00" }];
var nw1 = P.plFree(N, 1);
ok(nw1.length === 1 && nw1[0].t === P.plMins("21:45"), "a crossing block swallows the hour after midnight: no window after it, " + JSON.stringify(nw1));
ok(P.plPlan(N, 0, demand, {}, "2026-10-04").blocks.filter(function (b) { return b.at; }).length > 0, "a plan is laid out on a late-cutoff day");

/* the forecast steps by calendar day: 14 distinct keys across the DST fall-back, even starting just after midnight */
var localKey = function (t) { var d = new Date(t); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
var fbNow = new Date(2026, 9, 25, 0, 30).getTime();
var fb = P.plForecast([{ skill: "sv", due: new Date(2026, 10, 1, 9).getTime() }, { skill: "he", due: new Date(2026, 10, 2, 9).getTime() }, { skill: "sv", due: new Date(2026, 10, 7, 22).getTime() }], fbNow, 14, localKey);
var fbKeys = fb.map(function (r) { return r.key; }), fbSet = {}; fbKeys.forEach(function (k) { fbSet[k] = 1; });
eq(Object.keys(fbSet).length, 14, "14 distinct day keys across the fall-back: " + fbKeys.join(" "));
eq(fbKeys[0], "2026-10-25", "the first key is today"); eq(fbKeys[7], "2026-11-01", "the eighth is the fall-back day"); eq(fbKeys[13], "2026-11-07", "the last is two weeks on");
eq(fb[7].total, 1, "the Nov 1 review lands on Nov 1"); eq(fb[8].total, 1, "the Nov 2 review lands on Nov 2"); eq(fb[13].total, 1, "the late Nov 7 review lands on Nov 7");
ok(fbKeys.every(function (k, i) { return i === 0 || k > fbKeys[i - 1]; }), "keys strictly increase");

/* Spanish is a track: in the default priorities, and planned when a saved map predates it */
ok(P.plDefault().priority.es > 0, "es has a default priority");
ok(P.PL_TRACKS.map(function (t) { return t[0]; }).indexOf("es") >= 0, "es is in the track list");
var ES = P.plDefault(); delete ES.priority.es;
var esDemand = { es: { name: "Spanish", due: 6, dueMin: 5, overdue: 0, lesson: { id: "e", title: "Ser y estar", min: 6, href: "#e" }, drill: { href: "#ed" }, apply: null, level: 0 } };
var esPlan = P.plPlan(ES, 0, esDemand, {}, "2026-10-04");
ok(esPlan.blocks.some(function (b) { return b.skill === "es" && b.kind === "review"; }), "a track missing from the priority map is planned as normal, not paused");
eq(P.plPriority(ES, "es"), 2, "a missing priority reads as 2");
eq(P.plPriority(ES, "sv"), 3, "a set priority reads as set");
ES.priority.es = 0; eq(P.plPriority(ES, "es"), 0, "an explicit 0 is paused");
ok(!P.plPlan(ES, 0, esDemand, {}, "2026-10-04").blocks.length, "and plans nothing");
var merged = Object.assign(P.plDefault().priority, { poker: 1 });
ok(merged.es === 3 && merged.poker === 1 && merged.sv === 3, "Object.assign(plDefault().priority, saved) still layers saved values over the defaults");

/* a pile of reviews holds the skill's next lesson, and gives its place to a second sitting */
(function () {
  var S = P.plDefault(); S.cap = 120; S.share = 0;
  var L = function (id) { return { id: id, title: id, full: 10, href: "#" + id }; };
  var day = function (sv, he, set, done) { return P.plPlan(Object.assign({}, S, set), 0, { sv: Object.assign({ name: "Swedish", lesson: L("a"), drill: { href: "#d" }, level: 0 }, sv), he: Object.assign({ name: "Hebrew", lesson: L("h"), drill: { href: "#e" }, level: 0, due: 0 }, he) }, done || {}, "2026-10-04"); };
  var ord = { review: 0, lesson: 1, practice: 2 }, say = function (p) { return p.blocks.filter(function (b) { return !b.deferred && !(b.skill === "he" && b.kind === "practice"); }).sort(function (a, b) { return (a.again ? 0.5 : ord[a.kind]) - (b.again ? 0.5 : ord[b.kind]) || (a.skill === "sv" ? 0 : 1) - (b.skill === "sv" ? 0 : 1); }).map(function (b) { return b.skill + ":" + (b.again ? "again" : b.kind) + ":" + b.min + (b.done ? "*" : ""); }).join(" "); };
  var a = day({ due: 40, dueMin: 120, overdue: 3 });
  eq(say(a), "sv:review:25 sv:again:25", "one skill behind: every new lesson waits"); eq(a.held.join(), "sv", "named as held"); eq(a.waiting, 70, "what is left is owned up to");
  eq(say(day({ due: 10, dueMin: 30 })), "sv:review:25 sv:lesson:10 he:lesson:10", "a few minutes over a sitting is not a pile");
  eq(say(day({ due: 40, dueMin: 120 }, {}, { hold: false })), "sv:review:25 sv:lesson:10 he:lesson:10", "and it can be switched off");
  eq(say(day({ due: 40, dueMin: 120 }, { due: 40, dueMin: 90 })), "sv:review:25 he:review:25 sv:again:25 he:again:25", "both behind: no new lesson at all");
  eq(say(day({ due: 32, dueMin: 95, reviewed: 25 }, {}, {}, { sv: 25 })), "sv:review:25* sv:again:25", "after the first sitting the second is still there");
  eq(say(day({ due: 24, dueMin: 70, reviewed: 50 }, {}, {}, { sv: 50 })), "sv:review:50*", "after both, no third and still no new lesson");
  eq(say(day({ due: 5, dueMin: 14, reviewed: 60, mixed: true }, {}, {}, { sv: 60 })).indexOf("again"), -1, "an hour of play is not an hour of reviews");
  eq(P.plPlan(S, 0, { sv: { name: "S", due: 90, dueMin: 200, word: "recall question", lesson: null, level: 0 } }, {}, "2026-10-04").held.length, 0, "recall questions hold nothing");
})();
/* the weeks ahead can say no to a lesson, and the week after a pile takes one a day */
(function () {
  var S = P.plDefault(); S.cap = 200; S.share = 0; var D = function () { var o = {}; ["sv", "he", "es"].forEach(function (k) { o[k] = { name: k, due: 0, lesson: { id: k, title: k, full: 10, href: "#" }, drill: { href: "#" }, level: 0 }; }); return o; };
  var go = function (set, fits) { return P.plPlan(Object.assign({}, S, set), 0, D(), {}, "2026-10-14", { fits: fits }); }, took = [], fits = { ok: function (id) { return id !== "sv"; }, take: function (id) { took.push(id); } };
  var a = go({}, fits); eq(a.newN + ":" + a.full.join() + ":" + took.length, "2:sv:2", "the skill that does not fit waits, the others go on"); eq(go({ hold: false }, fits).full.length, 0, "unless pacing is off");
  eq(go({ lastHold: "2026-10-08" }).newN, 1, "one lesson a day in the week after a pile"); eq(go({ lastHold: "2026-10-06" }).newN, 2, "then two again"); eq(go({ lastHold: "2026-10-08", hold: false }).newN, 2, "or at once with pacing off");
})();
/* who gets time first is a matter of tiers now: the languages before the games, and one game a day */
var OD = P.plDefault();
var odDemand = {
  poker: { name: "Poker", due: 3, dueMin: 3, overdue: 3, lesson: null, drill: { href: "#pd" }, apply: null, level: 2 },
  sv:    { name: "Swedish", due: 40, dueMin: 20, overdue: 0, lesson: null, drill: { href: "#sd" }, apply: null, level: 1 },
  he:    { name: "Hebrew", due: 8, dueMin: 5, overdue: 0, lesson: null, drill: { href: "#hd" }, apply: null, level: 0 },
  chess: { name: "Chess", due: 2, dueMin: 2, overdue: 3, lesson: null, drill: { href: "#cd" }, apply: null, level: 1 }
};
var odOrder = P.plPlan(OD, 0, odDemand, {}, "2026-10-04").blocks.filter(function (b) { return b.kind === "review" && !b.deferred; }).map(function (b) { return b.skill; });
ok(odOrder.indexOf("sv") >= 0 && odOrder.indexOf("he") >= 0, "both languages: " + odOrder.join(","));
eq(odOrder.filter(function (k) { return k === "chess" || k === "poker"; }).length, 2, "and both games' reviews, once they have waited three days");

/* ---- the plan is what is left of the day ---- */
var one = function (x) { return { sv: Object.assign({ name: "Swedish", due: 60, dueMin: 70, overdue: 0, lesson: null, drill: { href: "#sd" }, apply: null, level: 0 }, x) }; };
var T = P.plDefault(), t1 = P.plPlan(T, 0, one({}), {}, "2026-10-04"), r1 = t1.blocks[0];
eq(r1.min, 25, "a long backlog is one 25-minute sitting"); ok(/about 1.2 h in all/.test(r1.label), "and says how long it all is: " + r1.label); eq(t1.waiting, 20, "a second sitting takes 25 more, and the other 20 minutes are owned up to");
var t2 = P.plPlan(T, 0, one({ dueMin: 58, reviewed: 12 }), { sv: 12 }, "2026-10-04"), r2 = t2.blocks.filter(function (b) { return b.kind === "review"; })[0];
eq(r2.min, 13, "twelve minutes in, thirteen are left of the sitting"); ok(!r2.done, "and it is not done yet");
var t3 = P.plPlan(T, 0, one({ dueMin: 45, reviewed: 25 }), { sv: 25 }, "2026-10-04"), r3 = t3.blocks[0];
ok(r3.done && r3.min === 25 && t3.todo === t3.blocks.filter(function (b) { return !b.done; }).reduce(function (a, b) { return a + b.min; }, 0), "a finished sitting is done and asks for nothing more");
eq(t3.doneTotal, 25, "minutes done are counted");
var done1 = P.plPlan(P.plDefault(), 0, { sv: Object.assign({}, demand.sv, { due: 0, lesson: null, applied: true }), poker: Object.assign({}, demand.poker, { due: 0, lesson: null }) }, {}, "2026-10-04");
eq(done1.blocks.filter(function (b) { return b.skill === "sv" && b.kind === "apply" && !b.done; }).length, 0, "one applied session a day in a skill");

/* every subject has a pace: once it is due, the next lesson has its place, whatever waits elsewhere */
(function () {
  var S = P.plDefault(); S.share = 0; S.cap = 120; S.priority.quant = 0; S.priority.poker = 0; S.priority.polymath = 0; S.priority.he = 0;
  var T = function (o) { return Object.assign({ name: "T", due: 0, dueMin: 0, level: 1, lesson: { id: "l", title: "L", full: 20, href: "#" }, drill: { href: "#" }, apply: { href: "#", label: "use", min: 15 } }, o); };
  var go = function (sv, ch, set, opts) { return P.plPlan(Object.assign({}, S, set), 0, { sv: T(sv), chess: T(ch) }, {}, "2026-10-14", opts || {}); };
  var has = function (p, id) { return p.blocks.some(function (b) { return b.skill === id && b.kind === "lesson" && !b.deferred; }); }, revs = function (p, id) { return p.blocks.filter(function (b) { return b.skill === id && b.kind === "review" && !b.deferred; }).reduce(function (a, b) { return a + b.min; }, 0); };
  var pile = { due: 60, dueMin: 90 }, full = { fits: { ok: function () { return false; }, take: function () {} } };
  ok(!has(go(Object.assign({ since: 6 }, pile), { since: 0 }), "sv"), "a pile of its own slows a course"); ok(has(go(Object.assign({ since: 7 }, pile), { since: 0 }), "sv"), "to one lesson a week"); ok(revs(go(Object.assign({ since: 7 }, pile), { since: 0 }), "sv") >= 10, "with its reviews before it");
  ok(!has(go(Object.assign({ since: 9, overdue: 7 }, pile), { since: 0 }), "sv"), "but not while a review has waited a week"); ok(!has(go(pile, {}), "sv"), "and nothing is owed without a date");
  ok(!has(go({ since: 3 }, { since: 0 }, {}, full), "sv"), "weeks that are full halve the pace"); ok(has(go({ since: 4 }, { since: 0 }, {}, full), "sv"), "and do not stop it");
  ok(has(go({ since: 0, learned: 1 }, { since: 3 }, { newPerDay: 1 }), "chess"), "an owed lesson may be one over the day's number"); ok(!has(go({ since: 0, learned: 1 }, { since: 2 }, { newPerDay: 1 }), "chess"), "one that is not owed may not");
  ok(!has(go({ since: 99 }, { since: 99 }, { newPerDay: 0 }), "sv"), "no new lessons means none"); ok(!has(go({ since: 99 }, { since: 99 }, {}, { tired: true }), "chess"), "none on a tired day");
  eq(P.plPace(Object.assign({}, S, { lessons: { sv: 5 } }), "sv") + ":" + P.plPace(S, "sv") + ":" + P.plPace(S, "he"), "5:3:0", "the pace can be set, and a paused subject has none");
  var old = { at: 9, priority: {} }, mine = Object.assign({}, S, { at: 5, lessons: { sv: 4 } }); eq(P.plMergePlans(old, mine).lessons.sv, 4, "a device on the old version does not lose it");
})();

/* times: breaks between blocks, the end of the day, and nothing where no window holds it */
var liveAt = am.blocks.filter(function (b) { return b.at; });
ok(liveAt.every(function (b, i) { return !i || b.at.f - liveAt[i - 1].at.t >= 5; }), "five minutes between blocks");
eq(am.ends, liveAt[liveAt.length - 1].at.t, "the end is the end of the last block"); eq(am.todo, am.used, "without school the total is the skills' total");
var lateP = P.plPlan(P.plDefault(), 0, demand, {}, "2026-10-04", { from: 22 * 60 + 40 });
ok(lateP.blocks.every(function (b) { return b.deferred || b.at && b.at.f >= 22 * 60 + 40 && b.at.t <= 23 * 60; }), "at 10:40pm only what fits before 11 is on today");
ok(lateP.todo <= 20 && lateP.todo > 0, "and the total says so: " + lateP.todo);
eq(P.plPlan(P.plDefault(), 0, demand, {}, "2026-10-04", { from: 22 * 60 + 58 }).todo, 0, "at 10:58pm nothing is");
var G = P.plDefault(); G.week[0] = [{ n: "Work", k: "work", f: "07:35", t: "22:00" }]; G.cap = 200; G.heavyCap = 200; G.share = 0;
var gp = P.plPlan(G, 0, demand, {}, "2026-10-04"); ok(gp.blocks.filter(function (b) { return b.at; }).every(function (b) { return b.at.t <= 7 * 60 + 20 || b.at.f >= 22 * 60 + 15; }), "blocks stay inside the windows on both sides of work");
ok(gp.blocks.some(function (b) { return b.at && b.at.t <= 7 * 60 + 20; }) && gp.blocks.some(function (b) { return b.at && b.at.f >= 22 * 60; }), "and use both");

/* school comes first, homework included, all of it inside the budget */
var fx = function () { return [{ skill: "school:m", kind: "review", min: 25, label: "Cards", school: true }, { skill: "school:m", kind: "homework", min: 45, label: "HW", school: true }]; };
var sp = P.plPlan(P.plDefault(), 0, demand, {}, "2026-10-04", { fixed: fx(), spent: 10 });
eq(sp.outside, 0, "homework is not on top of the limit"); ok(sp.todo + 10 <= sp.budget, "homework, school reviews and the skills share the sixty minutes: " + sp.todo); eq(sp.over, 0, "nothing over the limit"); ok(sp.blocks.some(function (b) { return b.kind === "homework" && !b.deferred && b.min === 45; }), "and the homework is whole");
var big = fx(); big[1].min = 80; var bp = P.plPlan(P.plDefault(), 0, demand, {}, "2026-10-04", { fixed: big });
eq(bp.over, 20, "school past the limit is said plainly"); eq(bp.used, 0, "and leaves the skills nothing");
var mk = P.plPlan(P.plDefault(), 0, demand, {}, "2026-10-04", { fixed: fx(), marked: function (b) { return b.kind === "homework"; } });
ok(mk.todo <= 15, "homework ticked off still took its time today"); ok(mk.blocks[0].done, "finished blocks come first");

/* ---- Polymath: reading, recall and field practice in the same budget ---- */
var pmD = function (r, f, x) { return { polymath: Object.assign({ name: "Polymath", due: 0, dueMin: 0, overdue: 0, lesson: null, drill: null, apply: null, level: 0,
  read: Object.assign({ left: 20, keep: 2, goal: 20, done: 0, per: 2, title: "Mastery", href: "#pm" }, r), field: Object.assign({ left: 15, by: ["sv"], label: "Practice", href: "#pf" }, f) }, x) }; };
var get = function (x, kind) { return x.blocks.filter(function (b) { return b.kind === kind; })[0]; };
var q1 = P.plPlan(P.plDefault(), 0, pmD(), {}, "2026-10-04");
eq(get(q1, "read").min, 40, "twenty pages at two minutes is forty minutes"); eq(get(q1, "read").pages, 20, "the whole goal when there is room"); eq(get(q1, "field").min, 15, "and fifteen of practice");
eq(get(P.plPlan(P.plDefault(), 0, pmD({ per: 3.1 }, { left: 0 }), {}, "2026-10-04"), "read").pages, 19, "a slower reader gets the pages that fit the hour");
var all = P.plPlan(P.plDefault(), 0, Object.assign(pmD(), demand), {}, "2026-10-04"), ar = get(all, "read");
ok(all.used <= all.budget, "with everything else it still fits: " + all.used); ok(ar.deferred, "reading comes last, so a full day leaves it out"); ok(/A page or two before bed still counts/.test(ar.why), "and says so"); var some = P.plDefault(); some.cap = 60; var sr = get(P.plPlan(some, 0, Object.assign(pmD({}, { left: 0 }), { sv: demand.sv }), {}, "2026-10-04"), "read"); ok(sr.pages >= 2 && sr.pages < 20 && !sr.deferred && /The goal is 20/.test(sr.why), "with some room left it is cut to what fits: " + sr.pages);
eq(all.blocks.filter(function (b) { return b.kind === "field" && !b.deferred; }).length, 0, "Swedish on the plan covers the field practice, asked for once"); ok(/field practice/.test(get(all, "review").why), "and says so");
var tightD = P.plDefault(); tightD.cap = 12; var tp = P.plPlan(tightD, 0, Object.assign(pmD(), demand), {}, "2026-10-04");
ok(get(tp, "read").deferred && tp.todo <= 12, "a tiny day goes to the core skills");
var lig = P.plDefault(); lig.priority.polymath = 1; eq(get(P.plPlan(lig, 0, pmD(), {}, "2026-10-04"), "read").pages, 2, "light plans the minimum");
var off = P.plDefault(); off.priority.polymath = 0; ok(!P.plPlan(off, 0, Object.assign(pmD(), demand), {}, "2026-10-04").blocks.some(function (b) { return b.skill === "polymath"; }), "paused plans none of it");
var half = P.plPlan(P.plDefault(), 0, pmD({ left: 8, keep: 0, done: 12 }), { polymath: 24 }, "2026-10-04"); eq(get(half, "read").min, 16, "eight more pages after twelve"); eq(half.doneTotal, 24, "the twelve count as done"); ok(/8 more pages/.test(get(half, "read").label), get(half, "read").label);
var met = P.plPlan(P.plDefault(), 0, pmD({ left: 0, keep: 0, done: 20 }, { left: 0 }), { polymath: 40 }, "2026-10-04"); ok(get(met, "read").done && met.todo === 0, "a met goal is a done block");
var rc = P.plPlan(P.plDefault(), 0, pmD({}, {}, { due: 2, dueMin: 3, word: "recall question", dueHref: "#rc" }), {}, "2026-10-04"); eq(get(rc, "review").min, 3, "two questions are three minutes, not a padded eight"); eq(get(rc, "review").label, "2 recall questions due", "and are named"); eq(get(rc, "review").href, "#rc", "and open recall");
var less = P.plPlan(P.plDefault(), 0, pmD({}, { left: 0 }), {}, "2026-10-04", { from: 22 * 60 + 45 }); eq(get(less, "read").pages, 7, "fifteen minutes before the cutoff holds seven pages");
var lo = { he: { name: "Hebrew", due: 0, lesson: { id: "l", title: "Long", full: 40, href: "#l" }, drill: { href: "#h" }, apply: null, level: 0 } };
var lp = P.plPlan(P.plDefault(), 0, Object.assign(pmD({}, { left: 0 }), lo), {}, "2026-10-04"); eq(get(lp, "lesson").min, 40, "the day's first lesson fits whole by taking room back from reading"); ok(get(lp, "read").pages >= 2 && lp.used <= 60, "and reading keeps the rest: " + get(lp, "read").pages);
eq(P.plPlan(P.plDefault(), 0, pmD({ left: 2, keep: 2, goal: 2 }, { left: 0 }), {}, "2026-10-04").todo, 4, "Busy Mode is two pages and nothing else");

/* sleep and recovery */
var Z = withSleep(), hm = P.plFmt24;
function nights(S, wd, dk) { var x = P.plNight(S, wd, dk); return hm(x.start) + " " + hm(x.end) + " " + hm(x.bed) + " " + x.short + " " + x.late; }
eq(nights(Z, 1), "07:00 21:45 22:30 0 false", "an open day: up at 7, wind down at 21:45, bed at 22:30");
Z.week[1] = [{ n: "Hockey", k: "hockey", f: "19:00", t: "23:30" }];
eq(nights(Z, 2), "09:00 21:45 22:30 0 true", "a game until 23:30 moves the next morning to a full night after it");
ok(P.plFree(Z, 2)[0].f === 540, "no study at 7 after a late game");
eq(P.plBudget(Z, 2).why, "", "a late night slept in full is not a short one");
Z.week[2] = [{ n: "Lecture", k: "class", f: "08:00", t: "09:00" }];
var zn = P.plNight(Z, 2);
eq(zn.short, 1.8, "an 8:00 lecture after it makes a short night");
eq(P.plBudget(Z, 2).minutes, 40, "a short night makes a small day"); ok(/short night/.test(P.plBudget(Z, 2).why), "and says so");
ok(P.plNight(withSleep(), 0).short === 0, "no commitments, no short night");
var E = withSleep(); E.week[3] = [{ n: "Lift", k: "hockey", f: "06:00", t: "07:30" }];
eq(nights(E, 2), "07:00 20:00 20:45 0 false", "an early lift brings the bedtime before it forward");
eq(nights(E, 3), "07:00 21:45 22:30 0 false", "and that night is not short");
eq(P.plFree(E, 3)[0].f, 7 * 60 + 30 + 45, "training is followed by recovery");
var X = withSleep(); X.week[5] = [{ n: "Bus home", k: "other", f: "22:00", t: "02:00" }];
eq(hm(P.plNight(X, 6).start), "11:30", "a trip past midnight moves the morning too");
["Game vs Tigers", "Hockey @ State", "Away game"].forEach(function (n) { ok(P.plIsGame({ n: n, k: "hockey" }), n + " is a game"); });
ok(P.plIsGame({ n: "Flight to Denver", k: "other" }), "a flight is travel");
ok(!P.plIsGame({ n: "Game theory", k: "class" }) && !P.plIsGame({ n: "Hockey", k: "hockey" }) && !P.plIsGame({ n: "Business dinner", k: "other" }), "a class on games, a practice and a business dinner are not");
var G = withSleep(); G.week[4] = [{ n: "Away", k: "game", f: "15:00", t: "20:00" }];
eq(P.plBudget(G, 4).minutes, 25, "game day cap"); ok(P.plBudget(G, 4).light, "a game day is a light one");
P.plReady["2026-10-05"] = 20; P.plReady["2026-10-06"] = 80;
var R0 = withSleep();
eq(P.plBudget(R0, 1, "2026-10-05").minutes, 25, "low recovery makes a small day");
eq(P.plBudget(Z, 2, "2026-10-06").minutes, 60, "a high score outranks a night that looked short");
eq(P.plBudget(R0, 3, "2026-10-07").minutes, 60, "a day without a score is unchanged");
delete P.plReady["2026-10-05"]; delete P.plReady["2026-10-06"];
/* in season: no limit but the free time */
var I = withSleep(); I.season = true; I.wake = "05:30"; I.week[1] = [{ n: "Practice", k: "hockey", f: "07:00", t: "08:30" }, { n: "Lift", k: "hockey", f: "18:00", t: "19:30" }];
var bi = P.plBudget(I, 1);
eq(bi.minutes, 180, "three hours for what has no deadline, hockey or not"); eq(bi.why, "in season", "and says why");
eq(hm(P.plNight(I, 1).bed), "21:00", "up at 5:30 means bed at 21:00 for 8.5 hours");
eq(P.plFree(I, 1).map(function (w) { return hm(w.f) + "-" + hm(w.t); }).join(), "09:15-17:45", "nothing before early practice, in recovery, or in the wind-down");
eq(hm(P.plFree(I, 6)[0].f), "05:30", "a day without training starts on waking");
I.week[2] = [{ n: "Game vs Tigers", k: "hockey", f: "15:00", t: "18:00" }]; ok(P.plBudget(I, 2).light && P.plBudget(I, 2).minutes === 25, "a game day stays small in season too");
I.season = false; eq(P.plBudget(I, 1).minutes, 40, "off, the limits are back");
/* early mornings between two dates */
var W5 = withSleep(); W5.wake = "04:45"; W5.early = Object.assign({}, P.PL_EARLY);
[1, 2, 3, 4, 5].forEach(function (d) { W5.week[d] = [{ n: "Practice", k: "hockey", f: "06:00", t: "07:30" }, { n: "MATH 340", k: "class", f: "09:50", t: "11:00" }]; });
eq(nights(W5, 1, "2026-12-28"), "07:00 21:45 22:30 0 false", "over the break: up at 7, bed at 22:30");
eq(P.plBusy(W5, 1, "2026-12-28").map(function (b) { return b.n; }).join(), "MATH 340", "and no early practice, the class stays");
ok(P.plHas(W5, 1, "hockey") && P.plBudget(W5, 1, "2026-12-28").why !== "hockey day", "nor a hockey day");
eq(nights(W5, 0, "2027-01-03"), "07:00 19:30 20:15 0 false", "the night before January 4 is the first early bedtime");
eq(nights(W5, 1, "2027-01-04"), "04:45 19:30 20:15 0 false", "January 4 is the first early morning");
ok(P.plHas(W5, 1, "hockey", "2027-01-04"), "with practice on");
eq(nights(W5, 6, "2027-02-13"), "04:45 21:45 22:30 0 false", "the last game day is the last early morning");
eq(nights(W5, 1, "2027-02-15"), "07:00 21:45 22:30 0 false", "after the last game mornings are normal");
ok(!P.plHas(W5, 1, "hockey", "2027-02-15"), "and early practice is over");
W5.week[1].push({ n: "Bus to Duluth", k: "hockey", f: "05:30", t: "09:00" }, { n: "Skills", k: "hockey", f: "16:00", t: "17:00" });
eq(P.plBusy(W5, 1, "2026-12-28").map(function (b) { return b.n; }).join(), "Bus to Duluth,MATH 340,Skills", "a trip and afternoon hockey are never dropped");
W5.week[1] = []; W5.cals = [{ name: "Team", k: "other", at: 1, ev: [{ n: "Lift", uid: "l", key: "2026-12-01", min: 345, dur: 60, r: { FREQ: "WEEKLY", BYDAY: "MO" } }] }];
ok(!P.plBusy(W5, 1, "2026-12-28").length && P.plBusy(W5, 1, "2027-01-04").length === 1, "an imported early lift follows the same dates");
W5.early.from = W5.early.to = ""; eq(P.plNight(W5, 1, "2026-12-28").start, 285, "blank dates: early all year");
/* every mix of late nights and early mornings keeps its order */
var badN = 0; for (var e1 = 0; e1 < 30; e1++) for (var m1 = 0; m1 < 14; m1++) { var Q = withSleep(), en = 1200 + e1 * 15; Q.week[1] = [{ n: "x", k: "hockey", f: "18:00", t: hm(en % 1440) }]; Q.week[2] = [{ n: "y", k: "class", f: hm(300 + m1 * 30), t: hm(360 + m1 * 30) }]; [1, 2, 3].forEach(function (d) { var x = P.plNight(Q, d); if (!(x.start >= 420 && x.bed <= 1380 && x.end === x.bed - 45 && x.short >= 0 && x.short < 8.6) || P.plFree(Q, d).some(function (w) { return w.f < x.start || w.t > x.end; })) badN++; }); }
eq(badN, 0, "nights stay in order for 420 pairs of evening and morning");

/* a project with weekly hours, and the big day */
function proj(o) { var S = withSleep(); S.season = true; S.projects = [Object.assign({ id: "p", n: "Thesis", h: 6, from: "2026-10-04", to: "2026-12-12" }, o)]; return S; }
function week(S, dk, today) { return P.plProjectWeek(S, dk, today)[0]; }
function total(w) { return Object.keys(w.days).reduce(function (a, k) { return a + w.days[k]; }, 0); }
var J = proj(), w0 = week(J, "2026-10-04", "2026-10-04");
eq(w0.goal, 360, "six hours is the goal"); eq(total(w0), 360, "and all of it gets a day"); eq(Object.keys(w0.days).length, 4, "in four sessions of 90 minutes");
J.big = 0; w0 = week(J, "2026-10-07", "2026-10-04");
eq(w0.days["2026-10-04"], 180, "the big day takes a double share"); eq(total(w0), 360, "the rest is spread over the others");
eq(total(week(J, "2026-10-05", "2026-10-05")), 360, "a missed Sunday moves to the days left"); ok(!week(J, "2026-10-05", "2026-10-05").days["2026-10-04"], "never into the past");
P.plWorked.p = { "2026-10-04": 180 };
eq(total(week(J, "2026-10-06", "2026-10-06")), 180, "ticked time comes off the week"); eq(week(J, "2026-10-04", "2026-10-04").days["2026-10-04"], 180, "today's session stays put once it is ticked");
P.plWorked.p = { "2026-10-04": 360 }; eq(total(week(J, "2026-10-06", "2026-10-06")), 0, "a finished week asks for nothing"); eq(total(week(J, "2026-10-11", "2026-10-06")), 360, "the next one starts over");
delete P.plWorked.p;
/* time logged in tenths of a minute never reaches the plan as a fraction (Dec 31, 2026: "25.80000000000001 min", "8:35.80000000000018pm") */
function whole(o) { return Object.keys(o).every(function (k) { return o[k] % 1 === 0; }); }
[0.1, 47.3, 64.2, 109.7, 334.2].forEach(function (m) { P.plWorked.p = { "2026-10-04": m }; var x = week(J, "2026-10-06", "2026-10-06"); ok(whole(x.days) && x.short % 1 === 0, m + " min done leaves whole minutes: " + JSON.stringify(x.days)); eq(total(x) + x.short, Math.round(360 - m), "and none are lost"); });
delete P.plWorked.p;
eq(P.plFmt(1235.8000000000002), "8:36pm", "a time is shown to the minute"); eq(P.plFmt(719.7), "12pm", "and rounds over the hour"); eq(P.plFmt(1439.8), "12am", "and over midnight"); eq(P.plFmt24(1235.8), "20:36", "the same in 24 hours"); eq(P.plHours(25.80000000000001), "26 min", "and so is a length");
(function () {
  var bad = []; for (var t = 0; t < 60; t += 0.7) { var pl = P.plPlan(withSleep(), 3, { chess: { name: "Chess", due: 40, dueMin: 31.4, overdue: 3, drill: { href: "#" } }, sv: { name: "Swedish", due: 9, dueMin: 8.3, overdue: 1, drill: { href: "#" } } }, { chess: 0, sv: t }, "2026-10-07", { fixed: [{ skill: "project:x", kind: "project", id: "session", min: 25.80000000000001, label: "x", school: true, why: "" }] });
    pl.blocks.forEach(function (b) { if (b.min % 1 || b.at && (b.at.f % 1 || b.at.t % 1)) bad.push(b.skill + " " + b.min); }); }
  eq(bad.join(), "", "every block of a day is whole minutes, however much was done before it");
})();
J.week[6] = [{ n: "Game vs Tigers", k: "hockey", f: "15:00", t: "18:00" }]; ok(!week(J, "2026-10-04", "2026-10-04").days["2026-10-10"], "nothing on a game day");
eq(P.plProjectWeek(J, "2026-12-13", "2026-12-13").length, 0, "nothing after its last day"); eq(week(proj({ from: "2026-10-08" }), "2026-10-04", "2026-10-04").goal, Math.round(360 * 3 / 7 / 5) * 5, "a part week asks for its part");
var K = proj({ h: 40 }); [0, 1, 2, 3, 4, 5, 6].forEach(function (d) { K.week[d] = [{ n: "x", k: "class", f: "08:00", t: "20:00" }]; }); ok(week(K, "2026-10-04", "2026-10-04").short > 0, "hours with nowhere to go are reported, not forced");
var bp = P.plBudget(proj({ h: 6 }), 0, "2026-10-04", "2026-10-04"); ok(bp.project > 0 && bp.minutes <= bp.free - bp.project, "its time comes off the free time, not off the limit");
var N1 = withSleep(), DM = {}; ["a", "b", "c", "d"].forEach(function (id) { DM[id] = { name: id, due: 0, dueMin: 0, level: 0, lesson: { id: "1", title: "t", full: 10, href: "" }, drill: null, apply: null }; }); N1.season = true;
var less = function () { return P.plPlan(N1, 0, DM, {}, "2026-10-04").newN; }; eq(less(), 2, "two new lessons on a usual day"); N1.big = 0; eq(less(), 2, "and on the big day");
/* a packed day: the deadline first, then school, and the project hours take what is left of the window */
var Q = P.plDefault(); Q.rest = 0; Q.buffer = 0; Q.wake = "08:00"; Q.sleep = "11:00";
var qf = function () { return [{ skill: "goal:g", kind: "step", id: "s", min: 10 }, { skill: "project:p", kind: "project", id: "session", min: 150 }, { skill: "school:m", kind: "lesson", id: "L", min: 30, school: true }, { skill: "due:h", kind: "assignment", min: 60 }]; };
var qp = P.plPlan(Q, 1, {}, {}, null, { fixed: qf() }), qs = qp.blocks.filter(function (b) { return b.at; }).map(function (b) { return b.kind + b.min; });
eq(qs.join(), "assignment60,step10,project70", "the deadline keeps its place and the project session is shorter"); ok(qp.blocks.filter(function (b) { return b.deferred; }).map(function (b) { return b.kind; }).join() === "lesson", "a lesson with no deadline waits when the limit is used up");
Q.sleep = "09:20"; ok(P.plPlan(Q, 1, {}, {}, null, { fixed: qf() }).blocks.filter(function (b) { return b.kind === "project"; })[0].nofit, "no session too short to be worth starting");

/* the bedtime of the night before: the plan's own, and later after something that ended late */
/* a bedtime chosen for one night */
var O = withSleep(), O2 = withSleep(), od = "2026-12-28", o1 = "2026-12-29"; O.beds = {}; O.beds[od] = "00:00";
var on = P.plNight(O, 1, od), oo = P.plNight(O2, 1, od), tn = P.plNight(O, 2, o1), to = P.plNight(O2, 2, o1);
eq(JSON.stringify([on.bed, on.end, on.start]), JSON.stringify([1440, 1440 - O.wind, oo.start]), "midnight tonight: the wind-down goes with it");
eq(JSON.stringify([tn.start, tn.bed, tn.end, tn.short, tn.late]), JSON.stringify([to.start, to.bed, to.end, to.short, to.late]), "and the day after is as it was"); eq(tn.went, 0, "the sleep goal is held to the time chosen");
eq(JSON.stringify(P.plNight(O, 3, "2026-12-30")), JSON.stringify(P.plNight(O2, 3, "2026-12-30")), "nothing is left of it two days on");
O.week[2] = O2.week[2] = [{ n: "Lift", k: "hockey", f: "06:00", t: "07:00" }]; eq(JSON.stringify([P.plNight(O, 1, od).bed, P.plNight(O, 2, o1).start]), JSON.stringify([1440, P.plNight(O2, 2, o1).start]), "an early morning does not overrule it");
O.rest = 0; eq(JSON.stringify([P.plNight(O, 1, od).bed, P.plNight(O, 2, o1).went]), JSON.stringify([1440, 0]), "also with sleep off");
eq(JSON.stringify([P.plBedSet({ beds: { x: "21:30" } }, "x"), P.plBedSet({ beds: { x: "9pm" } }, "x"), P.plBedSet({}, "x")]), JSON.stringify([1290, null, null]), "only a time counts");
O = withSleep(); O.stops = {}; O.stops[od] = "23:00"; O.beds = {}; O.beds[od] = "00:00"; eq(JSON.stringify([P.plNight(O, 1, od).end, P.plNight(O, 1, od).bed, P.plNight(O, 2, o1).end]), JSON.stringify([1380, 1440, P.plNight(withSleep(), 2, o1).end]), "study to 11 and bed at 12, for one night");
O.beds = {}; ok(P.plNight(O, 1, od).end <= P.plNight(O, 1, od).bed, "study never runs past bed");
var wn = withSleep(), wp = P.plNight(wn, 3), wl = withSleep(); wl.week[2] = [{ n: "Game", k: "hockey", f: "20:00", t: "23:00" }]; eq(wp.went, P.plNight(wn, 2).bed - 1440, "last night's bedtime is the one planned that day"); ok(P.plNight(wl, 3).went > wp.went, "a late game moves it");

/* the day after a miss: the block that keeps the goal comes first, in the list and on the clock */
var ld = function (lead) { return P.plPlan(withSleep(), 0, DM, {}, "2026-10-04", { lead: lead }).blocks.filter(function (b) { return b.at; }).sort(function (a, b) { return a.at.f - b.at.f; }); }, l0 = ld(null), lz = l0[l0.length - 1].skill, l1 = ld(function (b) { return b.skill === lz; });
ok(l0[0].skill !== lz && l1[0].skill === lz && l1[0].lead && /missed/.test(l1[0].why), "the block after a miss is first, and says why"); eq(l1.filter(function (b) { return b.lead; }).length, 1, "only one leads"); ok(!l0.some(function (b) { return b.lead; }), "and none on other days");

console.log("planner: " + (n - fails) + "/" + n + " passed");
if (fails) process.exit(1);
