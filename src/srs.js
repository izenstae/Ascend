/* ============================================================
   SRS: spaced repetition
   A skill is one drill generator, one word, or one lesson's rule. It
   sits in a Leitner box, and each box has a review interval that
   roughly doubles. What a due review takes depends on its kind:
     fact (a word, a rule card): one unaided right recall. A new one
       takes two, with other items in between.
     drill (a kind of problem): three different problems.
   A slow right answer is a right answer: speed is kept as a score of
   its own (srsFluency) and holds a box back only where speed is the
   skill (opt.gate: quant, chess, poker), from box 5 up.
   A right answer with a hint finishes the day's review but leaves the
   interval as it was. A miss drops a box, and the skill cannot climb
   again until the next day.
   ============================================================ */

var SRS_DAY = 864e5;
var SRS_DAYS = [0, 1, 3, 7, 16, 35, 80, 180];        /* interval once promoted into box i */
var SRS_TOP = SRS_DAYS.length - 1;
var SRS_SLACK = 4 * 36e5;                             /* due a few hours early, so "same time tomorrow" counts */
var SRS_LEVELS = ["new", "learning", "familiar", "solid", "solid", "fluent", "automatic", "automatic"];
var SRS_HIST = 20;

function srsNew() {
  return { box: 0, due: 0, run: 0, n: 0, ok: 0, lapses: 0, last: 0, secs: 0, hist: [] };
}

/* the time goal for a skill at a box: the drill's target at first,
   tightening 6% per box to 60% of it at the top */
function srsGoal(target, box) {
  return Math.round(10 * target * Math.max(0.6, 1 - 0.06 * box)) / 10;
}

/* what a kind of skill is, for its review rule: words and rule cards are facts, everything else is a kind of problem */
function srsKind(kind) { return kind === "rule" || kind === "word" || kind === "fact" ? "fact" : "drill"; }
/* answers a due review takes. SRS_STRICT: one more of each, a setting of the hub (never set in PokerPro on its own) */
var SRS_STRICT = 0;
function srsNeed(box, kind) { return (srsKind(kind) === "fact" ? (box === 0 ? 2 : 1) : 3) + SRS_STRICT; }
var SRS_GATE = 5;                                     /* the box from which speed counts, where it counts at all */

function srsLevel(s) { return SRS_LEVELS[s ? s.box : 0]; }
function srsIsDue(s, now) { return !s || now >= s.due; }

/* One answer. opt: { kind: "word" | "rule" | "drill" ..., hint: a hint was used, gate: speed counts for this skill }
   Returns { ev, box, goal, slow (over the goal), ... }:
     miss
     up      a box higher, next in `days`
     clean   right. run of need answers so far; held: why a finished review did not climb ("lapse", "hint", "speed", "top"), next in `days`
   A miss makes the skill due now, so it comes back this session. In a drill a missed problem still counts as one of the
   review's three, but the last one has to be right; a fact starts its count again.
   Practice on a skill that is not due changes neither its box nor its count: only spacing moves it. */
function srsRecord(s, ok, secs, target, now, opt) {
  opt = opt || {};
  var goal = srsGoal(target, s.box), slow = secs > goal, need = srsNeed(s.box, opt.kind), fact = srsKind(opt.kind) === "fact";
  s.n++; s.last = now;
  s.secs += Math.min(secs, target * 3 + 20);
  s.hist.push(ok ? Math.round(100 * secs / target) / 100 : -1);
  if (s.hist.length > SRS_HIST) s.hist.shift();
  if (!ok) {
    if (s.box > 0) { s.lapses++; s.box--; }
    s.run = fact || now < s.due ? 0 : Math.min((s.run || 0) + 1, srsNeed(s.box, opt.kind) - 1); s.due = now; s.lapsed = now;
    return { ev: "miss", box: s.box, goal: goal, slow: slow };
  }
  s.ok++;
  if (now < s.due) return { ev: "clean", box: s.box, goal: goal, slow: slow, run: s.run, need: need, early: true };
  if (opt.hint) s.aid = 1;
  s.run = Math.min((s.run || 0) + 1, need);
  if (s.run < need) return { ev: "clean", box: s.box, goal: goal, slow: slow, run: s.run, need: need };
  /* the review is done: up a box, unless something holds it */
  var held = !srsCanClimb(s, now) ? "lapse" : s.aid ? "hint" : opt.gate && s.box >= SRS_GATE && srsPaceLast(s, 3) > goal / target ? "speed" : s.box >= SRS_TOP ? "top" : "";
  s.run = 0; delete s.aid;
  if (!held) { s.box++; s.due = now + SRS_DAYS[s.box] * SRS_DAY - SRS_SLACK; return { ev: "up", box: s.box, goal: goal, slow: slow, days: SRS_DAYS[s.box] }; }
  if (held === "lapse") { var d = new Date(now); s.due = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); return { ev: "clean", box: s.box, goal: goal, slow: slow, run: need, need: need, held: held, days: 1 }; }
  s.due = now + Math.max(1, SRS_DAYS[s.box]) * SRS_DAY - SRS_SLACK;
  return { ev: "clean", box: s.box, goal: goal, slow: slow, run: need, need: need, held: held, days: Math.max(1, SRS_DAYS[s.box]) };
}
/* work done outside the app that counts as one of a drill's problems (a homework problem solved alone). A review due within two
   days takes it early, but only a due one can finish */
