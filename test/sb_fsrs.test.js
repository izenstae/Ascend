/* Personal review timing: the FSRS formulas, replaying an item's log, and the comparison with the usual gaps (sb/fsrs.js). */
process.env.TZ = "America/Chicago";
var F = require("../sb/fsrs.js"), R = require("../src/revlog.js"), S = require("../src/srs.js"), n = 0, fails = 0, D = S.SRS_DAYS;
function ok(c, m) { n++; if (!c) { fails++; console.log("  FAIL " + m); } }
var near = function (a, b, t) { return Math.abs(a - b) <= t; };
/* ---- the FSRS formulas ---- */
ok(near(F.fsRecall(0, 10), 1, 1e-9) && near(F.fsRecall(10, 10), 0.9, 1e-9), "stability is the day recall reaches 90%"); ok(F.fsGap(10, 0.9) === 10 && F.fsGap(10, 0.95) < 10 && F.fsGap(10, 0.8) > 10, "a higher target means a shorter gap"); ok(F.fsGap(0.1, 0.9) === 1 && F.fsGap(1e5, 0.9) === F.FS_MAX, "a day at least, a year at most");
ok(F.fsKeep(null) === 0.9 && F.fsKeep(80) === 0.8 && F.fsKeep(99) === 0.9, "the target is 90%, or 80 to 95");
var m = F.fsStep(null, 3, 0); ok(near(m.S, 3.173, 1e-9), "a new item answered right"); var good = F.fsStep(m, 3, 3), hard = F.fsStep(m, 2, 3), miss = F.fsStep(m, 1, 3); ok(good.S > hard.S && hard.S > m.S && miss.S < m.S, "right grows it, a hint less, a miss shrinks it"); ok(miss.D > m.D && good.D <= m.D + 0.01, "a miss makes it harder"); ok(F.fsStep(m, 3, 10).S > good.S, "a longer gap survived is worth more");
var row = function (day, gap, right, box, hint) { return [day, gap, right, 20, 600, box, hint || 0]; }; ok(F.fsNext([], D, 0.9) === null, "no log, no opinion: the usual gap stays"); ok(near(F.fsNext([row(100, 16, 1, 4)], D, 0.9), 45, 25) && F.fsNext([row(100, 16, 1, 4)], D, 0.9) > 16, "an item from before the log starts from its box");
/* ---- the comparison ---- */
var L = R.rlNew(), s = 11, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (var i = 0; i < 200; i++) { var a = [row(100, -1, 1, 0)], m1 = F.fsStep(null, 3, 0), day = 100; [2, 6, 14].forEach(function (g, j) { var y = rnd() < F.fsRecall(g, m1.S) ? 1 : 0; day += g; a.push(row(day, g, y, [1, 6, 6][j])); m1 = F.fsStep(m1, y ? 3 : 1, g); }); L.r["sv:w:" + i] = a; } L.r["math250:span"] = [row(100, 5, 0, 2), row(105, 5, 0, 1)];
var C = F.fsCompare(L, D, function (id) { return id.indexOf("sv:") === 0; }); ok(C.n === 600 && C.fair, "every answer a day or more after the last, on words only"); ok(C.better === "fs" && Math.abs(C.fs.off) < 4, "a memory that follows the model is predicted better by it: " + JSON.stringify([C.fs, C.box])); var C0 = F.fsCompare(R.rlNew(), D, function () { return true; }); ok(C0.n === 0 && !C0.fair && C0.better === null, "nothing logged, nothing claimed");
console.log("fsrs: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
