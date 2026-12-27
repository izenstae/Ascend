/* ============================================================
   TROPHIES: the ones that tell a story
   core.js holds the first set, mostly totals. These look at how the
   work went: a comeback, a game won from behind, a lucky second on
   the clock, a day that held three languages. Three kinds:
     - read from the saved record (days, skills, games, runs), so they
       count what was done before this version too;
     - moments, seen as they happen (trAnswer, trSure) and kept only as
       the date they were won, in gstate.seen, which already syncs;
     - secret ones, which show a riddle until they are won.
   Nothing about health, money, goals or check-ins may be a trophy: those
   stay locked on this device, and the list of trophies won does not.
   Pure functions, tested by test/sb_trophies.test.js.
   ============================================================ */
var TR_SHELVES = [
  { id: "comeback", name: "Comebacks", sub: "Won by getting back up", k: "he" },
  { id: "ice", name: "On the ice", sub: "Hockey's own statistics, earned at a desk", k: "sv" },
  { id: "memory", name: "Memory and nerve", sub: "What stuck, and how sure you were", k: "polymath" },
  { id: "board", name: "The board and the table", sub: "How the game was won, not how many", k: "chess" },
  { id: "numbers", name: "Quick numbers", sub: "Patterns in your quant runs", k: "quant" },
  { id: "words", name: "Words and ideas", sub: "Languages, books and proofs", k: "es" },
  { id: "long", name: "The long road", sub: "Streaks, firsts and big totals", k: "poker" },
  { id: "secret", name: "Secret", sub: "A riddle each. The name appears when you win it", k: "math250" }
];
/* the first set (core.js): its shelf, icon and where it is earned */
var TR_FIRST = {
  first: ["long", "🚩", "#/skills"], four: ["long", "🧭", "#/skills"], streak3: ["long", "🔥", "#/home"], streak7: ["long", "🧊", "#/home"], streak30: ["long", "📆", "#/home"], streak100: ["long", "🗿", "#/home"],
  solid1: ["memory", "🧱", "#/skills"], auto1: ["memory", "⚡", "#/skills"], auto25: ["memory", "🛫", "#/skills"], words100: ["words", "🔤", "#/skills"], words500: ["words", "📖", "#/skills"],
  ans100: ["long", "💯", "#/skills"], ans1000: ["long", "🏔️", "#/skills"], plan7: ["long", "🗓️", "#/home"], chessWin: ["board", "♟️", "#/c/chess/apply"], chess1500: ["board", "🎯", "#/c/chess/apply/rush"],
  conv1: ["words", "💬", "#/skills"], bible: ["words", "📜", "#/c/he/apply"], sweep: ["memory", "🧹", "#/skills"], school: ["words", "🎓", "#/school"]
};
var TR_DAY = 864e5;

