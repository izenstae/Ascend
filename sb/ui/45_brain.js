/* ============================================================
   UI 6b: the screens of the four brain games (rules in quant_brain.js).
   Each draws into the panel of a quant run and ends through endQuant.
   Every timer asks qbLive first, so nothing runs on after the page
   is left. The digits have their own pad: a phone does not open its
   keyboard unless a tap asks for it.
   ============================================================ */
function qbLive(R, node) { return qrun === R && !R.over && node && node.isConnected; }
function qbHow(G) {
  return G.mode === "memory" ? "Watch the digits, then type them and press Enter. A miss gives you one more try with new digits; a second miss ends the round. One point for each right answer. There is no clock."
    : G.mode === "risk" ? "Press ← to pump and → to collect, or tap. A balloon starts at 1 point and each pump adds 1. There is no clock."
    : G.mode === "flex" ? "Read the left word and ignore its ink. Look at the ink of the right word and ignore what it says. Press → if they match and ← if they do not."
    : "A row with two letters is worth the difference of their places in the alphabet (A and G: 6). A row with one letter is worth its place (X: 24). Press 1–4 or tap. A wrong answer scores nothing, and the clock stops while the totals are shown.";
}
function qbStart() {
  var G = qtAt(qrun.g, qrun.step);
  if (G.mode === "memory") qrun.m = qbMemNew(G.set, Math.random);
  if (G.mode === "risk") qrun.r = qbRiskNew(G.set, Math.random);
  if (G.mode === "letters") { qrun.round = 0; qrun.log = []; }
}
function qbDraw(host) { ({ memory: qbDrawMemory, risk: qbDrawRisk, flex: qbDrawFlex, letters: qbDrawLetters })[qtAt(qrun.g, qrun.step).mode](host); }
function qbCount(k, ok) { qrun.n++; var b = qrun.by[k] = qrun.by[k] || [0, 0]; b[0]++; if (ok) b[1]++; }

/* ---- memory ---- */
function qbDrawMemory(host) {
  var R = qrun, M = R.m, G = qtAt(R.g, R.step), typed = "", open = false, said = "", good = false;
  host.innerHTML = '<div class="qbtop"><span id="qbround"></span><span>score <b id="qscore"></b></span></div><p class="qbask" id="qbask"></p><div class="qbcards" id="qbcards" aria-hidden="true"></div><div class="qbtyped" id="qbtyped" role="status"></div><div class="qbpad" id="qbpad"></div><p class="hint" id="qbsay" style="text-align:center"></p>';
  var pad = $("qbpad");
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].forEach(function (k) { var b = el("button", k === "OK" ? "ok" : "", k); b.type = "button"; b.setAttribute("aria-label", k === "⌫" ? "Delete" : k); b.onclick = function () { press(k); }; pad.appendChild(b); });
  function press(k) {
    if (!open) return;
    if (k === "⌫") typed = typed.slice(0, -1);
    else if (k === "OK") { if (typed) answer(); return; }
    else if (typed.length < M.digits.length) typed += k;
    $("qbtyped").textContent = typed || " ";
  }
  function answer() {
    open = false;
    var order = M.rounds[M.round], want = qbMemAnswer(M.digits, order), what = qbMemAnswerIt(M, typed, Math.random);
    good = what === "right"; qbCount(QB_ORDERS[order].name, good); R.score = M.score;
    said = good ? "Right. One more digit." : "It was " + want + (what === "again" ? ". One more try, new digits." : M.over ? "." : ". Next round.");
    if (M.over) { endQuant(host); return; }
    show();
  }
  function show() {
    var order = M.rounds[M.round];
    typed = ""; $("qscore").textContent = M.score; $("qbtyped").textContent = " ";
    $("qbround").textContent = "Round " + (M.round + 1) + " of " + M.rounds.length + (M.tries ? " · last try" : "");
    $("qbask").innerHTML = "Type the digits <b>" + QB_ORDERS[order].ask + "</b>";
    $("qbsay").textContent = said || "Watch."; $("qbsay").className = "hint" + (said ? good ? " yes" : " no" : "");
    pad.classList.add("off");
    var box = $("qbcards"); box.innerHTML = M.digits.split("").map(function () { return "<i></i>"; }).join("");
    var i = -1;
    function turn() {
      if (!qbLive(R, box)) return;
      if (i >= 0) { box.children[i].className = ""; box.children[i].textContent = ""; }
      i++;
      if (i >= M.digits.length) { open = true; pad.classList.remove("off"); $("qbsay").textContent = "Now type them, then Enter or OK."; $("qbsay").className = "hint"; return; }
      box.children[i].textContent = M.digits[i]; box.children[i].className = "up"; setTimeout(turn, G.set.ms);
    }
    setTimeout(turn, said ? 1500 : 700);
  }
  R.key = function (e) { var k = e.key === "Backspace" ? "⌫" : e.key === "Enter" ? "OK" : /^\d$/.test(e.key) ? e.key : null; if (!k) return false; press(k); return true; };
  /* drawn again in the middle of a run: the digits have been seen, so new ones */
  if (R.drawn) M.digits = qbDigits(M.len, Math.random);
  R.drawn = true; show();
}

