/* The four brain games: the rules OpenQuant states, played through by simple players, and targets a good player can reach. */
var Q = require("../sb/quant.js");
global.qtPick = function (rnd, a) { return a[(rnd() * a.length) | 0]; };   /* the build puts both files in one scope */
var B = require("../sb/quant_brain.js"), rnd = require("./steady.js").rnd(4242);
var n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }

/* memory */
ok(B.qbMemAnswer("4071", "order") === "4071" && B.qbMemAnswer("4071", "reverse") === "1704" && B.qbMemAnswer("4071", "sorted") === "0147", "the three orders, a leading zero kept");
var M = B.qbMemNew(Q.qtAt("memory", 4).set, rnd), typed = function () { return B.qbMemAnswer(M.digits, M.rounds[M.round]); };
ok(M.digits.length === 3 && M.rounds.length === 3, "starts at three digits, three rounds");
ok(B.qbMemAnswerIt(M, typed(), rnd) === "right" && M.digits.length === 4 && M.score === 1, "a right answer adds a digit and a point");
ok(B.qbMemAnswerIt(M, "", rnd) === "again" && M.digits.length === 4 && M.score === 1, "one miss: another try at the same length");
ok(B.qbMemAnswerIt(M, typed(), rnd) === "right" && M.tries === 0, "and a right answer gives the second try back");
B.qbMemAnswerIt(M, "", rnd); ok(B.qbMemAnswerIt(M, "", rnd) === "round" && M.round === 1 && M.digits.length === 3 && M.best.order === 4, "two misses in a row end the round");
for (var i = 0; i < 4; i++) B.qbMemAnswerIt(M, "", rnd); ok(M.over && M.score === 2, "three rounds end the game");

/* risk: the best stop is best among all stops, and the report counts every balloon */
B.QB_BALLOONS.forEach(function (b) { var s = B.qbBestStop(b.p), w = B.qbStopWorth(b.p, s); for (var k = 1; k < 80; k++) ok(B.qbStopWorth(b.p, k) <= w + 1e-9, b.name + " stop " + k + " is no better than " + s); });
function risk(step, stopAt) { var R = B.qbRiskNew(Q.qtAt("risk", step).set, rnd), g = 0; while (!R.over && g++ < 5000) { if (R.at < stopAt(R.b)) B.qbPump(R, rnd); else B.qbCollect(R, rnd); } return R; }
function middle(step, stopAt) { var a = []; for (var i = 0; i < 1500; i++) a.push(risk(step, stopAt).score); a.sort(function (x, y) { return x - y; }); return { mean: a.reduce(function (s, x) { return s + x; }, 0) / a.length, med: a[750] }; }
var best = function (b) { return B.qbBestStop(b.p); }, one = risk(4, best);
ok(one.over && one.log.length === 20 && one.score === one.log.reduce(function (s, x) { return s + (x.pop ? 0 : x.at); }, 0), "twenty balloons; a popped one is worth nothing");
var rep = B.qbRiskReport(one); ok(rep.reduce(function (s, x) { return s + x.n; }, 0) === 20 && rep.reduce(function (s, x) { return s + x.kept; }, 0) === one.score, "the report adds up");
[1, 2, 3, 4].forEach(function (st) { var m = middle(st, best), t = Q.qtAt("risk", st).target; ok(m.med >= t && m.med < t * 1.4, "risk step " + st + ": best play has a middle score of " + m.med + ", target " + t); });
ok(middle(4, function () { return 4; }).med < 90, "collecting early every time does not reach the target");

/* flexibility */
[1, 2, 3, 4].forEach(function (lv) {
  var yes = 0; for (var i = 0; i < 2000; i++) { var c = B.qbFlex(lv, rnd); if (c.match) yes++; ok(c.match === (c.left.word === c.right.ink), "a match is meaning against ink"); if (lv < 3) ok(c.left.ink === "plain", "plain left word"); if (lv === 3) ok(c.left.ink === c.left.word, "the left ink agrees"); ok((lv === 1) === (c.right.word === null), "a patch only on the first step"); }
  ok(yes > 900 && yes < 1100, "about half match: " + yes);
});

/* letters: OpenQuant's own example is worth 48 */
ok(B.qbOptValue([[1, 7], [6, 3], [24, 0], [0, 12], [13, 10]]) === 48, "OpenQuant's example adds to 48");
var single = 0, all = 0;
for (var l = 0; l < 1500; l++) {
  var st = 1 + l % 4, T = Q.qtAt("letters", st).set, L = B.qbLetters(T.rows, rnd);
  ok(L.opts.length === 4 && L.opts.every(function (o) { return o.length === T.rows && o.every(function (r) { return r[0] || r[1]; }); }), "four options of " + T.rows + " rows, none empty");
  ok(L.vals.filter(function (v) { return L.high ? v >= L.vals[L.ci] : v <= L.vals[L.ci]; }).length === 1, "exactly one right option");
  L.opts.forEach(function (o) { o.forEach(function (r) { all++; if (!r[0] || !r[1]) single++; }); });
}
ok(single / all > 0.24 && single / all < 0.3, "about a quarter of the rows are single letters");
/* a target must be out of reach of guessing at once: a quarter of the rounds at full time */
[1, 2, 3, 4].forEach(function (st) { var G = Q.qtAt("letters", st), T = G.set; ok(G.target > 1.5 * T.rounds * (T.secs - 1) / 4 && G.target < T.rounds * T.secs * 0.6, "letters step " + st + " target " + G.target + " beats guessing"); });
console.log("quant brain games: " + (n - fails) + "/" + n + " passed");
if (fails) process.exit(1);
