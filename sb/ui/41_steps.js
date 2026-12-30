/* ============================================================
   UI: a lesson one small card at a time
   Each card has one idea, a few examples to tap and hear, and a
   question or two about that idea alone. A miss is explained and
   asked again before the card is done. Nothing here touches the
   schedule: the checkpoint after the last card does that.
   A lesson has steps of its own (L.steps, sb/sv_steps.js and
   sb/sv_sounds.js), or is a word list of a course that shows its
   words this way (c.wordSteps): four new words to a card.
   ============================================================ */
var WORDS_A_CARD = 4, STEP_KEY = "sb-step-v1";
function stepsOf(c, L) {
  if (L.steps && L.steps.length) return L.steps;
  if (!L.vocab || !c.wordSteps) return null;
  var W = c.words[L.id] || [], out = [];
  for (var i = 0; i < W.length; i += WORDS_A_CARD) out.push({ h: "Words " + (i + 1) + " to " + Math.min(W.length, i + WORDS_A_CARD), x: "Tap each one, listen, and say it back.", words: W.slice(i, i + WORDS_A_CARD) });
  return out;
}
/* what a card asks: its own questions, live ones from a drill, or one for each new word */
function stepAsks(c, L, s) {
  var caps = capsFor(c.lang), known = function (l) { return passed(c.id, l); };
  if (s.words) return lgShuffle(s.words.slice()).map(function (it, i) { return function () { return lgWordQ(it, i % 2 ? 2 : 0, c.words[L.id], caps, Math.random); }; });
  if (s.d) {
    var seen = {}, draw = function () { for (var t = 0, q; t < 12; t++) { q = skQuestion(c.id + ":" + s.d, { caps: caps, passed: known }); if (!seen[q.question + q.answer]) break; } seen[q.question + q.answer] = 1; return q; };
    return [draw, draw, draw, draw];
  }
  return (s.q || []).map(function (k) { return function () { return checkQ(k, Math.random); }; });
}
function stepAt(id, n) {   /* the card to come back to, on this device */
  var m = null; try { m = JSON.parse(STORE.get(STEP_KEY) || "null"); } catch (e) {} if (!hsIsObj(m)) m = {};
  if (n == null) return m[id] | 0;
  if (n) m[id] = n; else delete m[id];
  try { STORE.set(STEP_KEY, JSON.stringify(m)); } catch (e) {}
}
function drawSteps(host, c, L, steps) {
  var code = (LG_LANG[c.lang] || {}).code, key = c.id + ":" + L.id, at = Math.min(stepAt(key), steps.length - 1), full = {}, box = el("section", "steps1");
  box.setAttribute("aria-label", "The lesson, one card at a time");
  var bar = el("div", "sbar"), card = el("div", "scard"), nav = el("div", "snav");
  steps.forEach(function (s, i) { var b = el("button", "", "<i></i>"); b.type = "button"; b.setAttribute("aria-label", "Card " + (i + 1) + " of " + steps.length + ": " + s.h.replace(/<[^>]*>/g, "")); b.onclick = function () { show(i); }; bar.appendChild(b); });
  var back = btn("Back", "ghost", function () { show(at - 1); }), fwd = btn("", "go", function () { if (at + 1 < steps.length) show(at + 1); else { stepAt(key, 0); startCp(c.id, L.id); } }), count = el("span", "scount");
  nav.appendChild(back); nav.appendChild(count); nav.appendChild(fwd);
  box.appendChild(bar); box.appendChild(card); box.appendChild(nav); host.appendChild(box);
  function marks() {
    [].forEach.call(bar.children, function (b, i) { b.className = (i < at || full[i] ? "on" : "") + (i === at ? " now" : ""); if (i === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    back.disabled = !at; count.textContent = (at + 1) + " of " + steps.length;
    fwd.innerHTML = at + 1 < steps.length ? "Next" : passed(c.id, L.id) ? "Retake checkpoint" : "Start checkpoint";
    fwd.className = "act " + (full[at] ? "go" : "ghost");
  }
  function show(i, first) {
    var dir = i < at ? -1 : 1; at = i; stepAt(key, i); voxStop();
    var s = steps[i]; card.innerHTML = ""; card.classList.remove("in", "inb"); if (!first) { void card.offsetWidth; card.classList.add(dir > 0 ? "in" : "inb"); }
    card.appendChild(el("h2", "", s.h)); if (s.x) card.appendChild(el("p", "sx", s.x));
    var rows = s.words ? s.words.map(function (it) { return [it.w, it.g, "", it.ex, it.exg]; }) : s.ex || [];
    if (rows.length) {
      var g = el("div", "shear" + (s.words ? " words" : rows.some(function (r) { return r[0].length > 16; }) ? " long" : ""));
      rows.forEach(function (r) {
        var b = el("button", "sword"), j = r[2] ? r[0].indexOf(r[2]) : -1; b.type = "button"; b.lang = c.lang;
        b.innerHTML = "<b>" + (j < 0 ? esc(r[0]) : esc(r[0].slice(0, j)) + "<b class='hl'>" + esc(r[2]) + "</b>" + esc(r[0].slice(j + r[2].length))) + '</b><span lang="en">' + esc(r[1]) + "</span>";
        b.onclick = function () { speak(r[0], code, 0.85); b.classList.remove("ping"); void b.offsetWidth; b.classList.add("ping", "heard"); };
        if (r[3]) { var w = el("div", "swx"); w.appendChild(b); var e = el("button", "sex", "<span>" + esc(r[3]) + '</span><small lang="en">' + esc(r[4] || "") + "</small>"); e.type = "button"; e.lang = c.lang; e.onclick = function () { speak(r[3], code, 0.85); }; w.appendChild(e); g.appendChild(w); } else g.appendChild(b);
      });
      card.appendChild(g);
    }
    var todo = stepAsks(c, L, s), all = todo.length, ask = el("div", "sask"); if (all) { card.appendChild(ask); fwd.classList.remove("nudge"); askRun(ask, todo, all, function () { full[i] = 1; marks(); fwd.classList.add("nudge"); return "That is this card. " + (i + 1 < steps.length ? "On to the next." : "You are ready for the checkpoint."); }, true); } else full[i] = 1;
    marks(); if (!first && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });
  }
  show(at, true);
  return box;
}
/* the questions of a card or a lesson, one at a time; a miss goes to the back of the line. done() says the last line */
function askRun(ask, todo, all, done, quiet) {
  ask.innerHTML = "";
  if (!todo.length) { ask.appendChild(el("p", "sdone", "<b>✓</b> " + done())); return; }
  var make = todo[0], Q = make(), top = el("div", "sqh", "<span>" + (all - todo.length + 1) + " of " + all + "</span>"), p = el("div", "sq", Q.question);
  if (Q.speak) { var play = el("button", "splay", "🔊<span>Hear it</span>"); play.type = "button"; play.onclick = function () { speak(Q.speak.text, Q.speak.lang); }; if (!quiet) speak(Q.speak.text, Q.speak.lang); }
  var opts = el("div", "opts sopts"), say = el("div", "ssay"); say.setAttribute("aria-live", "polite");
  Q.options.forEach(function (o) {
    opts.appendChild(btn(esc(o), "", function () {
      var ok = o === Q.answer; todo.shift(); if (!ok) todo.push(make);
      [].forEach.call(opts.children, function (b, k) { b.disabled = true; b.classList.add(Q.options[k] === Q.answer ? "right" : Q.options[k] === o ? "wrong" : "rest"); });
      var why = (Q.explain || []).filter(Boolean); if (why.length > 1 && why[0] === "<b>" + Q.answer + "</b>") why.shift();
      say.innerHTML = '<span class="badge ' + (ok ? "ok" : "no") + '">' + (ok ? "Right" : "Not quite") + "</span><p>" + why.slice(0, 2).join(" ") + (ok ? "" : " <i>This one comes back in a moment.</i>") + "</p>";
      if (Q.speakAfter && (!Q.speak || !ok)) speak(Q.speakAfter.text, Q.speakAfter.lang);
      var nx = btn(todo.length ? "Next question" : "Finish", "", function () { askRun(ask, todo, all, done, false); }); say.appendChild(nx); typeset(say); nx.focus({ preventScroll: true });
    }));
  });
  ask.appendChild(top); ask.appendChild(p); if (play) ask.appendChild(play); ask.appendChild(opts); ask.appendChild(say); typeset(ask);
}
/* a lesson without cards: its small questions, under what it says */
function drawChecks(host, L) {
  var box = el("section", "steps1 checks1", '<h3 class="sech">Check yourself</h3>'), ask = el("div", "sask"), todo = L.checks.map(function (k) { return function () { return checkQ(k, Math.random); }; });
  box.appendChild(ask); host.appendChild(box); askRun(ask, todo, todo.length, function () { return "You have the ideas. Now the drill."; }, true); return box;
}
