/* Lessons in small cards: every question is sound, every example can be heard, nothing is asked before it is taught, and no course has a "say the rule" card. */
var fs = require("fs"), path = require("path"), load = require("../tools/voice/texts.js").load;
var ctx = load(), c = ctx.COURSES.sv, n = 0, fails = 0;
function ok(x, m) { n++; if (!x) { fails++; console.log("  FAIL " + m); } }
var dir = path.join(__dirname, "..", "voice"), clips = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).filter(function (x) { return /^sv/.test(x); })[0], "index.json"), "utf8")).clips;
var caps = { tts: true }, no = function () { return false; };
c.lessonList.forEach(function (L, i) {
  if (!ctx.passable(L)) return;
  ok(L.steps || L.vocab || L.reading || ["sv_dict", "sv_write"].indexOf(L.id) >= 0, L.id + " is taught in small cards");
  (L.steps || []).forEach(function (s, k) {
    var at = L.id + " card " + (k + 1);
    ok(s.h && (s.x || "").length < 260, at + " says one short thing"); ok(!s.d || c.drills[s.d], at + " names a drill");
    (s.ex || []).forEach(function (e) { ok(clips[e[0]], at + " can be heard: " + e[0]); ok(!e[2] || e[0].indexOf(e[2]) >= 0, at + " lights up a part of " + e[0]); });
    (s.q || []).forEach(function (q) { var o = [q[1]].concat(q[2]); ok(o.length > 1 && o.every(function (x, j) { return x && o.indexOf(x) === j; }), at + " options: " + q[0]); });
  });
  /* a student who has only come this far meets no word from later on, in a checkpoint or a review */
  if (L.mode === "quiz" || L.reading || !L.layer) return;
  for (var k = 0; k < 25; k++) { var q = ctx.cpQuestion(c, L, { caps: caps, n: k, passed: no, tierOf: function () { return 1 + k % 4; } }); ok(L.vocab || !ctx.lgUntaught(c, q, i, no).length, L.id + " asks only what is taught: " + q.question + " / " + q.answer); }
});
/* the sound mixes ask only about letters met so far */
for (var k = 0; k < 300; k++) { var q = c.drills.svletter.gen({ caps: caps, rnd: Math.random, passed: function (l) { return l === "sv_s1"; } }); ok(!/_/.test(q.question) || q.options.every(function (o) { return "åäö".indexOf(o) >= 0; }), "after Å, Ä and Ö the mix stays on them: " + q.options); }
/* no course has a card to recite */
Object.keys(ctx.COURSES).forEach(function (id) { var C = ctx.COURSES[id]; C.lessonList.forEach(function (L) { ctx.lessonSkillIds(C, L).forEach(function (s) { ok(ctx.skInfo(s).kind !== "rule", s + " is no card to recite"); }); if (!ctx.checksOf(L).length) ok(!ctx.skInfo("rule:" + id + ":" + L.id), "an old card of " + L.id + " leaves the schedule"); }); });
console.log("lang steps: " + (n - fails) + "/" + n + " passed"); if (fails) process.exit(1);
