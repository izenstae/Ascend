/* ============================================================
   QUANT: the timed games quant-firm applicants practise on, with
   the same settings as the practice sites, not an easier ladder:
     arithmetic  Zetamac's default game (other practice sites run
                 similar drills):
                 (2 to 100) + (2 to 100), subtraction as addition in
                 reverse, (2 to 12) × (2 to 100), division as
                 multiplication in reverse, 120 seconds. A right answer
                 is taken the moment it is typed; there is no Enter and
                 no skipping.
     optiver     the Optiver 80 in 8 as commonly reported by
                 applicants: 80 questions in 8 minutes, +1 right, −1
                 wrong; here four options, integers, decimals, fractions
                 and missing operands
     sequences   the next term, at the difficulty of the firms' number
                 logic tests
     estimate, percent, odds   warm-ups for the rest of a screen
     oqarith, oqpro, oqseq     OpenQuant's own arithmetic, Pro and sequence
                 games, from a few hundred of its questions (Dec 2026)
     memory, risk, flex, letters   OpenQuant's four brain games, by the
                 rules its pages state; how they run is in quant_brain.js
     slow, big   training past the target: the kinds of question that take
                 this player longest, and numbers heavier than the test's
   Every game has four steps. Full is the real thing; Guided, Easy and
   Medium use smaller numbers and plainer kinds of question, with their
   own targets and their own records. The lessons are in quant_course.js.
   A game is a few minutes, no stakes, and it counts in the day's study
   time like anything else. Progress is the score over time against a
   fixed target. A day's work is one short block (qtBlock): reviews,
   untimed practice on the weak kinds, then one timed game.
   ============================================================ */

/* ver tags the runs of a game's current settings, so runs from the old,
   easier tier ladder (tiers 0 to 4) never mix into the median or the best */
/* set: which shelf a game is on. core: counts toward the quant level (the six the level was built on; the later
   games keep their own scores, so adding them never lowers a level). neg: answers can be negative, so a phone
   gets a ± key. marks: the scores past the target, on the Full step */
var QT_SETS = [
  { id: "speed", name: "Build speed", sub: "The arithmetic every other game leans on" },
  { id: "open", name: "OpenQuant's games", sub: "With OpenQuant's rules, beside Optiver above" },
  { id: "screen", name: "The rest of a screen", sub: "Estimates, percentages and chances" }
];
var QT_GAMES = [
  { id: "sprint", group: "speed", core: true, marks: [60, 80, 100, 120], name: "Arithmetic (Zetamac)", secs: 120, ver: 10, target: 60, exact: true, noSkip: true,
    blurb: "Zetamac's default game: add, subtract, multiply, divide. Two minutes; a right answer moves on as soon as it is typed.",
    about: "(2–100) + (2–100), − in reverse, (2–12) × (2–100), ÷ in reverse",
    set: { add: [2, 100], mulA: [2, 12], mulB: [2, 100] } },
  { id: "optiver", group: "speed", core: true, marks: [60, 70, 80], name: "Optiver 80 in 8", secs: 480, ver: 10, target: 60, mc: true, count: 80,
    blurb: "The format applicants commonly report: 80 questions in 8 minutes, +1 right, −1 wrong. Here as four-option multiple choice: integers, decimals, fractions, missing operands.",
    about: "4 options, keys 1–4 or click, no calculator" },
  { id: "sequences", group: "screen", core: true, neg: true, name: "Sequences", secs: 120, ver: 10, target: 16, exact: true,
    blurb: "What comes next? Ratios, powers, second differences, alternating and interleaved rules, primes.",
    about: "number-logic difficulty, exact answers",
    set: { kinds: ["geo", "squares", "diff2", "alt", "fib", "primes", "interleave", "mulAdd", "sqPlus"] } },
  { id: "estimate", group: "screen", core: true, name: "Estimation", secs: 120, ver: 3, target: 16,
    blurb: "Within 3%: big products, square roots, divisions, powers, Fermi questions.",
    about: "within 3%",
    set: { tol: 0.03, kinds: ["prod", "sqrt", "div", "pow", "fermi"] } },
  { id: "percent", group: "screen", core: true, neg: true, name: "Percentages", secs: 120, ver: 3, target: 22,
    blurb: "Percent of, percent change, reverse percentages, two changes in a row, ratios.",
    about: "to within half a point",
    set: { kinds: ["of", "change", "reverse", "compound", "ratio"] } },
  { id: "odds", group: "screen", core: true, neg: true, name: "Odds and EV", secs: 120, ver: 3, target: 16,
    blurb: "Dice, coins, cards, conditional draws, odds and expected values.",
    about: "percent to within 0.6",
    set: { kinds: ["dice2", "coinN", "ev", "cards", "cond", "odds"] } },
  { id: "slow", group: "speed", name: "Slow spots", secs: 120, ver: 10, target: 50, exact: true, noSkip: true, neg: true, marks: [50, 70, 90],
    blurb: "Arithmetic that keeps asking the kinds you are slowest at, from the timing of your last runs. This is what moves a stuck score.",
    about: "Zetamac's numbers, weighted to your five slowest kinds",
    set: { add: [2, 100], mulA: [2, 12], mulB: [2, 100] } },
  { id: "big", group: "speed", name: "Big numbers", secs: 180, ver: 10, target: 24, exact: true, noSkip: true, marks: [24, 34, 45],
    blurb: "Heavier than any test: three-digit sums, two digits times two digits, long divisions. After this, the normal game feels light.",
    about: "(100–999) ± (100–999), (12–99) × (12–99), up to 4 digits ÷ 2 digits",
    set: { add: [100, 999], mulA: [12, 99], mulB: [12, 99] } },
  { id: "oqarith", group: "open", name: "Arithmetic", secs: 120, ver: 10, target: 60, exact: true, noSkip: true, neg: true, marks: [60, 80, 100, 120],
    blurb: "Like Zetamac's, with one difference: subtraction can go below zero, as in 19 − 36.",
    about: "(2–100) ± (2–100), (2–12) × (2–100) either way round, ÷ in reverse",
    set: { add: [2, 100], mulA: [2, 12], mulB: [2, 100], neg: true } },
  { id: "oqpro", group: "open", name: "Arithmetic Pro", secs: 120, ver: 10, target: 30, exact: true, noSkip: true, neg: true, marks: [30, 45, 60, 80],
    blurb: "Two to four operations in a line, with brackets. Multiply and divide before you add and subtract.",
    about: "like (10 + 4) × (8 − 2) or 20 − (7 + 3) × (4 + 1)",
    set: { size: 3, kinds: ["n+1", "(a+b)c", "a+bc", "(a+b)(c−d)", "a+b(c−d)", "a−(b+c)(d+e)", "a/b+c−d", "(a−b)(c+d)+e"] } },
  { id: "oqseq", group: "open", name: "Sequence Game", secs: 120, ver: 10, target: 35, exact: true, noSkip: true, neg: true, marks: [35, 50, 65],
    blurb: "Four numbers, what is the fifth? Plainer rules than the Sequences game here, but they run backwards too, so it is a race.",
    about: "steady steps, ratios up to 9, squares, cubes, triangular numbers, growing steps",
    set: { kinds: ["lin4", "pow4", "tri4", "geo4", "quad4"], down: true } },
  { id: "memory", group: "open", name: "Memory Game", mode: "memory", secs: 600, ver: 10, target: 15, marks: [15, 21, 30],
    blurb: "Digits turn over one at a time, then you type them. Each right answer adds a digit; two misses in a row end the round.",
    about: "three rounds: in order, in reverse, in increasing order",
    set: { rounds: ["order", "reverse", "sorted"], ms: 900 } },
  { id: "risk", group: "open", name: "Risk Game", mode: "risk", secs: 300, ver: 10, target: 90, marks: [90, 110, 130],
    blurb: "Pump a balloon for a point a time, or collect. If it pops, the round is worth nothing. Each colour has its own chance of popping.",
    about: "20 balloons, four colours, the chances hidden",
    set: { rounds: 20, show: 0 } },
  { id: "flex", group: "open", name: "Flexibility Game", mode: "flex", secs: 60, ver: 10, target: 50, marks: [50, 75, 100],
    blurb: "Does the meaning of the left word match the ink of the right word? +1 right, −1 wrong.",
    about: "two words, both in misleading ink, 60 seconds",
    set: { level: 4 } },
  { id: "letters", group: "open", name: "Letter Speed", mode: "letters", secs: 300, ver: 10, target: 120, marks: [120, 160, 200],
    blurb: "Four options, each two columns of letters. Find the highest or lowest total; you score the seconds you had left.",
    about: "10 rounds, 30 seconds each, 10 rows an option",
    set: { rounds: 10, rows: 10, secs: 30 } }
];