function trDays(plog) { return Object.keys(plog || {}).filter(function (k) { return /^\d{4}-\d\d-\d\d$/.test(k) && plog[k]; }).sort(); }
function trAt(key) { var p = key.split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
function trGap(a, b) { return Math.round((trAt(b) - trAt(a)) / TR_DAY); }
/* the longest run of days in a row, or of the same weekday when step is 7 */
function trRun(days, step) {
  var set = {}, best = 0; days.forEach(function (k) { set[k] = 1; });
  days.forEach(function (k) { var n = 0, d = trAt(k); while (set[srsDayKey(d.getTime())]) { n++; d.setDate(d.getDate() - step); } best = Math.max(best, n); });
  return best;
}
/* the tracks studied five minutes or more on a day: the hub's log, and PokerPro's own */
function trTracks(d, pk) {
  var out = Object.keys(d && d.by || {}).filter(function (c) { return c !== "poker" && (d.by[c].s || 0) >= 300; });
  if (pk && (pk.s || 0) >= 300) out.push("poker");
  return out;
}

/* ---- the days ---- */
function trDayFacts(plog, pk, today, gameDay) {
  plog = plog || {}; pk = pk || {};
  var days = trDays(plog), f = { phoenix: 0, trio: 0, five: 0, week: 0, sat: 0, mirror: 0, quick: 0, game: 0, newYear: 0, sweeps3: 0, early: 0, planRun: 0 };
  var active = trDays(Object.assign({}, pk, plog)).filter(function (k) { return (plog[k] && (plog[k].n || plog[k].s >= 60)) || (pk[k] && (pk[k].n || pk[k].s >= 60)); });
  active.forEach(function (k, i) {
    var d = plog[k] || {}, by = d.by || {}, T = trTracks(d, pk[k]);
    if (i && trGap(active[i - 1], k) >= 7 && d.g) f.phoenix = 1;
    f.trio = Math.max(f.trio, ["sv", "he", "es"].filter(function (c) { return by[c] && by[c].ok > 0; }).length);
    f.five = Math.max(f.five, T.length);
    var seen = {}; for (var j = i; j >= 0 && trGap(active[j], k) < 7; j--) trTracks(plog[active[j]], pk[active[j]]).forEach(function (c) { seen[c] = 1; });
    f.week = Math.max(f.week, Object.keys(seen).length);
    if (d.g && d.s < 900) f.quick = 1;
    if (d.g && /-01-01$/.test(k)) f.newYear = 1;
    if (d.g && gameDay && trGap(k, today) <= 1 && gameDay(k)) f.game = 1;
    /* a day still being lived passes through many totals: only a finished one counts */
    var x = String(d.x || 0); if (k < today && x.length >= 3 && x === x.split("").reverse().join("")) f.mirror = 1;
    f.sweeps3 = Math.max(f.sweeps3, d.sw || 0);
    if (d.pd >= 2) f.early = 1;
  });
  f.sat = trRun(days.filter(function (k) { return plog[k].g && trAt(k).getDay() === 6; }), 7);
  f.planRun = trRun(days.filter(function (k) { return plog[k].pd; }), 1);
  return f;
}

/* ---- the skills: rows of { box, lapses, hist, rule } ---- */
function trSkillFacts(rows) {
  var f = { nemesis: 0, capsule: 0, reflex: 0 };
  rows.forEach(function (s) {
    if (s.lapses >= 4) f.nemesis = Math.max(f.nemesis, s.box);
    f.capsule = Math.max(f.capsule, s.box);
    if (s.rule) return;
    var run = 0; (s.hist || []).forEach(function (x) { run = x >= 0 && x < 0.5 ? run + 1 : 0; f.reflex = Math.max(f.reflex, run); });
  });
  return f;
}
/* words that mean the same thing in several languages. lists: { language: [{ g: gloss, id }] }; known(id) */
function trGlosses(g) { return String(g || "").toLowerCase().replace(/\([^)]*\)/g, "").split(/[;,\/]/).map(function (x) { return x.replace(/[?!.]/g, "").trim(); }).filter(Boolean); }
function trRosetta(lists, known) {
  var by = {}, best = 0;
  Object.keys(lists).forEach(function (l) { lists[l].forEach(function (it) { if (!known(it.id)) return; trGlosses(it.g).forEach(function (g) { (Object.prototype.hasOwnProperty.call(by, g) ? by[g] : (by[g] = {}))[l] = 1; }); }); });
  Object.keys(by).forEach(function (g) { best = Math.max(best, Object.keys(by[g]).length); });
  return best;
}

