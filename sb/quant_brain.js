/* ============================================================
   QUANT, THE BRAIN GAMES: OpenQuant's Memory, Risk, Flexibility and
   Letter Speed. The rules are the ones its game pages state (read and
   played in December 2026). What the pages leave out:
     memory   a digit is up for about 0.9 seconds; a miss gives new
              digits of the same length; a right answer adds one digit
     risk     the chance of a pop is the same on every pump. The four
              chances are estimates from 77 balloons popped there; the
              order of the colours is the one its result page shows
     flex     the three colours are red, blue and black, and about half
              the pairs match
     letters  about a quarter of the rows hold one letter
   Only the rules are here, with no screen and no clock: the screens
   are in ui/45_brain.js, and the steps and targets in quant.js.
   ============================================================ */

/* ---- memory ---- */
var QB_ORDERS = {
  order: { name: "In order", ask: "in the order they appear" },
  reverse: { name: "In reverse", ask: "in reverse order" },
  sorted: { name: "Increasing", ask: "in increasing order" }
};
function qbDigits(n, rnd) { var s = ""; for (var i = 0; i < n; i++) s += Math.floor(rnd() * 10); return s; }
function qbMemAnswer(digits, order) { var a = digits.split(""); if (order === "reverse") a.reverse(); if (order === "sorted") a.sort(); return a.join(""); }
function qbMemNew(set, rnd) { return { round: 0, rounds: set.rounds, len: 3, tries: 0, score: 0, digits: qbDigits(3, rnd), over: false, best: {} }; }
/* one typed answer: returns what happened ("right", "again" or "round"); M moves on by itself */
function qbMemAnswerIt(M, typed, rnd) {
  var order = M.rounds[M.round], ok = String(typed).replace(/\D/g, "") === qbMemAnswer(M.digits, order), what;
  if (ok) { M.score++; M.best[order] = M.len; M.len++; M.tries = 0; what = "right"; }
  else if (!M.tries) { M.tries = 1; what = "again"; }
  else { what = "round"; M.round++; M.len = 3; M.tries = 0; if (M.round >= M.rounds.length) M.over = true; }
  M.digits = qbDigits(M.len, rnd);
  return what;
}

/* ---- risk ---- */
var QB_BALLOONS = [
  { id: "blue", name: "Blue", p: 0.10 }, { id: "green", name: "Green", p: 0.08 },
  { id: "red", name: "Red", p: 0.07 }, { id: "purple", name: "Purple", p: 0.06 }
];
/* one more pump is worth it while the point it adds, times the chance it lands, beats the points it puts at risk */
function qbBestStop(p) { return Math.max(1, Math.ceil((1 - p) / p - 1e-9)); }
/* what stopping at n points is worth on average: a balloon starts at 1 point, so n takes n − 1 pumps */
function qbStopWorth(p, n) { return n * Math.pow(1 - p, n - 1); }
function qbRiskNew(set, rnd) { return { round: 1, rounds: set.rounds, b: qtPick(rnd, QB_BALLOONS), at: 1, score: 0, over: false, log: [] }; }
function qbRiskNext(R, rnd) { if (R.round >= R.rounds) { R.over = true; return; } R.round++; R.b = qtPick(rnd, QB_BALLOONS); R.at = 1; }
/* true if it popped */
function qbPump(R, rnd) {
  if (rnd() >= R.b.p) { R.at++; return false; }
  R.log.push({ b: R.b.id, at: R.at, pop: true }); qbRiskNext(R, rnd); return true;
}
function qbCollect(R, rnd) { R.log.push({ b: R.b.id, at: R.at, pop: false }); R.score += R.at; qbRiskNext(R, rnd); }
/* how each colour was played: balloons, points kept, pops, and where the player stopped on average */
function qbRiskReport(R) {
  return QB_BALLOONS.map(function (B) {
    var l = R.log.filter(function (x) { return x.b === B.id; }), kept = l.filter(function (x) { return !x.pop; }), sum = kept.reduce(function (s, x) { return s + x.at; }, 0);
    return { b: B, n: l.length, kept: sum, pops: l.length - kept.length, stop: kept.length ? sum / kept.length : null, best: qbBestStop(B.p) };
  });
}

/* ---- flexibility ---- */
var QB_INKS = ["red", "blue", "black"];
/* level 1: plain word, patch of colour. 2: plain word, misleading word. 3: the left ink agrees with its word. 4: the real game */
function qbFlex(level, rnd) {
  var match = rnd() < 0.5, word = qtPick(rnd, QB_INKS), others = QB_INKS.filter(function (c) { return c !== word; }), ink = match ? word : qtPick(rnd, others);
  return {
    left: { word: word, ink: level < 3 ? "plain" : level === 3 ? word : qtPick(rnd, QB_INKS) },
    right: { word: level === 1 ? null : qtPick(rnd, QB_INKS), ink: ink }, match: match
  };
}

/* ---- letter speed ---- */
function qbLetter(rnd) { return Math.floor(rnd() * 26) + 1; }
function qbRowValue(r) { return r[0] && r[1] ? Math.abs(r[0] - r[1]) : r[0] || r[1]; }
function qbOptValue(rows) { return rows.reduce(function (s, r) { return s + qbRowValue(r); }, 0); }
/* four options of rows [left, right], 0 where a letter is missing; exactly one is the highest or the lowest */
function qbLetters(rows, rnd) {
  var high = rnd() < 0.5, opts, vals, best;
  do {
    opts = [0, 1, 2, 3].map(function () { var o = []; for (var i = 0; i < rows; i++) { var one = rnd() < 0.27, side = rnd() < 0.5; o.push([one && side ? 0 : qbLetter(rnd), one && !side ? 0 : qbLetter(rnd)]); } return o; });
    vals = opts.map(qbOptValue); best = Math[high ? "max" : "min"].apply(null, vals);
  } while (vals.filter(function (v) { return v === best; }).length > 1);
  return { high: high, opts: opts, vals: vals, ci: vals.indexOf(best) };
}

if (typeof module !== "undefined") module.exports = { QB_ORDERS: QB_ORDERS, QB_BALLOONS: QB_BALLOONS, QB_INKS: QB_INKS, qbMemNew: qbMemNew, qbMemAnswer: qbMemAnswer, qbMemAnswerIt: qbMemAnswerIt, qbBestStop: qbBestStop, qbStopWorth: qbStopWorth, qbRiskNew: qbRiskNew, qbPump: qbPump, qbCollect: qbCollect, qbRiskReport: qbRiskReport, qbFlex: qbFlex, qbRowValue: qbRowValue, qbOptValue: qbOptValue, qbLetters: qbLetters };