function srsCredit(s, target, now) {
  if (!s) return null;
  if (now >= s.due) return srsRecord(s, true, target * 0.8, target, now, { kind: "drill" });
  if (s.due - now <= 2 * SRS_DAY) { s.run = Math.min((s.run || 0) + 1, 2); return { ev: "clean", box: s.box, run: s.run, need: 3 }; }
  return null;
}
/* the middle pace of the last k right answers, as a multiple of the target */
function srsPaceLast(s, k) { var h = (s && s.hist || []).filter(function (x) { return x >= 0; }).slice(-k).sort(function (a, b) { return a - b; }); return h.length ? h[(h.length - 1) >> 1] : 0; }
/* speed as a score of its own: the share of recent right answers inside the goal of the skill's box. null before there are three */
function srsFluency(s, k) {
  var h = (s && s.hist || []).slice(-(k || 10)).filter(function (x) { return x >= 0; }), g = srsGoal(1, s ? s.box : 0);
  return h.length < 3 ? null : h.filter(function (x) { return x <= g + 1e-9; }).length / h.length;
}

/* promotion is gated to the day after the last lapse */
function srsCanClimb(s, now) { return !s.lapsed || srsDayKey(now) > srsDayKey(s.lapsed); }

/* put a skill on the schedule after a passed checkpoint: first review tomorrow */
function srsGraduate(s, now) {
  if (s.box < 1) { s.box = 1; s.run = 0; s.due = now + SRS_DAYS[1] * SRS_DAY - SRS_SLACK; }
}

/* a skill whose lesson was just passed. A problem type goes on the schedule for tomorrow: the checkpoint was its first session.
   A fact needs two right recalls first, so one the checkpoint did not ask twice stays new and due now */
function srsStart(s, now, kind) {
  if (srsKind(kind) === "fact" && s.box < 1) { s.due = Math.min(s.due || now, now); return s; }
  srsGraduate(s, now); return s;
}

/* recent accuracy and median speed (as a multiple of the drill's target) */
function srsRecent(s, k) {
  var h = (s && s.hist || []).slice(-(k || 10));
  if (!h.length) return { n: 0, acc: 0, pace: 0 };
  var good = h.filter(function (x) { return x >= 0; }).sort(function (a, b) { return a - b; });
  return {
    n: h.length,
    acc: good.length / h.length,
    pace: good.length ? good[good.length >> 1] : 0
  };
}

/* Choose the next skill. Due skills dominate, overdue ones more so;
   weak ones get extra weight; the one just asked is damped so the
   session interleaves; a recent miss comes back after a short gap.
   ctx: { last, retry, idle } where idle weights skills that are not due. */