/* ---- chess: the games are kept as moves, so each is played over once to see how it went ---- */
var TR_GAMES = {};
function trReplay(g) {
  var key = g.t + ":" + (g.moves || []).length;
  if (TR_GAMES[key]) return TR_GAMES[key];
  var out = { behind: 0, passant: false, under: false }, s = chStart(), ok = true;
  (g.moves || []).forEach(function (san) {
    if (!ok) return;
    var m = chParseSan(s, san), hero = s.side === g.color; if (!m) { ok = false; return; }
    if (hero && m.flag === "ep") out.passant = true;
    if (hero && m.promo && Math.abs(m.promo) !== CH_Q) out.under = true;
    chMake(s, m);
    /* counted after your own move, so a trade half made is not a deficit */
    if (hero) out.behind = Math.max(out.behind, -g.color * trPoints(s));
  });
  return (TR_GAMES[key] = out);
}
function trPoints(s) { var t = 0; for (var i = 21; i <= 98; i++) { var p = s.b[i]; if (p && chOnBoard(i)) t += (p > 0 ? 1 : -1) * CH_POINTS[Math.abs(p)]; } return t; }
function trChessFacts(games) {
  var f = { black: 0, clean: 0, pawn: 0, ashes: 0, mini: 0, marathon: 0, rematch: 0, passant: 0, under: 0, winDays: {} }, lost = {};
  (games || []).slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (g) {
    var ms = g.moves || [], last = ms[ms.length - 1] || "", win = g.result === "win", R = ms.length ? trReplay(g) : null;
    if (g.result === "loss") lost[g.level] = 1;
    if (R && R.passant) f.passant = 1;
    if (R && R.under) f.under = 1;
    if (!win) return;
    f.winDays[srsDayKey(g.t)] = 1;
    if (g.color === -1) f.black = 1;
    if (lost[g.level]) f.rematch = 1;
    var gr = g.grades || {}; if (g.n >= 15 && !gr.Mistake && !gr.Blunder) f.clean = 1;
    if (/^[a-h].*#$/.test(last)) f.pawn = 1;
    if (g.n > 0 && g.n <= 15) f.mini = 1;
    if (g.n >= 60) f.marathon = 1;
    if (R && R.behind >= 5) f.ashes = 1;
  });
  return f;
}

