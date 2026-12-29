/* ============================================================
   UI 3: the chess board, Play against the engine, tactics rush
   ============================================================ */
/* The pieces are drawn here, one outline and one set of inner lines each, in a 100 by 100 box (1 pawn, 2 knight, 3 bishop,
   4 rook, 5 queen, 6 king). They used to be symbols from a font, which every device drew a little differently. */
var CH_SHAPES = {
  1: ["M50 17a14.5 14.5 0 0 1 9 25.8l5 3.4v5h-7.4c.8 11.5 5 18.3 12.4 22.8 4.3 2.6 6 5.6 6 9.5V88H25v-4.5c0-3.9 1.7-6.9 6-9.5C38.4 69.5 42.6 62.7 43.4 51.2H36v-5l5-3.4A14.5 14.5 0 0 1 50 17z",
    "M36 51.2h28M31 74h38"],
  2: ["M27 88c-.5-15.5 6-23.5 14-31 4.5-4.3 6.5-8 6.5-13-5 5.5-10 7.5-16.5 8.5L25.5 59c-3 3.5-8 3.8-11.2.8l-1.6-1.5c-2.8-2.7-3-6.5-.8-9.8L25 28.5c1.5-6.5 5.5-11.5 11-15L38.5 4l9 8C70 14 82 32.5 82 58c0 11-1.5 19-1.5 30z",
    "M37 28.5l5-2.5M17 52.5l2.5-2M62 26c7 8 9.5 19 9 32"],
  3: ["M50 6a6 6 0 0 1 4 10.5C65.5 25 71 34.5 71 44.5c0 6.5-3.4 11.3-8.5 14.5H66v6h-7.5c1.3 4 5 6.8 10.5 9 5 2 7 4.7 7 9v5H24v-5c0-4.3 2-7 7-9 5.5-2.2 9.2-5 10.5-9H34v-6h3.5C32.4 55.8 29 51 29 44.5c0-10 5.5-19.5 17-28A6 6 0 0 1 50 6z",
    "M55.5 27l-8 13M41.5 65h17M31 74h38"],
  4: ["M25 15h12v9h8v-9h10v9h8v-9h12v20l-8.5 7.5v26L74 75c2.3 2 3 4 3 7v6H23v-6c0-3 .7-5 3-7l7.5-6.5v-26L25 35z",
    "M33.5 42.5h33M33.5 68.5h33"],
  5: ["M50 9a5.5 5.5 0 0 1 2.3 10.5L58 44l9.5-20.5a5.5 5.5 0 1 1 5 .6L73 48l10-12.5a5.5 5.5 0 1 1 4.5 2.5L77 65c-1.4 4-.6 6 1.5 8.5S81 78.5 81 82v6H19v-6c0-3.5.4-6 2.5-8.5S24.4 69 23 65L12.5 38a5.5 5.5 0 1 1 4.5-2.5L27 48l.5-23.9a5.5 5.5 0 1 1 5-.6L42 44l5.7-24.5A5.5 5.5 0 0 1 50 9z",
    "M23 65h54M21.5 73.5h57"],
  6: ["M45.5 5h9v7H62v8.5h-7.5V30c4-3.8 9-5.5 14.5-5.5C79.5 24.5 87 32 87 42c0 11-8.5 17-13 25.5-1 2-.6 4 1.5 6.5C77.6 76.5 78 79 78 82v6H22v-6c0-3 .4-5.5 2.5-8 2.1-2.5 2.5-4.5 1.5-6.5C21.5 59 13 53 13 42c0-10 7.5-17.5 18-17.5 5.5 0 10.5 1.7 14.5 5.5v-9.5H38V12h7.5z",
    "M50 34v26M26 67.5h48M24.5 74h51"]
};
/* each piece is lit from the left, like the mountains: the two-tone fills live once in the page */
(function () {
  var stops = function (id, lit, dim) { return '<linearGradient id="' + id + '" x2="1" y2=".12"><stop offset=".58" stop-color="' + lit + '"/><stop offset=".58" stop-color="' + dim + '"/></linearGradient>'; };
  var d = el("div", "chdefs", '<svg width="0" height="0" aria-hidden="true">' + stops("chW", "#FFFFFF", "#D3DEEF") + stops("chB", "#2E437F", "#1A2A57") + '</svg>');
  document.body.appendChild(d);
})();
function chPiece(p) {
  var k = CH_SHAPES[Math.abs(p)];
  return el("span", "p" + (p > 0 ? " w" : ""), '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="pb" d="' + k[0] + '"/><path class="pl" d="' + k[1] + '"/></svg>');
}
var chStill = matchMedia("(prefers-reduced-motion:reduce)");

