/* The small questions under the lessons of MATH 250, STAT 455, Quant, Series 63 and poker. */
var vm = require("vm"), fs = require("fs"), path = require("path"), n = 0, fails = 0;
function ok(x, m) { n++; if (!x) { fails++; console.log("  FAIL " + m); } }
function load(files) { var c = vm.createContext({ console: console }); files.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\nif ?\(typeof module[\s\S]*$/, ""), c, { filename: f }); }); return c; }
function sound(id, list) {
  ok(list.length >= 3, id + " has at least three questions");
  list.forEach(function (k) {
    var o = [k[1]].concat(k[2]);
    ok(k[0] && k[1] && k[3] && o.length >= 2 && o.every(function (x, i) { return x && o.indexOf(x) === i; }), id + " is well formed: " + k[0]);
    ok(!/\u2014/.test(k.join(" ")), id + " has no em-dash");
    o.concat(k[0], k[3]).forEach(function (t) { ok((t.match(/\\\(/g) || []).length === (t.match(/\\\)/g) || []).length, id + " closes its math: " + t); ok(!/[a-z]<[a-z]/.test(t), id + " has no bare <: " + t); });
  });
}
var H = load(["src/ease.js", "sb/lang.js", "sb/core.js", "sb/checks.js", "sb/school.js", "sb/la_drills.js", "sb/la_course1.js", "sb/la_course2.js", "sb/st_drills.js", "sb/st_course.js", "sb/quant.js", "sb/quant_drills.js", "sb/quant_course.js", "sb/s63_drills.js", "sb/s63.js", "sb/s63_course.js"]), used = {};
["math250", "stat455", "quant", "s63"].forEach(function (cid) {
  var c = H.COURSES[cid];
  c.lessonList.forEach(function (L) {
    if (!H.passable(L) || L.mode === "mixed") return;
    used[L.id] = 1; ok(H.CHECKS[L.id], L.id + " has small questions"); if (!H.CHECKS[L.id]) return;
    sound(L.id, H.CHECKS[L.id]);
    var id = "rule:" + cid + ":" + L.id; ok(H.lessonSkillIds(c, L).indexOf(id) >= 0, id + " is on the schedule");
    var q = H.skQuestion(id, { rnd: Math.random }); ok(q.kind === "choice" && H.gradeAnswer(q, q.answer).ok && q.options.indexOf(q.answer) >= 0, id + " asks a choice");
  });
});
Object.keys(H.CHECKS).forEach(function (id) { ok(used[id], "questions for a lesson that is not there: " + id); });
var P = load(["src/lessons.js", "src/course.js", "src/lessons2.js", "src/path.js", "src/checks.js"]), ids = {};
P.LESSONS.forEach(function (L) { ids[L.id] = 1; if (L.mode === "none") return; if (L.blocks.some(function (b) { return b.t === "key"; })) ok(P.PK_CHECKS[L.id], "poker " + L.id + " has small questions"); if (P.PK_CHECKS[L.id]) sound("poker " + L.id, P.PK_CHECKS[L.id]); });
Object.keys(P.PK_CHECKS).forEach(function (id) { ok(ids[id], "poker questions for a lesson that is not there: " + id); });
console.log("checks: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
