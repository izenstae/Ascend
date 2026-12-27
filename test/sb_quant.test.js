/* The quant games: every generator produces a checkable question at the sites' settings; scores, bests and the level move. */
var Q = require("../sb/quant.js");
var n = 0, fails = 0;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
var rnd = require("./steady.js").rnd(99);
var ASKED = Q.QT_GAMES.filter(function (G) { return !G.mode; });   /* the brain games have their own rules: sb_quant_brain.test.js */
ASKED.forEach(function (G) {
  for (var k = 0; k < 400; k++) {
    var q = Q.qtQuestion(G.id, { rnd: rnd });
    ok(q && q.q && isFinite(q.a), G.id + " q" + k + " well formed: " + JSON.stringify(q));
    if (q.choices) {
      ok(q.choices.length === 4 && q.ci >= 0 && q.ci < 4, G.id + " four options with the answer among them: " + JSON.stringify(q));
      ok(new Set(q.choices).size === 4, G.id + " options distinct: " + q.choices.join(" | "));
      ok(q.choices[q.ci] === q.show, G.id + " the marked option is the answer");
      ok(Q.qtCheck(q, q.ci) && !Q.qtCheck(q, (q.ci + 1) % 4), G.id + " the right option is accepted, another rejected");
      continue;
    }
    ok(Q.qtCheck(q, String(q.a)), G.id + " exact answer accepted: " + q.q + " = " + q.a);
    if (q.tol && !q.abs) ok(Q.qtCheck(q, String(q.a * (1 + q.tol * 0.9))), G.id + " within tolerance accepted");
    if (!q.tol) ok(!Q.qtCheck(q, String(q.a + 1)), G.id + " off by one rejected: " + q.q);
    if (G.exact) ok(Number.isInteger(q.a), G.id + " answer is an integer: " + q.q);
  }
});
/* Zetamac's default: (2–100) + (2–100), − as + in reverse, (2–12) × (2–100), ÷ as × in reverse */
for (var z = 0; z < 2000; z++) {
  var s = Q.qtQuestion("sprint", { rnd: rnd }), m = s.q.match(/^(\d+) (.) (\d+)$/), x = +m[1], y = +m[3];
  if (s.kind === "+") ok(x >= 2 && x <= 100 && y >= 2 && y <= 100, "addition in range: " + s.q);
  if (s.kind === "−") ok(y >= 2 && y <= 100 && s.a >= 2 && s.a <= 100 && x === y + s.a, "subtraction is addition in reverse: " + s.q);
  if (s.kind === "×") ok(x >= 2 && x <= 12 && y >= 2 && y <= 100, "multiplication (2–12) × (2–100): " + s.q);
  if (s.kind === "÷") ok(y >= 2 && y <= 12 && s.a >= 2 && s.a <= 100 && x === y * s.a, "division is multiplication in reverse: " + s.q);
}
var G8 = Q.qtGame("optiver"); ok(G8.secs === 480 && G8.count === 80, "the Optiver game is 80 questions in 8 minutes");
ok(Q.qtGame("sprint").secs === 120, "Zetamac is 120 seconds");
var S = Q.qtNew();
for (var i = 0; i < 5; i++) Q.qtRecord(S, "sprint", 40 + i, 50, 1000 + i);
ok(Q.qtBest(S, "sprint") === 44, "best recorded");
var r = Q.qtRecord(S, "sprint", 10, 20, 1100); ok(r.median === 42 && r.target === 60 && !r.newBest, "median of the last five");
r = Q.qtRecord(S, "sequences", 3, 5, 2000); ok(r.median === null && r.newBest, "no median before five runs; a first score is a best");
r = Q.qtRecord(S, "optiver", -4, 30, 2100); ok(Q.qtBest(S, "optiver") === -4 && !r.newBest, "a negative Optiver score records but is not a new best");
var L = Q.qtLevel(S); ok(L.name && L.score > 0 && L.detail.length === Q.QT_GAMES.length, "level computed: " + L.name + " " + L.score.toFixed(0));
ok(Q.qtHistory(S, "sprint").length === 6, "history per game");
ok(Q.qtPlayedToday(S, "k", function () { return "k"; }), "played today");
/* runs from the old, easier tier ladder stay stored but never count */
var S2 = Q.qtNew(); S2.runs.push({ t: 1, g: "sprint", tier: 0, score: 90, n: 90 }); S2.best["sprint:0"] = 90;
ok(Q.qtHistory(S2, "sprint").length === 0 && Q.qtBest(S2, "sprint") === 0 && Q.qtLevel(S2).score === 0, "old-ladder runs are left out of history, best and level");
/* the steps: every lower step gives checkable questions with its own record, and Full is the game as it was */
Q.QT_GAMES.forEach(function (G) {
  ok(Q.QT_STEPS[G.id].length === 3, G.id + " has three steps below Full");
  ok(Q.qtAt(G.id, 4).ver === G.ver && Q.qtAt(G.id, 4).target === G.target && Q.qtAt(G.id, 4).set === G.set, G.id + " Full is unchanged");
  [1, 2, 3].forEach(function (st) {
    var A = Q.qtAt(G.id, st);
    ok(A.ver === 100 + st && A.target > 0 && A.about !== G.about, G.id + " step " + st + " has its own record and target");
    if (G.mode) return;
    for (var k = 0; k < 300; k++) {
      var q = Q.qtQuestion(G.id, { rnd: rnd, step: st });
      ok(isFinite(q.a) && q.expl && !/undefined|NaN/.test(q.q + q.expl), G.id + " step " + st + " well formed: " + JSON.stringify(q));
      if (q.choices) ok(new Set(q.choices).size === 4 && q.choices[q.ci] === q.show, G.id + " step " + st + " four options with the answer: " + q.choices.join(" | "));
      else ok(Q.qtCheck(q, String(q.a)), G.id + " step " + st + " accepts its answer: " + q.q);
      if (st === 1) ok(Q.QT_TIPS[q.kind], G.id + " Guided has a method for " + q.kind);
    }
  });
});
var S3 = Q.qtNew(); ok(Q.qtStepFor(S3, "sprint") === 1, "a game never played starts at Guided");
[25, 26, 27].forEach(function (v, i) { Q.qtRecord(S3, "sprint", v, v, i + 1, 1); });
ok(Q.qtStepFor(S3, "sprint") === 2, "three runs at the target move up a step");
ok(Q.qtBest(S3, "sprint") === 0 && Q.qtBest(S3, "sprint", 1) === 27 && Q.qtHistory(S3, "sprint").length === 0, "a Guided run never counts as the real game");
var l3 = Q.qtLevel(S3).score; ok(l3 > 4 && l3 < 4.2, "Guided at the target is worth a quarter of one game: " + l3);
Q.qtRecord(S3, "sprint", 6, 6, 10); ok(Q.qtLevel(S3).score === l3 && Q.qtStepFor(S3, "sprint") === 4, "a poor run at Full never lowers the level, and Full is where the player now is");
ok(Q.qtStepFor(S, "sprint") === 4, "runs saved before there were steps stay at Full");
/* the later games: OpenQuant's settings, the timing, the marks and today's three */
function solve(x) { return Function("return " + x.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-"))(); }
["oqarith", "oqpro", "big", "slow"].forEach(function (g) { var below = 0; for (var k = 0; k < 800; k++) { var q = Q.qtQuestion(g, { rnd: rnd, step: 1 + k % 4 }); ok(Math.abs(solve(q.q) - q.a) < 1e-9, g + " answer is right: " + q.q + " = " + q.a); if (q.a < 0) below++; } ok(g === "oqarith" || g === "oqpro" ? below > 0 : below === 0, g + " goes below zero only where it says so: " + below); });
for (var y4 = 0; y4 < 1500; y4++) {   /* four terms and the answer keep one rule */
  var q4 = Q.qtQuestion("oqseq", { rnd: rnd }), t4 = q4.q.replace(", ?", "").split(", ").map(Number).concat(q4.a), d4 = t4.slice(1).map(function (v, i) { return v - t4[i]; }), e4 = d4.slice(1).map(function (v, i) { return v - d4[i]; });
  ok(t4.length === 5 && t4.every(Number.isInteger), "whole terms: " + q4.q);
  if (q4.kind === "lin4") ok(e4.every(function (v) { return v === 0; }), "steady: " + q4.q);
  else if (q4.kind === "geo4") ok(t4.slice(1).every(function (v, i) { return Math.abs(v / t4[i] - t4[1] / t4[0]) < 1e-9; }), "one ratio: " + q4.q);
  else if (q4.kind !== "pow4") ok(e4.every(function (v) { return v === e4[0]; }), "steps change evenly: " + q4.q);
}
[["7 + 8", "+ with a carry"], ["12 + 13", "+ no carry"], ["83 − 47", "− with a borrow"], ["88 − 47", "− no borrow"], ["19 − 36", "− below zero"], ["7 × 86", "× 7"], ["86 × 7", "× 7"], ["7 × 12", "× 12"], ["602 ÷ 7", "÷ 7"]].forEach(function (x) { ok(Q.qtFine({ q: x[0] }) === x[1], x[0] + " is " + x[1] + ", got " + Q.qtFine({ q: x[0] })); });
var S4 = Q.qtNew();
for (var t = 0; t < 60; t++) Q.qtRecord(S4, "sprint", 50, 50, 5000 + t, 4, { "÷ 7": [2, 80], "+ no carry": [10, 100], "× 3": [1, 5] });
ok(S4.runs.length === 60 && S4.runs.filter(function (r) { return r.k; }).length === 40, "times are kept on the last 40 timed runs, and no run is dropped");
var sp = Q.qtSpots(S4); ok(sp[0].f === "÷ 7" && Math.abs(sp[0].secs - 4) < 1e-9 && sp[1].f === "+ no carry" && Math.abs(sp[1].secs - 1) < 1e-9, "slowest first, in seconds: " + JSON.stringify(sp));
S4.runs.push({ t: 9999, g: "sprint", tier: 10, score: 1, n: 1, k: { "÷ 7": "x", "+ no carry": null } }); ok(Q.qtSpots(S4)[0].f === "÷ 7", "a damaged time is passed over");
var hit = 0; for (var h = 0; h < 1000; h++) if (Q.qtFine(Q.qtQuestion("slow", { rnd: rnd, spots: ["÷ 7"] })) === "÷ 7") hit++;
ok(hit > 700 && hit < 850, "slow spots asks the slow kind three times in four: " + hit);
ok(Q.qtFine(Q.qtQuestion("slow", { rnd: function () { return 0.5; }, spots: ["nothing like it"] })) !== "nothing like it", "an unknown slow kind does not hang the game");
var S5 = Q.qtNew(); ok(Q.qtNextMark(S5, "sprint") === 60, "the target is the first mark");
[70, 71, 72].forEach(function (v, i) { Q.qtRecord(S5, "sprint", v, v, i + 1); }); ok(Q.qtNextMark(S5, "sprint") === 80, "80 comes after 60");
[130, 130, 130].forEach(function (v, i) { Q.qtRecord(S5, "sprint", v, v, i + 10); }); ok(Q.qtNextMark(S5, "sprint") === null, "and there is an end");
/* the new games never lower a level that was there before them, and never raise it either */
var S6 = Q.qtNew(); Q.QT_GAMES.filter(function (G) { return G.core; }).forEach(function (G) { Q.qtRecord(S6, G.id, G.target, 1, 1); });
ok(Q.QT_GAMES.filter(function (G) { return G.core; }).length === 6 && Q.qtLevel(S6).score === 100, "the level stands on the six games it was built on");
Q.qtRecord(S6, "memory", 1, 1, 2); ok(Q.qtLevel(S6).score === 100, "a brain game leaves the level alone");
var day = function (t) { return Math.floor(t / 100); }, S7 = Q.qtNew(), T0 = Q.qtToday(S7, 0, day);
ok(T0.length === 3 && T0[0].id === "sprint" && T0.every(function (x) { return !x.done; }), "a first day starts with Zetamac: " + JSON.stringify(T0));
T0.forEach(function (x) { Q.qtRecord(S7, x.id, 5, 5, 10, 4, { a: [3, 9], b: [3, 9], c: [3, 9], d: [3, 9], e: [3, 9] }); });
var T1 = Q.qtToday(S7, 0, day); ok(T1.every(function (x, i) { return x.done && x.id === T0[i].id; }), "playing them does not change today's list: " + JSON.stringify(T1));
var T2 = Q.qtToday(S7, 1, day); ok(T2[0].id === "slow" && T2[1].id !== "sprint" && T2[2].id !== T0[1].id && T2[2].id !== T0[2].id, "the next day has the slow spots and other games: " + JSON.stringify(T2));
ok(Q.QT_GAMES.every(function (G) { return Q.QT_SETS.some(function (Z) { return Z.id === G.group; }) && (!G.marks || G.marks[0] === G.target); }), "every game is on a shelf and its marks start at its target");
console.log("quant: " + (n - fails) + "/" + n + " passed");
if (fails) process.exit(1);