/* who the learner is on this board, above it, before anything is asked */
function boardSide(q) {
  var v = chdView(q);
  return el("div", "byou" + (v.you ? " " + v.you.toLowerCase() : ""), "<b>" + esc(v.title) + "</b><small>" + esc(v.note) + "</small>");
}

/* The 64 squares are made once and stay: a click, a move or a flip only changes what is on them, so nothing blinks or shifts.
   A piece that moved slides from its old square. With a mouse a piece can also be dragged; a finger taps, so the page still scrolls. */
function boardWidget(fen, opts) {
  opts = opts || {};
  var s = chFromFen(fen), box = el("div", "board" + (opts.size ? " " + opts.size : "") + (opts.coords === false ? " nocoords" : "") + (opts.interactive ? " live" : ""));
  var flip = !!opts.flip, sel = null, legal = [], marks = opts.mark || [], last = opts.last || [], good = [], bad = [];
  var kingInCheck = -1, cells = [], shown = {}, dropped = -1, drag = null;
  for (var i = 0; i < 64; i++) { var c = el("div", "sq"); c.at = {}; cells.push(c); box.appendChild(c); }

  function render(slide) {
    kingInCheck = chInCheck(s) ? chKingSq(s, s.side) : -1;
    var gone = [], came = [];
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
      var rank = flip ? r : 7 - r, file = flip ? 7 - f : f, sq = chSq(file, rank), p = s.b[sq], name = chName(sq), d = cells[r * 8 + f];
      var was = shown[sq] || 0;
      if (was !== p) { if (was) gone.push({ sq: sq, p: was }); if (p) came.push({ sq: sq, p: p, d: d }); }
      if (d.at.sq !== sq || d.at.p !== p) {
        d.textContent = "";
        if (p) d.appendChild(chPiece(p));
        if (f === 0) d.appendChild(el("span", "co", String(rank + 1)));
        if (r === 7) d.appendChild(el("span", "cf", CH_FILES[file]));
        d.at = { sq: sq, p: p }; d.dataset.sq = name;
        d.setAttribute("aria-label", name + (p ? ", " + (p > 0 ? "white " : "black ") + CH_NAMES[Math.abs(p)] : ""));
      }
      var to = legal.some(function (m) { return m.to === sq; });
      d.className = "sq " + ((rank + file) % 2 ? "l" : "d") + (marks.indexOf(name) >= 0 ? " mark" : "") + (last.indexOf(name) >= 0 ? " last" : "") + (good.indexOf(name) >= 0 ? " good" : "") + (bad.indexOf(name) >= 0 ? " bad" : "") +
        (sel === sq ? " sel" : "") + (to ? " hint" + (p ? " cap" : "") : "") + (sq === kingInCheck ? " check" : "") + (opts.interactive && p && (p > 0) === (s.side > 0) ? " mine" : "") + (d.classList.contains("moving") ? " moving" : "");
    }
    shown = {}; for (var k = 0; k < s.b.length; k++) if (s.b[k] && s.b[k] !== CH_OFF) shown[k] = s.b[k];
    /* one move moves at most two pieces; anything bigger is a new position and simply appears */
    if (slide && came.length <= 2 && box.isConnected && !chStill.matches) came.forEach(function (c) {
      if (c.sq === dropped) return;
      var g = gone.filter(function (x) { return x.p === c.p; })[0] || gone.filter(function (x) { return Math.abs(x.p) === CH_P && x.p * c.p > 0; })[0], pc = c.d.querySelector(".p");
      if (!g || !pc.animate) return;
      var dx = (chFile(g.sq) - chFile(c.sq)) * (flip ? -100 : 100), dy = (chRank(c.sq) - chRank(g.sq)) * (flip ? -100 : 100);
      c.d.classList.add("moving");
      pc.animate([{ transform: "translate(" + dx + "%," + dy + "%)" }, { transform: "none" }], { duration: 170, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = function () { c.d.classList.remove("moving"); };
    });
    dropped = -1;
  }
  /* a pawn reaching the last rank: four buttons, queen on Enter or after ten seconds */
  var picker = null;
  function closePicker() { if (!picker) return; clearTimeout(picker.timer); document.removeEventListener("keydown", picker.key, true); picker.el.remove(); picker = null; }
  function askPromotion(from, to, done) {
    closePicker();
    var side = s.side, wrap = el("div", "promo"), row = el("div", "prow"), kinds = [CH_Q, CH_R, CH_B, CH_N];
    kinds.forEach(function (k) { var b = el("button"); b.appendChild(chPiece(k * side)); b.type = "button"; b.title = CH_NAMES[k]; b.setAttribute("aria-label", CH_NAMES[k]); b.onclick = function (e) { e.stopPropagation(); pick(k); }; row.appendChild(b); });
    wrap.appendChild(row);
    function pick(k) { closePicker(); var m = chFindMove(s, from, to, k); if (m) done(m); else render(); }
    picker = { el: wrap, timer: setTimeout(function () { pick(CH_Q); }, 10000), key: function (e) {
      var k = { q: CH_Q, r: CH_R, b: CH_B, n: CH_N, Enter: CH_Q }[e.key]; if (!k) return;
      if (e.key === "Enter" && wrap.contains(document.activeElement)) return;   /* the button in focus answers for itself */
      e.preventDefault(); e.stopPropagation(); pick(k);
    } };
    document.addEventListener("keydown", picker.key, true);
    box.appendChild(wrap); row.querySelector("button").focus({ preventScroll: true });
  }
  function choose(sq) { sel = sq; legal = sq == null ? [] : chLegal(s).filter(function (m) { return m.from === sq; }); render(); }
  /* a question's board shows the move that was made and then takes no more */
  function play(m) {
    sel = null; legal = [];
    if (opts.once) { opts.interactive = false; box.classList.remove("live"); var S = chCopy(s); chMake(s, m); last = [chName(m.from), chName(m.to)]; marks = []; render(true); opts.onMove(m, S); }
    else { var d = dropped; render(); dropped = d; opts.onMove(m, s); }
  }
  /* true when the piece in hand can go to sq, and has gone (or is choosing what to become) */
  function tryTo(sq) {
    var from = sel, promos = legal.filter(function (x) { return x.to === sq && x.promo; });
    if (promos.length > 1 && !opts.promo) { choose(null); askPromotion(from, sq, play); return true; }
    var m = legal.some(function (x) { return x.to === sq; }) && chFindMove(s, from, sq, opts.promo || CH_Q);
    if (m) play(m);
    return !!m;
  }
  function own(sq) { var p = s.b[sq]; return p && (p > 0) === (s.side > 0); }
  box.onclick = function (e) {
    if (!opts.interactive || picker) return;
    var t = e.target.closest(".sq"); if (!t || t.held) return;
    var sq = chIdx(t.dataset.sq);
    if (opts.onSquare) { if (opts.once) { opts.interactive = false; box.classList.remove("live"); marks = marks.concat(t.dataset.sq); render(); } opts.onSquare(t.dataset.sq); return; }
    if (!opts.onMove) return;
    if (sel != null && tryTo(sq)) return;
    choose(own(sq) && sq !== sel ? sq : null);
  };
  box.onpointerdown = function (e) {
    var t = e.target.closest(".sq");
    if (drag || !t || e.pointerType === "touch" || e.button || !opts.interactive || !opts.onMove || picker || !own(t.at.sq)) return;
    drag = { t: t, sq: t.at.sq, x: e.clientX, y: e.clientY, pc: null };
    e.preventDefault();
    document.addEventListener("pointermove", dragMove); document.addEventListener("pointerup", dragEnd); document.addEventListener("pointercancel", dragEnd);
  };
  function dragMove(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.pc) { if (Math.abs(dx) + Math.abs(dy) < 6) return; choose(drag.sq); drag.pc = drag.t.querySelector(".p"); if (!drag.pc) { dragStop(); return; } drag.t.classList.add("moving"); box.classList.add("dragging"); var r = drag.t.getBoundingClientRect(); drag.ox = drag.x - r.left - r.width / 2; drag.oy = drag.y - r.top - r.height / 2; }
    drag.pc.style.transform = "translate(" + (dx + drag.ox) + "px," + (dy + drag.oy) + "px) scale(1.12)";
  }
  function dragStop() {
    document.removeEventListener("pointermove", dragMove); document.removeEventListener("pointerup", dragEnd); document.removeEventListener("pointercancel", dragEnd);
    if (drag && drag.pc) drag.pc.style.transform = "";
    if (drag) drag.t.classList.remove("moving");
    box.classList.remove("dragging"); drag = null;
  }
  function dragEnd(e) {
    var g = drag; dragStop();
    if (!g || !g.pc) return;
    /* the click that follows a drag back onto the same square is not a second tap */
    g.t.held = true; setTimeout(function () { g.t.held = false; }, 0);
    var r = box.getBoundingClientRect(), b = box.clientLeft, w = box.clientWidth / 8, f = Math.floor((e.clientX - r.left - b) / w), k = Math.floor((e.clientY - r.top - b) / w);
    if (e.type === "pointercancel" || !opts.interactive || sel !== g.sq || f < 0 || f > 7 || k < 0 || k > 7) return;
    var sq = cells[k * 8 + f].at.sq; dropped = sq;
    if (sq === g.sq || !tryTo(sq)) dropped = -1;
  }
  box.set = function (newFen, o) { dragStop(); closePicker(); s = chFromFen(newFen); sel = null; legal = []; if (o && o.last) last = o.last; if (o && o.mark) marks = o.mark; render(true); };
  /* after the answer: the letters and numbers, the right squares in green and a wrong pick in red */
  box.reveal = function (right, said) { box.classList.remove("nocoords"); good = right || []; bad = said && good.indexOf(said) < 0 ? [said] : []; render(); };
  box.flipped = flip;
  box.setFlip = function (f) { dragStop(); closePicker(); flip = !!f; box.flipped = flip; sel = null; legal = []; render(); };
  render();
  return box;
}

