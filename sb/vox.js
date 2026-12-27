/* ============================================================
   RECORDED VOICES: which sentences are recorded, and drills that ask for them
   The clips are made once by tools/voice/ and kept in voice/<name>/.
   Everything the Swedish and Hebrew courses can say aloud has one. Some
   drills build more sentences than can be recorded, so with the recordings
   present they draw from a fixed set: question n of a drill always
   comes out the same, because its luck starts from n.
   After changing Swedish or Hebrew text or a drill, make the clips again
   (tools/voice/README.md); test/sb_clips.test.js names what is missing.
   ============================================================ */
var VOX_POOL = {
  sv: { svv2: 260, svqn: 220, svtense: 220, svfut: 130, svbiff: 260, svdict: 320, svwrite: 320, svcomp: 130, svnum: 260 },
  he: { henum: 260, heinf: 260, hecomp: 260 }
};

/* the name a text is filed under. Hebrew keeps its points: without them okhel (food) and akhal (he ate) are one word */
function voxKey(text) { return String(text || "").replace(/\s+/g, " ").trim(); }
function voxLuck(n) {
  var a = Math.imul(n + 1, 0x9E3779B1) | 0;
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* question n of a drill's recorded set */
function voxNth(gen, ctx, n) { return gen(Object.assign({}, ctx, { rnd: voxLuck(n) })); }
/* caps.clip(text) says if a recording exists. Without it a drill is exactly as it was */
function voxDrills(c, pool) {
  Object.keys(pool).forEach(function (m) {
    var d = c.drills[m], gen = d.gen;
    d.fresh = gen;
    d.gen = function (ctx) {
      if (!ctx || !ctx.caps || !ctx.caps.clip) return gen(ctx);
      return voxNth(gen, ctx, ((ctx.rnd || Math.random)() * pool[m]) | 0);
    };
  });
}
if (typeof COURSES !== "undefined") Object.keys(VOX_POOL).forEach(function (l) { if (COURSES[l]) voxDrills(COURSES[l], VOX_POOL[l]); });

if (typeof module !== "undefined") module.exports = { VOX_POOL: VOX_POOL, voxKey: voxKey, voxNth: voxNth };