/* ---- the steps: 1 Guided, 2 Easy, 3 Medium, 4 Full (the game above, unchanged) ----
   A run on a lower step is stored under its own ver, 100 + step, so it never mixes with the real game's median or best. */
var QT_STEPS = {
  sprint: [
    { target: 25, about: "(2–20) + (2–20), (2–5) × (2–10), and both in reverse", set: { add: [2, 20], mulA: [2, 5], mulB: [2, 10] } },
    { target: 35, about: "(2–50) + (2–50), (2–9) × (2–12), and both in reverse", set: { add: [2, 50], mulA: [2, 9], mulB: [2, 12] } },
    { target: 45, about: "(2–100) + (2–100), (2–12) × (2–25), and both in reverse", set: { add: [2, 100], mulA: [2, 12], mulB: [2, 25] } }],
  optiver: [
    { target: 14, count: 20, secs: 240, about: "20 questions in 4 minutes: small sums, products and divisions", set: { small: 1, kinds: ["mul", "add", "div"] } },
    { target: 28, count: 40, secs: 360, about: "40 questions in 6 minutes: adds percentages and easy decimals", set: { small: 1, kinds: ["mul", "add", "div", "pct", "dec"] } },
    { target: 44, count: 60, secs: 420, about: "60 questions in 7 minutes: full-size numbers, no fractions yet", set: { kinds: ["mul", "add", "div", "dec", "pct", "miss"] } }],
  sequences: [
    { target: 12, about: "one steady rule: add, multiply, or sum of the last two", set: { kinds: ["lin", "geo2", "fib"] } },
    { target: 14, about: "adds squares, growing differences and larger ratios", set: { kinds: ["lin", "geo", "squares", "diff2", "fib"] } },
    { target: 15, about: "adds alternating rules and primes", set: { kinds: ["geo", "squares", "diff2", "alt", "fib", "primes"] } }],
  estimate: [
    { target: 14, about: "within 10%: products, divisions, square roots", set: { tol: 0.1, kinds: ["prod", "div", "sqrt"] } },
    { target: 15, about: "within 7%: adds questions about everyday sizes", set: { tol: 0.07, kinds: ["prod", "div", "sqrt", "fermi"] } },
    { target: 16, about: "within 5%: every kind", set: { tol: 0.05, kinds: ["prod", "sqrt", "div", "pow", "fermi"] } }],
  percent: [
    { target: 16, about: "percent of a number, and simple ratios", set: { kinds: ["of", "ratio"] } },
    { target: 18, about: "adds percent change", set: { kinds: ["of", "ratio", "change"] } },
    { target: 20, about: "adds working back to the original", set: { kinds: ["of", "ratio", "change", "reverse"] } }],
  odds: [
    { target: 14, about: "one die, a few coins, one card", set: { kinds: ["dice1", "coin", "cards"] } },
    { target: 15, about: "two dice, cards, odds, and expected value", set: { kinds: ["dice2", "cards", "odds", "ev"] } },
    { target: 16, about: "adds exact numbers of heads and drawing without putting back", set: { kinds: ["dice2", "coinN", "ev", "cards", "cond"] } }],
  slow: [
    { target: 22, about: "small numbers: (2–20) + (2–20), (2–5) × (2–10)", set: { add: [2, 20], mulA: [2, 5], mulB: [2, 10] } },
    { target: 30, about: "(2–50) + (2–50), (2–9) × (2–12)", set: { add: [2, 50], mulA: [2, 9], mulB: [2, 12] } },
    { target: 40, about: "(2–100) + (2–100), (2–12) × (2–25)", set: { add: [2, 100], mulA: [2, 12], mulB: [2, 25] } }],
  big: [
    { target: 24, about: "two-digit sums past 100, (3–9) × (12–49)", set: { add: [40, 199], mulA: [3, 9], mulB: [12, 49] } },
    { target: 22, about: "(100–499) ± (100–499), (6–19) × (12–59)", set: { add: [100, 499], mulA: [6, 19], mulB: [12, 59] } },
    { target: 22, about: "(100–999) ± (100–999), (11–49) × (12–69)", set: { add: [100, 999], mulA: [11, 49], mulB: [12, 69] } }],
  oqarith: [
    { target: 25, about: "(2–20) ± (2–20), sometimes below zero, (2–5) × (2–10)", set: { add: [2, 20], mulA: [2, 5], mulB: [2, 10], neg: true } },
    { target: 35, about: "(2–50) ± (2–50), (2–9) × (2–12)", set: { add: [2, 50], mulA: [2, 9], mulB: [2, 12], neg: true } },
    { target: 45, about: "(2–100) ± (2–100), (2–12) × (2–25)", set: { add: [2, 100], mulA: [2, 12], mulB: [2, 25], neg: true } }],
  oqpro: [
    { target: 14, about: "two operations and small numbers", set: { size: 1, kinds: ["(a+b)c", "a+bc", "n+1"] } },
    { target: 18, about: "adds two brackets multiplied together", set: { size: 2, kinds: ["n+1", "(a+b)c", "a+bc", "(a+b)(c−d)"] } },
    { target: 24, about: "adds a bracket inside a sum, and divisions", set: { size: 2, kinds: ["n+1", "(a+b)c", "a+bc", "(a+b)(c−d)", "a+b(c−d)", "a/b+c−d"] } }],
  oqseq: [
    { target: 18, about: "steady steps up, and doubling or tripling", set: { kinds: ["lin4", "geo4"], small: 1 } },
    { target: 24, about: "adds squares and cubes, and steps down", set: { kinds: ["lin4", "geo4", "pow4"], small: 1, down: true } },
    { target: 28, about: "adds triangular numbers and larger ratios", set: { kinds: ["lin4", "geo4", "pow4", "tri4"], down: true } }],
  memory: [
    { target: 4, about: "one round, in order, digits shown for longer", set: { rounds: ["order"], ms: 1300 } },
    { target: 8, about: "two rounds: in order, then in reverse", set: { rounds: ["order", "reverse"], ms: 1150 } },
    { target: 12, about: "all three rounds, a little slower", set: { rounds: ["order", "reverse", "sorted"], ms: 1000 } }],
  risk: [
    { target: 40, about: "10 balloons, with each chance and the best place to stop shown", set: { rounds: 10, show: 3 } },
    { target: 85, about: "20 balloons, with each chance shown", set: { rounds: 20, show: 2 } },
    { target: 85, about: "20 balloons, told only which colour pops most", set: { rounds: 20, show: 1 } }],
  flex: [
    { target: 35, about: "a plain word and a patch of colour", set: { level: 1 } },
    { target: 40, about: "a plain word, and a word in misleading ink", set: { level: 2 } },
    { target: 45, about: "both words coloured, but the left one never misleads", set: { level: 3 } }],
  letters: [
    { target: 200, about: "3 rows an option, 40 seconds, with the letter numbers in view", set: { rounds: 10, rows: 3, secs: 40, strip: true } },
    { target: 170, about: "5 rows an option, 40 seconds, with the letter numbers in view", set: { rounds: 10, rows: 5, secs: 40, strip: true } },
    { target: 130, about: "7 rows an option, 30 seconds", set: { rounds: 10, rows: 7, secs: 30 } }]
};
var QT_STEP_NAMES = ["", "Guided", "Easy", "Medium", "Full"], QT_TOP = 4;
/* what a median on each step counts toward the quant level, as a share of the real game */
var QT_STEP_WORTH = [0, 0.25, 0.45, 0.7, 1];
/* the method for each kind of question, shown under it on the first step */
var QT_TIPS = {
  "+": "Tens first, then ones.", "−": "Count up from the smaller number.", "×": "Split the bigger number into tens and ones.", "÷": "Which number times the divisor gives this?",
  mul: "Split into tens and ones. Then check the last digit.", add: "Hundreds, tens, ones, from the left.", div: "Try each option times the divisor.", pct: "10% first, then build.", dec: "Multiply as whole numbers, then place the point.",
  lin: "Look at the differences.", geo: "Divide each number by the one before.", geo2: "Divide each number by the one before.", fib: "Add the last two or three numbers.",
  prod: "Round one up and the other down.", sqrt: "Which two squares is it between?",
  of: "10% first. Or turn it round: a% of b is b% of a.", ratio: "Add the parts, find one part, then take the larger share.",
  lin4: "One step, the same each time.", geo4: "Divide each number by the one before.",
  "n+1": "Multiply by the big number, then add one more of it.", "(a+b)c": "Bracket first, then multiply.", "a+bc": "Multiply first, then add.",
  dice1: "Count the faces you want, over 6.", coin: "Halve once for each coin.", cards: "Count the cards, over 52. Each card is about 2%."
};
function qtVer(G, step) { return step >= QT_TOP ? G.ver : 100 + step; }
/* a game at one of its steps: the same object with that step's settings, target and record */
function qtAt(gameId, step) {
  var G = qtGame(gameId), d = G && step < QT_TOP && QT_STEPS[gameId][step - 1];
  return !G ? G : d ? Object.assign({}, G, d, { step: step, ver: qtVer(G, step) }) : Object.assign({}, G, { step: QT_TOP });
}
function qtRunsAt(S, gameId, step, n) { return qtRuns(S, qtAt(gameId, step), n); }
function qtMedian(runs) { var a = runs.slice(-5).map(function (r) { return r.score; }).sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : 0; }
/* the step to offer: where the last run was, one up once the last three runs there have a median at the target. Nothing played: Guided */
function qtStepFor(S, gameId) {
  var G = qtGame(gameId), last = null;
  (S && S.runs || []).forEach(function (r) { if (r.g !== gameId) return; for (var k = 1; k <= QT_TOP; k++) if (r.tier === qtVer(G, k)) last = k; });
  if (!last) return 1;
  var at = qtAt(gameId, last), three = qtRuns(S, at, 3);
  return last < QT_TOP && three.length === 3 && qtMedian(three) >= at.target ? last + 1 : last;
}