/* ---- quant runs, each game on each step by itself ---- */
function trQuantFacts(runs) {
  var f = { photo: 0, metronome: 0, stairs: 0, sampler: 0, answer: 0 }, by = {}, games = {};
  (runs || []).filter(function (r) { return r.g !== "block" && r.g !== "real" && r.g !== "stop"; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (r) { games[r.g] = 1; (by[r.g + ":" + r.tier] = by[r.g + ":" + r.tier] || []).push(r.score); if (r.score === 42) f.answer = 1; });
  f.sampler = Object.keys(games).length;
  Object.keys(by).forEach(function (k) {
    var best = null, up = 1, a = by[k];
    a.forEach(function (x, i) {
      if (best != null && best >= 5 && x === best + 1) f.photo = 1;
      best = best == null ? x : Math.max(best, x);
      up = i && x > a[i - 1] ? up + 1 : 1; if (x > 0) f.stairs = Math.max(f.stairs, up);
      var w = a.slice(Math.max(0, i - 4), i + 1); if (w.length === 5 && Math.min.apply(null, w) >= 10 && Math.max.apply(null, w) - Math.min.apply(null, w) <= 2) f.metronome = 1;
    });
  });
  return f;
}
/* a goal, an assist and a fight in one day: the daily goal, a right answer that took a hint, a win over the engine */
function trHowe(plog, winDays) { return trDays(plog).reduce(function (b, k) { return Math.max(b, (plog[k].g ? 1 : 0) + (plog[k].as ? 1 : 0) + (winDays[k] ? 1 : 0)); }, 0); }

/* ---- the list. f: { day, sk, ch, qt, howe, rosetta, stage: [done, of, name], owed: [due, skills], calib, conv, convClean, dict, board, books, essays, table: [good, decisions] } ---- */
function trTrophies(f) {
  var T = [], D = f.day, S = f.sk, C = f.ch, Q = f.qt, cal = f.calib || {}, sure = cal.s || [0, 0], guess = cal.g || [0, 0];
  /* riddle: a secret one. note: where you stand, when a plain count would mislead */
  function add(shelf, id, icon, name, about, cur, max, href, more) { cur = +cur || 0; T.push(Object.assign({ id: id, shelf: shelf, icon: icon, name: name, about: about, cur: Math.max(0, Math.min(cur, max)), max: max, got: cur >= max, href: href || "" }, more || {})); }
  function moment(shelf, id, icon, name, about, href, riddle) { add(shelf, id, icon, name, about, 0, 1, href, riddle ? { riddle: riddle, moment: true } : { moment: true }); }
  function secret(id, icon, name, about, won, riddle) { add("secret", id, icon, name, about, won ? 1 : 0, 1, "", { riddle: riddle }); }

  add("comeback", "nemesis", "🐉", "Nemesis", "Take a skill that has knocked you down four times or more all the way up to fluent.", S.nemesis, 5, "#/skills", { unit: "box" });
  add("comeback", "phoenix", "🐣", "Phoenix", "Come back after a week or more away, and hit your daily goal that same day.", D.phoenix, 1, "#/home");
  moment("comeback", "shortmem", "🐠", "Goldfish memory", "Miss three in a row, forget about it, and get the next ten right.", "#/skills");
  add("comeback", "rematch", "🥊", "Rematch", "Beat a level of the chess engine that has beaten you.", C.rematch, 1, "#/c/chess/apply");
  add("comeback", "ashes", "🌋", "From the ashes", "Win a chess game after being five points or more behind.", C.ashes, 1, "#/c/chess/apply");

  add("ice", "gameday", "🏒", "Two-way player", "Hit your daily goal on a day you also play a game or travel for one.", D.game, 1, "#/calendar/week");
  add("ice", "hattrick", "🎩", "Hat trick", "Three clean sweeps in one day: review sessions of 10 or more at 90% or better.", D.sweeps3, 3, "#/skills");
  add("ice", "howe", "🧤", "Gordie Howe hat trick", "A goal, an assist and a fight in one day: your daily goal, a right answer that took a hint, and a win over the chess engine.", f.howe, 3, "#/home");
  moment("ice", "shutout", "🥅", "Shutout", "Finish a review session of 10 or more without letting one in.", "#/skills");
  add("ice", "quickshift", "⏱️", "Short shift", "Hit your daily goal with under 15 minutes on the clock.", D.quick, 1, "#/home");
  moment("ice", "buzzer", "🚨", "Buzzer beater", "Get one right with less than half a second left on the clock.", "#/skills");

  moment("memory", "oldfriend", "🤝", "Old friend", "Answer a skill right and in time, first try, after a month without seeing it.", "#/skills");
  add("memory", "capsule", "⏳", "Time capsule", "Get a skill to the top box. It has to survive being left alone for 80 days.", S.capsule, 7, "#/skills", { unit: "box" });
  add("memory", "reflex", "🦎", "Reflex", "Ten right in a row on one skill, each in under half its time.", S.reflex, 10, "#/skills");
  add("memory", "sure", "🔮", "Called it", "Say you are sure 50 times, and be right at least 90% of them.", sure[0] >= 50 && sure[1] / sure[0] < 0.9 ? 49 : sure[0], 50, "#/skills", { note: sure[0] ? Math.round(100 * sure[1] / sure[0]) + "% right when sure" : "" });
  moment("memory", "nerves", "❄️", "Ice in the veins", "Say you are sure ten times in a row, and be right every time.", "#/skills");
  add("memory", "doubt", "🤷", "Honest doubt", "Say you are guessing 20 times, and be right on fewer than half. Knowing what you don't know is a skill.", guess[0] >= 20 && guess[1] / guess[0] >= 0.5 ? 19 : guess[0], 20, "#/skills", { note: guess[0] ? Math.round(100 * guess[1] / guess[0]) + "% right when guessing" : "" });
  add("memory", "stage", "🏛️", "Load-bearing", "Get every skill in one whole stage of a course to solid or better.", f.stage[0], f.stage[1], "#/skills", { note: f.stage[2] ? "closest: " + f.stage[2] : "" });
  add("memory", "owed", "🕊️", "Nothing owed", "With 40 skills or more on your schedule, have no review waiting in any track.", f.owed[1] >= 40 && !f.owed[0] ? 1 : 0, 1, "#/skills", { note: f.owed[1] < 40 ? f.owed[1] + " of 40 skills" : f.owed[0] + " waiting" });

  add("board", "blackwin", "🖤", "Black magic", "Beat the engine with the black pieces.", C.black, 1, "#/c/chess/apply");
  add("board", "cleanwin", "🧼", "Clean hands", "Win a game of 15 moves or more without a mistake or a blunder.", C.clean, 1, "#/c/chess/apply");
  add("board", "pawnmate", "🐜", "Small but deadly", "Give checkmate with a pawn.", C.pawn, 1, "#/c/chess/apply");
  add("board", "miniature", "💥", "Over by lunch", "Win a chess game in 15 moves or fewer.", C.mini, 1, "#/c/chess/apply");
  add("board", "marathon", "🐢", "Triple overtime", "Win a chess game that takes you 60 moves or more.", C.marathon, 1, "#/c/chess/apply");
  add("board", "tablesense", "🃏", "Table sense", "Over 50 or more poker decisions, make three in four Good or Best. The cards do not matter.", f.table[1] >= 50 && f.table[0] / f.table[1] < 0.75 ? 49 : f.table[1], 50, "#/poker/play", { note: f.table[1] ? Math.round(100 * f.table[0] / f.table[1]) + "% Good or Best" : "" });

  add("numbers", "photo", "📸", "Photo finish", "Beat your best in a quant game by exactly one.", Q.photo, 1, "#/quant");
  add("numbers", "metronome", "🎼", "Metronome", "Five runs in a row of one game within two points of each other, all 10 or higher.", Q.metronome, 1, "#/quant");
  add("numbers", "stairs", "🪜", "Staircase", "Four runs in a row of one game, each better than the last.", Q.stairs, 4, "#/quant");
  add("numbers", "sampler", "🍱", "Tasting menu", "Finish a run of ten different quant games.", Q.sampler, 10, "#/quant");

  add("words", "breakfast", "🥐", "Three-language breakfast", "Get something right in Swedish, Hebrew and Spanish on the same day.", D.trio, 3, "#/skills");
  add("words", "rosetta", "🪨", "Rosetta stone", "Know the same word in all three languages.", f.rosetta, 3, "#/skills", { unit: "languages" });
  add("words", "passport", "🛂", "Passport stamps", "Finish a conversation at 80% or better in each of the three languages.", f.conv, 3, "#/skills");
  add("words", "local", "🏡", "Mistaken for a local", "Finish a conversation with every single reply doing the job.", f.convClean, 1, "#/skills");
  add("words", "pitch", "👂", "Perfect pitch", "Take a whole dictation on the Full step without one wrong sentence.", f.dict, 1, "#/skills");
  add("words", "chalk", "🧑‍🏫", "Chalk dust", "Give a whole proof at the whiteboard, clean, with no hints.", f.board, 1, "#/c/math250/apply/board");
  add("words", "cover", "📕", "Cover to cover", "Finish a book and write its note with the book closed.", f.books, 1, "#/polymath");
  add("words", "bridge", "🌉", "Bridge builder", "Finish an essay that joins two fields.", f.essays, 1, "#/polymath/fields");

  add("long", "pentathlon", "🏅", "Pentathlon", "Five minutes or more in five different tracks, all in one day.", D.five, 5, "#/skills");
  add("long", "renaissance", "🎨", "Renaissance week", "Study eight different tracks inside seven days.", D.week, 8, "#/skills");
  add("long", "saturdays", "🌤️", "Saturday person", "Hit your daily goal four Saturdays in a row.", D.sat, 4, "#/home");
  add("long", "earlynight", "🌙", "Evening off", "Finish the whole day's plan before 8 pm.", D.early, 1, "#/home");
  moment("long", "dawn", "🌅", "Before the rink opens", "Finish a review session of 10 or more before 7 in the morning.", "#/skills");

  secret("mirror", "🪞", "Mirror day", "End a day on an XP total that reads the same both ways.", D.mirror, "Some days look the same coming and going.");
  secret("answer42", "🌌", "The answer", "Score exactly 42 in a quant game.", Q.answer, "Life, the universe and a timed run.");
  secret("passant", "👻", "It was there a second ago", "Capture en passant.", C.passant, "Take a piece from a square you never land on.");
  secret("under", "🐴", "Modest ambitions", "Promote a pawn to something other than a queen.", C.under, "Reach the top, and turn down the crown.");
  secret("newyear", "🎆", "First footing", "Hit your daily goal on January 1.", D.newYear, "Everyone promises to start today. You have to finish today.");
  moment("secret", "pi", "🥧", "Pi o'clock", "Get a math question right at 3:14 in the afternoon.", "", "A math answer, served at exactly the right minute.");
  moment("secret", "eleven", "🎸", "This one goes to eleven", "Get one right in exactly 11.0 seconds.", "", "Ten is as loud as most people go. Take a moment more.");
  return T;
}
/* won trophies stay won, whatever slips later; and the last one, which counts the shelves themselves */
function trAll(first, own, seen) {
  seen = seen || {};
  var T = first.map(function (t) { var m = TR_FIRST[t.id] || ["long", "🏆", ""]; return Object.assign({ shelf: m[0], icon: m[1], href: m[2] }, t); }).concat(own);
  T.forEach(function (t) { if (seen[t.id]) { t.got = true; t.cur = t.max; t.at = seen[t.id]; } });
  var shelves = TR_SHELVES.length, have = TR_SHELVES.filter(function (S) { return T.some(function (t) { return t.got && t.shelf === S.id; }); }).length;
  var last = { id: "shelves", shelf: "long", icon: "🗄️", name: "Something on every shelf", about: "Win at least one trophy of each kind, the secret ones too.", cur: have, max: shelves, got: have >= shelves, href: "" };
  if (seen.shelves) { last.got = true; last.cur = last.max; last.at = seen.shelves; }
  return T.concat([last]);
}
/* the open ones closest to being won, by the share already done; one-off moments have no share */
function trNear(T, n) { return T.filter(function (t) { return !t.got && !t.riddle && t.max > 1 && t.cur > 0; }).sort(function (a, b) { return b.cur / b.max - a.cur / a.max; }).slice(0, n); }

/* ---- moments. st lives as long as the page is open ---- */
function trState() { return { miss: 0, back: 0, sure: 0 }; }
/* one graded answer: { ok, secs, goal, clean: no hint and not self-marked, last: when the skill was last answered, now, course } */
function trAnswer(st, a) {
  var out = [];
  if (a.ok) { if (st.back) { st.back++; if (st.back > 10) { out.push("shortmem"); st.back = 0; } } st.miss = 0; }
  else { st.miss++; st.back = st.miss >= 3 ? 1 : 0; }
  if (!a.ok || !a.clean) return out;
  if (a.secs <= a.goal && a.goal - a.secs < 0.5) out.push("buzzer");
  if (a.last && a.now - a.last >= 30 * TR_DAY && a.secs <= a.goal) out.push("oldfriend");
  if (a.secs >= 10.95 && a.secs < 11.05) out.push("eleven");
  var d = new Date(a.now); if (d.getHours() === 15 && d.getMinutes() === 14 && ["math250", "stat455", "quant"].indexOf(a.course) >= 0) out.push("pi");
  return out;
}
function trSure(st, conf, ok) { if (conf !== "s") return []; st.sure = ok ? st.sure + 1 : 0; return st.sure === 10 ? ["nerves"] : []; }
function trSession(S, now) {
  if (S.kind !== "due" || S.n < 10) return [];
  return (S.ok === S.n ? ["shutout"] : []).concat(new Date(now).getHours() < 7 && new Date(now).getHours() >= 4 ? ["dawn"] : []);
}

if (typeof module !== "undefined") module.exports = {
  TR_SHELVES: TR_SHELVES, TR_FIRST: TR_FIRST, trDayFacts: trDayFacts, trSkillFacts: trSkillFacts, trRosetta: trRosetta, trReplay: trReplay, trChessFacts: trChessFacts, trQuantFacts: trQuantFacts,
  trHowe: trHowe, trTrophies: trTrophies, trAll: trAll, trNear: trNear, trState: trState, trAnswer: trAnswer, trSure: trSure, trSession: trSession
};