/* ---- Play ---- */
var game = null, gameBoard = null, gameThinking = false, gameTimer = 0;
function drawPlay(host) {
  host.innerHTML = "";
  var c = COURSES.chess;
  if (!game) {
    drawMisses(host);
    var p = el("div", "panel");
    p.innerHTML = '<div class="ph"><h3>New game</h3><span>every move graded against the engine</span></div>' +
      '<p class="pnote">Pick a level and a colour. After each of your moves the engine says whether it was Best, Good, an Inaccuracy, a Mistake or a Blunder, and what it would have played; the game feeds your chess level. Start at level 1 and move up when you win two in a row.</p>';
    var lv = el("div", "chips"); lv.style.margin = "12px 0";
    var chosen = { level: HUB.gstate.chessLevel || 1, color: 1 };
    CH_LEVELS_ENGINE.forEach(function (L) { var b = el("button", "chip" + (chosen.level === L.n ? " on" : ""), L.n + " · " + esc(L.name) + " <small>~" + L.elo + "</small>"); b.type = "button"; b.title = L.about; b.onclick = function () { chosen.level = L.n; lv.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); }; lv.appendChild(b); });
    p.appendChild(lv);
    var col = el("div", "chips"); ["White", "Black"].forEach(function (nm, i) { var b = el("button", "chip" + (i === 0 ? " on" : ""), nm); b.type = "button"; b.onclick = function () { chosen.color = i === 0 ? 1 : -1; col.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); }; col.appendChild(b); });
    p.appendChild(col);
    var row = el("div", "row"); row.style.marginTop = "14px";
    row.appendChild(btn("Start the game", "go", function () { HUB.gstate.chessLevel = chosen.level; clockTouch(); CLOCK.s.game = 0; game = chPlayNew(chosen.level, chosen.color); saveSoon(); drawPlay(host); showBoard(); }));
    p.appendChild(row);
    host.appendChild(p);
    var S = HUB.chess ? chlSummary(HUB.chess) : null;
    if (S && S.games) {
      var h = el("div", "panel"); h.style.marginTop = "16px";
      h.innerHTML = '<div class="ph"><h3>Recent games</h3><a href="#/c/chess/level">Your level ›</a></div><div class="clist">' + HUB.chess.games.slice(0, 8).map(function (g) { var gr = g.grades || {}; return '<div><span>' + (g.result === "win" ? "Won" : g.result === "loss" ? "Lost" : "Drew") + ' vs level ' + esc(Number(g.level)) + ' as ' + (g.color > 0 ? "White" : "Black") + '<small>' + esc(Number(g.n)) + ' moves · accuracy ' + (g.acc != null ? esc(Number(g.acc)) + "%" : "–") + ' · ' + fmtAgo(g.t) + '</small></span><b>' + Object.keys(gr).map(function (k) { return Number(gr[k]) ? esc(Number(gr[k])) + " " + esc(String(k).toLowerCase()) : ""; }).filter(Boolean).join(", ") + '</b></div>'; }).join("") + '</div>';
      host.appendChild(h);
    }
    return;
  }
  var grid = el("div", "playgrid"), left = el("div", "bside"), right = el("div", "gside");
  gameBoard = boardWidget(chToFen(game.s), { flip: game.color < 0, interactive: true, onMove: function (m) { heroPlays(m); } });
  var top = el("div", "bplate"), bot = el("div", "bplate me"); top.id = "pThem"; bot.id = "pMe";
  left.appendChild(top); left.appendChild(gameBoard); left.appendChild(bot);
  var fb = el("div", "panel tight coach"); fb.id = "pFeed"; right.appendChild(fb);
  var side = el("div", "panel"); side.id = "pSide"; right.appendChild(side);
  var mv = el("div", "panel"); mv.id = "pMoves"; right.appendChild(mv);
  grid.appendChild(left); grid.appendChild(right); host.appendChild(grid);
  drawPlaySide(); drawPlayFeed(null);
  if (!game.over && game.s.side !== game.color) engineTurn();
}
/* positions from your own games where you went wrong, asked again */
function drawMisses(host) {
  var due = chlMissDue(HUB.chess, Date.now()); if (!due.length) return;
  var x = due[0], S = chFromFen(x.f), t = Date.now(), p = el("div", "panel missbox"), done = false; p.style.marginBottom = "16px";
  p.innerHTML = '<div class="ph"><h3>From your own games</h3><span>' + plural(due.length, "position") + ' to fix</span></div><p class="pnote">You played ' + esc(x.s) + " here and it cost you. " + (S.side > 0 ? "White" : "Black") + " to move: find the better one.</p>";
  var say = el("div", "misssay"), b = boardWidget(x.f, { flip: S.side < 0, interactive: true, onMove: function (m) {
    if (done) return; done = true; var san = chSan(S, m), j = san === x.b ? null : chJudge(S, m, 4, 300000), ok = !j || j.grade === "Best" || j.grade === "Good";
    chlMissDid(x, ok, Date.now()); logDay("chess", Math.min(180, (Date.now() - t) / 1000), 1, ok ? 1 : 0); if (ok) gmGain("chess", 5, "Mistake fixed"); saveSoon();
    say.innerHTML = '<p class="pnote"><b>' + (ok ? "Right." : "Not yet.") + "</b> " + (san === x.b ? esc(x.b) + " it is." : "The engine's move is <b>" + esc(x.b) + "</b>.") + " " + (ok ? x.r >= 2 ? "That one is fixed." : "Once more in a week." : "It comes back in two days.") + "</p>";
    say.appendChild(btn(due.length > 1 ? "Next position" : "Done", "go", function () { host.innerHTML = ""; drawPlay(host); })); } });
  p.appendChild(b); p.appendChild(say); host.appendChild(p);
}
/* on a phone the board starts below the fold: bring it up under the top bar */
function showBoard() {
  var r = gameBoard.getBoundingClientRect(), nav = $("nav").getBoundingClientRect(), end = nav.top > innerHeight / 2 ? nav.top : innerHeight, top = document.querySelector(".top"), bar = /sticky|fixed/.test(getComputedStyle(top).position) ? top.offsetHeight : 0;
  /* the name above the board comes along when there is room for it */
  var up = $("pThem") ? $("pThem").offsetHeight : 0, room = end - bar - r.height; up = room >= up + 12 ? up + 6 : Math.max(0, Math.min(8, room / 2));
  if (r.top - up < bar || r.bottom > end) window.scrollTo(0, window.scrollY + r.top - bar - up);
}
function heroPlays(m) {
  if (!game || game.over || gameThinking || game.s.side !== game.color) return;
  var j = chHeroMove(game, m, 4);
  gameBoard.set(chToFen(game.s), { last: [chName(m.from), chName(m.to)] });
  drawPlayFeed(j); drawPlaySide();
  if (game.over) { finishGame(); return; }
  engineTurn();
}
function engineTurn() {
  /* one reply at a time: a redraw while the engine thinks restarts its turn, where a second timer would play the hero's move */
  clearTimeout(gameTimer); gameThinking = true;
  gameTimer = setTimeout(function () {
    gameThinking = false;
    if (!game || game.over || game.s.side === game.color) return;
    var mv = chEngineMove(game);
    if (mv) gameBoard.set(chToFen(game.s), { last: [chName(mv.from), chName(mv.to)] });
    drawPlaySide();
    if (game.over) finishGame();
  }, 250);
}
function drawPlayFeed(j) {
  var f = $("pFeed"); if (!f) return;
  if (!j) { f.innerHTML = '<div class="ph"><h3>Coach</h3><span>' + (game.s.side === game.color ? "your move" : "engine thinking") + '</span></div><p class="pnote">' + (game.moves.length ? "Play on." : "Checks, captures, threats, for both sides, before every move.") + '</p>'; return; }
  f.innerHTML = '<div class="ph"><h3>Coach</h3><span class="tag ' + (j.grade === "Best" ? "green" : j.grade === "Good" ? "" : j.grade === "Inaccuracy" ? "gold" : "red") + '">' + j.grade + '</span></div>' +
    '<p class="pnote">' + (j.grade === "Best" ? "That is the engine's choice too." : "The engine prefers <b>" + esc(j.bestSan) + "</b>" + (j.loss ? ": your move gives up about " + (j.loss / 100).toFixed(1) + " pawns (" + Math.round(j.drop * 100) + " points of winning chance)." : ".")) + '</p>';
}
/* a name on each side of the board, whose turn it is, and what each has taken */
function drawPlates() {
  var n = {}, L = CH_LEVELS_ENGINE[game.level - 1], turn = game.over ? 0 : game.s.side, ahead = 0, full = [0, 8, 2, 2, 2, 1], worth = [0, 1, 3, 3, 5, 9];
  game.s.b.forEach(function (p) { if (p && p !== CH_OFF) { n[p] = (n[p] || 0) + 1; ahead += (worth[Math.abs(p)] || 0) * (p * game.color > 0 ? 1 : -1); } });
  [["pThem", L.name, "level " + game.level, -game.color, -ahead], ["pMe", "You", game.color > 0 ? "White" : "Black", game.color, ahead]].forEach(function (x) {
    var d = $(x[0]); if (!d) return;
    d.className = "bplate" + (x[0] === "pMe" ? " me" : "") + (turn === x[3] ? " turn" : "");
    d.innerHTML = '<b>' + esc(x[1]) + '</b><small>' + (turn === x[3] ? (x[0] === "pMe" ? "your move" : "thinking") : x[2]) + '</small>';
    var t = el("span", "took");
    [1, 2, 3, 4, 5].forEach(function (k) { for (var i = n[-x[3] * k] || 0; i < full[k]; i++) t.appendChild(chPiece(-x[3] * k)); });
    if (x[4] > 0) t.appendChild(el("i", null, "+" + x[4]));
    d.appendChild(t);
  });
}
function drawPlaySide() {
  if (game) drawPlates();
  var s = $("pSide"), m = $("pMoves"); if (!s || !game) return;
  var acc = chAccuracy(game), L = CH_LEVELS_ENGINE[game.level - 1], st = chStatus(game.s, game.keys);
  s.innerHTML = '<div class="ph"><h3>Game</h3><span>level ' + game.level + ' · ' + esc(L.name) + '</span></div>' +
    '<div class="stats"><div class="stat"><b>' + game.n + '</b><span>your moves</span></div><div class="stat"><b class="' + (acc && acc.accuracy >= 85 ? "hi" : acc && acc.accuracy >= 65 ? "mid" : "lo") + '">' + (acc ? Math.round(acc.accuracy) + "%" : "–") + '</b><span>accuracy</span></div><div class="stat"><b>' + (acc ? Math.round(acc.acpl) : "–") + '</b><span>avg cp loss</span></div></div>' +
    '<div class="gradebar">' + ["Best", "Good", "Inaccuracy", "Mistake", "Blunder"].map(function (k) { return '<i class="' + k + '" style="flex:' + (game.grades[k] || 0) + '" title="' + k + ': ' + game.grades[k] + '"></i>'; }).join("") + '</div>' +
    '<p class="pnote">' + (game.over ? "Game over: " + (game.result === "win" ? "you won" : game.result === "loss" ? "you lost" : "a draw") + " (" + game.over + ")." : st === "check" ? "Check!" : (game.s.side === game.color ? "Your move." : "Engine to move.")) + '</p>';
  var row = el("div", "row"); row.style.marginTop = "8px";
  if (!game.over) row.appendChild(btn("Resign", "ghost sm", function () { game.over = "resigned"; game.result = "loss"; finishGame(); }));
  else row.appendChild(btn("New game", "go sm", function () { game = null; drawPlay($("applyHost")); }));
  row.appendChild(btn("Flip board", "ghost sm", function () { if (!gameBoard) return; gameBoard.setFlip(!gameBoard.flipped); var f = gameBoard.flipped === (game.color < 0); gameBoard.parentNode.insertBefore($(f ? "pThem" : "pMe"), gameBoard); gameBoard.parentNode.insertBefore($(f ? "pMe" : "pThem"), gameBoard.nextSibling); }));
  s.appendChild(row);
  var ms = game.moves, html = "";
  for (var i = 0; i < ms.length; i += 2) { html += '<span class="mn">' + (i / 2 + 1) + '.</span>' + mvHtml(ms[i]) + (ms[i + 1] ? mvHtml(ms[i + 1]) : ""); }
  m.innerHTML = '<div class="ph"><h3>Moves</h3><span>your moves coloured by grade</span></div><div class="moves">' + (html || "<span class='mn'>no moves yet</span>") + '</div>';
  m.querySelector(".moves").scrollTop = 1e6;
}
function mvHtml(m) { return '<span class="mv ' + (m.grade || "") + '" title="' + (m.grade ? m.grade + (m.best && m.grade !== "Best" ? ", best " + m.best : "") : "") + '">' + esc(m.san) + '</span>'; }
function finishGame() {
  if (!game) return;
  HUB.chess = HUB.chess || chlNew();
  chlAddGame(HUB.chess, game, Date.now());
  var acc = chAccuracy(game), xp = Math.round((acc ? acc.accuracy : 50) / 5) + (game.result === "win" ? 30 : game.result === "draw" ? 10 : 0);
  gmGain("chess", xp, game.result === "win" ? "Won the game" : game.result === "draw" ? "A draw" : "Game played");
  /* a game cut short says nothing about how long a game takes */
  var secs = clockApply("chess", "play", "game", game.n >= 10 ? applyBase("chess", "play") : 0);
  logDay("chess", secs || Math.max(60, game.n * 20), 0, 0);
  if (game.n >= 5) applyRecord("chess", "play", acc ? acc.accuracy / 100 : 0.5);
  saveSoon(); gmCheckTrophies(); drawPlaySide();
  toast("<b>Game over.</b> " + (game.result === "win" ? "You won." : game.result === "loss" ? "You lost." : "A draw.") + " Accuracy " + (acc ? Math.round(acc.accuracy) + "%" : "–") + ". Your level is updated.", "goal");
}

/* ---- tactics rush: ten rated puzzles, the tactics rating moves ---- */
function startRush() {
  var pool = ["chess:chmate1", "chess:chfork", "chess:chline", "chess:chbest", "chess:chbackrank", "chess:chmate2", "chess:chfork", "chess:chline", "chess:chmate1", "chess:chbest"];
  sess = { kind: "rush", course: "chess", pool: pool, ctx: { last: null, retry: [], idle: 1 }, n: 0, ok: 0, secs: 0, cap: 10, from: {}, seq: pool.slice() };
  cp = null; location.hash = "#/drill";
}
