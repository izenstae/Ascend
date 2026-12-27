/* ============================================================
   UI 3b: the sky and the mountain every page opens on.
   #sky lies behind the top of the page: a sky that follows the
   clock, two far ranges, and in front a ridge drawn from the
   page's own numbers (thirty mornings of recovery, a year of the
   S&P 500, a course's stages). The gold line is always what has
   been climbed. Today draws its own ridge from the day's plan and
   Skills its own range (drawDayStrip, drawRange); here they only
   get the sky.
   ============================================================ */
/* sunrise and sunset to the quarter hour or so, for the middle of the northern hemisphere: enough to colour a sky */
function skySun(t) {
  var d = new Date(t), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), dec = -23.44 * Math.cos(2 * Math.PI * (doy + 10) / 365) * Math.PI / 180;
  var h = Math.acos(Math.max(-1, Math.min(1, -Math.tan(43 * Math.PI / 180) * Math.tan(dec)))) * 720 / Math.PI;
  var std = Math.max(new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), new Date(d.getFullYear(), 6, 1).getTimezoneOffset()), noon = 720 + std - d.getTimezoneOffset();
  return { up: noon - h, down: noon + h };
}
function skyPhase(t) { var s = skySun(t), m = nowMinutes(t); return m < s.up - 50 || m > s.down + 50 ? "night" : m < s.up + 55 ? "dawn" : m > s.down - 55 ? "dusk" : "day"; }
/* a range that is the same on every draw. n points, heights from lo to hi */
function skyRange(seed, n, lo, hi) { var p = []; for (var i = 0; i <= n; i++) { var v = Math.abs(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1; p.push([i / n, lo + (hi - lo) * (i % 2 ? .55 + .45 * v : .4 * v)]); } return p; }
/* points (x and height, both 0 to 1) to an SVG path that is closed along the bottom, in a 1000 by 100 box stretched to fit */
function skyLine(p) { return p.map(function (q, i) { return (i ? "L" : "M") + (q[0] * 1000).toFixed(1) + " " + (100 - 100 * q[1]).toFixed(2); }).join(""); }
function skyFill(p) { return skyLine(p) + "L1000 101L0 101Z"; }
/* the shaded side of each summit, as in the logo: light on the left face, shade on the right */
function skyShade(p) {
  var d = ""; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i]; if (b[1] >= a[1] - .02) continue; var k = Math.min(.035, (b[0] - a[0]) * .3); d += "M" + (a[0] * 1000).toFixed(1) + " " + (100 - 100 * a[1]).toFixed(2) + "L" + (b[0] * 1000).toFixed(1) + " " + (100 - 100 * b[1]).toFixed(2) + "L" + ((a[0] + k) * 1000).toFixed(1) + " " + (100 - 100 * Math.max(0, b[1] - .06)).toFixed(2) + "Z"; }
  return d;
}
function skySvg(cls, inner) { return '<svg class="' + cls + '" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">' + inner + "</svg>"; }
/* numbers in order to a ridge; at most n points, so a year of prices still reads as a mountain */
function skyFrom(v, n) {
  v = v.filter(function (x) { return x != null && isFinite(x); }); if (v.length < 4) return null;
  n = n || 40; if (v.length > n) { var s = []; for (var i = 0; i < n; i++) s.push(v[Math.round(i * (v.length - 1) / (n - 1))]); v = s; }
  var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v); if (hi - lo < 1e-9) return null;
  return v.map(function (x, i) { return [i / (v.length - 1), .24 + .7 * (x - lo) / (hi - lo)]; });
}
function skyStudy(days) { var v = [], now = Date.now(); for (var i = days - 1; i >= 0; i--) v.push(Math.round(((plog[dayKey(now - i * SRS_DAY)] || {}).s || 0) / 60)); return skyFrom(v, days); }
/* what this page's ridge is made of: { pts, say } or { peaks } */
function skyData(parts) {
  var p, r = null;
  if (view === "health" || view === "recovery") {
    var D = healthAll().days, k = parts[1] === "sleep" ? "slept" : parts[1] === "training" ? "strain" : "rec"; p = skyFrom(Object.keys(D).sort().slice(-30).map(function (d) { return D[d][k]; }));
    if (p) r = { pts: p, say: { slept: "Hours slept, last 30 nights", strain: "Day strain, last 30 days", rec: "Your recovery, last 30 mornings" }[k] };
  } else if (view === "world") {
    var W = worldNow(), q = W && (W.quotes.filter(function (x) { return x.id === "spx"; })[0] || W.quotes[0]); p = q && q.h ? skyFrom(q.h.map(function (h) { return h[1]; }), 48) : null;
    if (p) r = { pts: p, say: (q.id === "spx" ? "The S&P 500" : q.id === "y10" ? "The 10-year Treasury yield" : "The market") + ", the past year" };
  } else if (view === "finances") {
    p = skyFrom(Object.keys(LIFE.books).sort().map(function (m) { var b = LIFE.books[m]; return (b.cash || 0) + (b.inv || 0) + (b.own || 0) - (b.owed || 0); })); if (p) r = { pts: p, say: "Net worth, month by month" };
  } else if (view === "calendar") {
    p = skyFrom(weekPlan(Date.now()).rows.map(function (x) { return x.plan.blocks.reduce(function (a, b) { return a + (b.deferred ? 0 : b.min); }, 0); })); if (p) r = { pts: p, say: "Study planned, the next seven days" };
  } else {
    var c = view === "c" ? COURSES[parts[1]] : null;
    if (c && c.stages) return { peaks: c.stages.map(function (S, i) { return { k: null, f: stageDone(c, S) / Math.max(1, S.lessons.length), h: .42 + .5 * i / Math.max(1, c.stages.length - 1) }; }) };
  }
  if (!r) { p = skyStudy(28); if (p) r = { pts: p, say: "Minutes studied, last four weeks" }; }
  return r || { pts: skyRange(7, 12, .2, .8), say: "" };
}
/* one summit: a light face, a shaded face, and in gold how far up it you are (from above the snow at its foot) */
function peakSvg(f) {
  f = Math.max(0, Math.min(1, f)); if (f) f = .16 + .84 * f; var x = 46 * f, y = 100 - 97 * f;
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="pf" d="M0 100L46 3L100 100Z"/><path class="ps" d="M46 3L100 100H60L52 62L58 44Z"/>' + (f > .01 ? '<path class="pr" d="M0 100L' + x.toFixed(1) + " " + y.toFixed(1) + '"/>' : "") + "</svg>";
}
function skyPeaks(list) { return '<div class="peaks">' + list.map(function (q) { return '<i class="peak' + (q.f >= 1 ? " top" : q.f > 0 ? " on" : "") + '" style="height:' + Math.round(100 * q.h) + '%">' + peakSvg(q.f) + "</i>"; }).join("") + "</div>"; }

