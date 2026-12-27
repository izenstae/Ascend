/* ============================================================
   UI 1b: recorded voices (see sb/vox.js)
   The clips lie joined in packs of about 400 KB. A pack is fetched when a word in it is first played and kept in a cache
   of its own, which a new build of the app leaves alone; once the course is in use the rest follow, so it all works offline.
   VOX_DIRS is written by build.js: { sv: "voice/sv-<hash>" }. New recordings get a new folder, so a kept file never goes stale.
   ============================================================ */
var VOX_CACHE = "ascend-voice", vox = {}, voxCtx = null, voxNow = null, voxTurn = 0;

function voxStore() { try { return window.caches ? caches.open(VOX_CACHE).catch(function () { return null; }) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
/* a file from the cache, or from the site and then kept. A full storage only means it is not kept */
function voxFile(url) {
  return voxStore().then(function (c) {
    return (c ? c.match(url) : Promise.resolve(null)).then(function (hit) {
      return hit || fetch(url).then(function (r) {
        if (!r.ok) throw new Error("voice " + r.status);
        return c ? c.put(url, r.clone()).then(function () { return r; }, function () { return r; }) : r;
      });
    });
  });
}
function voxLoad(lang) {
  var v = vox[lang];
  if (!VOX_DIRS[lang] || (v && (v.clips || v.busy))) return;
  v = vox[lang] = { dir: VOX_DIRS[lang], clips: null, packs: 0, mem: [], busy: true };
  voxFile(v.dir + "/index.json").then(function (r) { return r.json(); }).then(function (j) {
    v.clips = j.clips; v.packs = j.packs; v.busy = false;
    if (courseLessonsPassed(COURSES[lang]) > 0) setTimeout(function () { voxKeep(v); }, 8000);
    /* recordings this version no longer uses */
    voxStore().then(function (c) { if (c) c.keys().then(function (ks) { ks.forEach(function (k) { if (k.url.indexOf("/voice/" + lang + "-") >= 0 && k.url.indexOf("/" + v.dir + "/") < 0) c.delete(k); }); }); });
  }).catch(function () { v.busy = false; });
}
function voxInit() {
  var all = function () { Object.keys(VOX_DIRS).forEach(voxLoad); };
  all(); window.addEventListener("online", function () { all(); Object.keys(vox).forEach(function (l) { if (vox[l].wanted) voxKeep(vox[l]); }); });
  /* iPhone and iPad let a page make sound only after a touch, so the player is opened on the first one and woken on later ones */
  ["pointerdown", "touchend", "keydown"].forEach(function (k) { document.addEventListener(k, voxWake, { capture: true, passive: true }); });
}
function voxWake() {
  try {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!voxCtx) voxCtx = new A();
    if (voxCtx.state !== "running") { var p = voxCtx.resume(); if (p && p.catch) p.catch(function () {}); }
  } catch (e) {}
}
/* the packs not on this device yet, one after the other */
function voxKeep(v) {
  v.wanted = true;
  if (v.keeping || !v.clips || !window.caches || navigator.onLine === false || (navigator.connection && navigator.connection.saveData)) return;
  v.keeping = true; var i = 0;
  (function next() {
    if (i >= v.packs) { v.keeping = v.wanted = false; return; }
    voxFile(voxPackUrl(v, i++)).then(next, function () { v.keeping = false; });
  })();
}
function voxPackUrl(v, n) { return v.dir + "/" + ("00" + n).slice(-3) + ".mp3"; }
function voxPack(v, n) {
  var m = v.mem.filter(function (x) { return x.n === n; })[0];
  if (!m) {
    m = { n: n, data: voxFile(voxPackUrl(v, n)).then(function (r) { return r.arrayBuffer(); }) };
    m.data.catch(function () { v.mem = v.mem.filter(function (x) { return x !== m; }); });
    v.mem.push(m); if (v.mem.length > 6) v.mem.shift();
  }
  return m.data;
}
function voxHas(lang, text) { var v = vox[lang]; return !!(v && v.clips && Object.prototype.hasOwnProperty.call(v.clips, voxKey(text))); }
function voxStop() { voxTurn++; if (voxNow) { try { voxNow.stop(); } catch (e) {} voxNow = null; } }
/* the ring switch mutes page sounds on iPhone; asked for as playback, a clip is heard like the device's own voice is */
function voxSession(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }
/* plays the recording of a text. otherwise(): when it cannot be had (offline before it was kept) */
function voxPlay(lang, text, otherwise) {
  if (!voxHas(lang, text) || !(window.AudioContext || window.webkitAudioContext)) return false;
  var v = vox[lang], at = v.clips[voxKey(text)], turn;
  voxStop(); turn = voxTurn; voxWake();
  voxPack(v, at[0]).then(function (b) { return voxCtx.decodeAudioData(b.slice(at[1], at[1] + at[2])); }).then(function (a) {
    /* before the first touch the player stays shut: then say nothing, rather than all of it at once later */
    return Promise.race([voxCtx.state === "running" ? Promise.resolve() : voxCtx.resume(), new Promise(function (z) { setTimeout(z, 500); })]).then(function () {
      if (turn !== voxTurn || voxCtx.state !== "running") return;
      voxSession("playback");
      var s = voxNow = voxCtx.createBufferSource(); s.buffer = a; s.connect(voxCtx.destination);
      s.onended = function () { if (voxNow === s) { voxNow = null; voxSession("auto"); } };
      s.start(); v.played = (v.played || 0) + 1; voxKeep(v);
    });
  }).catch(function () { if (turn === voxTurn) otherwise(); });
  return true;
}
