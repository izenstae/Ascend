/* ============================================================
   UI 4h: the evening check-in, which holds the app until it is done.
   When it is due is sb/remind.js (rmCheckAt, rmOwed). From then on a
   sheet covers the whole app, on whatever page you are, with no way
   past it but the three answers. The page underneath stays as it was,
   so a review or a half-written task is still there afterwards.
   It does not come on a device that could not know the check-in was
   done elsewhere (synced, but without the passphrase), or that cannot
   save the answers. A web app cannot cover other apps: outside
   Ascend it is the notifications that ask.
   ============================================================ */
var CI_KEY = "sb-checkin-v1", CI = { key: null, box: null, at: 0, seen: Date.now() };   /* key: the evening the sheet is asking about; seen: when this window last came to the front */
var CI_WAIT = 8000;   /* how long the first sync may take before the sheet comes anyway */
/* kept in this browser: { since: nothing owed from before this, day, draft: an answer half written } */
function ciCfg() { var c = null; try { c = JSON.parse(STORE.get(CI_KEY) || "null"); } catch (e) {} return c && typeof c === "object" ? c : {}; }
function ciKeep(o) { try { STORE.set(CI_KEY, JSON.stringify(Object.assign(ciCfg(), o))); } catch (e) {} }
if (!ciCfg().since) ciKeep({ since: Date.now() });
function ciTime() { return plFmt(rmCheckAt(HUB.plan, HUB.plan.remind, todayKey())); }

/* the three questions, for the page and the sheet alike. What is typed is kept as it is typed */
function ciForm(key, pre, done) {
  var c = ciCfg(), old = Object.assign({}, LIFE.days[key], c.day === key ? c.draft : null), f = el("form"), a = {}, say = el("p", "cisay"); say.setAttribute("role", "alert");
  LIFE_ASK.forEach(function (q) {
    var t = el("textarea"); t.rows = 2; t.maxLength = 1000; t.value = old[q[0]] || ""; a[q[0]] = t; f.appendChild(lifeField(pre + q[0], q[1], t));
    t.oninput = function () { var d = {}; LIFE_ASK.forEach(function (x) { d[x[0]] = a[x[0]].value; }); ciKeep({ day: key, draft: d }); say.textContent = ""; if (f.oncount) f.oncount(); };
  });
  var r = el("div", "row"), s = btn("Save", "go", null); s.type = "submit"; r.appendChild(s); f.appendChild(say); f.appendChild(r);
  f.filled = function () { return LIFE_ASK.filter(function (q) { return a[q[0]].value.trim(); }).length; };
  f.onsubmit = function (e) {
    e.preventDefault(); var d = { at: Date.now() }, gap = LIFE_ASK.filter(function (q) { return !a[q[0]].value.trim(); })[0];
    if (gap) { say.textContent = gap[0] === "slip" ? "One line for each. If nothing slipped, say so." : "One line for each."; a[gap[0]].focus(); return; }
    if (lifeHold) { lifeSave(); return; }
    LIFE_ASK.forEach(function (q) { d[q[0]] = a[q[0]].value.trim(); });
    LIFE.days[key] = d; ciKeep({ day: "", draft: null }); lifeSave(); toast("<b>Checked in.</b> " + (key === todayKey() ? "Good night." : "Now for today."), "goal");
    /* at once: the phone may be put down now, and the notifications still to come have to be called off */
    if (newsCfg().url) remindSend(); if (sync.token && sync.auto) syncNow("check-in"); done();
  };
  return f;
}