var skyWatch = null, SKY_HEADS = ".vhead,.chead.flood,.rhead.flood,.pmhead,.rmhero,.skyhead";
function drawSky(main, parts) {
  var s = $("sky"); if (!s) { s = el("div", "sky"); s.id = "sky"; s.setAttribute("aria-hidden", "true"); document.body.insertBefore(s, document.body.firstChild); }
  if (skyWatch) { skyWatch.disconnect(); skyWatch = null; }
  var head = [].filter.call(main.querySelectorAll(SKY_HEADS), function (h) { return !h.hidden; })[0], now = Date.now();
  if (head && head.parentNode !== main && !head.parentNode.classList.contains("reader") && !head.parentNode.classList.contains("m340")) head = null;
  if (view === "polymath" && window.innerWidth <= 760) head = null;   /* its first screen is made to fit a phone whole */
  document.body.classList.toggle("nosky", !head); if (!head) { s.hidden = true; return; }
  s.hidden = false; s.className = "sky t-" + skyPhase(now); head.classList.add("onsky");
  var own = head.querySelector(".day,.range"), slim = !own && (head.classList.contains("slim") || head.classList.contains("rhead")); s.classList.toggle("own", !!own); s.classList.toggle("ranged", !!own && own.classList.contains("range")); document.body.classList.toggle("skyslim", slim);
  var sun = skySun(now), m = nowMinutes(now), up = m >= sun.up - 20 && m <= sun.down + 20, arc = up ? (m - sun.up) / (sun.down - sun.up) : .5, x = own && own.classList.contains("range") ? 88 : head.querySelector(".hdials") ? 52 + 6 * arc : up ? 58 + 34 * arc : 80;   /* it crosses the right of the sky, clear of the words */
  var h = '<div class="orb" style="left:' + x.toFixed(1) + "%;--arc:" + (up ? Math.sin(Math.PI * Math.max(0, Math.min(1, arc))) : .8).toFixed(3) + '"></div>' + skySvg("r1", '<path d="' + skyFill(skyRange(3, 14, .3, 1)) + '"/>') + skySvg("r2", '<path d="' + skyFill(skyRange(11, 18, .15, .85)) + '"/>');
  if (!own) {
    var R = skyData(parts); if (main.classList.contains("tinted")) { s.style.setProperty("--tc", main.style.getPropertyValue("--tc")); } else s.style.removeProperty("--tc");
    if (R.peaks) h += skyPeaks(R.peaks) + skySvg("r3 foot", '<path class="snow" d="' + skyFill(skyRange(5, 22, .1, .8)) + '"/>');
    else h += skySvg("r3", '<path class="snow" d="' + skyFill(R.pts) + '"/><path class="shade" d="' + skyShade(R.pts) + '"/><path class="route" d="' + skyLine(R.pts) + '"/>') + (R.say ? '<span class="skysay">' + esc(R.say) + "</span>" : "");
  }
  s.innerHTML = h;
  var fit = function () { var b = head.getBoundingClientRect().bottom + window.scrollY, r = own ? 0 : parseFloat(getComputedStyle(head).marginBottom) || 0; s.style.height = Math.round(b + r) + "px"; };
  fit(); if (window.ResizeObserver) { skyWatch = new ResizeObserver(fit); skyWatch.observe(head); skyWatch.observe(main); }
}
/* the bar at the top is clear over the sky and solid once the page has moved */
window.addEventListener("scroll", function () { document.body.classList.toggle("moved", window.scrollY > 12); }, { passive: true });
/* the sky keeps the time while a page stays open */
setInterval(function () { var s = $("sky"); if (s && !s.hidden) { var p = skyPhase(Date.now()); ["night", "dawn", "day", "dusk"].forEach(function (x) { s.classList.toggle("t-" + x, x === p); }); } }, 60000);

/* every track as a mountain in one range: the more there is to learn the higher it stands */
function drawRange(box, tracks) {
  var r = el("nav", "range"); r.setAttribute("aria-label", "Your tracks"); var top = Math.max.apply(null, tracks.map(function (t) { return t.n; }));
  tracks.forEach(function (t) {
    var a = el("a", "peak"); a.href = t.href; paint(a, t.k); a.style.height = Math.round(48 + 52 * Math.sqrt(t.n / top)) + "%"; a.title = t.name + ": " + t.meta; a.setAttribute("aria-label", a.title);
    a.innerHTML = '<span class="pn"><b>' + esc(t.name) + '</b><i aria-hidden="true">' + t.glyph + "</i></span>" + peakSvg(t.f); r.appendChild(a);
  });
  r.insertAdjacentHTML("beforeend", skySvg("r3 foot", '<path class="snow" d="' + skyFill(skyRange(5, 22, .1, .8)) + '"/>')); box.appendChild(r);
}
