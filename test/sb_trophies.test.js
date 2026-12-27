/* The story trophies: each is won by what it says and by nothing less, a won one stays won, and secrets carry a riddle. */
const fs = require("fs"), path = require("path"), vm = require("vm");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("  FAIL " + m); } };
const ctx = vm.createContext({ console });
["src/srs.js", "sb/lang.js", "sb/core.js", "sb/chess.js", "sb/trophies.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\nif \(typeof module[\s\S]*$/, ""), ctx, { filename: f }));
const X = ctx;
/* ---- days ---- */
const day = (o) => Object.assign({ s: 1200, n: 20, ok: 15, x: 70, by: {} }, o), T0 = "2026-12-27";
const days = (p, pk, game) => X.trDayFacts(p, pk || {}, T0, game);
ok(days({}, {}).phoenix === 0 && days(null, null).week === 0, "an empty record wins nothing and does not throw");
ok(days({ "2026-12-01": day(), "2026-12-08": day({ g: true }) }).phoenix === 1, "a week away, then the goal");
ok(days({ "2026-12-01": day(), "2026-12-07": day({ g: true }) }).phoenix === 0 && days({ "2026-12-01": day(), "2026-12-08": day() }).phoenix === 0, "six days, or no goal, is not a phoenix");
ok(days({ "2026-12-01": day(), "2026-12-08": day({ g: true }) }, { "2026-12-05": { s: 600, n: 9 } }).phoenix === 0, "poker studied in between is not time away");
const by = l => Object.fromEntries(l.map(c => [c, { s: 400, n: 4, ok: 2, x: 9 }]));
ok(days({ [T0]: day({ by: by(["sv", "he", "es"]) }) }).trio === 3 && days({ "2026-12-26": day({ by: by(["sv", "he"]) }), [T0]: day({ by: by(["es"]) }) }).trio === 2, "three languages, on one day");
ok(days({ [T0]: day({ by: by(["sv", "he", "es", "chess"]) }) }, { [T0]: { s: 500, n: 5 } }).five === 5, "poker's own log counts as a track");
ok(days({ "2026-12-20": day({ by: by(["sv", "he"]) }), "2026-12-26": day({ by: by(["es", "sv"]) }) }).week === 3 && days({ "2026-12-19": day({ by: by(["sv", "he"]) }), "2026-12-26": day({ by: by(["es", "sv"]) }) }).week === 2, "a week is seven days, no more");
const sat = ["2026-11-28", "2026-12-05", "2026-12-12", "2026-12-19"], g = l => Object.fromEntries(l.map(k => [k, day({ g: true })]));
ok(days(g(sat)).sat === 4 && days(g([sat[0], sat[1], sat[3]])).sat === 2, "Saturdays in a row");
ok(days(g(["2026-10-31", "2026-11-07"])).sat === 2, "Saturdays in a row across the clock change");
ok(days({ "2026-12-26": day({ x: 141 }) }).mirror === 1 && days({ [T0]: day({ x: 141 }) }).mirror === 0 && days({ "2026-12-26": day({ x: 77 }) }).mirror === 0, "a mirrored total, on a finished day, three digits or more");
ok(days({ [T0]: day({ g: true, s: 800 }) }).quick === 1 && days({ [T0]: day({ g: true, s: 1000 }) }).quick === 0, "the goal in under 15 minutes");
ok(days({ "2027-01-01": day({ g: true }) }).newYear === 1 && days({ "2027-01-01": day() }).newYear === 0, "January 1 needs the goal");
ok(days(g([T0]), {}, k => k === T0).game === 1 && days(g([T0]), {}, () => false).game === 0 && days({ [T0]: day() }, {}, () => true).game === 0, "a game and the goal on one day");
ok(days({ "2026-12-25": day({ pd: 1 }), "2026-12-26": day({ pd: 2 }), [T0]: day({ pd: 1 }) }).planRun === 3 && days({ [T0]: day({ pd: 1 }) }).early === 0 && days({ [T0]: day({ pd: 2 }) }).early === 1, "plans finished in a row, and one before 8 pm");
ok(X.trHowe({ [T0]: day({ g: true, as: 1 }) }, { [T0]: 1 }) === 3 && X.trHowe({ [T0]: day({ g: true }), "2026-12-26": day({ as: 1 }) }, { "2026-12-25": 1 }) === 1, "a goal, an assist and a fight, all on one day");
/* ---- skills and words ---- */
ok(X.trSkillFacts([{ box: 5, lapses: 4, hist: [] }]).nemesis === 5 && X.trSkillFacts([{ box: 7, lapses: 3, hist: [] }]).nemesis === 0, "a nemesis has won four times");
ok(X.trSkillFacts([{ box: 1, lapses: 0, hist: Array(10).fill(0.4) }]).reflex === 10 && X.trSkillFacts([{ box: 1, lapses: 0, hist: [0.4, 0.4, -1, 0.4, 0.6] }]).reflex === 2 && X.trSkillFacts([{ box: 1, lapses: 0, hist: Array(10).fill(0.1), rule: true }]).reflex === 0, "ten fast ones in a row; a recall card marks itself, so it does not count");
const L = { sv: [{ id: "a", g: "thank you" }], he: [{ id: "b", g: "Thank you!; thanks" }], es: [{ id: "c", g: "thanks" }, { id: "d", g: "thank you (formal)" }] };
ok(X.trRosetta(L, () => true) === 3 && X.trRosetta(L, id => id !== "d") === 2 && X.trRosetta(L, () => false) === 0, "one meaning known in three languages");
/* ---- chess ---- */
let gt = 1e12;
const play = (s, o) => { const moves = s.split(" "); return Object.assign({ t: gt += 864e5, level: 1, color: 1, result: "win", n: Math.ceil(moves.length / 2), grades: {}, moves }, o); };
const C = gs => X.trChessFacts(gs), mate = "e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#";
ok(C([play(mate)]).mini === 1 && C([play(mate)]).black === 0 && C([play(mate)]).ashes === 0 && C([play(mate)]).pawn === 0, "a short win is only a short win");
ok(C([play("f3 e5 g4 Qh4#", { color: -1 })]).black === 1, "a win with black");
ok(C([play(mate, { result: "loss" }), play(mate)]).rematch === 1 && C([play(mate), play(mate, { result: "loss" })]).rematch === 0 && C([play(mate, { result: "loss", level: 2 }), play(mate)]).rematch === 0, "a rematch comes after the loss, at the same level");
ok(C([play("e4 d5 Qg4 Bxg4 a3 a6")]).ashes === 1 && C([play("e4 d5 exd5 Qxd5 Nc3 Qxd2+ Bxd2 a6")]).ashes === 0, "behind by a queen counts; a trade does not");
ok(C([play("e4 a6 e5 d5 exd6 a5")]).passant === 1 && C([play("e4 d5 exd5 a6")]).passant === 0 && C([play("a3 d5 a4 d4 e4 dxe3 a5 a6")]).passant === 0, "en passant, and only your own");
ok(C([play("a4 b5 axb5 a6 bxa6 h6 a7 h5 axb8=N h4", { result: "loss" })]).under === 1 && C([play("a4 b5 axb5 a6 bxa6 h6 a7 h5 axb8=Q h4")]).under === 0, "an underpromotion, win or lose");
ok(C([play(mate, { n: 20 })]).clean === 1 && C([play(mate, { n: 20, grades: { Mistake: 1 } })]).clean === 0 && C([play("e4 zz9 e5")]).ashes === 0, "clean hands; an unreadable game is left alone");
ok(C([play("h4 g5 hxg5#")]).pawn === 1, "mate by a pawn");
/* ---- quant ---- */
let qt = 1e12; const R = (l, o) => l.map(score => Object.assign({ t: ++qt, g: "sprint", tier: 10, score, n: score }, o)), Q = r => X.trQuantFacts(r);
ok(Q(R([20, 21])).photo === 1 && Q(R([20, 22])).photo === 0 && Q(R([20, 25, 21])).photo === 0, "a best beaten by exactly one");
ok(Q(R([20, 21, 22, 20, 21])).metronome === 1 && Q(R([20, 21, 23, 20, 21])).metronome === 0 && Q(R([20, 21, 22, 20])).metronome === 0, "five runs within two points");
ok(Q(R([4, 5, 6, 7])).stairs === 4 && Q(R([4, 5, 5, 7])).stairs === 2, "four rising runs");
ok(Q(R([20]).concat(R([21], { tier: 101 }))).photo === 0 && Q(R([42])).answer === 1, "steps are kept apart; 42 is the answer");
/* ---- moments ---- */
const st = () => X.trState(), at = (h, m) => new Date(2026, 11, 27, h, m).getTime(), A = o => Object.assign({ ok: true, secs: 5, goal: 10, clean: true, last: at(9, 0), now: at(10, 0), course: "sv" }, o);
ok(X.trAnswer(st(), A()).length === 0, "an ordinary answer wins nothing");
ok(X.trAnswer(st(), A({ secs: 9.7 })).join() === "buzzer" && !X.trAnswer(st(), A({ secs: 10.1 })).length && !X.trAnswer(st(), A({ secs: 9.7, clean: false })).length && !X.trAnswer(st(), A({ secs: 9.7, ok: false })).length, "the buzzer");
ok(X.trAnswer(st(), A({ last: at(10, 0) - 31 * 864e5 })).join() === "oldfriend" && !X.trAnswer(st(), A({ last: 0 })).length, "an old friend is not a stranger");
ok(X.trAnswer(st(), A({ now: at(15, 14), course: "quant" })).join() === "pi" && !X.trAnswer(st(), A({ now: at(15, 14) })).length && !X.trAnswer(st(), A({ now: at(3, 14), course: "quant" })).length, "pi o'clock is for math, in the afternoon");
ok(X.trAnswer(st(), A({ secs: 11.02, goal: 20 })).join() === "eleven", "eleven seconds");
let s = st(), got = []; [0, 0, 0].forEach(() => got.push(...X.trAnswer(s, A({ ok: false })))); for (let i = 0; i < 9; i++) got.push(...X.trAnswer(s, A())); ok(!got.length, "nine right is not yet ten"); got.push(...X.trAnswer(s, A())); ok(got.join() === "shortmem", "three wrong, then ten right");
s = st(); got = []; [0, 0].forEach(() => X.trAnswer(s, A({ ok: false }))); for (let i = 0; i < 12; i++) got.push(...X.trAnswer(s, A())); ok(!got.length, "two wrong is no goldfish");
s = st(); got = []; for (let i = 0; i < 12; i++) got.push(...X.trSure(s, "s", true)); ok(got.join() === "nerves", "ten sure and right, once");
s = st(); got = []; for (let i = 0; i < 18; i++) got.push(...X.trSure(s, "s", i !== 9)); ok(!got.length, "a sure miss starts it again");
ok(X.trSession({ kind: "due", n: 10, ok: 10 }, at(12, 0)).join() === "shutout" && X.trSession({ kind: "due", n: 10, ok: 9 }, at(6, 0)).join() === "dawn" && !X.trSession({ kind: "due", n: 9, ok: 9 }, at(6, 0)).length && !X.trSession({ kind: "due", n: 12, ok: 9 }, at(1, 0)).length, "sessions: a shutout, and an early start that is not a late night");
/* ---- the list ---- */
const facts = o => Object.assign({ day: days({}), sk: X.trSkillFacts([]), ch: C([]), qt: Q([]), howe: 0, rosetta: 0, stage: [0, 1, ""], owed: [0, 0], calib: null, conv: 0, convClean: 0, dict: 0, board: 0, books: 0, essays: 0, table: [0, 0] }, o);
const list = (o, seen) => X.trAll(X.sbTrophies({}), X.trTrophies(facts(o)), seen), find = (T, id) => T.find(t => t.id === id);
const E = list();
ok(E.length >= 60 && new Set(E.map(t => t.id)).size === E.length && E.every(t => !t.got), "ids are unique, and a new learner has won nothing: " + E.filter(t => t.got).map(t => t.id));
ok(E.every(t => t.icon && X.TR_SHELVES.some(S => S.id === t.shelf)) && X.sbTrophies({}).every(t => X.TR_FIRST[t.id]), "each has an icon and a shelf");
ok(E.filter(t => t.shelf === "secret").every(t => t.riddle && !t.riddle.includes(t.name)), "each secret has a riddle");
ok(find(list({ calib: { s: [60, 50], g: [20, 9] } }), "sure").got === false && find(list({ calib: { s: [50, 45] } }), "sure").got && find(list({ calib: { g: [20, 9] } }), "doubt").got && !find(list({ calib: { g: [20, 10] } }), "doubt").got, "being sure has to be right; doubt has to be honest");
ok(find(list({ owed: [0, 40] }), "owed").got && !find(list({ owed: [1, 90] }), "owed").got && !find(list({ owed: [0, 12] }), "owed").got, "nothing owed needs a real schedule");
ok(find(list({ table: [36, 48] }), "tablesense").got === false && find(list({ table: [40, 50] }), "tablesense").got && !find(list({ table: [30, 60] }), "tablesense").got, "table sense is decisions, not luck");
const K = find(list({}, { photo: 5e12 }), "photo"); ok(K.got && K.at === 5e12 && K.cur === K.max, "won once is won for good");
const every = {}; X.TR_SHELVES.forEach(S => { every[E.find(t => t.shelf === S.id && t.id !== "shelves").id] = 1; });
ok(find(list({}, every), "shelves").got && find(E, "shelves").cur === 0, "one from every shelf wins the last");
ok(X.trNear(list({ howe: 2, conv: 1 }), 4).map(t => t.id).slice(0, 2).join() === "howe,passport", "closest first");
console.log((fails ? "FAIL" : "ok") + "  trophies: " + n + " checks" + (fails ? ", " + fails + " failed" : ""));
if (fails) process.exit(1);