/* ---- risk ---- */
var QB_FILL = { blue: "#2E6BE6", green: "#1F9A5B", red: "#D7364B", purple: "#8447D6" };
function qbDrawRisk(host) {
  var R = qrun, K = R.r, G = qtAt(R.g, R.step), busy = false, lvl = G.set.show;
  host.innerHTML = '<div class="qbtop"><span id="qbround"></span><span>score <b id="qscore"></b></span></div>' + (lvl === 1 ? '<p class="qbask">Pops most to least: <b>' + QB_BALLOONS.map(function (b) { return b.name; }).join(", ") + '</b></p>' : "") +
    '<div class="qbair"><svg id="qbbal" viewBox="0 0 60 80" aria-hidden="true"><path d="M30 2C14 2 4 14 4 29c0 17 15 30 24 35l-4 6h12l-4-6c9-5 24-18 24-35C56 14 46 2 30 2z"/><ellipse cx="20" cy="20" rx="5" ry="8" fill="#fff" opacity=".35" transform="rotate(24 20 20)"/></svg></div><p class="qbask" id="qbask" role="status"></p><p class="pnote" id="qbtip" style="text-align:center;min-height:3em"></p>';
  var row = el("div", "qbtwo"), pump = btn("← Pump", "", function () { go(true); }), keep = btn("Collect →", "", function () { go(false); });
  row.appendChild(pump); row.appendChild(keep); host.appendChild(row);
  function show() {
    var p = K.b.p;
    $("qbround").textContent = "Balloon " + K.round + " of " + K.rounds; $("qscore").textContent = K.score;
    var s = $("qbbal"); s.style.fill = QB_FILL[K.b.id]; s.style.transform = "scale(" + (0.55 + 0.6 * (1 - Math.exp(-K.at / 12))) + ")"; s.classList.remove("pop");
    $("qbask").innerHTML = K.b.name + ": <b>" + plural(K.at, "point") + "</b> so far";
    $("qbtip").innerHTML = lvl < 2 ? "" : "Pops on " + Math.round(100 * p) + " pumps in 100." + (lvl < 3 ? "" : " One more pump gains 1 point " + Math.round(100 * (1 - p)) + "% of the time and loses " + K.at + " the other " + Math.round(100 * p) + "%. " + (K.at < qbBestStop(p) ? "Worth it until " + qbBestStop(p) + "." : "<b>Collect now.</b>"));
  }
  function go(up) {
    if (busy || !qbLive(R, row)) return;
    var had = K.at, name = K.b.name, popped = up ? qbPump(K, Math.random) : (qbCollect(K, Math.random), false);
    if (up && !popped) { show(); return; }
    qbCount(name, !popped); R.score = K.score; $("qscore").textContent = K.score;
    busy = true; if (popped) $("qbbal").classList.add("pop");
    $("qbask").innerHTML = popped ? "Popped. <b>" + plural(had, "point") + " lost.</b>" : "Collected <b>" + plural(had, "point") + "</b>."; $("qbtip").textContent = "";
    setTimeout(function () { busy = false; if (!qbLive(R, row)) return; if (K.over) endQuant(host); else show(); }, popped ? 900 : 450);
  }
  R.key = function (e) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false; if (!(e.repeat && e.key === "ArrowRight")) go(e.key === "ArrowLeft"); return true; };
  if (K.over) endQuant(host); else show();
}

