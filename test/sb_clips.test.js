/* The recorded Swedish: every text the course can say aloud has a clip, every clip lies inside its pack, and a drill asked
   with the recordings present never lands on a sentence without one. */
const fs = require("fs"), path = require("path"), { load, texts } = require("../tools/voice/texts.js"), { rnd } = require("./steady.js");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("  FAIL " + m); } };
const root = path.join(__dirname, "../voice"), dirs = fs.readdirSync(root);
ok(dirs.length === 1 && /^sv-[0-9a-f]{8}$/.test(dirs[0]), "one folder of recordings: " + dirs);
const dir = path.join(root, dirs[0]), J = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")), ctx = load(), T = texts(ctx);
const has = t => Object.prototype.hasOwnProperty.call(J.clips, ctx.voxKey(t));
const none = T.filter(x => !has(x.text)).map(x => x.text);
ok(!none.length, none.length + " texts have no recording; see tools/voice/README.md. The first: " + none.slice(0, 10).join(" | "));
const packs = Array.from({ length: J.packs }, (_, i) => fs.readFileSync(path.join(dir, String(i).padStart(3, "0") + ".mp3")));
ok(fs.readdirSync(dir).length === J.packs + 1, "no stray files beside the packs");
const bad = Object.keys(J.clips).filter(k => { const [p, a, l] = J.clips[k], b = packs[p]; return !b || a + l > b.length || l < 700 || b[a] !== 0xff || (b[a + 1] & 0xe0) !== 0xe0; });
ok(!bad.length, "each clip is a whole mp3 inside its pack: " + bad.slice(0, 5));
/* as the app asks: every drill at every step, and every word at every box */
const c = ctx.COURSES.sv, r = rnd(77), caps = { tts: true, asr: true, clip: has }, seen = {};
const said = (q, m) => [q.speak, q.speakAfter].forEach(s => { if (s) { (seen[m] = seen[m] || new Set()).add(s.text); ok(has(s.text), m + " says something with no recording: " + s.text); } });
Object.keys(c.drills).forEach(m => { for (let i = 0; i < 400; i++) { const q = ctx.skQuestion("sv:" + m, { caps, rnd: r, box: i % 7, tierOf: () => i % 5 }); said(q, m); ok(ctx.gradeAnswer(q, q.answer, "sv").ok, m + ": the right answer grades right"); } });
Object.values(c.words).flat().forEach(w => { for (let b = 0; b < 8; b++) said(ctx.skQuestion(w.id, { caps, rnd: r, box: b }), "word"); });
Object.keys(ctx.VOX_POOL).forEach(m => ok(seen[m].size > 75, m + " still has many sentences: " + seen[m].size));
/* without recordings (they are still loading) the drills build fresh sentences as before */
const fresh = new Set(); for (let i = 0; i < 1000; i++) fresh.add(c.drills.svv2.gen({ caps: { tts: true }, rnd: r }).answer);
ok(fresh.size > 700, "verb second without recordings is not held to the set: " + fresh.size);
console.log(fails ? fails + " of " + n + " failed" : "all " + n + " passed (" + T.length + " recordings, " + Math.round(packs.reduce((a, b) => a + b.length, 0) / 1e6) + " MB)"); process.exit(fails ? 1 : 0);
