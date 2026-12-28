/* ============================================================
   REMINDERS: what your phone is told, and when
   The model, with no screen and no network in it. From the calendar,
   the tasks and the economic calendar it makes the reminders of the
   next days:
     { id, kind, day, at, exp, title, body, go }
   kind: "today" and "eve" (deadlines), "show" (a goal scored by days, only while it is not met), "bed" (wind-down), "econ", and
   "check" (the evening check-in, which comes on top of the limit and
   is repeated until it is done).
   At most `max` a day, the most useful first, in that order. Never
   while you sleep, and never during a class, practice or a game: one
   that would land there comes just before it instead.
   Messages are locked here for each device (rmLock), so nothing the
   connector or a push service sees can be read.
   ============================================================ */
var RM_DAYS = 14, RM_KINDS = ["today", "eve", "show", "bed", "econ"], RM_EVE = 18 * 60, RM_PAD = 768, RM_NAG = [0, 10, 20, 30];   /* RM_NAG: minutes after the check-in is due that it is asked for */
function rmFn(name, file) { return typeof globalThis[name] === "function" ? globalThis[name] : require(file)[name]; }
/* the settings, with every gap filled: { due, bed, econ, show, max, ci, ciAt, ciOn }. show: a goal scored by days is not met yet, off until it is switched on; ci: the check-in is asked for and holds the app; ciAt: its time ("21:30"), or "" for when wind-down starts; ciOn: when it was last switched on */
function rmSet(x) { x = x && typeof x === "object" ? x : {}; return { due: x.due !== false, bed: x.bed !== false, econ: x.econ !== false, show: x.show === true, max: Math.max(1, Math.min(6, Math.round(+x.max) || 3)), ci: x.ci !== false, ciAt: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.ciAt) ? x.ciAt : "", ciOn: +x.ciOn || 0 }; }
/* a minute of a day as a moment. The clock counts, so a day with a clock change stays right */
function rmAt(k, m) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 0, Math.round(m)).getTime(); }
/* the moment nearest before `want` that is free: before whatever is on then, else after it. null when neither is between lo and hi */
function rmSlot(busy, want, lo, hi) {
  var t = Math.min(want, hi), n, b; if (t < lo) t = lo;
  function on(m) { return busy.filter(function (x) { return m > x.f - 5 && m < x.t; })[0]; }
  for (n = 0; n < 20 && (b = on(t)); n++) t = b.f - 10;
  if (t >= lo) return t;
  for (t = Math.max(lo, Math.min(want, hi)), n = 0; n < 20 && (b = on(t)); n++) t = b.t + 5;
  return t <= hi ? t : null;
}
/* the minute of day k when its check-in is due: the time you set (one before 5 am belongs to the evening before), or when wind-down starts.
   One that would fall in a practice, a class or a game waits for its end */
function rmCheckAt(S, set, k) {
  var nt = rmFn("plNight", "./planner.js"), busyOn = rmFn("plBusy", "./planner.js"), wd = rmFn("plKeyDate", "./planner.js")(k).getDay(), at = rmSet(set).ciAt, n = nt(S, wd, k), t = n.bed > n.end ? n.end : n.bed - 30;
  if (at) { t = +at.slice(0, 2) * 60 + +at.slice(3); if (t < 300) t += 1440; }
  busyOn(S, wd, k).slice().sort(function (a, b) { return a.f - b.f; }).forEach(function (b) { if (t > b.f - 5 && t < b.t) t = b.t + 5; });
  return t;
}
/* the day whose check-in is owed at this moment, or null. Last night's is owed until it is done or tonight's takes its place; nothing from before `since` is.
   o: { S, set, days: the check-ins so far, today, now, since } */
function rmOwed(o) {
  var set = rmSet(o.set), last = rmFn("plKeyAdd", "./planner.js")(o.today, -1), k, at; if (!set.ci) return null;
  if (o.now >= rmAt(o.today, rmCheckAt(o.S, set, o.today)) - 10000) return o.days[o.today] ? null : o.today;   /* a phone's notification can be a few seconds early */
  k = last; at = rmAt(k, rmCheckAt(o.S, set, k));
  return o.now >= at && at >= Math.max(o.since || 0, set.ciOn) && !o.days[k] ? k : null;
}
/* "Bed by 10:30pm. First tomorrow: STAT 455 at 10am." */
function rmBedText(S, k, bed) {
  var next = rmFn("plKeyAdd", "./planner.js")(k, 1), fmt = rmFn("plFmt", "./planner.js"), first = rmFn("plBusy", "./planner.js")(S, rmFn("plKeyDate", "./planner.js")(next).getDay(), next).filter(function (b) { return b.f >= 180; })[0];
  return "Bed by " + fmt(bed) + "." + (first ? " First tomorrow: " + rmCut(first.n, 50) + " at " + fmt(first.f) + "." : "");
}
/* the notifications for one evening's check-in. `cap` is the day the connector counts each under: one of its own, so the daily limit
   neither drops it nor is used up by it */