/* ---- the sheet ---- */
function ciOwed() { return rmOwed({ S: HUB.plan, set: HUB.plan.remind, days: LIFE.days, today: todayKey(), now: Date.now(), since: ciCfg().since || CI.seen }); }
/* a reason to leave it for a moment: a timed game still running, or a sync that may bring the check-in from another device */
function ciLater() {
  var now = Date.now(); if (qrun && !qrun.over && qrun.end > now && view === "quant") return true;
  return !!sync.token && sync.auto && navigator.onLine !== false && sync.state !== "error" && !(sync.at >= CI.seen) && now - CI.seen < CI_WAIT;
}
function ciLook() {
  if (document.visibilityState === "hidden" || !HUB) return;
  var can = STORE.kind === "local" && !lifeHold && !(sync.token && lifeState() === "locked"), k = can ? ciOwed() : null;
  if (CI.key && k !== CI.key) ciShut();
  if (k && !CI.key && !ciLater()) ciShow(k);
}
/* three summits; the gold line reaches one more with each answer */
var CI_RIDGE = [[0, .1], [.1, .3], [.15, .24], [.25, .55], [.34, .34], [.42, .46], [.56, .76], [.66, .5], [.73, .6], [.86, .97], [1, .6]], CI_TOPS = [.25, .56, .86];
function ciShow(k) {
  var last = k !== todayKey(), was = (LIFE.days[lfAdd(k, -1)] || {}).next, n = lfStreak(LIFE, k), d = el("dialog", "gate"), sky = el("div", "gsky"), inn = el("div", "gin"); CI.key = k; CI.box = d; CI.at = performance.now(); d.id = "gate"; d.setAttribute("aria-labelledby", "gateh");
  sky.setAttribute("aria-hidden", "true");
  sky.innerHTML = skySvg("g1", '<path d="' + skyFill(skyRange(3, 14, .3, 1)) + '"/>') + skySvg("g2", '<path d="' + skyFill(CI_RIDGE) + '"/>') + skySvg("g3", '<path d="' + skyLine(CI_RIDGE) + '"/>') + CI_TOPS.map(function (x) { return '<i style="left:' + 100 * x + "%;bottom:" + 100 * CI_RIDGE.filter(function (p) { return p[0] === x; })[0][1] + '%"></i>'; }).join("");
  inn.innerHTML = '<h1 id="gateh" tabindex="-1" autofocus>' + (last ? "Last night's check-in" : "Tonight's check-in") + "</h1><p>" + (last ? "It is still open from " + lifeDay(k) + ". " : "") + (was ? "The one thing you set yourself: <b>" + esc(was) + "</b>" : n > 1 ? n + " evenings in a row so far." : "One line for each.") + "</p>";
  var f = ciForm(k, "cg_", ciShut); f.className = "lform"; inn.appendChild(f); inn.appendChild(el("p", "gnote", "Ascend opens again when all three are saved."));
  f.oncount = function () { var i = f.filled(); sky.style.setProperty("--up", i ? 100 * CI_TOPS[i - 1] + "%" : "0%"); sky.querySelectorAll("i").forEach(function (x, j) { x.classList.toggle("on", j < i); }); }; f.oncount();
  d.appendChild(sky); d.appendChild(inn);
  /* Escape does not close it, and a browser that closes it all the same gets it back */
  d.addEventListener("cancel", function (e) { e.preventDefault(); }); d.addEventListener("close", function () { if (CI.box === d) d.showModal(); });
  document.body.appendChild(d); document.documentElement.classList.add("gated"); d.showModal(); d.scrollTop = 0;
}
function ciShut() {
  var d = CI.box; if (!d) return; CI.box = CI.key = null; d.close(); d.remove(); document.documentElement.classList.remove("gated");
  t0 += performance.now() - CI.at;   /* a drill underneath did not lose the time */
  if ((view === "home" || view === "goals") && !lifeEditing()) lifeRedraw();
}
/* no shortcut reaches the page underneath */
window.addEventListener("keydown", function (e) {
  if (!CI.box) return; if (e.key === "Escape") e.preventDefault();
  if (!CI.box.contains(e.target)) { e.stopImmediatePropagation(); if (e.key !== "Tab" && !e.metaKey && !e.ctrlKey) e.preventDefault(); }
}, true);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { CI.seen = Date.now(); setTimeout(ciLook, 0); } });
setInterval(ciLook, 1000); setTimeout(ciLook, 0);

/* ---- on the Reminders page: on or off, and when ---- */
function ciSettings(set) {
  var w = el("div"), b = el("button", "rmsw", '<span class="pg" aria-hidden="true">✓</span><span><b>Evening check-in</b><small>At its time, then every ten minutes until it is done, up to three more times. Ascend opens nothing else until you answer. It comes on top of the daily limit.</small></span><i class="sw" aria-hidden="true"></i>');
  b.type = "button"; b.id = "rm_ci"; paint(b, RM_TRACK.check); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", set.ci); b.setAttribute("aria-label", "Evening check-in");
  b.onclick = function () { remindSet(set.ci ? { ci: false } : { ci: true, ciOn: Date.now() }); lifeRedraw("rm_ci"); }; w.appendChild(b); if (!set.ci) return w;
  var g = el("div", "grid2 ciset"), s = lifeSelect([["", "When wind-down starts"], ["set", "At a time I set"]], set.ciAt ? "set" : ""), i = el("input"); i.type = "time"; i.value = set.ciAt || plFmt24(rmCheckAt(HUB.plan, set, todayKey()) % 1440);
  s.onchange = function () { remindSet({ ciAt: s.value ? i.value : "" }); lifeRedraw("rm_when"); }; i.onchange = function () { if (i.value) { remindSet({ ciAt: i.value }); lifeRedraw("rm_time"); } };
  g.appendChild(lifeField("rm_when", "Check-in time", s)); if (set.ciAt) g.appendChild(lifeField("rm_time", "Time", i)); else g.appendChild(el("p", "pnote", "Tonight that is " + ciTime() + ". It moves with your bedtime, and waits for a late practice or game to end."));
  w.appendChild(g); return w;
}
