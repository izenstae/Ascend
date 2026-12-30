/* Every Swedish or Hebrew text the app can say aloud, in the order the course meets it. Used by make.py (as JSON on stdout,
   for the language named: node texts.js he) and by test/sb_clips.test.js, so the recordings and the check always agree on what is needed. */
const vm = require("vm"), fs = require("fs"), path = require("path");
const FILES = ["../src/ease.js", "lang.js", "core.js", "lang_ease.js", "sv_data.js", "sv_read.js", "sv_more.js", "sv_sounds.js", "sv_steps.js", "sv_course.js",
  "he_data.js", "he_data2.js", "he_words.js", "he_read.js", "he_more.js", "he_course.js", "vox.js"];
function load() {
  const ctx = { console, Math, Date }; vm.createContext(ctx);
  FILES.forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "../../sb", f), "utf8").replace(/\nif \(typeof module[\s\S]*$/, ""), ctx, { filename: f }));
  return ctx;
}
function texts(ctx, lang) {
  const c = ctx.COURSES[lang], pool = ctx.VOX_POOL[lang], caps = { tts: true, asr: false }, out = new Map();
  const add = (t, kind) => { const k = ctx.voxKey(t); if (k && !out.has(k)) out.set(k, kind); };
  const said = q => [q.speak, q.speakAfter].forEach(s => s && add(s.text, "drill"));
  const done = {};
  c.stages.forEach(s => s.lessons.forEach(L => {
    (c.words[L.id] || []).concat((L.mode || "").startsWith("words:") ? c.words[L.mode.slice(6)] || [] : []).forEach(w => { add(w.w, "word"); add(w.ex, "example"); });
    (L.blocks || []).forEach(b => { if (b.lang === lang) (b.parts || [b.x]).forEach(x => add(x, "reader")); if (b.t === "verse") add(b.v.text, "reader"); });
    (L.steps || []).forEach(s => (s.ex || []).forEach(e => add(e[0], "word")));
    ctx.modesOf(L).forEach(m => { if (c.drills[m]) drill(m); });
  }));
  Object.keys(c.drills).forEach(drill);
  c.dialogues.forEach(d => d.turns.forEach(t => add(t.bot, "talk")));
  function drill(m) {
    if (done[m]) return; done[m] = 1;
    const gen = c.drills[m].fresh || c.drills[m].gen, mine = new Set();
    if (pool[m]) { for (let i = 0; i < pool[m]; i++) said(ctx.voxNth(gen, { caps }, i)); if (m === lang + "num") for (let i = 0; i <= 100; i++) add(ctx.lgNumberWords(lang, i), "drill"); }
    else for (let i = 0, last = 0, n = 0; i < 12000 && i - last < 400 + 12 * n; i++) {   /* a small drill: every sentence it has */
      const was = out.size, q = ctx.voxNth(gen, { caps }, i); said(q); mine.add(JSON.stringify([q.speak, q.speakAfter])); if (out.size > was || mine.size > n) last = i; n = mine.size;
    }
  }
  return [...out].map(([text, kind]) => ({ text, kind }));
}
module.exports = { load, texts };
if (require.main === module) process.stdout.write(JSON.stringify(texts(load(), process.argv[2] || "sv")));