/* ---- flexibility ---- */
var QB_INK = { red: "#E00000", blue: "#0A2BFF", black: "#000", plain: "#555" };
function qbDrawFlex(host) {
  var R = qrun, G = qtAt(R.g, R.step), c;
  host.innerHTML = '<div class="qclock" id="qclock"></div><p class="qbask">Does the <b>meaning</b> on the left match the <b>ink</b> on the right?</p><div class="qbpair" id="qbpair"><div></div><div></div></div>';
  var row = el("div", "qbtwo"); row.appendChild(btn("← No", "", function () { go(false); })); row.appendChild(btn("Yes →", "", function () { go(true); })); host.appendChild(row);
  host.appendChild(el("p", "hint", 'score <b id="qscore">' + R.score + "</b>")).style.textAlign = "center";
  function show() {
    c = qbFlex(G.set.level, Math.random);
    var b = $("qbpair").children; b[0].textContent = c.left.word; b[0].style.color = QB_INK[c.left.ink];
    b[1].textContent = c.right.word || ""; b[1].style.color = QB_INK[c.right.ink];
    if (!c.right.word) b[1].innerHTML = '<i role="img" aria-label="' + c.right.ink + '" style="background:' + QB_INK[c.right.ink] + '"></i>';
  }
  function go(yes) {
    if (!qbLive(R, row)) return;
    var ok = yes === c.match; R.score += ok ? 1 : -1; qbCount(c.match ? "matches" : "mismatches", ok);
    $("qscore").textContent = R.score; $("qbpair").className = "qbpair " + (ok ? "yes" : "no"); show();
  }
  R.key = function (e) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false; if (!e.repeat) go(e.key === "ArrowRight"); return true; };
  show(); qtTick(host);
}