function rmCheckNotes(S, set, k, nags) {
  var wd = rmFn("plKeyDate", "./planner.js")(k).getDay(), nt = rmFn("plNight", "./planner.js")(S, wd, k), busy = rmFn("plBusy", "./planner.js")(S, wd, k), t = rmCheckAt(S, set, k);
  return RM_NAG.slice(0, nags ? RM_NAG.length : 1).filter(function (n) { return !n || t + n < nt.bed && !busy.some(function (b) { return t + n > b.f - 5 && t + n < b.t; }); }).map(function (n, i) {
    return { id: "check" + i + ":" + k, kind: "check", day: k, cap: "c" + i + k.slice(3), nag: i, at: rmAt(k, t + n), exp: rmAt(k, i ? t + n + 9 : Math.max(t + 60, nt.bed + 30)),
      title: i ? "Your check-in is still waiting" : "Time for tonight's check-in", body: i ? "Three lines, about two minutes. Ascend stays closed until it is done." : "What went well, what slipped, and the one thing for tomorrow." + (rmSet(set).bed && t < nt.bed ? " " + rmBedText(S, k, nt.bed) : ""), go: "#/goals/checkin" };
  });
}
function rmCut(s, n) { s = String(s).replace(/\s+/g, " ").trim(); var c = Array.from(s); return c.length > n ? c.slice(0, n - 1).join("").trim() + "…" : s; }
function rmName(d) { return rmCut(String(d.n).replace(/\s*[-–:(]?\s*(is )?due\)?$/i, "") || d.n, 60); }
/* "Tomorrow: Essay", or "Tomorrow: 3 deadlines" with their names below */
function rmDueText(word, L, fmt) {
  var when = function (d) { return d.ad ? "" : (d.type === "exam" || d.type === "quiz" ? "at " : "due ") + fmt(d.min); };
  if (L.length === 1) return [word + ": " + rmName(L[0]), L[0].ad ? "Due by the end of the day." : when(L[0]).replace(/^./, function (c) { return c.toUpperCase(); }) + "."];
  return [word + ": " + L.length + " deadlines", rmCut(L.map(function (d) { return rmName(d) + (d.ad ? "" : ", " + when(d)); }).join("\n").replace(/\n/g, "; "), 170)];
}
/* o: { S: the planner's settings, todos: open to-dos that are deadlines [{ text, due }], econ: [{ id, at, out, v }], names: { id: { n, big } }, set, now, today, did: { day: true } for check-ins already done,
   show(day): what a goal scored by days still needs then, [title, body, link], or null when nothing is left }.
   Returns every reminder from `now` on, soonest first. The limit is taken over whole days, so what already went today counts */
