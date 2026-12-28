/* goals scored yes or no each day: sb/daygoal.js, with the store they are kept in (sb/life.js) and the sync around it */
const G = require("../sb/daygoal.js"), L = require("../sb/life.js"); let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("  FAIL " + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ": " + JSON.stringify(a) + " is not " + JSON.stringify(b));
const day = (did, o) => Object.assign({ did: did || {}, read: 0, pages: 0, hw: 0, probs: 0, less: {}, sleep: null, train: null, ci: false, school: true, light: false }, o), copy = x => JSON.parse(JSON.stringify(x));
const S = (rule, F, easy) => G.dgScore(rule, F, easy).s, min = (src, amt) => ({ src, amt, unit: "min" });
/* a store with one goal in it, and a day of the calendar at a time */
const put = (g, W) => { const l = L.lfNew(); l.goals[g.id] = g; Object.assign(l.weeks, W); return l; }, first = () => { const f = G.dgFirst(); return put(f.goal, f.weeks); };
const run = (l, id, today, facts) => { const o = G.dgUpdate(l.goals[id], l.weeks, today, facts); Object.assign(l.weeks, o); return o; }, st = (l, id, today, met) => G.dgStats(l.goals[id], l.weeks, today, met), at = (l, id, k, today, met) => G.dgDay(l.goals[id], l.weeks, k, today, met);
const mk = (id, f, today) => { const x = G.dgSaved(Object.assign({ title: id, area: "life", target: 5 }, f), null, today); return put(Object.assign({ id, ord: 1, at: 10 }, x.goal), x.weeks); };
const ID = G.DG_FIRST, R = G.dgShowRule(), good = day({ "school:math250": 20, sv: 12 }), bad = day({ sv: 3 });