function qtRnd(ctx) { return (ctx && ctx.rnd) || Math.random; }
function qtInt(rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function qtPick(rnd, a) { return a[(rnd() * a.length) | 0]; }
function qtGame(id) { return QT_GAMES.filter(function (g) { return g.id === id; })[0]; }

/* ---- question generators: every question is { q, a (number), tol, kind, expl } ---- */
/* Zetamac's default: subtraction is an addition problem in reverse, division a multiplication in reverse */
function qtSprint(T, rnd) {
  var op = qtPick(rnd, ["+", "-", "*", "/"]);
  if (op === "+" || op === "-") {
    var a = qtInt(rnd, T.add[0], T.add[1]), b = qtInt(rnd, T.add[0], T.add[1]);
    /* OpenQuant subtracts any two numbers, so about half the answers are below zero */
    if (op === "-" && T.neg) return { q: a + " − " + b, a: a - b, kind: "−", expl: a + " − " + b + " = " + (a - b) };
    if (op === "+") return { q: a + " + " + b, a: a + b, kind: "+", expl: a + " + " + b + " = " + (a + b) };
    return { q: (a + b) + " − " + a, a: b, kind: "−", expl: (a + b) + " − " + a + " = " + b };
  }
  var e = qtInt(rnd, T.mulA[0], T.mulA[1]), f = qtInt(rnd, T.mulB[0], T.mulB[1]);
  if (op === "*" && T.neg && rnd() < 0.5) return { q: f + " × " + e, a: e * f, kind: "×", expl: f + " × " + e + " = " + (e * f) };
  if (op === "*") return { q: e + " × " + f, a: e * f, kind: "×", expl: e + " × " + f + " = " + (e * f) };
  return { q: (e * f) + " ÷ " + e, a: f, kind: "÷", expl: (e * f) + " ÷ " + e + " = " + f };
}
/* the finer kind a question is timed under: which table, whether a sum carries, whether it goes below zero */
function qtFine(q) {
  var m = /^(\d+) ([+−×÷]) (\d+)$/.exec(q.q); if (!m) return q.kind;
  var x = +m[1], y = +m[3];
  if (m[2] === "+") return x % 10 + y % 10 > 9 ? "+ with a carry" : "+ no carry";
  if (m[2] === "−") return x < y ? "− below zero" : x % 10 < y % 10 ? "− with a borrow" : "− no borrow";
  if (m[2] === "÷") return "÷ " + y;
  return "× " + (x <= 12 && y <= 12 ? Math.max(x, y) : Math.min(x, y));
}
/* where the time goes: average seconds for each fine kind over the last runs that were timed, slowest first */
var QT_TIMED = { sprint: 1, oqarith: 1, slow: 1 };
function qtSpots(S) {
  var by = {}, runs = (S && S.runs || []).filter(function (r) { return (QT_TIMED[r.g] || r.g === "block" || r.g === "stop") && r.k; }).slice(-12);
  runs.forEach(function (r) { Object.keys(r.k).forEach(function (f) { var x = r.k[f]; if (!Array.isArray(x) || !(x[0] > 0) || !(x[1] >= 0)) return; by[f] = by[f] || [0, 0]; by[f][0] += x[0]; by[f][1] += x[1]; }); });
  return Object.keys(by).filter(function (f) { return by[f][0] >= 3; }).map(function (f) { return { f: f, n: by[f][0], secs: by[f][1] / by[f][0] / 10 }; }).sort(function (a, b) { return b.secs - a.secs; });
}
/* ---- accuracy and speed, kept apart, by kind of question ----
   k[kind] = [asked, tenths of a second], w[kind] = missed the first time. Runs from before w was kept count for speed only */
function qtKinds(S, from, to) {
  var by = {};
  (S && S.runs || []).forEach(function (r) {
    if (!r.k || from && r.t < from || to && r.t >= to) return;
    Object.keys(r.k).forEach(function (f) { var x = r.k[f]; if (!Array.isArray(x) || !(x[0] > 0) || !(x[1] >= 0)) return; var b = by[f] = by[f] || { f: f, n: 0, t: 0, m: 0, miss: 0, real: r.g === "real" }; b.n += x[0]; b.t += x[1]; if (r.w) { b.m += x[0]; b.miss += Math.min(x[0], r.w[f] || 0); } });
  });
  return Object.keys(by).map(function (f) { var b = by[f]; return { f: f, n: b.n, secs: b.t / b.n / 10, acc: b.m ? 1 - b.miss / b.m : null, real: b.real }; });
}
/* what a block should mostly ask: slow kinds and missed kinds, worst first. A miss weighs more than a slow answer */
function qtWeak(S) {
  var runs = (S && S.runs || []).filter(function (r) { return (QT_TIMED[r.g] || r.g === "block" || r.g === "stop") && r.k; }).slice(-12), K = qtKinds({ runs: runs }).filter(function (x) { return x.n >= 3; });
  if (!K.length) return [];
  var avg = K.reduce(function (a, x) { return a + x.secs * x.n; }, 0) / K.reduce(function (a, x) { return a + x.n; }, 0) || 1, bad = function (x) { return x.secs / avg + 3 * (x.acc == null ? 0 : 1 - x.acc); };
  return K.sort(function (a, b) { return bad(b) - bad(a) || (a.f < b.f ? -1 : 1); });
}
/* how sure the untimed answers are: the last 40 of them. A timed game waits for this */
var QT_SOLID = 0.85, QT_SOLID_N = 20;
function qtSolid(S) {
  var n = 0, miss = 0, runs = (S && S.runs || []).filter(function (r) { return r.g === "block"; });
  for (var i = runs.length - 1; i >= 0 && n < 40; i--) { n += runs[i].n; miss += runs[i].n - runs[i].score; }
  return { n: n, acc: n ? 1 - miss / n : null, ok: n >= QT_SOLID_N && 1 - miss / n >= QT_SOLID };
}
/* errors climbing: at least half of the last eight missed, and more than in the eight before. marks: 1 right, 0 missed */
function qtClimb(marks) {
  var miss = function (a) { return a.filter(function (x) { return !x; }).length; }, last = marks.slice(-8), before = marks.slice(-16, -8);
  return last.length === 8 && miss(last) >= 4 && (!before.length || miss(last) > miss(before));
}
/* today's block: { steps: [{ id: due | mix | real | game, done, ... }], solid }. o: { due: reviews due, untimed: a tired day, key, keyFn, now } */
var QT_MIX = 12, QT_REAL = 6, QT_GAMES_DAY = 2;
function qtBlock(S, o) {
  var runs = S && S.runs || [], today = runs.filter(function (r) { return o.keyFn(r.t) === o.key; }), has = function (g) { return today.some(function (r) { return r.g === g; }); }, solid = qtSolid(S), out = [];
  if (o.due > 0) out.push({ id: "due", n: o.due, done: false });
  out.push({ id: "mix", n: QT_MIX, done: has("block") });
  var real = runs.filter(function (r) { return r.g === "real" && o.keyFn(r.t) !== o.key; }).pop(), blocks = {}; runs.forEach(function (r) { if (r.g === "block" && o.keyFn(r.t) !== o.key) blocks[o.keyFn(r.t)] = 1; });
  var weekly = has("real") || Object.keys(blocks).length >= 2 && (!real || o.now - real.t > 6.5 * 864e5), timed = today.filter(function (r) { return qtGame(r.g) || r.g === "stop"; });
  if (weekly) out.push({ id: "real", n: QT_REAL, done: has("real") });
  else if (!o.untimed && (solid.ok || timed.length)) {
    var g = timed.length ? (timed.filter(function (r) { return r.g !== "stop"; })[0] || { g: "sprint" }).g : (qtToday(S, o.key, o.keyFn).filter(function (x) { return !x.done && qtGame(x.id).secs <= 180; })[0] || { id: "sprint" }).id;
    out.push({ id: "game", game: g, done: timed.length > 0 });
  }
  return { steps: out, solid: solid, games: timed.length };
}
/* an untimed set, or a set stopped early: kept by kind, never as a game's score */
function qtLogSet(S, g, by, now) {
  var k = {}, w = {}, n = 0, ok = 0;
  Object.keys(by).forEach(function (f) { var b = by[f]; n += b[0]; ok += b[0] - b[2]; k[f] = [b[0], b[1]]; if (b[2]) w[f] = b[2]; });
  if (n) S.runs.push({ t: now, g: g, tier: 0, score: ok, n: n, k: k, w: w });
  return { n: n, ok: ok };
}

/* ---- realistic estimates, once a week: the skill used on the numbers it is for. Within 5%, or a point where the answer is a percentage ---- */
var QT_REAL_KINDS = ["percentages", "growth rates", "multiples", "probabilities", "expected value"];
function qtReal(rnd, i) {
  var kind = QT_REAL_KINDS[(i || 0) % QT_REAL_KINDS.length], I = function (a, b) { return qtInt(rnd, a, b); }, P = function (a) { return qtPick(rnd, a); }, q, a, expl, o = {};
  if (kind === "percentages") {
    if (rnd() < 0.5) { var rev = I(21, 96) * 10, m = P([12, 15, 18, 22, 24, 35, 45]); q = "A company sells $" + rev + "M and keeps " + m + "% as profit. Profit, in $M?"; a = rev * m / 100; expl = "10% is " + rev / 10 + ", so " + m + "% is about " + qtNum(Math.round(a * 10) / 10); }
    else { var bill = I(34, 148), t = P([15, 18, 20, 22]); q = "A $" + bill + " bill and a " + t + "% tip. The total?"; a = bill * (1 + t / 100); expl = "10% is " + bill / 10 + "; the tip is about " + qtNum(Math.round(bill * t) / 100) + ", the total " + a.toFixed(2); }
  } else if (kind === "growth rates") {
    if (rnd() < 0.5) { var r = P([3, 4, 6, 7, 8, 9, 10, 12]); q = "Something grows " + r + "% a year. Years to double?"; a = Math.log(2) / Math.log(1 + r / 100); o = { abs: true, tol: 0.7 }; expl = "72 ÷ " + r + " = " + qtNum(Math.round(720 / r) / 10) + "; exact " + a.toFixed(1); }
    else { var f = I(12, 90) * 10, g = P([4, 6, 8, 11, 14, 17, 23]), to = Math.round(f * (1 + g / 100)); q = "Sales went from $" + f + "M to $" + to + "M. Growth, in percent?"; a = 100 * (to - f) / f; o = { abs: true, tol: 1 }; expl = "the rise is " + (to - f) + "; 10% of " + f + " is " + f / 10 + ", so about " + a.toFixed(1) + "%"; }
  } else if (kind === "multiples") {
    if (rnd() < 0.5) { var e = I(18, 95), x = P([6, 7, 8, 9, 11, 12, 14]); q = "Profit before interest and tax of $" + e + "M, valued at " + x + " times that. Value, in $M?"; a = e * x; expl = e + " × " + x + " = " + a; }
    else { var pr = I(42, 240), ep = I(21, 95) / 10; q = "A share costs $" + pr + " and earns $" + ep.toFixed(2) + ". Price over earnings?"; a = pr / ep; expl = pr + " ÷ " + ep + " is about " + a.toFixed(1); }
  } else if (kind === "probabilities") {
    if (rnd() < 0.5) { var p = P([60, 70, 80, 90]), n = P([2, 3, 4]); q = "Each of " + n + " independent steps works " + p + "% of the time. The chance all of them work, in percent?"; a = 100 * Math.pow(p / 100, n); expl = "multiply " + p / 100 + " by itself " + n + " times: " + a.toFixed(1) + "%"; }
    else { var p2 = P([5, 10, 20, 25]), n2 = P([3, 4, 5]); q = "A " + p2 + "% chance each day, " + n2 + " days. The chance it happens at least once, in percent?"; a = 100 * (1 - Math.pow(1 - p2 / 100, n2)); expl = "1 minus the chance it never happens: 1 − " + (1 - p2 / 100) + "^" + n2 + " = " + a.toFixed(1) + "%"; }
    o = { abs: true, tol: 2 };
  } else {
    var w = I(3, 9) * 10, up = I(4, 30) * 10, dn = I(2, 20) * 10; q = "A " + w + "% chance to make $" + up + ", otherwise you lose $" + dn + ". What is it worth on average, in $?"; a = (w * up - (100 - w) * dn) / 100; o = { abs: true, tol: Math.max(2, Math.abs(a) * 0.05) }; expl = w / 100 + " × " + up + " − " + (100 - w) / 100 + " × " + dn + " = " + a;
  }
  return Object.assign({ q: q, a: a, tol: 0.05, kind: kind, expl: expl, game: "real" }, o);
}
/* three questions in four are one of the slowest kinds; the rest are anything, so nothing goes rusty */
function qtSlow(T, rnd, spots) {
  if (!spots || !spots.length || rnd() < 0.25) return qtSprint(T, rnd);
  var want = qtPick(rnd, spots), U = want === "− below zero" ? Object.assign({}, T, { neg: true }) : T, q;
  for (var i = 0; i < 300; i++) { q = qtSprint(U, rnd); if (qtFine(q) === want) return q; }
  return qtSprint(T, rnd);
}
/* OpenQuant's Arithmetic Pro. The shapes and sizes are those of 200 of its questions */
function qtPro(T, rnd) {
  var k = qtPick(rnd, T.kinds), z = T.size, I = function (a, b) { return qtInt(rnd, a, b); }, a, b, c, d, e, q, v;
  if (k === "n+1") { a = I(2, 7); b = z < 2 ? I(10, 30) : I(7, z < 3 ? 99 : 145); q = a + " × (" + b + " + 1)"; v = a * (b + 1); }
  else if (k === "(a+b)c") { a = z < 2 ? I(2, 9) : I(5, 87); b = I(1, 10); c = I(2, 5); if (rnd() < 0.3) { e = a; a = b; b = e; } q = "(" + a + " + " + b + ") × " + c; v = (a + b) * c; }
  else if (k === "a+bc") { a = I(2, 20); b = z < 2 ? I(2, 9) : I(3, 27); c = I(2, z < 2 ? 5 : 8); q = a + " + " + b + " × " + c; v = a + b * c; }
  else if (k === "(a+b)(c−d)") { a = I(2, z < 3 ? 12 : 29); b = I(1, 9); d = I(1, 6); c = d + I(2, 8); if (rnd() < 0.5) { q = "(" + a + " + " + b + ") × (" + c + " − " + d + ")"; v = (a + b) * (c - d); } else { q = "(" + c + " − " + d + ") × (" + a + " + " + b + ")"; v = (a + b) * (c - d); } }
  else if (k === "a+b(c−d)") { a = I(2, 12); b = I(5, 14); d = I(1, 4); c = d + I(4, 14); q = a + " + " + b + " × (" + c + " − " + d + ")"; v = a + b * (c - d); }
  else if (k === "a−(b+c)(d+e)") { a = I(12, 31); b = I(2, 11); c = I(2, 5); d = I(2, 5); e = I(1, 2); q = a + " − (" + b + " + " + c + ") × (" + d + " + " + e + ")"; v = a - (b + c) * (d + e); }
  else if (k === "a/b+c−d") { b = I(2, 6); e = I(5, 25); a = b * e; c = I(2, z < 3 ? 12 : 33); d = I(1, 3); q = a + " ÷ " + b + " + " + c + " − " + d; v = e + c - d; }
  else { b = I(1, 5); a = b + I(3, 10); c = I(2, 5); d = I(1, 5); e = I(2, 10); q = "(" + a + " − " + b + ") × (" + c + " + " + d + ") + " + e; v = (a - b) * (c + d) + e; }
  return { q: q, a: v, kind: k, expl: q + " = " + v };
}
/* OpenQuant's Sequence Game: four terms, plain rules, forwards or backwards */
function qtSeq4(T, rnd) {
  var k = qtPick(rnd, T.kinds), s = [], i, a, d, e, expl;
  if (k === "lin4") { d = qtInt(rnd, 2, T.small ? 12 : 20); a = qtInt(rnd, 1, 22); for (i = 0; i < 5; i++) s.push(a + d * i); }
  else if (k === "geo4") { d = qtInt(rnd, 2, T.small ? 3 : 9); a = qtInt(rnd, 1, T.small ? 9 : 22); for (i = 0; i < 5; i++) s.push(a * Math.pow(d, i)); }
  else if (k === "pow4") { e = rnd() < 0.5 ? 2 : 3; a = qtInt(rnd, 1, 5); for (i = 0; i < 5; i++) s.push(Math.pow(a + i, e)); }
  else if (k === "tri4") { a = qtInt(rnd, 1, 5); for (i = 0; i < 5; i++) s.push((a + i) * (a + i + 1) / 2); }
  else { a = qtInt(rnd, -20, 30); d = qtInt(rnd, -12, 15); e = qtPick(rnd, [2, 4, 6, -2, -4, -6, 8, 10]); for (i = 0; i < 5; i++) { s.push(a); a += d; d += e; } }
  if (T.down && k !== "quad4" && rnd() < 0.5) s.reverse();
  var up = s[1] > s[0];
  expl = k === "lin4" ? (up ? "add " : "take away ") + Math.abs(s[1] - s[0]) + " each time" : k === "geo4" ? (up ? "× " : "÷ ") + d + " each time" : k === "pow4" ? "consecutive " + (e === 2 ? "squares" : "cubes") : k === "tri4" ? "the step changes by 1 each time" : "the step changes by " + e + " each time";
  return { q: s.slice(0, 4).join(", ") + ", ?", a: s[4], kind: k, expl: expl + " → " + s[4] };
}
var QT_KIND_NAMES = { lin4: "steady steps", geo4: "ratios", pow4: "squares and cubes", tri4: "triangular", quad4: "growing steps" };
var QT_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103];
var QT_POLY_KINDS = { lin: 1, squares: 1, diff2: 1, sqPlus: 1 };
function qtDiff(a) { return a.slice(1).map(function (x, i) { return x - a[i]; }); }
function qtSequence(T, rnd) {
  var kind = qtPick(rnd, T.kinds), s = [], n = 5, i, expl, next, cur;
  if (kind === "lin") { var ld = qtPick(rnd, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, -3, -4, -6, -7]), l0 = qtInt(rnd, 1, 40); for (i = 0; i <= n; i++) s.push(l0 + ld * i); expl = ld < 0 ? "take away " + (-ld) + " each time" : "add " + ld + " each time"; }
  else if (kind === "geo2") { var r2 = qtPick(rnd, [2, 3]), g2 = qtInt(rnd, 1, 9); for (i = 0; i <= n; i++) s.push(g2 * Math.pow(r2, i)); expl = "ratio " + r2; }
  else if (kind === "geo") { var r = qtPick(rnd, [3, -2, 4, -3, 5]), g1 = qtInt(rnd, 1, 7); for (i = 0; i <= n; i++) s.push(g1 * Math.pow(r, i)); expl = "ratio " + r; }
  else if (kind === "squares") { var k0 = qtInt(rnd, 3, 14), cube = rnd() < 0.4; if (cube) k0 = qtInt(rnd, 2, 7); for (i = 0; i <= n; i++) s.push(cube ? Math.pow(k0 + i, 3) : (k0 + i) * (k0 + i)); expl = cube ? "consecutive cubes" : "consecutive squares"; }
  else if (kind === "diff2") { var d1 = qtInt(rnd, -4, 9) || 1, dd = qtInt(rnd, 2, 7); cur = qtInt(rnd, -10, 30); var step = d1; for (i = 0; i <= n; i++) { s.push(cur); cur += step; step += dd; } expl = "the differences grow by " + dd + " each time"; }
  else if (kind === "alt") { var m = qtPick(rnd, [2, 3, -2]), p = qtInt(rnd, -9, 11) || 4; cur = qtInt(rnd, 2, 12); for (i = 0; i <= n; i++) { s.push(cur); cur = i % 2 === 0 ? cur * m : cur + p; } expl = "alternate: × " + m + ", then " + (p < 0 ? "− " + (-p) : "+ " + p); }
  else if (kind === "fib") { var f1 = qtInt(rnd, 1, 9), f2 = qtInt(rnd, 1, 12), tri = rnd() < 0.35; s = [f1, f2]; if (tri) s.push(qtInt(rnd, 1, 9)); for (i = s.length; i <= n; i++) s.push(s[i - 1] + s[i - 2] + (tri ? s[i - 3] : 0)); expl = tri ? "each term is the sum of the three before" : "each term is the sum of the two before"; }
  else if (kind === "primes") { var st = qtInt(rnd, 0, 18), sq = rnd() < 0.3; s = QT_PRIMES.slice(st, st + n + 1); if (sq) { st = qtInt(rnd, 0, 5); s = QT_PRIMES.slice(st, st + n + 1).map(function (x) { return x * x; }); } expl = sq ? "squares of consecutive primes" : "consecutive primes"; }
  else if (kind === "interleave") { var a0 = qtInt(rnd, -5, 30), da = qtInt(rnd, -7, 9) || 5, b0 = qtInt(rnd, 1, 9), rb = qtPick(rnd, [2, 3]); for (i = 0; i <= 6; i++) s.push(i % 2 === 0 ? a0 + (i / 2) * da : b0 * Math.pow(rb, (i - 1) / 2)); n = 6; expl = "two sequences interleaved: " + (da < 0 ? "− " + (-da) : "+ " + da) + " on the odd places, × " + rb + " on the even"; }
  else if (kind === "mulAdd") { var mm = qtPick(rnd, [2, 3, -2]), c = qtInt(rnd, -7, 7) || 1; cur = qtInt(rnd, 1, 9); for (i = 0; i <= n; i++) { s.push(cur); cur = cur * mm + c; } expl = "each term × " + mm + (c < 0 ? " − " + (-c) : " + " + c); }
  else { var k1 = qtInt(rnd, 1, 9), c2 = qtPick(rnd, [-3, -2, -1, 1, 2, 3]), lin = qtInt(rnd, 0, 1); for (i = 0; i <= n; i++) { var kk = k1 + i; s.push(kk * kk + lin * kk + c2); } expl = "n² " + (lin ? "+ n " : "") + (c2 < 0 ? "− " + (-c2) : "+ " + c2) + " for n = " + k1 + ", " + (k1 + 1) + ", …"; }
  next = s[n]; s = s.slice(0, n);
  /* five shown terms with a zero fourth difference also fit a cubic (6, 10, 16, 26, 42 has constant third differences),
     so the answer would be ambiguous: redraw the same kind. The polynomial kinds are meant to be read that way. */
  if (n === 5 && !QT_POLY_KINDS[kind] && qtDiff(qtDiff(qtDiff(qtDiff(s))))[0] === 0) return qtSequence({ kinds: [kind] }, rnd);
  return { q: s.join(", ") + ", ?", a: next, kind: kind, expl: expl + " → " + next };
}
function qtEstimate(T, rnd) {
  var kind = qtPick(rnd, T.kinds), q, a, expl;
  if (kind === "prod") { var x = qtInt(rnd, 100, 999), y = qtInt(rnd, 10, 99); q = x + " × " + y + " ≈ ?"; a = x * y; expl = "round: " + Math.round(x / 10) * 10 + " × " + Math.round(y / 10) * 10 + " = " + Math.round(x / 10) * 10 * Math.round(y / 10) * 10 + "; exact " + a; }
  else if (kind === "sqrt") { var z = qtInt(rnd, 50, 5000); q = "√" + z + " ≈ ?"; a = Math.sqrt(z); var lo = Math.floor(a); expl = lo + "² = " + lo * lo + ", " + (lo + 1) + "² = " + (lo + 1) * (lo + 1) + "; interpolate: " + a.toFixed(1); }
  else if (kind === "div") { var u = qtInt(rnd, 1000, 99999), v = qtInt(rnd, 7, 97); q = u + " ÷ " + v + " ≈ ?"; a = u / v; expl = "≈ " + a.toFixed(1); }
  else if (kind === "pow") { var bs = qtInt(rnd, 2, 9), ex = qtInt(rnd, 3, 7); if (bs >= 6 && ex > 5) ex = 5; q = bs + "^" + ex + " ≈ ?"; a = Math.pow(bs, ex); expl = "exact " + a; }
  else {
    var F = qtPick(rnd, [["seconds in a day", 86400], ["hours in a year", 8760], ["minutes in a week", 10080], ["seconds in a week", 604800], ["days in 10 years", 3652], ["heartbeats in a day at 70/min", 100800], ["km in 100 miles", 161], ["cm in a mile", 160934], ["mm in 2.5 km", 2500000], ["steps in 10 km at 0.75 m", 13333], ["words in a 300-page novel at 280/page", 84000], ["weeks in 15 years", 783]]);
    q = "How many " + F[0] + "?"; a = F[1]; expl = "about " + F[1].toLocaleString();
  }
  return { q: q, a: a, tol: T.tol, kind: kind, expl: expl };
}
function qtPercent(T, rnd) {
  var kind = qtPick(rnd, T.kinds), q, a, expl;
  if (kind === "of") { var p = qtPick(rnd, [5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 80]), n = qtPick(rnd, [40, 60, 80, 120, 160, 200, 240, 300, 360, 400, 480, 640, 720, 900, 1200]); q = p + "% of " + n; a = p * n / 100; expl = p + "% of " + n + " = " + a + (p !== 50 ? " (tip: " + n + "% of " + p + " is the same number)" : ""); }
  else if (kind === "change") { var f = qtPick(rnd, [40, 50, 80, 120, 150, 200, 250, 400]), t = Math.round(f * qtPick(rnd, [0.5, 0.75, 0.8, 0.9, 1.1, 1.2, 1.25, 1.5, 2, 2.5])); q = "From " + f + " to " + t + ": percent change?"; a = Math.round(100 * (t - f) / f); expl = "(" + t + " − " + f + ") / " + f + " = " + a + "%"; }
  else if (kind === "reverse") { var orig = qtPick(rnd, [40, 50, 60, 80, 120, 150, 200, 240, 300]), pc = qtPick(rnd, [10, 20, 25, 40, 50]), after = orig * (100 - pc) / 100; q = "After a " + pc + "% discount the price is " + after + ". Original price?"; a = orig; expl = after + " is " + (100 - pc) + "% of the original: " + after + " / " + ((100 - pc) / 100) + " = " + orig; }
  else if (kind === "compound") { var base = qtPick(rnd, [100, 200, 400, 500, 1000]), p1 = qtPick(rnd, [10, 20, 25, 50]), p2 = qtPick(rnd, [10, 20, 25, 50]), up = rnd() < 0.5; var r1 = base * (1 + p1 / 100), r2 = up ? r1 * (1 + p2 / 100) : r1 * (1 - p2 / 100); q = base + " rises " + p1 + "% then " + (up ? "rises " : "falls ") + p2 + "%. Result?"; a = Math.round(r2 * 100) / 100; expl = base + " × " + (1 + p1 / 100) + " × " + (up ? (1 + p2 / 100) : (1 - p2 / 100)) + " = " + a + (!up && p1 === p2 ? ". Up then down the same percent never gets you back." : ""); }
  else { var total = qtPick(rnd, [60, 90, 120, 150, 180, 240, 300, 360]), ra = qtInt(rnd, 1, 5), rb = qtInt(rnd, 1, 5); q = total + " split in the ratio " + ra + ":" + rb + ". The larger share?"; a = Math.round(total * Math.max(ra, rb) / (ra + rb) * 100) / 100; expl = total + " × " + Math.max(ra, rb) + "/" + (ra + rb) + " = " + a; }
  return { q: q, a: a, tol: 0.5, abs: true, kind: kind, expl: expl };
}
function qtOdds(T, rnd) {
  var kind = qtPick(rnd, T.kinds), q, a, expl;
  function C(n, k) { var r = 1; for (var i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); }
  if (kind === "dice1") { var k = qtInt(rnd, 1, 5), ge = rnd() < 0.5; q = "One die. P(" + (ge ? "at least " : "at most ") + k + ")? As a percent."; a = 100 * (ge ? (7 - k) : k) / 6; expl = (ge ? (7 - k) : k) + " of 6 faces: " + a.toFixed(1) + "%"; }
  else if (kind === "dice2") { var s = qtInt(rnd, 2, 12), ways = 6 - Math.abs(7 - s); q = "Two dice. P(sum = " + s + ")? As a percent."; a = 100 * ways / 36; expl = ways + " of 36 ways: " + a.toFixed(1) + "%"; }
  else if (kind === "coin") { var n1 = qtInt(rnd, 2, 4); q = n1 + " coins. P(all heads)? As a percent."; a = 100 / Math.pow(2, n1); expl = "1 / 2^" + n1 + " = " + a.toFixed(2) + "%"; }
  else if (kind === "coinN") { var n2 = qtInt(rnd, 3, 6), k2 = qtInt(rnd, 0, n2); q = n2 + " coins. P(exactly " + k2 + " heads)? As a percent."; a = 100 * C(n2, k2) / Math.pow(2, n2); expl = "C(" + n2 + "," + k2 + ") / 2^" + n2 + " = " + C(n2, k2) + " / " + Math.pow(2, n2) + " = " + a.toFixed(1) + "%"; }
  else if (kind === "cards") { var kind2 = qtPick(rnd, [["an ace", 4], ["a heart", 13], ["a face card", 12], ["a red card", 26], ["a spade or an ace", 16]]); q = "One card from a full deck. P(" + kind2[0] + ")? As a percent."; a = 100 * kind2[1] / 52; expl = kind2[1] + " / 52 = " + a.toFixed(1) + "%"; }
  else if (kind === "ev") { var win = qtPick(rnd, [10, 20, 25, 50, 100]), pw = qtPick(rnd, [10, 20, 25, 30, 40, 50]), cost = qtPick(rnd, [5, 10, 15, 20]); q = "Pay " + cost + " to win " + win + " with probability " + pw + "%. Expected profit?"; a = win * pw / 100 - cost; expl = win + " × " + pw / 100 + " − " + cost + " = " + a; }
  else if (kind === "cond") { var red = qtInt(rnd, 2, 6), blue = qtInt(rnd, 2, 6); q = red + " red and " + blue + " blue balls, two drawn without replacement. P(both red)? As a percent."; a = 100 * (red / (red + blue)) * ((red - 1) / (red + blue - 1)); expl = red + "/" + (red + blue) + " × " + (red - 1) + "/" + (red + blue - 1) + " = " + a.toFixed(1) + "%"; }
  else { var o1 = qtPick(rnd, [1, 2, 3, 4, 5, 9]), o2 = qtPick(rnd, [1, 2, 3, 4, 5]); q = "Odds of " + o1 + " to " + o2 + " against. Implied probability? As a percent."; a = 100 * o2 / (o1 + o2); expl = o2 + " / (" + o1 + " + " + o2 + ") = " + a.toFixed(1) + "%"; }
  return { q: q, a: Math.round(a * 100) / 100, tol: 0.6, abs: true, kind: kind, expl: expl };
}
/* ---- the Optiver 80 in 8: four options, one right; values are exact rationals so 0.1 + 0.2 never goes wrong ---- */
function qtGcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
function qtFr(n, d) { if (d < 0) { n = -n; d = -d; } var g = qtGcd(n, d); return { n: n / g, d: d / g }; }
function qtFrStr(f) { return f.d === 1 ? String(f.n) : f.n + "/" + f.d; }
function qtNum(v) { return String(+(+v).toFixed(6)); }
function qtOptiver(T, rnd) {
  var small = T && T.small, kind = qtPick(rnd, T && T.kinds || ["mul", "add", "div", "dec", "decdiv", "frac", "miss", "miss2", "pct"]), q, ans, alts, frac = false, x, y, z;
  if (kind === "mul") { x = small ? qtInt(rnd, 3, 12) : qtInt(rnd, 12, 99); y = small ? qtInt(rnd, 12, 49) : qtInt(rnd, 12, 99); q = x + " × " + y; ans = x * y; alts = [ans + 10, ans - 10, ans + x, ans - y, ans + 100, ans - 2]; }
  else if (kind === "add") { x = small ? qtInt(rnd, 60, 480) : qtInt(rnd, 1000, 9999); y = small ? qtInt(rnd, 15, 290) : qtInt(rnd, 100, 4999); var plus = rnd() < 0.5; if (!plus && y > x) { z = x; x = y; y = z; } q = x + (plus ? " + " : " − ") + y; ans = plus ? x + y : x - y; alts = [ans + 10, ans - 10, ans + 100, ans - 100, ans + 1, ans - 1]; }
  else if (kind === "div") { x = small ? qtInt(rnd, 3, 9) : qtInt(rnd, 3, 19); y = small ? qtInt(rnd, 12, 49) : qtInt(rnd, 12, 199); q = (x * y) + " ÷ " + x; ans = y; alts = [y + 1, y - 1, y + 2, y - 2, y + 10, y - 10]; }
  else if (kind === "dec") { x = qtPick(rnd, [0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2.5, 0.04, 0.06, 0.08, 0.12, 0.15, 1.25, 3.5]); y = qtPick(rnd, [1.6, 2.4, 3.2, 12, 36, 48, 0.8, 4.5, 120, 0.6, 7.2, 64]); q = qtNum(x) + " × " + qtNum(y); ans = x * y; alts = [ans * 10, ans / 10, ans + x, ans - x, ans * 100, ans + y / 10]; }
  else if (kind === "decdiv") { z = qtInt(rnd, 2, 19); y = qtPick(rnd, [0.003, 0.004, 0.006, 0.008, 0.02, 0.05, 0.12, 0.3, 0.7]); x = z * y; q = qtNum(x) + " ÷ " + qtNum(y); ans = z; alts = [z * 10, z / 10, z + 1, z - 1, z * 100, z + 2]; }
  else if (kind === "frac") {
    var D = [2, 3, 4, 5, 6, 8, 10, 12], b = qtPick(rnd, D), d = qtPick(rnd, D.filter(function (k) { return k !== b; })), a = qtInt(rnd, 1, b - 1), c = qtInt(rnd, 1, d - 1), sub = rnd() < 0.5;
    var A = qtFr(sub ? a * d - c * b : a * d + c * b, b * d); frac = true;
    q = a + "/" + b + (sub ? " − " : " + ") + c + "/" + d; ans = A;
    alts = [qtFr(sub ? a - c : a + c, b + d), qtFr(sub ? a * d + c * b : a * d - c * b, b * d), qtFr(A.n + 1, A.d), qtFr(A.n - 1, A.d), qtFr(A.n * 2, A.d), qtFr(A.n, A.d * 2)];
  }
  else if (kind === "miss") {
    if (rnd() < 0.5) { x = qtInt(rnd, 12, 99); z = qtInt(rnd, 11, 99) / 10; q = x + " × ? = " + qtNum(x * z); ans = z; }
    else { x = qtPick(rnd, [4, 8, 5, 12, 16, 25]); z = qtInt(rnd, 3, 60) / qtPick(rnd, [4, 8]); q = "? ÷ " + x + " = " + qtNum(z); ans = x * z; }
    alts = [ans * 10, ans / 10, ans + 0.1, ans - 0.1, ans + 1, ans - 1];
  }
  else if (kind === "miss2") {   /* OpenQuant's set asks these too: a missing number in a sum, sometimes past zero */
    x = qtInt(rnd, 11, 99); y = qtInt(rnd, 11, 99); z = qtInt(rnd, 0, 2);
    q = z === 0 ? "? + " + x + " = " + (x + y) : z === 1 ? x + " − ? = " + (x - y) : "? − " + x + " = " + (y - x); ans = y;
    alts = [y + 10, y - 10, y + 1, y - 1, y + 2, y + 20];
  }
  else { x = qtPick(rnd, small ? [5, 10, 15, 20, 25, 30, 50, 75] : [12.5, 15, 35, 45, 65, 85, 7.5, 2.5, 17.5]); y = qtPick(rnd, [240, 360, 480, 640, 720, 880, 1200, 160]); q = qtNum(x) + "% of " + y; ans = x * y / 100; alts = [ans * 10, ans / 10, ans + 10, ans - 5, ans + 1, ans * 2]; }
  var key = function (v) { return frac ? qtFrStr(v) : qtNum(v); }, seen = {}, opts = [ans], pos = (frac ? ans.n / ans.d : ans) > 0;
  seen[key(ans)] = 1;
  /* distractors stay positive when the answer is, so a sign never gives the answer away */
  alts.forEach(function (v) { if (opts.length >= 4) return; var k = key(v), val = frac ? v.n / v.d : v; if (seen[k] || (pos && !(val > 0))) return; seen[k] = 1; opts.push(v); });
  for (var g = 2; opts.length < 4; g++) { var w = frac ? qtFr(ans.n + g, ans.d) : ans + g; if (!seen[key(w)]) { seen[key(w)] = 1; opts.push(w); } }
  for (var i = opts.length - 1; i > 0; i--) { var j = (rnd() * (i + 1)) | 0, t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
  var labels = opts.map(key), ci = labels.indexOf(key(ans));
  return { q: q, a: frac ? ans.n / ans.d : ans, show: key(ans), choices: labels, ci: ci, kind: kind, expl: q + " = " + key(ans) };
}
function qtQuestion(gameId, ctx) {
  var G = qtAt(gameId, ctx && ctx.step || QT_TOP), T = G.set, rnd = qtRnd(ctx);
  var q = gameId === "sprint" || gameId === "big" || gameId === "oqarith" ? qtSprint(T, rnd) : gameId === "slow" ? qtSlow(T, rnd, ctx && ctx.spots) : gameId === "oqpro" ? qtPro(T, rnd) : gameId === "oqseq" ? qtSeq4(T, rnd) : gameId === "optiver" ? qtOptiver(T, rnd) : gameId === "sequences" ? qtSequence(T, rnd) : gameId === "estimate" ? qtEstimate(T, rnd) : gameId === "percent" ? qtPercent(T, rnd) : qtOdds(T, rnd);
  q.game = gameId;
  return q;
}
/* grade: a choice index for multiple choice; exact for integers; within tol (relative) for estimates; within tol (absolute) for percentages and odds */
function qtCheck(q, raw) {
  if (q.choices) return String(raw) === String(q.ci);
  var v = parseFloat(String(raw).replace(/[−–]/g, "-").replace(/[^0-9.\-]/g, ""));
  if (!isFinite(v)) return false;
  if (q.abs) return Math.abs(v - q.a) <= (q.tol || 0.6);
  if (q.tol) return Math.abs(v - q.a) <= Math.abs(q.a) * q.tol;
  return Math.abs(v - q.a) < 1e-9;
}

/* ---- scores ---- */
function qtNew() { return { runs: [], tier: {}, best: {} }; }
function qtRuns(S, G, n) { return (S && S.runs || []).filter(function (r) { return r.g === G.id && r.tier === G.ver; }).slice(-(n || 60)); }
function qtBest(S, gameId, step) { var G = qtAt(gameId, step || QT_TOP); return (S && S.best && S.best[gameId + ":" + G.ver]) || 0; }
/* times: { fine kind: [questions, tenths of a second] }. Kept on the last 40 timed runs only, so a save stays small */
function qtRecord(S, gameId, score, n, now, step, times, slips) {
  var G = qtAt(gameId, step || QT_TOP);
  var run = { t: now, g: gameId, tier: G.ver, score: score, n: n };
  if (times && Object.keys(times).length) {
    run.k = times; if (slips) run.w = slips;
    var timed = S.runs.filter(function (r) { return r.k; }); timed.slice(0, Math.max(0, timed.length - 39)).forEach(function (r) { delete r.k; delete r.w; });
  }
  S.runs.push(run);
  if (S.runs.length > 2000) S.runs.splice(0, S.runs.length - 2000);
  var key = gameId + ":" + G.ver, prev = S.best[key];
  if (prev == null || score > prev) S.best[key] = score;
  var last = qtRuns(S, G, 5).map(function (r) { return r.score; }).sort(function (a, b) { return a - b; });
  return { median: last.length >= 5 ? last[2] : null, target: G.target, best: S.best[key], newBest: prev == null ? score > 0 : score > prev };
}
/* the next score to aim at on the Full step: the target first, then the marks past it. null once every one is reached */
function qtNextMark(S, gameId) {
  var G = qtGame(gameId), m = qtMedian(qtRuns(S, G, 5));
  return (G.marks || [G.target]).filter(function (x) { return x > m; })[0] || null;
}
/* today's three: the slow spots (once there is timing to go by), one arithmetic game, and the game left longest */
function qtToday(S, dayKey, keyFn) {
  var last = {}, done = {}, arith = ["sprint", "oqarith", "big"];
  (S && S.runs || []).forEach(function (r) { if (keyFn(r.t) === dayKey) done[r.g] = 1; else last[r.g] = Math.max(last[r.g] || 0, r.t); });
  /* the pick uses only runs before today, so the list stays put while it is being played */
  var before = { runs: (S && S.runs || []).filter(function (r) { return keyFn(r.t) !== dayKey; }) };
  function longest(ids) { return ids.slice().sort(function (a, b) { return (last[a] || 0) - (last[b] || 0); })[0]; }
  var out = [last.sprint ? longest(arith) : "sprint"];
  if (qtSpots(before).length >= 5) out.unshift("slow");
  var rest = QT_GAMES.map(function (G) { return G.id; }).filter(function (id) { return arith.indexOf(id) < 0 && id !== "slow"; });
  while (out.length < 3) { var id = longest(rest); out.push(id); rest.splice(rest.indexOf(id), 1); }
  return out.map(function (id) { return { id: id, done: !!done[id] }; });
}
/* runs of the current settings only; older runs from the easier ladder stay in S.runs but are not shown */
function qtHistory(S, gameId, n, step) { return qtRuns(S, qtAt(gameId, step || QT_TOP), n); }
function qtPlayedToday(S, dayKey, keyFn) { return (S && S.runs || []).some(function (r) { return keyFn(r.t) === dayKey; }); }
/* the overall quant level: the recent median of each game against its target. A lower step counts for part of the game, and only the best step counts */
var QT_LEVELS = [{ min: 0, name: "Counting on fingers" }, { min: 15, name: "Warming up" }, { min: 30, name: "Quick" }, { min: 50, name: "Fast" }, { min: 70, name: "Second nature" }, { min: 90, name: "Quant" }];
function qtLevel(S) {
  var sum = 0, cores = 0, detail = [];
  QT_GAMES.forEach(function (G) {
    var best = 0, at = QT_TOP;
    for (var k = QT_TOP; k >= 1; k--) { var A = qtAt(G.id, k), v = QT_STEP_WORTH[k] * Math.max(0, Math.min(1, qtMedian(qtRuns(S, A, 5)) / A.target)); if (v > best) { best = v; at = k; } }
    var B = qtAt(G.id, at), last = qtRuns(S, B, 5);
    if (G.core) { sum += best; cores++; } detail.push([G.group === "open" ? "OpenQuant: " + G.name : G.name, last.length ? (at < QT_TOP ? QT_STEP_NAMES[at] + ": " : "") + "median " + qtMedian(last) + " of " + B.target + (last.length < 5 ? " (" + last.length + " of 5 runs)" : "") : "not played yet"]);
  });
  var score = 100 * sum / cores, L = QT_LEVELS[0];
  for (var i = 0; i < QT_LEVELS.length; i++) if (score >= QT_LEVELS[i].min) L = QT_LEVELS[i];
  var ix = QT_LEVELS.indexOf(L), nx = QT_LEVELS[ix + 1] || null;
  return { score: score, name: L.name, about: "Across the six arithmetic and probability games: how your median run compares with its target. OpenQuant's games and the two training games keep their own scores.", index: ix, count: QT_LEVELS.length, next: nx, toNext: nx ? (score - L.min) / (nx.min - L.min) : 1, detail: detail };
}
var QT_PLAN = [
  { title: "How it works", body: "The games follow the practice sites and the formats applicants report. Arithmetic is Zetamac's default game: (2–100) + (2–100), subtraction as addition in reverse, (2–12) × (2–100), division as multiplication in reverse, two minutes, and a right answer moves on the moment it is typed, with no Enter and no skipping. The Optiver game follows the commonly reported 80 in 8: 80 questions in eight minutes, +1 for right and −1 for wrong; here each has four options, which may not match the real test. There is nothing to lose here: no XP penalty, no streak, no place in the daily budget." },
  { title: "The steps", body: "Each game has four steps. Guided uses small numbers and shows the method under each question; Easy and Medium add kinds of question and larger numbers; Full is the real format. Three runs with a median at the target and the next step is offered. You can play any step at any time, and each keeps its own scores." },
  { title: "The plan", body: "One block of 10 to 15 minutes a day: what is due, then twelve untimed questions, mostly the kinds you are slow at or miss, then one timed game once you are right at least 85% of the time without a clock. About once a week the game gives way to realistic estimates. One or two timed games is enough for a normal day." },
  { title: "Getting past 60", body: "Up to about 60 you get faster at working answers out. Past that, the answers have to arrive without working. So stop playing the whole game over and over: play Slow spots, which asks what costs you the most time, and Big numbers, which makes the normal game feel light. The page after a run shows the seconds each kind took. A score of 60 is 2 seconds a question, 80 is 1.5, and 100 is 1.2, typing included." },
  { title: "Techniques, in the order to learn them", body: "Addition: left to right, tens first, say the running total. Subtraction: add up from the smaller number (47 to 50 is 3, to 83 is 36). Multiplication: break one factor (7 × 86 = 7 × 80 + 7 × 6), squares near 50 and 100, the difference of squares (48 × 52 = 2500 − 4). Division: find the quotient's first digit, multiply back, subtract. Decimals: count the decimal places, multiply as integers, put them back; for 0.078 ÷ 0.006 move both points until the divisor is whole (78 ÷ 6). Fractions: common denominator, then reduce. Sequences: check differences, then ratios, then second differences, then the odd and even places separately." },
  { title: "Targets", body: "Zetamac default in two minutes: the target here is 60. Applicants on forums often describe scores around 50 as decent and 70+ as strong, but firms do not publish cut-offs. The marks past 60 (80, 100, 120) are ours: strong, rare, and exceptional. Optiver 80 in 8: the target here is 60; pass lines are not published, and the numbers applicants report vary widely." },
  { title: "OpenQuant's games", body: "The rules, the clocks and the kinds of question were taken from openquant.co/math-game in December 2026, by reading its rule pages and playing. Its Risk Game does not say how likely each colour is to pop. It does rank them (blue most, then green, red and purple), and the chances here, 10, 8, 7 and 6 in 100 a pump, are estimates from popping 77 of its balloons. The targets are ours. Its leaderboard has impossible scores at the top, so do not measure yourself against it." }
];

if (typeof module !== "undefined") module.exports = { QT_SETS: QT_SETS, QT_KIND_NAMES: QT_KIND_NAMES, qtFine: qtFine, qtSpots: qtSpots, qtKinds: qtKinds, qtWeak: qtWeak, qtSolid: qtSolid, qtClimb: qtClimb, qtBlock: qtBlock, qtLogSet: qtLogSet, qtReal: qtReal, qtSlow: qtSlow, QT_REAL_KINDS: QT_REAL_KINDS, qtNextMark: qtNextMark, qtToday: qtToday, QT_STEPS: QT_STEPS, QT_STEP_NAMES: QT_STEP_NAMES, QT_TOP: QT_TOP, QT_TIPS: QT_TIPS, qtAt: qtAt, qtStepFor: qtStepFor, QT_GAMES: QT_GAMES, QT_PLAN: QT_PLAN, QT_LEVELS: QT_LEVELS, qtGame: qtGame, qtQuestion: qtQuestion, qtCheck: qtCheck, qtNew: qtNew, qtRecord: qtRecord, qtBest: qtBest, qtHistory: qtHistory, qtPlayedToday: qtPlayedToday, qtLevel: qtLevel };