function srsPick(pool, skills, now, ctx, rnd) {
  rnd = rnd || Math.random;
  ctx = ctx || {};
  var retry = ctx.retry || [];
  for (var i = 0; i < retry.length; i++) {
    if (retry[i].wait <= 0 && pool.indexOf(retry[i].m) >= 0) return retry.splice(i, 1)[0].m;
  }
  /* what waits for its turn again is left out, so other items come in between: but not when nothing else is left */
  var wait = retry.filter(function (r) { return r.wait > 0; }).map(function (r) { return r.m; }), rest = pool.filter(function (m) { return wait.indexOf(m) < 0; });
  if (rest.length) pool = rest;
  var w = pool.map(function (m) {
    var s = skills[m];
    var x;
    if (srsIsDue(s, now)) {
      var late = s ? Math.max(0, (now - s.due) / SRS_DAY) : 0;
      x = 5 + Math.min(4, late) + (!s || s.box === 0 ? 2 : 0);
    } else x = ctx.idle != null ? ctx.idle : 0.6;     /* not due: filler, for interleaving */
    var r = srsRecent(s, 10);
    if (r.n) x *= 1 + 2 * (1 - r.acc) + Math.max(0, Math.min(1, r.pace - 0.8));
    if (m === ctx.last && pool.length > 1) x *= 0.2;
    return x;
  });
  var tot = w.reduce(function (a, b) { return a + b; }, 0);
  if (!(tot > 0)) return pool[(rnd() * pool.length) | 0];
  var u = rnd() * tot;
  for (var j = 0; j < pool.length; j++) { u -= w[j]; if (u < 0) return pool[j]; }
  return pool[pool.length - 1];
}

/* advance the retry queue by one question, and add a miss to it */
function srsTickRetry(ctx) { (ctx.retry || []).forEach(function (r) { r.wait--; }); }
function srsQueueRetry(ctx, m) {
  ctx.retry = ctx.retry || [];
  if (!ctx.retry.some(function (r) { return r.m === m; })) ctx.retry.push({ m: m, wait: 2 });
}

/* a second recall of a new fact, after two others */
function srsAgain(ctx, m, res, kind) { if (srsKind(kind) === "fact" && res.ev === "clean" && !res.held && !res.early && res.run < res.need) srsQueueRetry(ctx, m); }

/* never the same problem twice: what a question looks like, and another one when it was asked lately.
   seen: { skill: [the last SRS_SEEN questions, as short codes] } */
var SRS_SEEN = 30;
function srsSig(q) {
  var t = JSON.stringify([q.question, q.lines, q.board && q.board.fen, q.speak && q.speak.text, q.flash, q.cards, q.table, q.kind === "recall" ? q.rule : q.answer]), h = 5381;
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function srsFresh(seen, make, idOf) {
  var best = null, far = Infinity, id = null, g = "";
  for (var i = 0; i < 25; i++) {
    var q = make(), k = idOf(q), sig = srsSig(q), at = (seen[k] || []).lastIndexOf(sig);
    if (at < far) { far = at; best = q; id = k; g = sig; }
    if (at < 0) break;
  }
  seen[id] = (seen[id] || []).filter(function (x) { return x !== g; }).concat([g]).slice(-SRS_SEEN);
  return best;
}

function srsDueList(ids, skills, now) {
  return ids.filter(function (m) { return skills[m] && srsIsDue(skills[m], now); });
}

/* local calendar day, for the practice log and the day streak */
function srsDayKey(t) {
  var d = new Date(t);
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}

/* the local calendar day before a key: noon-anchored, so a DST change never skips or repeats a day */
function srsPrevDay(key) {
  var p = key.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2], 12);
  d.setDate(d.getDate() - 1);
  return srsDayKey(d.getTime());
}

function srsDayStreak(log, now) {
  var n = 0, k = srsDayKey(now);
  if (!log[k]) k = srsPrevDay(k);                     /* today not started yet does not break it */
  while (log[k]) { n++; k = srsPrevDay(k); }
  return n;
}

if (typeof module !== "undefined") module.exports = {
  SRS_DAY: SRS_DAY, SRS_DAYS: SRS_DAYS, SRS_TOP: SRS_TOP, srsNew: srsNew, srsGoal: srsGoal, srsNeed: srsNeed,
  srsLevel: srsLevel, srsIsDue: srsIsDue, srsRecord: srsRecord, srsGraduate: srsGraduate, srsRecent: srsRecent,
  srsPick: srsPick, srsTickRetry: srsTickRetry, srsQueueRetry: srsQueueRetry, srsDueList: srsDueList,
  srsDayKey: srsDayKey, srsDayStreak: srsDayStreak, srsPrevDay: srsPrevDay, srsCanClimb: srsCanClimb,
  srsKind: srsKind, srsCredit: srsCredit, srsFluency: srsFluency, srsStart: srsStart, srsAgain: srsAgain, srsSig: srsSig, srsFresh: srsFresh
};