/* ---- the first goal ---- */
{
  const l = first(), g = l.goals[ID];
  eq([g.title, g.area, g.from, g.to, g.target, G.dgSpan(g.rule, g.from, g.to), g.rule.two], ["Show up every day, never miss two in a row", "learning", "2027-01-04", "2027-03-17", 60, 73, true], "the first goal's title, dates and target");
  eq([g.rule.all, g.rule.conds, g.rule.light], [true, [{ src: "g:school", amt: 15, unit: "min", plan: 1 }, min("g:svq", 10)], min("study", 10)], "and its rule");
  ok(/^At least 15 min of school and at least 10 min of Swedish or Quant, every day;.*only when schoolwork is planned or due; on a light day, 10 min of any study is enough; never miss two in a row\.$/.test(G.dgSay(g.rule)), "in one sentence: " + G.dgSay(g.rule));
  ok(G.dgSetup(L.lfNew(), { open: true, used: true }), "it is added where there is progress and the goals are open");
  ok(!G.dgSetup(L.lfNew(), { open: false, used: true }), "it waits while the goals are locked"); ok(!G.dgSetup(L.lfNew(), { open: true, used: false }), "a new visitor does not get it"); ok(!G.dgSetup(l, { open: true, used: true }), "it is added once");
  const two = L.lfMerge(first(), first()); eq([Object.keys(two.goals), G.dgSetup(two, { open: true, used: true })], [[ID], false], "two devices end up with one");
  const mine = first(); mine.goals[ID] = Object.assign({}, mine.goals[ID], { title: "Mine", target: 50, at: 1.8e12 }); for (const m of [L.lfMerge(mine, first()), L.lfMerge(first(), mine)]) eq([m.goals[ID].title, m.goals[ID].target], ["Mine", 50], "an edit is never written over by a second setup");
  const gone = first(); gone.goals[ID] = Object.assign({}, gone.goals[ID], { del: true, at: 1.8e12 }); for (const m of [L.lfMerge(gone, first()), L.lfMerge(first(), gone)]) ok(!L.lfGoals(m).length && !G.dgSetup(m, { open: true, used: true }), "a removed one does not come back");
  const s = st(l, ID, "2026-12-30"); eq([s.soon, s.met, s.goal, s.left, s.behind, Object.keys(run(l, ID, "2027-01-03", () => good)).length], [true, 0, 60, 13, 0, 0], "before January 4 it is upcoming, with 13 misses to spare, and nothing is scored");
  run(l, ID, "2027-01-07", k => k === "2027-01-05" ? bad : good); eq(["2027-01-03", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-03-17", "2027-03-18"].map(k => at(l, ID, k, "2027-01-07")), ["out", "met", "miss", "met", "met", "next", "next", "out"], "opened late, it scores the days since the start from the logs");
}

/* ---- scoring ---- */
eq([S(R, good), S(R, bad), S(R, day({ "school:stat455": 30 })), S(R, day({ sv: 25 })), S(R, day({ sv: 6, quant: 4, "school:math250": 15 }))], ["met", "miss", "miss", "miss", "met"], "a normal day: both, neither, school only, Swedish only, and Swedish and Quant together");
eq([S(R, day({ sv: 10 }, { school: false })), S(R, day({ "school:math250": 40 }, { school: false }))], ["met", "miss"], "no schoolwork planned or due: only Swedish or Quant is needed");
eq([S(R, day({ chess: 10 }, { light: true })), S(R, day({ polymath: 4, poker: 3, sv: 3 }, { light: true })), S(R, day({ poker: 9 }, { light: true })), S(R, day({ chess: 10 }))], ["met", "met", "miss", "miss"], "a light day: ten minutes of anything");
ok(G.dgScore(R, day({ chess: 10 }, { light: true })).light && !G.dgScore(R, good).light, "a light day is noted");
eq([["school:math250", 15], ["due", 15], ["s63", 15], ["project:s63", 15], ["project:senior", 15], ["school:newcourse", 15]].map(x => S(R, day({ [x[0]]: x[1], quant: 10 }))), Array(6).fill("met"), "courses, assignments, Series 63, the senior project and a course added later are all school");
eq(G.dgScore(R, day({ "school:math250": 8, due: 4, s63: 3, sv: 10 })).by, { "school:math250": 8, due: 4, s63: 3, sv: 10 }, "work from several places adds up");
eq([G.dgLeft(G.dgScore(R, day({ "school:math250": 20 }))), G.dgLeft(G.dgScore(R, day({ sv: 4.2 }))), G.dgLeft(G.dgScore(R, day({ chess: 7 }, { light: true }))), G.dgLeft(G.dgScore(R, good))], ["10 min of Swedish or Quant left", "15 min of school and 6 min of Swedish or Quant left", "3 min of any study left", "done"], "what is left, exactly");
eq(G.dgSmall(G.dgScore(R, day({ "school:math250": 3 }))).c.src, "g:svq", "the smallest thing left comes first after a miss");
{ /* one minute, one count: homework is part of its course's minutes, so it is not added to them */
  const one = G.dgRule({ conds: [min("g:school", 30)] }), F = day({ "school:math250": 20 }, { hw: 20 }); eq([S(one, F), G.dgScore(one, F).by], ["miss", { "school:math250": 20 }], "homework minutes are not counted twice in one condition");
  eq([S(G.dgRule({ conds: [min("hw", 20)] }), F), S(G.dgRule({ conds: [min("hw", 21)] }), F), S(G.dgRule({ conds: [{ src: "hw", amt: 3, unit: "probs" }] }), day({}, { probs: 3 }))], ["met", "miss", "met"], "homework by itself, by minutes or problems");
  const both = [min("sv", 10), min("g:lang", 10)]; eq([S(G.dgRule({ all: true, conds: both }), day({ sv: 10 })), S(G.dgRule({ conds: [min("sv", 10)] }), day({ sv: 10 }))], ["met", "met"], "the same minutes may count toward two conditions, and two goals");
  const any = G.dgRule({ all: false, conds: [min("sv", 20), { src: "read", amt: 10, unit: "pages" }] }); eq([S(any, day({ sv: 20 })), S(any, day({}, { pages: 10 })), S(any, day({ sv: 19 }, { pages: 9 })), S(Object.assign({}, any, { all: true }), day({ sv: 20 })), G.dgLeft(G.dgScore(any, day({ sv: 2 }, { pages: 9 })))], ["met", "met", "miss", "miss", "1 page left"], "any of these, and all of these");
  eq([S(G.dgRule({ conds: [{ src: "lessons", amt: 2, unit: "lessons" }] }), day({}, { less: { sv: 1, chess: 1 } })), S(G.dgRule({ conds: [{ src: "sv", amt: 1, unit: "lessons" }] }), day({}, { less: { chess: 1 } })), S(G.dgRule({ conds: [min("read", 10)] }), day({ polymath: 30 }, { read: 8 }))], ["met", "miss", "miss"], "lessons, and minutes of reading alone");
  eq([true, false, null].map(x => S(G.dgRule({ conds: [{ src: "sleep" }] }), day({}, { sleep: x }))).concat([2, 0, null].map(x => S(G.dgRule({ conds: [{ src: "train" }] }), day({}, { train: x })))), ["met", "miss", "none", "met", "miss", "none"], "sleep and workouts, and no data is not a miss");
  eq(G.dgScore(G.dgRule({ conds: [{ src: "sleep" }, { src: "train" }] }), day({}, { sleep: true, train: 2 })).by, {}, "no health number is kept"); ok(S(G.dgRule({ conds: [{ src: "ci" }] }), day({}, { ci: true })) === "met", "a check-in");
  eq([S(G.dgRule({ conds: [min("sv", 10)] }), day({ sv: 5 }), true), S(R, day({ poker: 10 }), true)], ["met", "met"], "an easier week halves the amounts, or uses the light-day rule");
  ok(G.dgSources().every(s => s.units.length && G.dgRule({ conds: [{ src: s.id, amt: 1, unit: "nonsense" }] }).conds[0].unit === s.units[0]), "a unit that makes no sense for a source is not kept");
}
{ /* chosen weekdays, days a week, no end date */
  const wd = mk("wd", { from: "2027-01-04", to: "2027-01-31", target: 10, rule: { conds: [min("sv", 10)], days: { k: "wd", on: [1, 3, 5] }, two: true } }, "2027-01-04"); run(wd, "wd", "2027-01-12", k => day({ sv: k === "2027-01-04" ? 10 : 0 }));
  eq(["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-08", "2027-01-11"].map(k => at(wd, "wd", k, "2027-01-12")), ["met", "off", "miss", "miss", "miss"], "chosen weekdays: the others ask nothing"); const s = st(wd, "wd", "2027-01-12"); eq([s.days, s.met, s.left, s.yest, s.two], [12, 1, -1, "2027-01-11", true], "and misses on Friday and Monday are in a row");
  const nw = mk("nw", { from: "2027-01-03", target: 4, rule: { conds: [min("sv", 10)], days: { k: "n", n: 4 } } }, "2027-01-03"), F = k => day({ sv: ["2027-01-03", "2027-01-05", "2027-01-06"].includes(k) ? 10 : 0 }); run(nw, "nw", "2027-01-08", F);
  let w = st(nw, "nw", "2027-01-08"); eq([w.have, w.goal, w.room, w.left, w.lost, at(nw, "nw", "2027-01-04", "2027-01-08"), w.two], [3, 4, 1, 0, false, "rest", false], "four days a week: a day not needed is no miss, and one more is needed"); run(nw, "nw", "2027-01-10", F); w = st(nw, "nw", "2027-01-10"); eq([w.weeks.map(x => [x.sun, x.met, x.of]), w.have, w.goal], [[["2027-01-03", 3, 4], ["2027-01-10", 0, 4]], 0, 4], "each week starts again, and the last one is on record");
  const ne = mk("ne", { from: "2027-01-06", target: 5, rule: { conds: [min("sv", 10)] } }, "2027-01-06"); run(ne, "ne", "2027-01-08", () => day({ sv: 10 })); w = st(ne, "ne", "2027-01-08"); eq([w.have, w.goal, w.met, w.left], [3, 4, 3, 0], "no end date: week by week, and a first week that starts on Wednesday asks for no more than it has"); eq([st(ne, "ne", "2027-01-08").run, G.dgPerWeek(ne.goals.ne.rule)], [3, 7], "the run");
}

/* ---- history ---- */
{
  const l = first(), D = {}; let F = k => D[k] || bad; D["2027-01-04"] = good;
  let o = run(l, ID, "2027-01-05", F); eq([at(l, ID, "2027-01-05", "2027-01-05"), !!o[G.dgId(ID, "2027-01-05")]], ["today", false], "today is open, never a miss"); eq(st(l, ID, "2027-01-05").run, 1, "and does not end the run");
  run(l, ID, "2027-01-07", F); let s = st(l, ID, "2027-01-07"); eq([s.met, s.miss, s.left, s.two, s.yest, s.pairs, s.run], [1, 2, 11, true, "2027-01-06", [["2027-01-05", "2027-01-06"]], 0], "two misses in a row are noted, and the goal goes on");
  D["2027-01-07"] = day({ chess: 11 }, { light: true }); run(l, ID, "2027-01-08", F); eq([st(l, ID, "2027-01-08").met, st(l, ID, "2027-01-08").light, st(l, ID, "2027-01-08").yest], [2, 1, ""], "one light day later it is met again");
  /* the record */
  const x = l.weeks[G.dgId(ID, "2027-01-07")]; eq([x.s, x.l, x.by, l.weeks["r|" + x.r].r], ["met", 1, { chess: 11 }, R], "a finished day keeps its result, that it was light, how, and its rule");
  /* what changes later does not rewrite it */
  D["2027-01-07"] = day(); D["2027-01-05"] = day({ chess: 60 }, { light: true, school: false }); eq(run(l, ID, "2027-01-09", F)[G.dgId(ID, "2027-01-05")], undefined, "a game put on the calendar later does not make a miss a light day"); eq(at(l, ID, "2027-01-07", "2027-01-09"), "met", "and a met day stays met when its log is gone");
  D["2027-01-05"] = good; run(l, ID, "2027-01-09", F); eq(at(l, ID, "2027-01-05", "2027-01-09"), "met", "more work that arrives late turns a miss into a met day");
}
{ /* out of reach, and a clock change */
  const l = first(); run(l, ID, "2027-01-17", () => bad); let s = st(l, ID, "2027-01-17"); eq([s.miss, s.left, s.lost], [13, 0, false], "thirteen misses are allowed"); run(l, ID, "2027-01-18", () => bad); s = st(l, ID, "2027-01-18"); eq([s.miss, s.left, s.lost, s.have + s.room], [14, -1, true, 59], "with one more, 60 is out of reach and 59 is still possible");
  const c = first(); run(c, ID, "2027-03-18", () => good); s = st(c, ID, "2027-03-18"); eq([s.met, s.miss, s.over, s.reached, s.run, Object.keys(c.weeks).filter(k => k[0] === "d").length], [73, 0, true, true, 73, 73], "all 73 days over the clock change on March 14, each once"); eq(["2027-03-13", "2027-03-14", "2027-03-15"].map(k => at(c, ID, k, "2027-03-18")), ["met", "met", "met"], "and the days around it");
}
{ /* by hand */
  const l = first(), id = G.dgId(ID, "2027-01-04"), now = Date.UTC(2027, 0, 5, 18), F = () => bad; run(l, ID, "2027-01-05", F); l.weeks[id] = G.dgByHand(l.weeks, ID, "2027-01-04", "met", now); eq([at(l, ID, "2027-01-04", "2027-01-05"), l.weeks[id].h], ["met", 1], "a day corrected by hand says so"); const late = first(); run(late, ID, "2027-01-05", F); eq(at(L.lfMerge(late, l), ID, "2027-01-04", "2027-01-05"), "met", "and no sync undoes it");
  l.weeks[id] = G.dgUndoHand(l.weeks, ID, "2027-01-04", now + 1); eq([at(l, ID, "2027-01-04", "2027-01-05"), l.weeks[id].h], ["miss", undefined], "undone, the day is what it was"); run(l, ID, "2027-01-05", () => good); eq(at(l, ID, "2027-01-04", "2027-01-05"), "met", "and can still be met by work");
  const e = first(), k2 = G.dgId(ID, "2027-01-04"); e.weeks[k2] = G.dgByHand(e.weeks, ID, "2027-01-04", "met", now); e.weeks[k2] = G.dgUndoHand(e.weeks, ID, "2027-01-04", now + 1); run(e, ID, "2027-01-05", () => day({ chess: 10 }, { light: true })); eq([at(e, ID, "2027-01-04", "2027-01-05"), e.weeks[k2].l], ["met", 1], "a day undone before it was ever scored is scored as usual");
}
{ /* no data from WHOOP, then data */
  const l = mk("z", { from: "2027-01-04", target: 5, rule: { conds: [{ src: "sleep" }] } }, "2027-01-04"); run(l, "z", "2027-01-06", () => day()); let s = st(l, "z", "2027-01-06"); eq([at(l, "z", "2027-01-04", "2027-01-06"), s.miss, s.left, s.behind], ["none", 0, 1, 0], "a night with no data is not a miss"); run(l, "z", "2027-01-06", k => day({}, { sleep: k < "2027-01-05" })); eq([at(l, "z", "2027-01-04", "2027-01-06"), at(l, "z", "2027-01-05", "2027-01-06")], ["met", "miss"], "and is scored once WHOOP has synced"); ok(!/slept|need|\d+\.\d/.test(JSON.stringify(l.weeks)), "with nothing but met or missed on record");
}
{ /* a pause, an end and a change of rules */
  const l = first(), g = l.goals[ID]; run(l, ID, "2027-01-06", () => good); g.pauses = G.dgPause(g, "2027-01-07", true); ok(G.dgPaused(g), "paused"); run(l, ID, "2027-01-17", () => bad); g.pauses = G.dgPause(g, "2027-01-17", false); let s = st(l, ID, "2027-01-17"); eq([g.pauses, s.met, s.miss, s.paused, s.goal, s.left, at(l, ID, "2027-01-10", "2027-01-17")], [[["2027-01-07", "2027-01-16"]], 3, 0, 10, 52, 11, "paused"], "ten paused days are neither met nor missed, and the target shrinks with them");
  const e = first(); run(e, ID, "2027-01-06", () => good); const f = G.dgSaved({ title: "Harder", area: "learning", to: "2027-03-17", target: 60, rule: { conds: [min("sv", 30)] } }, e.goals[ID], "2027-01-07"); Object.assign(e.goals[ID], f.goal); Object.assign(e.weeks, f.weeks); run(e, ID, "2027-01-09", () => good);
  eq(["2027-01-04", "2027-01-06", "2027-01-07", "2027-01-08"].map(k => at(e, ID, k, "2027-01-09")), ["met", "met", "miss", "miss"], "a new rule counts from today on, and leaves the days before alone"); eq([e.goals[ID].from, e.goals[ID].vers.length], ["2027-01-04", 2], "the start stays");
  const m = first(); run(m, ID, "2027-01-05", () => day({ sv: 40 })); Object.assign(m.goals[ID], copy(f.goal)); Object.assign(m.weeks, f.weeks); run(m, ID, "2027-01-08", () => day({ sv: 40 })); eq([at(m, ID, "2027-01-04", "2027-01-08"), at(m, ID, "2027-01-07", "2027-01-08")], ["miss", "met"], "an old miss is still judged by its own rule");
  const d = first(); run(d, ID, "2027-01-06", () => good); d.goals[ID].done = "2027-01-06"; run(d, ID, "2027-01-12", () => bad); eq([st(d, ID, "2027-01-12").miss, at(d, ID, "2027-01-08", "2027-01-12"), G.dgReopen(d.goals[ID], "2027-01-12")], [0, "out", [["2027-01-07", "2027-01-11"]]], "an ended goal scores nothing, and opened again the days between are a pause");
  const z = first(); z.goals[ID].ease = [["2027-01-10", "2027-01-16"]]; run(z, ID, "2027-01-12", k => day({ chess: 10 })); eq([at(z, ID, "2027-01-09", "2027-01-12"), at(z, ID, "2027-01-10", "2027-01-12")], ["miss", "met"], "an easier week starts where it is set");
}

/* ---- setting one up ---- */
{
  const hand = G.dgSaved({ title: "By hand", area: "learning", from: "2027-01-04", to: "2027-03-17", target: 60, rule: { all: true, conds: [{ src: "g:school", amt: "15", unit: "min", plan: true }, { src: "g:svq", amt: "10", unit: "min" }], light: { src: "study", amt: "10", unit: "min" }, days: { k: "every" }, two: true } }, null, "2026-12-29"), a = put(Object.assign({ id: "h" }, hand.goal), hand.weeks), b = first();
  eq([hand.goal.rule, hand.goal.vers], [b.goals[ID].rule, b.goals[ID].vers], "the same goal built by hand has the same rule"); const F = k => [good, bad, day({ quant: 10 }, { school: false }), day({ poker: 10 }, { light: true }), day({ "school:math250": 60 })][+k.slice(-2) % 5]; run(a, "h", "2027-03-18", F); run(b, ID, "2027-03-18", F);
  eq(Object.assign(st(a, "h", "2027-03-18")), st(b, ID, "2027-03-18"), "and scores the same");
  const old = { id: "o", title: "Speak Swedish at dinner", area: "learning", kind: "course", ref: "sv", n: 3, on: "2026-10-01", done: "", ord: 5, at: 4 }, c = G.dgSaved(Object.assign({ from: "2026-10-01" }, G.dgGuess(old)), old, "2026-12-28"), now = Object.assign({}, old, c.goal);
  eq([now.title, now.kind, now.ref, now.n, now.on, now.ord, now.from, G.dgIs(now), now.rule.conds[0]], [old.title, "course", "sv", 3, "2026-10-01", 5, "2026-12-28", true, { src: "sv", amt: 1, unit: "lessons" }], "an existing goal keeps its title and history, and counts days from today");
  ok(G.dgTemplates().length === 6 && G.dgTemplates().every(t => t[3].title && t[3].target >= 1 && t[3].target <= G.dgPerWeek(t[3].rule) && G.dgSay(t[3].rule).length > 10), "six templates, ready to save");
}

/* ---- sync ---- */
{
  const mac = first(), ph = copy(mac); run(mac, ID, "2027-01-06", () => bad); run(ph, ID, "2027-01-06", k => k === "2027-01-04" ? good : bad); for (const m of [L.lfMerge(mac, ph), L.lfMerge(ph, mac)]) eq([at(m, ID, "2027-01-04", "2027-01-06"), at(m, ID, "2027-01-05", "2027-01-06")], ["met", "miss"], "a phone that syncs late turns the Mac's miss into a met day, whichever way round"); eq(L.lfCanon(L.lfMerge(mac, ph)), L.lfCanon(L.lfMerge(ph, mac)), "and both agree");
  const lit = copy(first()); run(lit, ID, "2027-01-06", () => day({}, { light: true })); eq([L.lfMerge(mac, lit), L.lfMerge(lit, mac)].map(m => m.weeks[G.dgId(ID, "2027-01-04")].l), [1, 1], "the device that knows a day was light is believed");
  /* the version before this type: its store merges record by record and passes on what it does not know */
  const V = L.lfMerge(L.lfNorm(copy(ph)), mac), g = V.goals[ID]; ok(G.dgIs(g) && V.weeks["r|" + g.vers[0][1]] && at(V, ID, "2027-01-04", "2027-01-06") === "met", "an old device passes the goal, its rule and its days on whole");
  const w = L.lfWeekOf(V, g, "2027-01-03", {}); eq([w.of, w.word], [0, "steps"], "and shows it as a goal without steps"); const edit = Object.assign({}, g, { title: "Renamed there", kind: "steps", n: 0, at: 1.9e12 }); ok(G.dgIs(edit), "renamed there, it is still scored by days");
  const H = require("../sb/hubsync.js"); globalThis.syncMergeDevices = globalThis.syncMergeDevices || ((a, b) => Object.assign({}, a, b)); const file = H.hsMergeAll(Object.assign(H.hsEmpty(), { life: mac }), Object.assign(H.hsEmpty(), { life: ph })); eq(at(file.life, ID, "2027-01-04", "2027-01-06"), "met", "through the whole sync file"); ok(JSON.stringify(file.hub).indexOf(ID) < 0, "and never in its open part");
}
console.log("daygoal: " + (n - fails) + "/" + n + " passed"); process.exit(fails ? 1 : 0);