function rmPlan(o) {
  var night = rmFn("plNight", "./planner.js"), busyOn = rmFn("plBusy", "./planner.js"), dues = rmFn("plDeadlines", "./planner.js"), add = rmFn("plKeyAdd", "./planner.js"), date = rmFn("plKeyDate", "./planner.js"), fmt = rmFn("plFmt", "./planner.js");
  var S = o.S, set = rmSet(o.set), out = [], by = {}, did = o.did || {}, checks = [], done = S.dueDone || {};
  if (set.due) {
    dues(S, o.today, RM_DAYS + 2).filter(function (d) { return !done[d.id]; }).concat(o.todos.map(function (t) { return { n: t.text, key: t.due, min: 1439, ad: true, type: "task" }; })).forEach(function (d) { (by[d.key] = by[d.key] || []).push(d); });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.min - b.min || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0); }); });
  }
  /* from yesterday: a check-in set for after midnight belongs to the evening before */
  if (set.ci) for (var c = -1, ck = add(o.today, -1); c < RM_DAYS; c++, ck = add(ck, 1)) if (!did[ck]) checks = checks.concat(rmCheckNotes(S, set, ck, c < 7));
  for (var i = 0, k = o.today; i < RM_DAYS; i++, k = add(k, 1)) {
    var wd = date(k).getDay(), nt = night(S, wd, k), busy = busyOn(S, wd, k), next = add(k, 1), day = [], lo = nt.start + 15;
    var put = function (kind, id, t, exp, text, go) { if (t != null) day.push({ id: id, kind: kind, day: k, at: rmAt(k, t), exp: exp, title: text[0], body: text[1], go: go }); };
    var T = by[k] || [], E = by[next] || [];
    if (T.length) {
      /* something with an hour: three hours before, and with time left before the evening ends. All day: in the morning */
      var want = Math.min.apply(null, T.map(function (d) { return d.ad ? lo + 15 : Math.min(d.min - 180, nt.end - 120); })), last = Math.max.apply(null, T.map(function (d) { return d.min; }));
      put("today", "today:" + k, rmSlot(busy, want, lo, Math.max(lo, Math.min(last - 30, nt.end))), rmAt(k, Math.max(lo + 60, last)), rmDueText("Today", T, fmt), "#/tasks");
    }
    if (E.length) put("eve", "eve:" + k, rmSlot(busy, RM_EVE, lo, nt.end - 30), rmAt(k, nt.bed), rmDueText("Tomorrow", E, fmt), "#/tasks");
    /* an hour and a half before wind-down, so there is time to do it, and never in it */
    var need = set.show && o.show ? o.show(k) : null; if (need) put("show", "show:" + k, rmSlot(busy, nt.end - 90, lo, nt.end - 20), rmAt(k, nt.end), [rmCut(need[0], 60), rmCut(need[1], 150)], need[2]);
    if (set.bed && nt.bed > nt.end) {
      var t = nt.end; busy.forEach(function (b) { if (t > b.f - 5 && t < b.t) t = b.t + 5; });
      /* the check-in at the same moment says it already */
      if (t < nt.bed && !(set.ci && !did[k] && Math.abs(rmCheckAt(S, set, k) - t) < 20)) put("bed", "bed:" + k, t, rmAt(k, nt.bed + 30), ["Time to wind down", rmBedText(S, k, nt.bed)], "#/home");
    }
    if (set.econ) {
      var at = {}; o.econ.forEach(function (e) { var N = o.names[e.id]; if (N && N.big && !e.out && e.at >= rmAt(k, 0) && e.at < rmAt(next, 0)) (at[e.at] = at[e.at] || []).push(e); });
      Object.keys(at).forEach(function (a) {
        var L = at[a], d = new Date(+a), m = d.getHours() * 60 + d.getMinutes(), v = L.length === 1 && L[0].v && L[0].v[0]; if (m - 1 < lo) return;   /* out before you are up: the News page has it */
        var s = rmSlot(busy, m - 10, lo, m - 1); if (s == null) return;
        put("econ", "econ:" + a, s, +a, [L.map(function (e) { return o.names[e.id].n; }).join(" and ") + " at " + fmt(m), v ? v[0] + ": " + v[1] + " last time." : "The figures show in Ascend once they are out."], L.length === 1 ? "#/world/e/" + L[0].id : "#/world/calendar");
      });
    }
    day.sort(function (a, b) { return RM_KINDS.indexOf(a.kind) - RM_KINDS.indexOf(b.kind) || a.at - b.at; });
    out = out.concat(day.slice(0, set.max));
  }
  return out.concat(checks).filter(function (r) { return r.at > o.now; }).sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); });
}

/* what a phone is sent: Apple's declarative form, which iOS shows by itself; other browsers read the same text in site/sw.tpl.js */
function rmNote(r, base) { return JSON.stringify({ web_push: 8030, notification: { title: r.title, body: r.body, lang: "en-US", tag: r.id, navigate: base + (r.go || "#/home") } }); }
function rmB64(b) { var s = ""; new Uint8Array(b).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function rmBytes(s) { return Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); }
function rmJoin() { var n = 0, i, o; for (i = 0; i < arguments.length; i++) n += arguments[i].length; o = new Uint8Array(n); for (n = i = 0; i < arguments.length; i++) { o.set(arguments[i], n); n += arguments[i].length; } return o; }
/* lock one message for one device (RFC 8291). Every message is filled up to the same length, so its size says nothing either.
   fixed: { salt, pair, pad }, for the standard's own example in the tests */
async function rmLock(dev, text, fixed) {
  var E = new TextEncoder(), C = crypto.subtle, ua = rmBytes(dev.p256dh), curve = { name: "ECDH", namedCurve: "P-256" };
  var pair = fixed ? fixed.pair : await C.generateKey(curve, true, ["deriveBits"]), salt = fixed ? fixed.salt : crypto.getRandomValues(new Uint8Array(16)), pub = new Uint8Array(await C.exportKey("raw", pair.publicKey));
  var shared = await C.deriveBits({ name: "ECDH", public: await C.importKey("raw", ua, curve, false, []) }, pair.privateKey, 256);
  async function hkdf(ikm, s, info, n) { return new Uint8Array(await C.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s, info: info }, await C.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8)); }
  var ikm = await hkdf(shared, rmBytes(dev.auth), rmJoin(E.encode("WebPush: info\0"), ua, pub), 32), cek = await hkdf(ikm, salt, E.encode("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(ikm, salt, E.encode("Content-Encoding: nonce\0"), 12);
  var msg = E.encode(text), full = new Uint8Array(fixed ? msg.length + 1 : Math.ceil((msg.length + 1) / RM_PAD) * RM_PAD); full.set(msg); full[msg.length] = 2;
  var box = new Uint8Array(await C.encrypt({ name: "AES-GCM", iv: nonce }, await C.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), full));
  return rmB64(rmJoin(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, box));
}

if (typeof module !== "undefined") module.exports = { rmSet: rmSet, rmCheckAt: rmCheckAt, rmOwed: rmOwed, rmPlan: rmPlan, rmSlot: rmSlot, rmNote: rmNote, rmLock: rmLock, rmAt: rmAt, rmB64: rmB64, rmBytes: rmBytes };