/* ---- letter speed ---- */
function qbDrawLetters(host) {
  var R = qrun, G = qtAt(R.g, R.step), T = G.set, box, done = false;
  host.innerHTML = '<div class="qbtop"><span id="qbround"></span><span>score <b id="qscore"></b></span></div><div class="qclock" id="qclock"></div><p class="qbask" id="qbask" role="status"></p>' +
    (T.strip ? '<div class="qbstrip">' + "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function (l, i) { return "<span><b>" + l + "</b>" + (i + 1) + "</span>"; }).join("") + "</div>" : "") + '<div class="qbopts" id="qbopts"></div>';
  box = $("qbopts");
  function ch(n) { return n ? String.fromCharCode(64 + n) : ""; }
  function next() {
    if (R.round >= T.rounds) { endQuant(host); return; }
    R.round++; R.L = qbLetters(T.rows, Math.random); R.due = Date.now() + T.secs * 1000; paint();
  }
  function paint() {
    var L = R.L; done = false;
    $("qbround").textContent = "Round " + R.round + " of " + T.rounds; $("qscore").textContent = R.score;
    $("qbask").innerHTML = "Which has the <b>" + (L.high ? "highest" : "lowest") + "</b> total?"; box.innerHTML = "";
    L.opts.forEach(function (o, i) {
      var b = el("button", "qbopt", '<span class="nk">' + (i + 1) + "</span>" + o.map(function (r) { return '<span class="lr"><i>' + ch(r[0]) + "</i><i>" + ch(r[1]) + "</i></span>"; }).join("") + '<b class="val"></b>');
      b.type = "button"; b.setAttribute("aria-label", "Option " + (i + 1)); b.onclick = function () { pick(i); }; box.appendChild(b);
    });
    tick();
  }
  function tick() { if (done || !qbLive(R, box)) return; var left = Math.max(0, R.due - Date.now()); $("qclock").innerHTML = "<b>" + Math.ceil(left / 1000) + "</b> s left"; if (left <= 0) { pick(-1); return; } requestAnimationFrame(tick); }
  function pick(i) {
    if (done || !qbLive(R, box)) return; done = true;
    var L = R.L, ok = i === L.ci, pts = ok ? Math.max(0, Math.floor((R.due - Date.now()) / 1000)) : 0;
    R.score += pts; qbCount(L.high ? "highest" : "lowest", ok); R.log.push({ high: L.high, vals: L.vals, ci: L.ci, i: i, pts: pts });
    $("qscore").textContent = R.score; $("qbask").innerHTML = ok ? "Right. <b>+" + pts + "</b>" : (i < 0 ? "Out of time." : "Not that one.") + " It was <b>option " + (L.ci + 1) + "</b>.";
    L.vals.forEach(function (v, j) { var b = box.children[j]; b.querySelector(".val").textContent = v; b.classList.add(j === L.ci ? "yes" : j === i ? "no" : "dim"); });
    setTimeout(function () { if (qbLive(R, box)) next(); }, ok ? 1100 : 2000);
  }
  R.key = function (e) { var i = "1234".indexOf(e.key); if (i < 0 || e.key.length !== 1) return false; if (!e.repeat) pick(i); return true; };
  if (R.L && R.log.length < R.round) paint(); else next();
}
document.addEventListener("keydown", function (e) {
  if (!qrun || qrun.over || !qrun.key || !$("qhost") || e.metaKey || e.ctrlKey || e.altKey || e.target.matches && e.target.matches("input, textarea, select")) return;
  if (qrun.key(e)) e.preventDefault();
});

/* what a run teaches, under its score */
function qbReport(R, G) {
  if (G.mode === "risk") {
    var rows = qbRiskReport(R.r).filter(function (x) { return x.n; });
    return '<div class="panel qbrep"><div class="ph"><h3>Where to stop</h3><span>most likely to pop first</span></div><div class="tbl-scroll"><table class="tbl"><tr><th>Colour</th><th>Balloons</th><th>Popped</th><th>You stopped at</th><th>Best stop</th></tr>' +
      rows.map(function (x) { return "<tr><td>" + x.b.name + "</td><td>" + x.n + "</td><td>" + x.pops + "</td><td>" + (x.stop == null ? "–" : x.stop.toFixed(1)) + "</td><td>" + x.best + " points</td></tr>"; }).join("") +
      '</table></div><p class="pnote">One run is mostly luck. Stopping at the best place every time averages about ' + Math.round(G.set.rounds * QB_BALLOONS.reduce(function (s, b) { return s + qbStopWorth(b.p, qbBestStop(b.p)); }, 0) / 4) + " points over " + G.set.rounds + " balloons, so compare your stops, not your score. The popping chances are estimates from OpenQuant's game.</p></div>";
  }
  if (G.mode === "memory") return '<p class="pnote" style="text-align:center">Longest right: ' + G.set.rounds.map(function (o) { return QB_ORDERS[o].name.toLowerCase() + " " + (R.m.best[o] || 0); }).join(", ") + " digits. Say them in groups of three: 482 719 is two things to hold, not six.</p>";
  if (G.mode === "letters") return '<div class="panel qbrep"><div class="ph"><h3>Round by round</h3></div><div class="clist">' + R.log.map(function (x, i) { return "<div><span>" + (i + 1) + ". " + (x.high ? "Highest" : "Lowest") + " of " + x.vals.join(", ") + "</span><b>" + (x.i === x.ci ? "+" + x.pts : x.i < 0 ? "no answer" : "chose " + x.vals[x.i]) + "</b></div>"; }).join("") + '</div><p class="pnote">Do not add everything up. Look at the single letters and the widest pairs first: they decide most rounds.</p></div>';
  return '<p class="pnote" style="text-align:center">Look at the right card first, name its ink, then check the left word. Reading the left word first lets its meaning get in the way.</p>';
}
