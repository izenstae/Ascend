/* ============================================================
   PLANNER: the learning calendar
   Takes your week (classes, hockey, anything fixed), a daily
   study cap, and what each skill needs today (reviews due, the
   next lesson, a practice session), and lays out a day that fits
   the free windows without overloading you.
   Who gets time first is a matter of tiers (plTier): school, then
   Swedish and Quant with a protected minimum each, then one of the
   two games, then Polymath. When a day is short it is dropped from
   the other end. Inside the day:
     1. the hardest work goes to the best hours, never right before
        training, and Quant never right after math or last at night
     2. new material is capped: a couple of new lessons a day outside
        school, never two in one skill, because new items are what
        overload the schedule a week later
     3. kinds of work alternate, with breaks between the blocks
     4. sleep first: the evening stops a wind-down before bed, bed is a
        full night before the morning, and a late game moves the next
        day's start. A short night, a game or a trip makes a small day
   Homework, assignments, Series 63 and Quant's games all count in the
   day's limit; only goal steps and the senior project are outside it.
   The plan is always what is LEFT of the day: work already done
   comes off the budget and off its own block, and a block only
   stays on today if a free window still holds it.
   Pure functions: the Calendar screen calls them, the tests call
   them with hand-made weeks.
   ============================================================ */

var PL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var PL_DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var PL_KINDS = { class: "Class", hockey: "Hockey", game: "Game or travel", work: "Work", other: "Busy" };
/* every track the planner knows, with its starting priority (3 focus, 2 normal, 1 light, 0 paused);
   a track missing from a saved priority map counts as 2, the same as the settings page shows it */
var PL_TRACKS = [["poker", 2], ["chess", 2], ["sv", 3], ["he", 0], ["es", 0], ["polymath", 2], ["quant", 3], ["s63", 2]];
var PL_PRIORITY_DEFAULT = 2;

/* mwf: Monday, Wednesday and Friday, which have their own times; the rest is for the other days */
function plMealsNew() { var s = function (lunch) { return { b: { at: "08:30", m: 45 }, l: { at: lunch, m: 50 }, d: { at: "18:00", m: 40 } }; }; return Object.assign(s("12:00"), { mwf: s("11:10") }); }
function plMealSet(S, wd) { return (wd === 1 || wd === 3 || wd === 5) && S.meals.mwf || S.meals; }
function plTravelNew() { return { class: 10, practice: 15, workout: 15, meeting: 10 }; }
function plDefault() {
  var pr = {};
  PL_TRACKS.forEach(function (t) { pr[t[0]] = t[1]; });
  return {
    pv: PL_VERSION,                          /* the defaults this plan was last brought up to (plUpgrade) */
    cap: 180, hockeyCap: 120, heavyCap: 135, /* minutes a day at most, homework included: any day, a hockey day, a day with 5+ busy hours */
    season: false, seasonCap: 180,           /* in season: no limit on schoolwork with a deadline, this many minutes for everything else */
    share: 15,                               /* percent of the day's free time (after assignments) the skills may take */
    minBlock: 8, buffer: 15,                 /* smallest study block; minutes lost around every commitment */
    wake: "07:00", sleep: "23:00",           /* up by, and the latest bedtime */
    rest: 8.5, wind: 45, recover: 45,        /* hours of sleep a night (0 turns it off); minutes before bed, and after training, with nothing planned */
    meals: plMealsNew(),                     /* breakfast, lunch and dinner: the usual time and how long, 0 minutes for none */
    travel: plTravelNew(),                   /* minutes each way, to and from: class, practice, workouts, team meetings */
    gameCap: 25,                             /* minutes on a game or travel day */
    gap: 10,                                 /* a break between one block and the next; 15 minutes after about 45 of work */
    newPerDay: 2, applyMin: 15,
    hold: true,                              /* new lessons wait while any skill's reviews are piled up */
    week: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
    priority: pr,
    lastNew: {}, lastApply: {},
    big: null,                               /* the day of the week that takes the most, 0 (Sunday) to 6 */
    projects: [],                            /* work with a weekly goal and no deadline of its own: [{ id, n, h (hours a week), from, to }] */
    dueEst: {}, dueDone: {}                  /* per deadline id: minutes of work it needs (when changed), finished */
  };
}
/* the new defaults of December 2026, applied once to a plan saved before them (pv: the version it has reached). Only what was still
   the old default moves; the few priorities Evan asked to change (Swedish and Quant up, Hebrew and Spanish paused) are set, and the
   rest are kept. The plan's own stamp (at) stays, so bringing a plan up to date never looks like a newer change made in Settings */
var PL_VERSION = 2;
function plUpgrade(plan) {
  if (!plan || typeof plan !== "object" || +plan.pv >= PL_VERSION) return plan;
  var p = Object.assign({}, plan, { pv: PL_VERSION });
  if (p.cap == null || +p.cap < 180) p.cap = 180;
  if (p.hockeyCap == null || +p.hockeyCap === 40) p.hockeyCap = 120;
  if (p.heavyCap == null || +p.heavyCap === 45) p.heavyCap = 135;
  if (p.seasonCap == null) p.seasonCap = 180;
  if (!p.meals) p.meals = plMealsNew();
  if (!p.travel) p.travel = plTravelNew();
  if (p.gap == null || +p.gap === 5) p.gap = 10;
  p.priority = Object.assign({}, p.priority && typeof p.priority === "object" ? p.priority : {}, { he: 0, es: 0, sv: 3, quant: 3 });
  return p;
}
/* two copies of the plan, one of them perhaps from a device on the old version, which knows nothing of pv and may hold the old priorities.
   The newer copy wins as before. A newer copy without the mark is brought up to date but keeps the marked side's priorities: the old
   version's settings page never saw the new ones, so what it saved for them is not a choice */
function plMergePlans(a, b) {
  var m = plMerge2(a, b), at = [a && a.pvAt, b && b.pvAt].filter(Boolean).sort()[0];   /* pvAt: the first day any device had the new rules */
  return m && at && m.pvAt !== at ? Object.assign({}, m, { pvAt: at }) : m;
}
function plMerge2(a, b) {
  if (!a || !b) return plUpgrade(a || b) || null;
  var va = +a.pv >= PL_VERSION, vb = +b.pv >= PL_VERSION, ta = +a.at || 0, tb = +b.at || 0;
  if (va === vb) return plUpgrade(tb > ta ? b : a);
  var fresh = va ? a : b, old = va ? b : a;
  if ((+old.at || 0) <= (+fresh.at || 0)) return fresh;
  var m = plUpgrade(old); m.priority = Object.assign({}, m.priority, fresh.priority);
  ["seasonCap", "meals", "travel", "back", "fsrs", "fsrsKeep", "strict", "lessons"].forEach(function (k) { if (fresh[k] != null) m[k] = fresh[k]; });
  return m;
}
function plPriority(S, id) { var p = S && S.priority ? S.priority[id] : null; return p == null ? PL_PRIORITY_DEFAULT : (+p || 0); }

/* ---- a course moves ----
   Each subject outside school has a pace: lessons a week, S.lessons over PL_LESSONS. Once 7 / pace days have gone by since the last lesson passed,
   the next one is owed: it gets its place that day whatever waits elsewhere. When the weeks ahead are full the pace halves, and while the
   skill's own reviews are piled up it is one lesson a week, and it only stops while one of them has waited a
   week (PL_LATE): reviews slow a course down, they do not end it. A missed lesson stays owed; it never becomes two. Not on a light or tired day, nor around an exam. D.since: whole days since the last lesson passed (99: none yet); without it nothing is owed */
var PL_LESSONS = { sv: 3, he: 3, es: 3, quant: 3, chess: 2, poker: 2 }, PL_LESSON_LEAST = 15, PL_FEW = 10;   /* the least minutes an owed lesson starts with; the reviews before it on a piled-up day */
function plPace(S, id) { if (!(id in PL_LESSONS) || plPriority(S, id) < 2 || +S.newPerDay === 0) return 0; var n = S.lessons && S.lessons[id]; return n == null ? PL_LESSONS[id] : Math.max(0, Math.min(7, +n || 0)); }
/* slow: 1 the weeks ahead are full, 2 its own reviews are piled up */
function plOwed(S, id, D, slow) { var n = plPace(S, id); return n > 0 && !!D && !!D.lesson && D.since != null && !D.learned && D.since >= Math.max(1, slow === 2 ? 7 : 0, Math.floor(7 * (slow ? 2 : 1) / n)); }

function plMins(hhmm) { var p = String(hhmm || "0:0").split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
function plFmt(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  var h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? "am" : "pm", h12 = h % 12 || 12;
  return h12 + (mm ? ":" + (mm < 10 ? "0" : "") + mm : "") + ap;
}
function plFmt24(m) { m = Math.round(m); var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }

/* early mornings run between two dates: S.early = { from, to, wake }, day keys, both included, either left blank for no limit.
   Outside them the day starts at `wake` at the earliest, and hockey before that hour (practice, lift, film; not a game or a trip) is not on.
   Without S.early, or without a day, every week is the same */
var PL_EARLY = { from: "2027-01-04", to: "2027-02-13", wake: "07:00" };   /* the first practice after the break to the last scheduled game */
function plEarlyOff(S, dk) { var e = S.early; return !!(e && dk && (e.from && dk < e.from || e.to && dk > e.to)); }
function plWake(S, dk) { var w = plMins(S.wake); return plEarlyOff(S, dk) ? Math.max(w, plMins(S.early.wake || PL_EARLY.wake)) : w; }
function plEarlyKeep(S, dk) {
  if (!plEarlyOff(S, dk)) return function () { return true; };
  var from = plMins(S.early.wake || PL_EARLY.wake);
  return function (b) { return b.f >= from || plIsGame(b) || !(b.k === "hockey" || b.k === "other" && /\b(practice|lift|film|skate|hockey)\b/i.test(b.n)); };
}

/* the calendars the plan works around: the imported ones, and the linked ones the hub adds (sb/feeds.js) */
var plFeeds = null;
function plCals(S) { return plFeeds ? plFeeds(S.cals || []) : S.cals || []; }
/* events from those calendars (sb/ics.js) on a given day; none without a day or without calendars */
function plImported(S, dk) {
  if (!dk || !plCals(S).length) return [];
  var day = typeof icsDay === "function" ? icsDay : typeof require === "function" ? require("./ics.js").icsDay : null;
  return day ? day(plCals(S), dk).filter(plEarlyKeep(S, dk)) : [];
}
/* the fixed blocks of a weekday as minutes, unsorted. A block whose end is before its start crosses
   midnight (22:00-02:00): it is kept whole with t past 1440 and flagged, so callers can split it.
   With a day key, early hockey is left out when early mornings are off that day. */
function plBusyRaw(S, wd, dk) {
  return ((S.week && S.week[wd]) || []).map(function (b) {
    var f = plMins(b.f), t = plMins(b.t), cross = t < f;
    return { n: b.n || PL_KINDS[b.k] || "Busy", k: b.k || "other", f: f, t: cross ? t + 1440 : t, cross: cross };
  }).filter(function (b) { return b.t > b.f; }).filter(plEarlyKeep(S, dk));
}
/* the fixed blocks of a weekday, sorted, clipped to the day: a midnight-crossing block is
   both its evening part (until 24:00) and its early-morning part (from 00:00).
   With a day key ("2026-10-07") also that date's imported events (already clipped to the day). */
function plBusy(S, wd, dk) {
  var out = [];
  plBusyRaw(S, wd, dk).forEach(function (b) {
    if (!b.cross) { out.push({ n: b.n, k: b.k, f: b.f, t: b.t }); return; }
    out.push({ n: b.n, k: b.k, f: b.f, t: 1440 });
    if (b.t > 1440) out.push({ n: b.n, k: b.k, f: 0, t: b.t - 1440 });
  });
  plImported(S, dk).forEach(function (b) { if (b.t > b.f) out.push({ n: b.n, k: b.k, f: b.f, t: b.t, cal: b.cal }); });
  return out.sort(function (a, b) { return a.f - b.f; });
}
function plHas(S, wd, kind, dk) { return plBusy(S, wd, dk).some(function (b) { return b.k === kind; }); }
/* busy minutes, counting overlaps once (a class in the week and the same class imported) */
function plBusyMinutes(S, wd, dk) {
  var tot = 0, end = -1;
  plBusy(S, wd, dk).forEach(function (b) { if (b.t > end) { tot += b.t - Math.max(b.f, end); end = b.t; } });
  return tot;
}

/* the sleep cutoff as minutes after the start of the day: one at or before the wake time ("00:30") is after midnight */
function plSleepMins(S) { var wake = plMins(S.wake), sleep = plMins(S.sleep); return sleep <= wake ? sleep + 1440 : sleep; }

/* a game or a trip: marked as one, or named as one */
function plIsGame(b) {
  return b.k === "game" || b.k === "hockey" && /@|\b(game|vs|versus|tournament|playoffs?|scrimmage|away)\b/i.test(b.n) || b.k !== "class" && b.k !== "work" && /\b(travel|team bus|bus (to|from|leaves|departs)|flight|road trip|away game)\b/i.test(b.n);
}
function plGameDay(S, wd, dk) { return plBusy(S, wd, dk).some(plIsGame); }
/* a bedtime, or the end of study, chosen for one night: S.beds and S.stops = { day: "HH:MM" }, by the day the evening belongs to. One before noon is after midnight. null for none */
function plNightSet(L, dk) { var t = dk && L && L[dk], m; if (typeof t !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) return null; m = plMins(t); return m < 720 ? m + 1440 : m; }
function plBedSet(S, dk) { return plNightSet(S.beds, dk); }
function plStopSet(S, dk) { return plNightSet(S.stops, dk); }
/* the night before a day and the night after it.
   Up at the usual time, or PL_UP before an earlier commitment. In bed a full night before that, never later than the latest bedtime.
   A commitment that ends late moves bed, and with it the next morning, unless something is on that morning: then the night is short.
   A bedtime chosen for that night (plBedSet) moves bed and the wind-down before it, one for the end of study (plStopSet) only that, and leaves the day after as it was.
   { start: nothing planned before, bed, end: nothing planned after, short: hours missing from the night before (0 = a full one), late: that night ran late,
     went: the bedtime of the night before, moved by anything that ended late, as minutes from this day's midnight (-90 = 10:30 pm) } */
var PL_UP = 45;
function plNight(S, wd, dk) {
  var wake = plWake(S, dk), latest = plSleepMins(S), need = (S.rest == null ? 8.5 : +S.rest || 0) * 60, wind = S.wind == null ? 45 : Math.max(0, +S.wind || 0);
  var own = plBedSet(S, dk), stop = plStopSet(S, dk), ownLast = dk ? plBedSet(S, plKeyAdd(dk, -1)) : null;
  if (!need) return { start: wake, bed: own == null ? latest : own, end: Math.min(stop == null ? 1e4 : stop, own == null ? latest : own), went: (ownLast == null ? latest : ownLast) - 1440, short: 0, late: false };
  function list(o) { return plBusy(S, (wd + o + 7) % 7, dk ? plKeyAdd(dk, o) : null); }
  function first(L) { return L.reduce(function (a, b) { return b.f >= 180 ? Math.min(a, b.f - Math.max(0, plTrip(S, b) - 15)) : a; }, Infinity); }   /* a longer way there is an earlier start */
  function up(L, o) { return Math.min(plWake(S, dk ? plKeyAdd(dk, o) : null), first(L) - PL_UP); }
  function last(o, L, next) {   /* when the evening's last commitment ends, past midnight if it does */
    var t = L.reduce(function (a, b) { return b.f >= 180 ? Math.max(a, b.t) : a; }, 0);
    plBusyRaw(S, (wd + o + 7) % 7, dk ? plKeyAdd(dk, o) : null).forEach(function (b) { t = Math.max(t, b.t); });
    if (t >= 1440) plImported(S, dk ? plKeyAdd(dk, o + 1) : null).forEach(function (b) { if (b.f === 0) t = Math.max(t, 1440 + b.t); });
    return t;
  }
  function bedOn(next, o) { return Math.min(latest, up(next, o) + 1440 - need); }
  var A = list(-1), D = list(0), N = list(1), planned = bedOn(D, 0), went = Math.max(planned, last(-1, A) + (S.buffer || 0) + wind) - 1440;
  var must = first(D) - PL_UP, full = went + need, start = Math.max(wake, Math.min(full, Math.max(wake, must)));
  var short = full - Math.min(Math.max(full, up(D, 0)), must), bed = own == null ? bedOn(N, 1) : own;
  return { start: Math.round(start), bed: Math.round(bed), end: Math.round(stop == null ? bed - wind : Math.min(stop, bed)), went: Math.round(ownLast == null ? went : ownLast - 1440), short: short >= 30 ? Math.round(short / 6) / 10 : 0, late: went + 1440 > planned };
}

/* ---- the way there and back ----
   Minutes each way for an event, from S.travel by what it is. 0 for a trip itself, something online, or a plan without travel times */
var PL_SETTLE = 5;
function plTripKind(b) {
  var n = b.n || "";
  if (/\b(online|zoom|virtual|call|travel|bus|flight|road trip)\b/i.test(n)) return "";
  if (b.k === "class") return "class";
  if (/\b(lift|gym|workout|work out|strength|conditioning|training)\b/i.test(n)) return "workout";
  if (/\b(meeting|film|video|team talk)\b/i.test(n)) return "meeting";
  return b.k === "hockey" || b.k === "game" || /\b(practice|skate|hockey)\b/i.test(n) ? "practice" : "";
}
function plTrip(S, b) { var k = S.travel && plTripKind(b); return k ? Math.max(0, +S.travel[k] || 0) : 0; }
/* a day's trips, to draw: [{ f, t, n, to: true on the way there }]. Two events close together share the way between them */
function plTravel(S, wd, dk) {
  var L = plBusy(S, wd, dk), out = [];
  L.forEach(function (b) {
    var g = plTrip(S, b); if (!g) return;
    var before = 0, next = 1440; L.forEach(function (x) { if (x === b) return; if (x.t <= b.f) before = Math.max(before, x.t); if (x.f >= b.t) next = Math.min(next, x.f); if (x.f < b.f && x.t > b.f) before = b.f; if (x.f < b.t && x.t > b.t) next = b.t; });
    var f = Math.max(before, b.f - g), t = Math.min(next, b.t + g), prev = out.filter(function (x) { return x.t > f && x.f < b.f; })[0];
    if (prev) prev.t = Math.max(prev.t, b.f); else if (b.f > f) out.push({ n: "Travel", k: "travel", f: f, t: b.f, to: true });
    if (t > b.t && !out.some(function (x) { return x.f === b.t && !x.to; })) out.push({ n: "Travel", k: "travel", f: b.t, t: t, to: false });
  });
  return out.sort(function (a, b) { return a.f - b.f; });
}
/* ---- meals ----
   Each goes as near its usual time as the day allows: clear of every event and the way to it, not right before training, and without
   leaving scraps of free time too short to use when it has to move. Shorter when nothing longer fits. After training it may use the recovery time.
   A meal already in the calendar is not planned twice. [{ id, n, k: "meal", f, t }] */
var PL_MEALS = [["b", "Breakfast", /\b(breakfast|brunch)\b/i], ["l", "Lunch", /\b(lunch|brunch)\b/i], ["d", "Dinner", /\b(dinner|supper|banquet)\b/i]], PL_TEAM_MEAL = /\b(team|pre-?game|post-?game) meal\b/i;
function plMeals(S, wd, dk, nt) {
  if (!S.meals) return [];
  nt = nt || plNight(S, wd, dk);
  var L = plBusy(S, wd, dk), train = L.filter(function (b) { return b.k === "hockey" || b.k === "game" || plTripKind(b) === "workout"; }), games = L.filter(plIsGame), out = [];
  var taken = L.map(function (b) { var g = plTrip(S, b); return { f: b.f - g, t: b.t + g }; });
  PL_MEALS.forEach(function (M) {
    var set = plMealSet(S, wd)[M[0]], m = set ? +set.m || 0 : 0; if (m < 5) return;
    var at = Math.max(plMins(set.at), M[0] === "b" ? nt.start + 10 : nt.start), best = null;
    if (L.some(function (b) { return M[2].test(b.n) || PL_TEAM_MEAL.test(b.n) && Math.abs(b.f - at) <= 120; })) return;
    var sizes = [m, 45, 30, 20, 15].filter(function (x, i) { return !i || x < m; });
    for (var i = 0; i < sizes.length && !best; i++) for (var f = Math.ceil(Math.max(nt.start, at - 90) / 5) * 5; f <= at + 150 && f + sizes[i] <= nt.bed - 15; f += 5) {
      var t = f + sizes[i]; if (taken.some(function (x) { return f < x.t && t > x.f; })) continue;
      var lo = nt.start, hi = nt.end; taken.forEach(function (x) { if (x.t <= f) lo = Math.max(lo, x.t); if (x.f >= t) hi = Math.min(hi, x.f); });
      var c = (f < at ? 1.2 : 1) * Math.abs(f - at) + (f !== at && f - lo > 0 && f - lo < 30 ? 12 : 0) + (f !== at && hi - t > 0 && hi - t < 30 ? 12 : 0) + (train.some(function (x) { return x.f >= t && x.f - t < 60; }) ? 30 : 0) + (games.some(function (x) { return x.f >= t && x.f - t < 100; }) ? 200 : 0);
      if (!best || c < best.c) best = { c: c, f: f, t: t };
    }
    if (!best) return;
    out.push({ id: M[0], n: M[1], k: "meal", f: best.f, t: best.t }); taken.push({ f: best.f, t: best.t });
  });
  return out.sort(function (a, b) { return a.f - b.f; });
}

/* ---- around an exam ----
   plExams: { day: name }, the exams of the courses, set by the hub. The day before one and the day itself take nothing new, in any subject:
   reviews and exam practice only. The day before also has no project session; those hours move to other days of the week */
var plExams = {};
function plExamEve(dk) { return dk && plExams[plKeyAdd(dk, 1)] || ""; }
function plExamHold(dk) { return dk && (plExams[dk] || plExamEve(dk)) || ""; }

/* free windows between getting up and winding down, with a buffer around every commitment and longer after training.
   Minutes run past 1440 when the cutoff is after midnight; plFmt wraps them. */
function plFree(S, wd, dk) {
  var nt = plNight(S, wd, dk), wake = nt.start, sleep = nt.end, buf = S.buffer || 0;
  var busy = [];
  /* a team meeting is not training: only the way back follows it */
  function near(b) { var g = plTrip(S, b); return g ? Math.max(buf, g + PL_SETTLE) : buf; }   /* the way there, and a moment to pack up or sit down */
  function after(b) { return (b.k === "hockey" || b.k === "game") && plTripKind(b) !== "meeting" ? Math.max(near(b), S.rest === 0 ? 0 : S.recover == null ? 45 : +S.recover || 0) : near(b); }
  plBusyRaw(S, wd, dk).forEach(function (b) {
    busy.push({ f: b.f, t: b.t, a: after(b), b: near(b) });                      /* whole, running past midnight if it does */
    if (b.cross && b.t > 1440) busy.push({ f: 0, t: b.t - 1440, a: after(b), b: 0 });  /* and its early-morning part on this day */
  });
  plImported(S, dk).forEach(function (b) { busy.push({ f: b.f, t: b.t, a: after(b), b: near(b) }); });
  /* meals need no buffer. The few minutes between getting up and breakfast are for getting up */
  var up = wake; plMeals(S, wd, dk, nt).forEach(function (b) { busy.push({ f: b.f, t: b.t, a: 0, b: 0 }); if (b.id === "b" && b.f - wake <= PL_UP) up = b.t; });
  busy.sort(function (a, b) { return a.f - b.f; });
  var out = [], cur = up;
  busy.forEach(function (b) {
    var f = Math.max(wake, b.f - b.b), t = Math.min(sleep, b.t + b.a);
    if (f > cur) out.push({ f: cur, t: f });
    if (t > cur) cur = t;
  });
  if (sleep > cur) out.push({ f: cur, t: sleep });
  /* up early for training: the time before it is for getting there, not for study */
  var one = plBusy(S, wd, dk).filter(function (b) { return b.t > wake; })[0];
  if (one && (one.k === "hockey" || one.k === "game") && one.f >= wake && one.f - wake <= 120) out = out.filter(function (w) { return w.f >= one.f; });
  return out.filter(function (w) { return w.t - w.f >= (S.minBlock || 8); });
}
function plFreeMinutes(S, wd, dk) { return plFree(S, wd, dk).reduce(function (a, w) { return a + (w.t - w.f); }, 0); }

/* deadlines from imported calendars (sb/ics.js), n days from a day key */
function plDeadlines(S, from, days) {
  if (!from || !plCals(S).length) return [];
  var due = typeof icsDue === "function" ? icsDue : typeof require === "function" ? require("./ics.js").icsDue : null;
  return due ? due(plCals(S), from, days) : [];
}
function plKeyDate(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function plKeyAdd(k, n) { var d = plKeyDate(k); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate(); }
/* every open deadline within reach and the days its work is spread over, from today:
   from its lead (a week for an exam or a paper, four days for homework) up to the day before it is due,
   or the day itself when it is due in the afternoon or evening (or all day). Each day takes a share
   in proportion to its free time, so a packed day carries less of it.
   plDueWorked: { deadlineId: { day: minutes ticked } }, set by the hub. What earlier days did comes off the estimate, so the work
   is asked for once; today's own ticks do not, so today's share stays put. est: all of it, done: before today */
var plDueWorked = {};
var plHwDays = {}, plHwSame = {};   /* set by the hub from the problem sets (sb/homework.js): { day: minutes of homework }, { deadlineId: 1 } the deadlines that are one of them, so their time is never planned twice */
function plDueAll(S, today) {
  var out = [], est = S.dueEst || {}, done = S.dueDone || {};
  plDeadlines(S, today, 22).forEach(function (d) {
    if (done[d.id] || plHwSame[d.id]) return;
    var mins = est[d.id] != null ? +est[d.id] : d.est;
    var last = d.ad || d.min >= 720 ? d.key : plKeyAdd(d.key, -1);
    var first = plKeyAdd(d.key, -d.lead); if (first < today) first = today;
    var did = plDueWorked[d.id] || {}, before = 0; Object.keys(did).forEach(function (k) { if (k < today) before += did[k]; });
    var need = Math.max(0, Math.round(mins - before));   /* logged time comes in tenths of a minute; a plan is in whole ones */
    if (last < first || mins <= 0) return;   /* with its hours done it stays on the list, asking for nothing, until it is marked finished */
    var days = [], tot = 0;
    for (var k = first; k <= last; k = plKeyAdd(k, 1)) { var f = plFreeMinutes(S, plKeyDate(k).getDay(), k); days.push({ key: k, free: f }); tot += f; }
    var left = need;
    days.forEach(function (x, i) {
      var m = i === days.length - 1 ? left : Math.min(left, Math.round(need * (tot ? x.free / tot : 1 / days.length) / 5) * 5);
      x.min = Math.max(0, Math.min(m, x.free)); left -= x.min;
    });
    out.push({ id: d.id, n: d.n, cal: d.cal, key: d.key, min: d.min, ad: d.ad, type: d.type, est: mins, done: before, days: days });
  });
  return out;
}
/* the assignment work that falls on one day: [{ id, n, cal, key, min (today's share), due (its due time), est, left (days) }] */
function plDueWork(S, dk, today) {
  if (!dk || !plCals(S).length) return [];
  today = today || dk;
  if (dk < today) return [];
  var out = [];
  plDueAll(S, today).forEach(function (d) {
    d.days.forEach(function (x, i) { if (x.key === dk && x.min > 0) out.push({ id: d.id, n: d.n, cal: d.cal, key: d.key, due: d.min, ad: d.ad, type: d.type, est: d.est, done: d.done, min: x.min, left: d.days.length - i }); });
  });
  return out;
}

/* a project with a weekly goal: S.projects = [{ id, n, h (hours a week), from, to }].
   A week runs Sunday to Saturday. What is left of its goal goes into a few long sessions on the days with the most free time,
   the big day first and with a double share, never on a game or travel day, and never over PL_PROJ_SHARE of a day. A missed session moves to the days left.
   plWorked: { projectId: { day: minutes ticked } }, set by the hub. Today's own ticks do not shrink today's session, so it stays put.
   from: the first day that can still hold work (the real today). [{ id, n, min, goal, done, days: { day: min }, short }] for the week of dk */
var plWorked = {};
var plExtra = [];   /* projects worked out from something else (the Series 63 hours, sb/s63.js), set by the hub and never saved. They take what the saved ones leave */
/* the day of the week that takes the most: S.big = 0 to 6, or null for none. It gets the longest project session, school lessons
   that could go on any day, one more new lesson and half a goal more reading. Its night is as protected as any other */
function plBig(S, wd) { return S.big != null && S.big !== "" && +S.big === wd; }
var PL_PROJ_MIN = 45, PL_PROJ_LEAST = 20, PL_PROJ_SIT = 90, PL_PROJ_MAX = 180, PL_PROJ_SHARE = 0.6;
function plProjectWeek(S, dk, today) {
  var P = (S.projects || []).concat(plExtra);
  if (!dk || !P.length) return [];
  var sun = plKeyAdd(dk, -plKeyDate(dk).getDay()), week = [], room = null, k, i;
  for (i = 0; i < 7; i++) week.push(plKeyAdd(sun, i));
  today = today || dk;
  function share(k) { return plBig(S, plKeyDate(k).getDay()) ? 2 : 1; }
  function sum(ks) { return ks.reduce(function (a, k) { return a + share(k); }, 0); }
  return P.filter(function (p) { return p.h > 0; }).map(function (p) {
    var on = week.filter(function (k) { return (!p.from || k >= p.from) && (!p.to || k <= p.to); }), did = plWorked[p.id] || {}, before = 0, all = 0;
    if (!on.length) return null;
    week.forEach(function (k) { var m = did[k] || 0; all += m; if (k < today) before += m; });
    var goal = Math.round(p.h * 60 * on.length / 7 / 5) * 5, need = Math.round(goal - before), out = { id: p.id, n: p.n, goal: goal, done: all, days: {}, short: 0 };
    if (need < 15) return out;
    if (!room) {
      var due = {}; plDueAll(S, today).forEach(function (d) { d.days.forEach(function (x) { due[x.key] = (due[x.key] || 0) + x.min; }); });
      room = {};
      week.forEach(function (k) {
        var wd = plKeyDate(k).getDay(), low = plReady[k] != null && plReady[k] < 34, wins = k < today || low || plGameDay(S, wd, k) ? [] : plFree(S, wd, k);
        var free = wins.reduce(function (a, w) { return a + w.t - w.f; }, 0) - (due[k] || 0) - (plHwDays[k] || 0), long = wins.reduce(function (a, w) { return Math.max(a, w.t - w.f); }, 0);
        room[k] = { free: free, cap: Math.floor(Math.max(0, Math.min(PL_PROJ_MAX, free * PL_PROJ_SHARE, long)) / 5) * 5 };
      });
    }
    /* p.max: the longest session a project takes on a day. When the week cannot hold the hours that way, a little more each day */
    var most = p.max || PL_PROJ_MAX, days = on.filter(function (k) { return room[k].cap >= PL_PROJ_LEAST; }).length; if (p.max && need > p.max * days) most = Math.min(2 * p.max, Math.ceil(need / Math.max(1, days) / 5) * 5 + 5);
    var capOf = function (k) { return p.id !== "s63" && plExamEve(k) ? 0 : Math.min(room[k].cap, most); }, few = p.max ? PL_PROJ_LEAST : PL_PROJ_MIN;
    var best = on.filter(function (k) { return capOf(k) >= Math.min(few, need, most); }).sort(function (a, b) { return share(b) - share(a) || room[b].free - room[a].free || (a < b ? -1 : 1); });
    for (var n = 1; n <= best.length; n++) {
      if (n < best.length && sum(best.slice(0, n)) < Math.round(need / Math.min(PL_PROJ_SIT, most))) continue;
      var left = need, days = {}, pick = best.slice(0, n).sort(function (a, b) { return capOf(a) - capOf(b); });
      pick.forEach(function (k, j) { var m = Math.min(capOf(k), left, Math.ceil(left * share(k) / sum(pick.slice(j)) / 5) * 5); days[k] = m; left -= m; });
      out.days = days; out.short = left;
      if (left < 5) break;
    }
    if (!best.length) out.short = need;
    Object.keys(out.days).forEach(function (k) { room[k].cap -= out.days[k]; room[k].free -= out.days[k]; });
    return out;
  }).filter(Boolean);
}
/* the project sessions of one day: [{ id, n, min, goal, done }] */
function plProjectWork(S, dk, today) {
  if (!dk || today && dk < today) return [];
  return plProjectWeek(S, dk, today || dk).filter(function (p) { return p.days[dk] > 0; }).map(function (p) { return { id: p.id, n: p.n, min: p.days[dk], goal: p.goal, done: p.done }; });
}

/* how much study the day can take, homework and assignments included. An open day holds S.cap; a hockey day, a heavy day or a short night
   less; a game day, a trip or a low recovery score very little. Within that, what school, Swedish and Quant need always fits, and the rest
   of the work (games, reading, extras) may take a share of the free time. In season the limit is S.seasonCap and schoolwork with a deadline
   goes on top of it.
   today: the real today, so later days' assignment work is spread from it. more: work outside the limit that day (goal steps).
   need: minutes the day needs for school, Swedish and Quant, when the caller knows (plPlan does). room: what is left beside the deadline work */
var plReady = {};   /* { day: recovery score }, set by the hub from this device alone */
var plEasy = {};    /* { day: 1 }: a day made light by hand (plog[day].rest = 2) */
var PL_NEED = 35;   /* Swedish 20, Quant 15: the most the two protected minimums come to */
function plSeasonCap(S) { return S.seasonCap == null ? 180 : +S.seasonCap || 0; }
function plBudget(S, wd, dk, today, more, need) {
  var cap = S.cap || 180, why = "";
  var light = plGameDay(S, wd, dk), night = plNight(S, wd, dk), small = S.season ? plSeasonCap(S) : cap, low = S.gameCap == null ? 25 : +S.gameCap;
  function lower(to, say) { small = Math.min(small, to); why = (why ? why + ", " : "") + say; }
  if (light) lower(low, "game or travel day");
  else if (!S.season && plHas(S, wd, "hockey", dk)) lower(S.hockeyCap || cap, "hockey day");
  else if (!S.season && plBusyMinutes(S, wd, dk) >= 300) lower(S.heavyCap || cap, "heavy day");
  /* a recovery score for the day (WHOOP's 0 to 100, bands as WHOOP draws them): red makes a small day, green outranks a night that only looked short */
  var ready = dk && plReady[dk];
  if (ready != null && ready < 34) { light = true; lower(low, "low recovery"); }
  else if (night.short && !(ready >= 67)) lower(S.hockeyCap || cap, "short night");
  if (dk && plEasy[dk]) { light = true; lower(low, "light day"); }
  cap = small;
  var free = plFreeMinutes(S, wd, dk), due = plDueWork(S, dk, today).reduce(function (a, d) { return a + d.min; }, 0) + (dk && plHwDays[dk] || 0);
  var proj = plProjectWork(S, dk, today).reduce(function (a, p) { return a + (p.id === "s63" ? 0 : p.min); }, more || 0), avail = Math.max(0, free - proj);
  var share = S.share == null ? 15 : +S.share, room;
  if (S.season) { why = (why ? why + ", " : "") + "in season"; room = Math.max(0, avail - due); if (room < cap) cap = room; room = cap; }
  else {
    if (share > 0 && !light) {
      var most = Math.round(((need == null ? due + PL_NEED : need) + avail * share / 100) / 5) * 5;
      if (most < cap) { cap = most; why = (why ? why + ", " : "") + "what school and your core skills need, and " + share + "% of " + plHours(avail) + " free"; }
    }
    if (avail < cap) { cap = avail; why = why ? why + ", little free time" : "little free time"; }
    room = Math.max(0, cap - due);
  }
  return { minutes: Math.max(0, Math.round(cap)), why: why, free: free, due: due, project: proj, light: light, night: night, room: room, season: !!S.season };
}
function plHours(m) { return m >= 60 ? (Math.round(m / 6) / 10) + " h" : Math.round(m) + " min"; }

/* ---- tiers: who gets time first ----
   1 School: deadlines and exams, then MATH 250 and STAT 455, then the Series 63 hours
   2 Core skills: Swedish and Quant, equally (and any language taken off pause)
   3 Games: chess and poker, on alternate days
   4 Polymath */
function plTier(id) { return /^(school|due|hw|project):/.test(id) || id === "s63" ? 1 : id === "polymath" ? 4 : id === "chess" || id === "poker" ? 3 : 2; }
/* what kind of work a block is, so the day can alternate */
function plType(b) {
  var k = b.skill;
  if (b.kind === "homework" || b.kind === "assignment" || k.indexOf("school:") === 0) return "math";   /* problems: homework of any course counts */
  return k === "quant" ? "quant" : k === "chess" || k === "poker" ? "game" : k === "polymath" ? "read" : k === "s63" || k === "project:s63" ? "cert" : k.indexOf("project:") === 0 || k.indexOf("goal:") === 0 || b.kind === "step" ? "project" : "lang";
}
/* work that wants a fresh head. Reviews, reading and small steps do not; Quant always does */
function plEffort(b) { return b.skill === "quant" || !(b.kind === "review" || b.kind === "read" || b.kind === "field" || b.kind === "step" || b.kind === "retry"); }
/* the hardest of it, for the best windows: new math or stats, homework, new grammar, a new technique */
function plHardest(b) { return plType(b) === "math" && plEffort(b) || b.kind === "lesson" && plTier(b.skill) <= 2; }
/* outside the daily limit: a goal's steps and the hours of the senior project. Homework, assignments and Series 63 count */
function plOutside(b) { return b.kind === "step" || b.kind === "project" && b.skill !== "project:s63"; }
/* schoolwork with a real deadline: it stays on whatever the limit says, and in season it goes on top of it */
function plDeadline(b) { return b.kind === "assignment" || b.kind === "homework" || !!b.need; }

/* ---- into the day ----
   Every block gets a time that keeps the rules, and of those times the one that costs least. Pure: ctx = {
     S, wd, from (minutes into the day it is now), night (plNight), busy (plBusy), hours: accuracy by the hour (src/revlog.js) or null,
     mathAt: minutes into the day that math, stats or homework was last done today }
   Rules that always hold: a break of S.gap between blocks, five minutes more once about 45 of work have gone by; nothing demanding in the
   hour before training or a game; Quant never within half an hour after math, stats or homework (a class in them counts) unless other work
   comes in between, never in the last two hours of the evening, never last at night; reading on weekdays only in those two hours. */
var PL_WORK = 45, PL_LONG_BREAK = 5, PL_PART = 25, PL_BEFORE = 60, PL_QUANT_CLEAR = 30, PL_EVENING = 18 * 60, PL_NIGHT = 120, PL_FIRST = 4;
var PL_MATH_CLASS = /\b(math|stat)\s*-?\s*\d{3}\b/i;
/* a long block is worked in parts of 25 to 45 minutes */
function plParts(m, most) { most = most || PL_WORK; if (m <= most + 5) return [m]; var n = Math.ceil(m / most), out = []; for (var i = 0; i < n; i++) { var p = i === n - 1 ? m : Math.round(m / (n - i) / 5) * 5; out.push(p); m -= p; } return out; }
/* ---- the class-day routine ----
   Monday, Wednesday and Friday with two classes or more keep one shape: the same work in the same slot, so the day runs itself. Course work
   comes first in the morning, the first class's lesson just before it, Swedish and then Quant after lunch, course reviews before the
   afternoon class, Series 63 after the last one, and the senior project after dinner. The rules above still hold; a slot that is taken
   sends the work to the nearest time. { block's slot, in minutes } or null on any other day */
function plRoutineDay(wd, busy) { return (wd === 1 || wd === 3 || wd === 5) && busy.filter(function (b) { return b.k === "class"; }).length >= 2; }
function plRoutine(wd, busy, meals, start) {
  if (!plRoutineDay(wd, busy)) return null;
  var cls = busy.filter(function (b) { return b.k === "class"; }), last = cls[cls.length - 1], meal = function (id, or) { var m = meals.filter(function (x) { return x.id === id; })[0]; return m ? m.t : or; };
  var one = cls[0].f, noon = meal("l", 750), eve = meal("d", 1120), early = meal("b", start), code = function (b) { return String(b.skill).replace(/^school:/, "").toLowerCase(); };
  var isFirst = function (b) { return String(cls[0].n || "").toLowerCase().replace(/[^a-z0-9]/g, "").indexOf(code(b)) >= 0; };
  return function (b) {
    var y = plType(b);
    if (y === "math") return b.kind === "review" || b.kind === "retry" ? Math.max(noon + 100, last.f - 60) : isFirst(b) ? Math.min(Math.max(early, one - 60), one) : [start, last.f - 90];   /* what the morning cannot hold goes before the afternoon class, not into the Swedish slot */
    if (y === "lang") return b.kind === "review" ? noon + 40 : noon;
    if (y === "quant") return noon + 65;
    if (y === "cert") return last.t + 15;
    if (y === "game") return last.t + 60;
    return eve;   /* the project, reading, a goal's steps */
  };
}
function plSpans(b) { return b.parts && b.parts.length ? b.parts : b.at ? [b.at] : []; }
function plLayout(wins, blocks, ctx) {
  var S = ctx.S, gap = S.gap == null ? 10 : Math.max(0, +S.gap || 0), from = ctx.from || 0, weekend = ctx.wd === 0 || ctx.wd === 6, night = ctx.night || { start: 420, end: 1380 }, late = night.end - PL_NIGHT;
  var room = wins.map(function (w) { return { f: Math.max(w.f, Math.ceil(from / 5) * 5), t: w.t }; }).filter(function (w) { return w.t > w.f; });
  var train = (ctx.busy || []).filter(function (b) { return b.k === "hockey" || b.k === "game" || /\b(lift|practice|skate|gym)\b/i.test(b.n || ""); }).map(function (b) { return b.f; });
  var maths = (ctx.busy || []).filter(function (b) { return PL_MATH_CLASS.test(b.n || ""); }).map(function (b) { return b.t; }).concat(ctx.mathAt != null ? [ctx.mathAt] : []);
  var slot = plRoutine(ctx.wd, ctx.busy || [], ctx.meals || [], room.length ? Math.max(night.start, wins[0].f) : night.start), H = ctx.hours, first = room.length ? Math.max(night.start, wins[0].f) : night.start, day = [];
  var todo = blocks.filter(function (b) { b.at = null; delete b.parts; return !b.deferred && !b.done; });
  /* do these stretches keep the breaks and Quant's rules? last: whether the day is complete, so what ends the evening is known */
  function holds(list, last) {
    var work = 0;
    for (var i = 0; i < list.length; i++) {
      var x = list[i], next = list[i + 1], prev = list[i - 1], len = x.t - x.f;
      work += len;
      if (next) { var rest = next.f - x.t; if (rest < gap + (work >= PL_WORK ? PL_LONG_BREAK : 0)) return false; if (rest >= gap + PL_LONG_BREAK) work = 0; }
      if (x.y !== "quant") continue;
      if (prev && prev.y === "math" && x.f - prev.t < PL_QUANT_CLEAR) return false;
      if (maths.some(function (m) { return x.f >= m && x.f - m < PL_QUANT_CLEAR && !(prev && prev.f >= m && prev.y !== "math"); })) return false;
      if (last && !next && x.t > PL_EVENING) return false;
    }
    return true;
  }
  function allowed(b, f, t, loose) {
    if (loose < 2 && plEffort(b) && train.some(function (s) { return f < s && t > s - PL_BEFORE; })) return false;
    if (b.skill === "quant" && t > late) return false;
    if (b.skill === "polymath" && !weekend && f < late) return false;
    if (b.by != null && t > b.by && loose < 1) return false;
    return true;
  }
  function cost(b, y, f, t) {
    var c = 0, h = (f - first) / 60, top = plHardest(b), eff = plEffort(b);
    if (b.lead) return c + (f - first) / 5;   /* first today: as early as the rules allow */
    if (slot) { var want = slot(b); c += (want.length ? Math.min(Math.abs(f - want[0]), Math.abs(f - want[1]) + 30) : Math.abs(f - want)) / 10; }
    else if (top || b.skill === "quant") {
      if (H) { var mid = Math.floor((f + t) / 120) % 24, best = H.hours[H.best[0]].acc, a = H.hours[mid] ? H.hours[mid].acc : H.avg - 0.02; c += (best - a) * (top ? 150 : 90) + h * 0.2; }
      else c += Math.max(0, h) * (top ? 2.2 : 1.2);
    } else c += (H ? H.best.slice(0, 3).indexOf(Math.floor(f / 60) % 24) >= 0 : h < PL_FIRST) && !eff ? 1.6 + h * 0.5 : Math.max(0, h) * 0.8;
    if (eff && t > late && !slot) c += 8;
    day.forEach(function (x) {
      var near = f >= x.t ? f - x.t : x.f - t; if (near < 45 && x.y === y) c += 5;
      if (b.kind === "lesson" && x.b.kind === "review" && x.b.skill === b.skill && x.f > f) c += 2;
      if (b.kind === "review" && x.b.kind === "lesson" && x.b.skill === b.skill && x.f < f) c += 2;
    });
    return c;
  }
  function put(b, len, loose, sure) {
    var best = null, y = plType(b);
    room.forEach(function (w) {
      for (var f = w.f; f + len <= w.t; f += 5) {
        var t = f + len; if (!allowed(b, f, t, loose)) continue;
        var list = day.concat([{ f: f, t: t, y: y, b: b }]).sort(function (p, q) { return p.f - q.f; });
        if (!holds(list, sure)) continue;
        var c = cost(b, y, f, t); if (!best || c < best.c - 1e-9) best = { c: c, f: f, t: t };
      }
    });
    if (!best) return false;
    day.push({ f: best.f, t: best.t, y: y, b: b }); day.sort(function (p, q) { return p.f - q.f; });
    return true;
  }
  function drop(b) { day = day.filter(function (x) { return x.b !== b; }); }
  function place(b, sure) {
    var tight = b.need || b.kind === "homework" || b.kind === "assignment";
    for (var loose = 0; loose <= (tight ? 2 : 0); loose++) {
      if (b.skill !== "quant" && b.kind !== "read" && b.kind !== "review" || b.min > PL_WORK + 5) { if (plParts(b.min, b.kind === "project" ? Math.max(PL_WORK, Math.min(PL_PROJ_SIT, b.min / 2)) : PL_WORK).every(function (m) { return put(b, m, loose, sure); })) return true; drop(b); }
      if (tight && b.min > 15 && plParts(b.min, 20).every(function (m) { return put(b, m, loose, sure); })) return true;
      drop(b);
      if (put(b, b.min, loose, sure)) return true;
      /* a packed day: a lesson goes into the gaps between events, in shorter parts */
      if (b.kind === "lesson" && b.skill !== "quant" && b.min > 15 && [20, 12].some(function (most) { if (plParts(b.min, most).every(function (m) { return put(b, m, loose, sure); })) return true; drop(b); return false; })) return true;
    }
    /* a sitting can be shorter: as much as a time that keeps the rules still holds */
    if (b.shrink) for (var m = Math.floor((b.min - 1) / 5) * 5; m >= 5; m -= 5) { var was = b.min; if (put(b, m, 0, sure)) { if (b.shrink(m) && b.min <= m) { day.forEach(function (x) { if (x.b === b) x.t = x.f + b.min; }); return true; } drop(b); b.min = was; } }
    return false;
  }
  /* the hard work picks first, then the rest by tier; Quant goes in once the others show where it can. Where that leaves it no place, it picks before the work that can move */
  var turn = function (b) { return b.lead ? -2 : slot && plType(b) === "lang" && b.kind !== "review" ? -1 : plDeadline(b) ? 0 : b.kind === "lesson" && plTier(b.skill) <= 2 ? 1 : b.soft ? 6 : plOutside(b) ? 5.5 : 1 + plTier(b.skill) + (b.skill === "polymath" ? 3 : 0); };
  var order = todo.map(function (b, i) { return [b, i]; }).sort(function (x, y) { return turn(x[0]) - turn(y[0]) || x[1] - y[1]; }).map(function (x) { return x[0]; });
  var quant = order.filter(function (b) { return b.skill === "quant" && !b.lead; }), others = order.filter(function (b) { return b.skill !== "quant" || b.lead; }), was0 = todo.map(function (b) { return { min: b.min, label: b.label, why: b.why, pages: b.pages }; });
  function run(list, sure) { day = []; todo.forEach(function (b, i) { Object.keys(was0[i]).forEach(function (k) { if (was0[i][k] !== undefined) b[k] = was0[i][k]; }); }); var bad = 0; list.forEach(function (b) { if (!place(b, sure === true || b.skill === "quant" && sure !== false)) bad++; }); return bad; }
  run(others.concat(quant));
  if (quant.length && !day.some(function (x) { return x.y === "quant"; })) {
    var cut = others.filter(function (b) { return plDeadline(b); }).length;
    run(others.slice(0, cut).concat(quant, others.slice(cut)));
    if (!day.some(function (x) { return x.y === "quant"; })) run(others);
  }
  todo.forEach(function (b) {
    var mine = day.filter(function (x) { return x.b === b; }).map(function (x) { return { f: x.f, t: x.t }; });
    if (!mine.length) return;
    b.at = mine[0]; if (mine.length > 1) b.parts = mine;
  });
}

/* Lay out what is left of one day.
   demand: { skillId: { name, due, dueMin, overdue (days), lesson: {id, title, min (reading) or full (everything), href} | null,
                        drill: {href, label} | null, apply: {href, label, min} | null, applies: [{ id, href, label, min }] (the kinds in turn), level,
                        reviewed: minutes of reviews done today, learned: lessons passed today, mixed: reviewed counts other work too, applied: an applied session done today,
                        read:  { left, keep, goal, done (pages), per (minutes a page), title, href,         reading (Polymath)
                                 ahead, aheadFor, bank }                                    pages to read ahead if there is room, the short day they are for, pages ahead already
                        field: { left (minutes), by: [skills whose study counts toward it], label, href } } }
   done: { skillId: minutes already studied today }  (they come off the budget)
   dayKey: "2026-10-06" (for the rotation memory in S.lastNew / S.lastApply, and that date's imported events)
   opts: { fixed: blocks from outside the skills (school, homework, assignments, projects; one marked soft only takes room that is left; one marked need has a deadline),
           spent: minutes of school work done today, hard: of those, minutes of homework and assignments, math: minutes of math, stats and homework done today, mathAt: when the last of it ended,
           from: minutes into the day it is now, marked: function (block), today: the real today when dayKey is a later day,
           did: { skill: the last day it was practised }, for the days that hold only one of two, hours: accuracy by the hour (rlHours), tired: yesterday was rated 4 or 5,
           fits: { ok(skill), take(skill) } whether the weeks ahead can hold the reviews its next lesson brings (sb/week.js) } */
var PL_SIT = 25;    /* minutes of reviews in one skill in one day; the rest of a backlog waits */
var PL_LIGHT = 12;  /* the sitting on a game or travel day */
var PL_SV = [15, 20], PL_QT = [10, 15], PL_TIGHT = 60;   /* the protected minimums, and the room under which a day holds only one of them */
var PL_OLD = 3, PL_LATE = 7, PL_OLD_MIN = 15;   /* days a due review may wait before it goes ahead of optional work, and before it gets time on any day; minutes a day such reviews may take that way */
var PL_QT_DUE = 5, PL_QT_LEAST = 2;         /* Quant's due reviews: minutes they take at most in one block, and at least */
var PL_MATH_DAY = 45;                       /* minutes of math after which Quant keeps to its shorter block */
var PL_TIRED = 2 / 3;                       /* what a tired day keeps of its optional work */
/* reviews in this skill have piled up: more than today's sitting can finish, counting what it has done already.
   A few minutes over is not a pile. Recall questions (word) bring no lessons, so they never hold anything.
   mixed: its minutes today are not all reviews, so they count for one sitting at most */
function plHeld(S, D, small) {
  if (S.hold === false || D.word || D.school || !(D.due > 0)) return false;
  var sat = D.reviewed || 0;
  return (D.dueMin || D.due * 0.5) + (D.mixed ? Math.min(PL_SIT, sat) : sat) > PL_SIT + small;
}
function plPlan(S, wd, demand, done, dayKey, opts) {
  demand = demand || {}; done = done || {}; opts = opts || {};
  var fixed = (opts.fixed || []).slice(), marked = opts.marked || function () { return false; }, small = S.minBlock || 8, spent = opts.spent || 0, hardDone = Math.min(spent, opts.hard || 0);
  fixed.forEach(function (b) { if (!b.done && marked(b)) b.done = b.marked = true; });
  function live(b) { return !b.deferred && !b.done; }
  function sum(list) { return list.reduce(function (a, b) { return a + b.min; }, 0); }
  function counts(b) { return live(b) || b.marked; }   /* a block ticked by hand still took its time; one finished in the app is already in the minutes done */
  var pr = function (id) { return plPriority(S, id); };   /* a track missing from the map is normal (2), not paused */
  var ids = Object.keys(demand).filter(function (id) { return pr(id) > 0; });
  var tier = function (t) { return ids.filter(function (id) { return plTier(id) === t; }); };
  var doneOf = function (id) { return done[id] || 0; }, doneTotal = Object.keys(done).filter(function (id) { return demand[id]; }).reduce(function (a, id) { return a + doneOf(id); }, 0);

  /* Series 63 worked in the app today counts toward its hours, so it comes off today's session */
  var in63 = doneOf("s63") - fixed.reduce(function (a, b) { return a + (b.claimed || 0); }, 0);   /* claimed: app time a ticked session already counted */
  fixed.forEach(function (b) {
    if (b.skill !== "project:s63" || !live(b) || in63 < 5) return;
    var was = b.min, more = fixed.some(function (x) { return x !== b && x.skill === b.skill && live(x) && fixed.indexOf(x) > fixed.indexOf(b); }), take = more ? Math.min(in63, was) : in63;
    if (was - take < 10) { b.min = Math.round(take); b.done = true; } else { b.min = Math.round(was - take); b.app = Math.round(take); }
    in63 -= take; if (b.fit) b.fit(b.done ? 0 : b.min);
  });
  var cert = fixed.some(function (b) { return b.skill === "project:s63"; });

  /* a lesson's short version, when time is tight: what the class needs, and the checkpoint */
  function shorten(b) { if (!b.short || b.short.on || b.done) return false; b.min = Math.min(b.min, b.short.min); b.href = b.short.href; b.label += " (short version)"; b.why += " The short version today, because time is tight."; b.short = { on: 1 }; return true; }
  /* what the day needs: all of school, and the two protected minimums */
  var hard = fixed.filter(function (b) { return !plOutside(b) && plDeadline(b); }), soft1 = fixed.filter(function (b) { return !plOutside(b) && !plDeadline(b) && !b.soft; });
  var hardMin = sum(hard.filter(counts)), core = tier(2).filter(function (id) { return id !== "quant"; }), hasQ = tier(2).indexOf("quant") >= 0;
  var cd = tier(1).reduce(function (a, id) { return a + Math.min(PL_SIT, demand[id].dueMin || 0); }, 0);
  var need = spent + hardMin + sum(soft1.filter(counts)) + cd + Math.max(core.length ? PL_SV[1] : 0, core.reduce(function (a, id) { return a + doneOf(id); }, 0)) + Math.max(hasQ ? PL_QT[1] : 0, doneOf("quant"));
  var B = plBudget(S, wd, dayKey, opts.today, sum(fixed.filter(function (b) { return b.kind === "step" && live(b); })), need), budget = B.minutes;
  if (hard.some(function (b) { return b.short; })) {
    var tightBy = hardMin + spent + PL_NEED > (S.season ? plFreeMinutes(S, wd, dayKey) : budget);
    if (tightBy) { hard.forEach(function (b) { if (live(b)) shorten(b); }); hardMin = sum(hard.filter(counts)); }
  }
  /* in season the deadline work is on top of the limit; otherwise it is the first thing inside it, and stays on even when it is over */
  var top = S.season ? 0 : hardMin + hardDone, left = Math.max(0, budget - top - (spent - hardDone) - doneTotal), start = left, used = 0, blocks = [], waiting = 0, newN = 0, full = [], full0 = {};
  function room() { return Math.max(0, left - used); }
  function add(b) { blocks.push(b); if (live(b)) used += b.min; return b; }

  /* a lesson the course's pace asks for today. Other skills' piles do not touch it */
  var held = ids.filter(function (id) { return plHeld(S, demand[id], small); }), dropped = "";
  function owed(id) {
    if (B.light || opts.tired || dropped || plExamHold(dayKey) || !plOwed(S, id, demand[id])) return false;
    if (S.hold !== false && demand[id].due > 0 && (demand[id].overdue || 0) >= PL_LATE) return false;
    var slow = held.indexOf(id) >= 0 ? 2 : S.hold !== false && opts.fits && !opts.fits.ok(id) ? 1 : 0;
    return !slow || plOwed(S, id, demand[id], slow);
  }
  function few(id) { return held.indexOf(id) >= 0 ? PL_FEW : PL_FEW / 2; }   /* minutes of its reviews that go before an owed lesson, at least */

  /* the core skills' time is set aside before school's other work is handed out. A tight day holds one of them, the one left longest */
  var did = opts.did || {}, hold = {}, tight = false;
  function owes(id, m) { return Math.max(0, m - doneOf(id)); }
  var two = core.length ? { sv: core } : {}; if (hasQ) two.quant = ["quant"];
  var lastDid = function (k) { return two[k].reduce(function (a, id) { return (did[id] || "") > a ? did[id] : a; }, ""); }, today2 = function (k) { return two[k].some(function (id) { return doneOf(id) >= 5; }); };
  var windows = plFree(S, wd, dayKey).reduce(function (a, w) { return a + Math.max(0, w.t - Math.max(w.f, opts.from || 0)); }, 0), space = Math.min(left, S.season ? windows - hardMin : windows - sum(hard.filter(live)));
  if (B.light) dropped = "light"; else if (space < PL_QT[0]) dropped = "deadline";
  else {
    var keys = Object.keys(two); tight = keys.length > 1 && space < PL_TIGHT;
    if (tight) { var begun = keys.filter(today2); keys = begun.length ? begun.slice(0, 1) : keys.sort(function (a, b) { var x = lastDid(a), y = lastDid(b); return x < y ? -1 : x > y ? 1 : a === "sv" ? -1 : 1; }).slice(0, 1); }
    keys.forEach(function (k) { two[k].forEach(function (id, i) { hold[id] = i ? 0 : owes(id, k === "quant" ? (tight ? PL_QT[0] : PL_QT[1]) : (tight ? PL_SV[0] : held.indexOf(id) >= 0 && owed(id) ? PL_FEW + PL_LESSON_LEAST : PL_SV[1])); }); });
  }
  /* today's game, picked here so the lesson it owes keeps its minutes: Swedish and Quant take theirs around it. School and the Series 63 hours still come first */
  var games = tier(3), game = null, gKeep = 0;
  if (games.length && !B.light) {
    var on = games.filter(function (id) { return doneOf(id) >= 1 || demand[id].applied || demand[id].learned; });
    game = (on.length ? on : games.slice()).sort(function (a, b) { var x = did[a] || "", y = did[b] || ""; return x < y ? -1 : x > y ? 1 : pr(b) - pr(a) || (a < b ? -1 : 1); })[0];
  }
  var kept = Object.keys(hold).reduce(function (a, id) { return a + hold[id]; }, 0);

  var firstSit = {}, stop = {};
  /* ---- nothing waits for ever. A review outside school that has been due for three days goes ahead of everything optional, new lessons and
     hours that can move included, the one waiting longest first; Swedish and Quant already start with their reviews. After a week it gets its
     few minutes on any day, a full one too ---- */
  var old = ids.filter(function (id) { var D = demand[id]; return !D.school && D.due > 0 && (D.overdue || 0) >= PL_OLD; }).sort(function (a, b) { return demand[b].overdue - demand[a].overdue || (a < b ? -1 : 1); }), saved = {};
  (function () {
    var most = B.light ? 5 : PL_OLD_MIN, over1 = 1, sch = sum(soft1.filter(function (b) { return live(b) && b.kind === "review"; }));   /* school's own reviews keep their place */
    old.forEach(function (id) {
      if (two.sv && two.sv.indexOf(id) >= 0 && (B.light || !dropped && (id in hold || !tight)) || id === "quant" && !dropped && id in hold) return;   /* its own time today begins with them */
      if (id === "quant" && doneOf(id) >= 5 && (demand[id].reviewed || 0) < 1) return;
      var ask = Math.max(demand[id].word ? 1 : 5, Math.round(demand[id].dueMin || demand[id].due * 0.5)), m = Math.min(most, !tight && plTier(id) === 2 && owed(id) ? few(id) : 99, ask, Math.floor(room() - (B.light ? 0 : kept + sch)));
      if (m < Math.min(5, ask)) { if (demand[id].overdue < PL_LATE || !over1) return; over1 = 0; m = Math.min(5, ask); }
      var got = review(id, m); if (!got) return;
      most -= got; saved[id] = blocks[blocks.length - 1]; saved[id].old = true;
      saved[id].why = "Waiting for " + Math.floor(demand[id].overdue) + " days, so it goes ahead of anything optional today.";
    });
  })();

  /* ---- tier 1 ---- */
  /* a session of hours takes what there is, and the rest of them go to the days after */
  fixed.forEach(function (b) { if (b.kind === "project") b.shrink = function (most) { if (most < PL_PROJ_LEAST) return false; b.min = Math.floor(most / 5) * 5; if (b.fit) b.fit(b.min); return true; }; else if (b.kind === "review" && !b.shrink) b.shrink = function (most) { if (most < 5) return false; b.min = Math.floor(most); return true; }; });
  used += sum(soft1.filter(function (b) { return b.marked; }));
  var turn1 = { review: 0, retry: 0, lesson: 1, project: 2, apply: 3 };
  soft1.filter(live).sort(function (a, b) { return (turn1[a.kind] == null ? 2 : turn1[a.kind]) - (turn1[b.kind] == null ? 2 : turn1[b.kind]); }).forEach(function (b) {
    var have = Math.floor(room() - kept);
    if (b.short && b.min > have && have >= b.short.min) shorten(b);
    if (b.min > have && !(b.shrink && have >= (b.kind === "project" ? PL_PROJ_LEAST : 5) && b.shrink(have))) { b.deferred = true; b.why = b.kind === "project" ? "The day is full. These hours move to the other days of the week." : "The day is full without it: deadlines come first, and Swedish and Quant keep their minimum."; return; }
    used += b.min;
  });
  /* one sitting of reviews. most: minutes it may take */
  function review(id, most) {
    var D = demand[id]; if (!(D.due > 0)) return 0;
    if (saved[id]) { var g = saved[id], up = Math.min(PL_SIT - Math.round(D.reviewed || 0), g.total) - g.min; up = Math.max(0, Math.min(up, Math.floor(most))); if (B.light || !live(g)) return 0; g.shrink(g.min + up); used += up; firstSit[id] = g.min >= Math.min(PL_SIT - Math.round(D.reviewed || 0), g.total) ? g.min : 0; return up; }
    var what = D.word || "review", low = D.word ? 1 : Math.min(5, small), total = Math.max(D.word ? 1 : Math.min(small, 5), Math.round(D.dueMin || D.due * 0.5)), sat = Math.round(D.reviewed || 0), sit = Math.floor(Math.min(B.light ? PL_LIGHT : PL_SIT, most + sat) - sat + 1e-6);
    var href = D.drill ? D.drill.href : D.dueHref || "", many = D.due + " " + what + (D.due === 1 ? "" : "s");
    if (sat && (B.light ? PL_LIGHT : PL_SIT) - sat < small) { waiting += total; firstSit[id] = 0; add({ skill: id, kind: "review", min: sat, label: many + " left", href: href, done: true, why: "Today's sitting is done. The rest take about " + plHours(total) + ", and they stick better spread over days." }); return 0; }
    var m = Math.min(sit, total), b = { skill: id, kind: "review", min: m, href: href, total: total };
    var name = function () { b.label = many + " due" + (total > b.min + 2 ? " · about " + plHours(total) + " in all" : ""); };   /* a block is one sitting; the label owns up to the rest */
    b.shrink = function (x) { if (x < low) return false; b.min = Math.floor(x); name(); return true; };
    if (m < low) { b.min = Math.min(total, B.light ? PL_LIGHT : PL_SIT); b.deferred = true; b.why = "Over today's limit: tomorrow it costs about the same, so it waits rather than crowding today."; }
    else b.why = D.overdue >= 1 ? "Overdue by " + Math.round(D.overdue) + (D.overdue >= 2 ? " days" : " day") + ": every extra day lowers the chance you still have it." : "Due today: a review on its due day is what moves a skill up.";
    name(); add(b); if (b.deferred) return 0;
    if (b.min >= Math.min(PL_SIT - sat, total)) firstSit[id] = b.min;
    return b.min;
  }
  /* new lessons: a couple a day at most outside school, one per skill, none on a light day, and none a tired day was not already asked for */
  var slots = ids.reduce(function (a, id) { return a + (demand[id].learned || 0); }, 0), maxNew = S.newPerDay == null ? 2 : +S.newPerDay;
  /* the week after a pile is cleared starts again with one lesson a day */
  if (S.hold !== false && S.lastHold && S.lastHold < dayKey && plKeyAdd(S.lastHold, 7) >= dayKey) maxNew = Math.min(maxNew, 1);
  newN = slots;
  /* no new lesson in a skill whose own reviews have waited three days and will not all be done today, nor anywhere outside school while one has waited a week */
  function behind(id) {
    if (S.hold === false) return false;
    function stays(x) { var D = demand[x], b = blocks.filter(function (y) { return y.skill === x && y.kind === "review" && !y.deferred; })[0]; return !(b && b.min >= Math.round(D.dueMin || D.due * 0.5)); }
    return old.some(function (x) { return (x === id || demand[x].overdue >= PL_LATE) && stays(x); });
  }
  /* the lesson a skill is due, in `most` minutes: all of it, or a start on it. 0 when it has to wait */
  function lesson(id, most, least) {
    var D = demand[id], L = D.lesson, must = owed(id); if (B.light || opts.tired || slots >= maxNew + (must ? 1 : 0) || D.learned) return 0;
    if (!must && (held.some(function (h) { return plTier(h) === plTier(id); }) || behind(id))) return 0;
    if (!L || D.pause || pr(id) < 2 || plExamHold(dayKey)) return 0;
    if (!must && opts.fits && S.hold !== false && !opts.fits.ok(id)) { if (!full0[id]) { full0[id] = 1; full.push(id); } return 0; }
    var m = Math.max(small, L.full || (L.min || 5) + 5), part = ""; most = Math.floor(Math.min(most, room()));
    if (m > most) { if (!L.full || most < (least || 15)) return 0; part = " (first " + most + " of about " + m + " min)"; m = most; }
    slots++; newN++; if (opts.fits) opts.fits.take(id);
    add({ skill: id, kind: "lesson", min: m, label: L.title + part, href: L.href, id: L.id, owed: must, why: must ? "Your next step in " + D.name + ". The course moves at " + plPace(S, id) + (plPace(S, id) === 1 ? " lesson" : " lessons") + " a week, so this has its place today." : D.due > 0 ? "New material, in one of your better hours. The reviews keep the old." : "Nothing due here, so the time goes to the next lesson." });
    return m;
  }
  /* in place of a held lesson: a second sitting of the skill's reviews, later in the day */
  function again(id, most) {
    if (held.indexOf(id) < 0 || firstSit[id] == null || B.light || opts.tired || slots >= Math.max(1, maxNew)) return 0;
    var H = demand[id], sat = Math.round(H.reviewed || 0), rest = Math.round(H.dueMin || H.due * 0.5) - firstSit[id], cap = firstSit[id] ? PL_SIT : 2 * PL_SIT - sat;
    if (cap < small) { slots++; return 0; }   /* had both already */
    var m = Math.min(cap, rest, Math.floor(Math.min(most, room()))); if (m < small) return 0;
    slots++;
    add({ skill: id, kind: "review", again: true, min: m, href: H.drill ? H.drill.href : "", label: "Second sitting of reviews", shrink: function (x) { if (x < small) return false; this.min = Math.floor(x); return true; }, why: "In place of a new lesson, until a day's sitting is enough to finish what is due." });
    return m;
  }
  /* use it: of the kinds a skill has, the one left longest */
  function apply(id, most) {
    var D = demand[id], A = (D.applies || (D.apply ? [D.apply] : [])).slice().sort(function (a, b) { var x = did[id + ":" + a.id] || "", y = did[id + ":" + b.id] || ""; return x < y ? -1 : x > y ? 1 : 0; })[0]; if (!A || B.light) return 0;
    if (D.applied) { add({ skill: id, kind: "apply", min: A.min || 15, label: A.label, href: A.href, done: true, why: "Done for today." }); return 0; }
    var m = Math.max(small, A.min || S.applyMin || 15); if (m > Math.min(most, room())) return 0;
    add({ skill: id, kind: "apply", min: m, id: A.id, label: A.label, href: A.href, why: A.why || "Use it: knowledge becomes skill only when it is applied under a little pressure." });
    return m;
  }
  /* Series 63 in the app: its reviews, and a lesson on a day with no session of its hours */
  tier(1).forEach(function (id) { review(id, Math.max(0, room() - kept)); if (!cert) lesson(id, room() - kept, 20) || again(id, room() - kept); });

  /* ---- a tired day keeps two thirds of what is optional ---- */
  if (opts.tired && !B.light) left = used + Math.max(Math.min(kept, room()), Math.floor(room() * PL_TIRED));

  /* ---- tier 2: Swedish and Quant ---- */
  var mathMin = (opts.math || 0) + sum(fixed.filter(function (b) { return live(b) && plType(b) === "math"; })), qMost = mathMin >= PL_MATH_DAY || tight || opts.tired ? PL_QT[0] : PL_QT[1], qKeep = hold.quant ? Math.min(hold.quant, qMost) : 0;
  if (game && owed(game)) gKeep = Math.max(0, Math.min(PL_LESSON_LEAST, room() - kept));
  core.forEach(function (id) {
    if (B.light) { review(id, room()); return; }
    if (dropped) return;
    if (!hold[id] && !today2("sv") && tight) return;
    var other = core.reduce(function (a, o) { return a + (o !== id && !blocks.some(function (b) { return b.skill === o; }) ? hold[o] || 0 : 0); }, 0);
    var can = function () { return Math.max(0, room() - qKeep - other - gKeep); }, got = doneOf(id), want = tight ? PL_SV[0] : PL_SV[1], must = !tight && owed(id), early = saved[id] ? saved[id].min : 0;
    /* an owed lesson keeps its minutes from the reviews before it. What they leave goes first tomorrow */
    got += review(id, tight ? Math.max(0, want - got) : must ? Math.max(0, Math.max(few(id), can() + early - (demand[id].lesson.full || PL_LESSON_LEAST)) - early) : can());
    var pile = held.indexOf(id) >= 0 && !must;
    if (!tight && !pile) { var L = demand[id].lesson, fullL = L ? L.full || 15 : 0, turnUse = !must && (S.lastApply && S.lastApply[id] || "") < (S.lastNew && S.lastNew[id] || "") && !(L && S.lastNew && S.lastNew[id] === dayKey);
      /* a lesson one day, use of it the next: the week holds recall, input and output, not only new words */
      if (turnUse && demand[id].applied !== true) got += apply(id, can()) || (got < PL_SV[0] ? lesson(id, can()) : 0); else got += lesson(id, Math.min(can(), Math.max(fullL, 15))) || (demand[id].learned ? 0 : apply(id, can())); if (must && !blocks.some(function (b) { return b.skill === id && b.kind === "lesson"; })) got += again(id, can()); }
    else if (!tight) again(id, can());
    if (demand[id].applied && !blocks.some(function (b) { return b.skill === id && b.kind === "apply"; })) apply(id, 0);
    if (got < want - 4 && !blocks.some(function (b) { return b.skill === id && live(b) && b.min >= PL_SV[0]; })) {
      var m = Math.min(want - Math.round(got), Math.floor(can())); if (!apply(id, can()) && m >= 5 && demand[id].drill) add({ skill: id, kind: "practice", min: m, label: "Free practice: " + demand[id].name, href: demand[id].drill.href, why: "Fifteen to twenty minutes a day keeps a new language moving." });
    }
  });
  if (hasQ && !B.light && !dropped) {
    var Q = demand.quant, qd = Math.round(doneOf("quant"));
    if (qd >= qMost - 3) add({ skill: "quant", kind: "practice", min: qd, label: "Mental math", href: Q.sit ? Q.sit.href : "#/quant", done: true, why: "Today's block is done. More in one day adds little; tomorrow's adds a lot." });
    /* games and lessons fill the block without touching what is due: that still gets its few minutes, once */
    if (qd >= qMost - 3) { var few = Math.min(PL_QT_DUE - Math.round(Q.reviewed || 0), Math.max(PL_QT_LEAST, Math.round(Q.dueMin || 0)), Math.floor(room())); if (Q.due > 0 && few >= PL_QT_LEAST) add({ skill: "quant", kind: "review", min: few, total: Math.max(few, Math.round(Q.dueMin || 0)), label: Q.due + " review" + (Q.due === 1 ? "" : "s") + " due", href: Q.sit ? Q.sit.href : Q.drill ? Q.drill.href : "", why: "The rest of today's Quant is done. These are due, so they still get a few minutes." }); }
    else if (qKeep || !tight && !hold.quant) {
      var qm = Math.min(qMost - qd, Math.floor(room()));
      if (qm >= 5) {
        var calm = opts.tired ? " Untimed today: yesterday was rated draining." : mathMin >= PL_MATH_DAY ? " Ten minutes, because the day already has " + plHours(Math.round(mathMin)) + " of math." : "", base = { skill: "quant", min: qm, href: Q.sit ? Q.sit.href : Q.drill ? Q.drill.href : "", untimed: !!opts.tired };
        var mustQ = owed("quant") && slots <= maxNew; if (Q.due > 0 && (Q.dueMin >= 6 && !mustQ || !Q.lesson || opts.tired)) add(Object.assign(base, { kind: "review", total: Math.round(Q.dueMin), label: "Mental math: " + Q.due + " due" + (Q.dueMin > qm + 2 ? " · about " + plHours(Math.round(Q.dueMin)) + " in all" : ", then your slow spots"), why: "One short block, mostly on what is slow or missed." + calm }));
        else {
          /* a few reviews go first inside the same block, and the lesson has the rest of it */
          var qr = Q.due > 0 ? Math.min(mustQ ? Math.min(PL_QT_DUE, qm - 5) : 99, Math.max(1, Math.round(Q.dueMin || Q.due * 0.5))) : 0, got2 = lesson("quant", qm - qr, 5);
          if (got2) { var lb = blocks[blocks.length - 1]; if (qr) { lb.min += qr; used += qr; lb.rev = qr; lb.label = Q.due + " review" + (Q.due === 1 ? "" : "s") + ", then " + lb.label; if (Q.sit) lb.href = Q.sit.href; } lb.why = (qr ? "What is due goes first. " : "") + "One technique at a time: a worked example, then untimed practice until it is right." + calm; }
          else add(Object.assign(base, { kind: Q.due > 0 ? "review" : "practice", total: Q.due > 0 ? Math.round(Q.dueMin) : undefined, label: (Q.due > 0 ? Q.due + " review" + (Q.due === 1 ? "" : "s") + ", then mental math: " : "Mental math: ") + (opts.tired ? "slow spots, untimed" : "slow spots and one game"), why: "One short block, mostly on what is slow or missed." + calm }));
        }
      }
    }
  }

  /* ---- extra practice in a course below its grade: half of what is left, never on a light day ---- */
  fixed.forEach(function (b) {
    if (!b.soft || !live(b)) return;
    var m = Math.min(b.min, Math.floor((room() - gKeep) / 2));
    if (B.light || m < small) { b.deferred = true; b.why = B.light ? "Not on a light day." : "The day is full without it."; } else { b.min = m; used += m; }
  });

  /* ---- tier 3: one of the two games, the one left longest. Its reviews, then a lesson or one session of play ---- */
  if (game) {
    var other3 = games.filter(function (id) { return id !== game; });
    var mustG = owed(game); review(game, mustG ? Math.max(0, room() - Math.min(PL_LESSON_LEAST, demand[game].lesson.full || PL_LESSON_LEAST)) : room());
    if (held.indexOf(game) >= 0 && !mustG) again(game, room());
    else { var useIt = !mustG && (demand[game].applied || (S.lastApply && S.lastApply[game] || "") < (S.lastNew && S.lastNew[game] || "") && !(S.lastNew && S.lastNew[game] === dayKey)); if (!useIt) useIt = !lesson(game, room(), mustG ? small : 0); if (useIt) apply(game, room()) || lesson(game, room()); }
    other3.forEach(function (id) { if (demand[id].due > 0 && !saved[id]) { waiting += Math.round(demand[id].dueMin || demand[id].due * 0.5); stop[id] = 1; } });
  }

  /* ---- tier 4: Polymath takes what is left ---- */
  var rid = tier(4)[0], P = rid && demand[rid], R = P ? P.read : null;
  if (P && P.due > 0) review(rid, room());
  function readMin(p) { return p ? Math.max(1, Math.round(p * R.per)) : 0; }
  function pagesIn(m) { return Math.max(0, Math.floor(m / R.per + 1e-6)); }
  var F = P && P.field;
  if (F && F.left > 0 && !B.light) {
    /* study already planned in a skill that belongs to the field counts, so it is never asked for twice */
    var linked = blocks.filter(function (b) { return live(b) && (F.by || []).indexOf(b.skill) >= 0; }), rest = Math.round(F.left - sum(linked));
    if (linked.length) linked[0].why += " It also counts as today's field practice.";
    if (rest >= Math.min(5, F.left)) {   /* a minute or two over is covered */
      var keepRead = R && R.left > 0 ? readMin(Math.min(R.left, Math.max(R.keep, pagesIn(room() / 2)))) : 0, fm = Math.min(rest, Math.floor(room() - keepRead)), none = fm < Math.min(small, rest);
      add({ skill: rid, kind: "field", min: none ? rest : fm, label: F.label, href: F.href, deferred: none, why: none ? "No room in today's limit." : "One small piece of work in one of your two fields." });
    }
  }
  if (R) {
    var extra = pr(rid) > 1 && !B.light && !opts.tired ? Math.max(R.ahead || 0, plBig(S, wd) ? Math.ceil(R.goal * 1.5) - Math.max(R.goal, R.done || 0) : 0) : 0;
    var pages = Math.min((pr(rid) > 1 && !B.light ? R.left : Math.min(R.left, R.keep)) + extra, pagesIn(room()));
    if (extra > (R.ahead || 0)) pages = Math.min(pages, Math.max(R.left + (R.ahead || 0), pagesIn(PL_WORK)));   /* a big day's extra pages stop at one good sitting */
    if (pages < Math.min(R.left, R.keep)) pages = 0;   /* less than keeps the streak is not a sitting */
    if (R.left > 0 || pages > 0) {
      var rb = { skill: rid, kind: "read", href: R.href, deferred: !pages, pages: pages || R.left };
      var say = function () {
        var n = rb.pages, more = R.done > 0 ? " more" : "";
        rb.min = readMin(n); rb.label = (R.title ? R.title + ", " : "") + n + more + (n === 1 ? " page" : " pages");
        rb.why = B.light && !rb.deferred && n < R.left ? "Just enough to keep the streak on a light day." : rb.deferred ? (R.keep ? "The day is full. A page or two before bed still counts." : "Your streak is safe for today. The rest of the goal does not fit.") : n > R.left ? (R.left > 0 ? "The whole goal, and " : "") + (n - R.left) + (n - R.left === 1 ? " page" : " pages") + " ahead" + (R.aheadFor ? ", because " + PL_DAYS[plKeyDate(R.aheadFor).getDay()] + " is short." : ".")
          : n < R.left ? "The goal is " + R.goal + ", and " + (R.done + n) + " fit today." + (R.bank > 0 ? " You are " + R.bank + " ahead already." : "") + (R.keep ? " " + R.keep + (R.keep === 1 ? " keeps" : " keep") + " the streak." : "") : "That is the whole goal for today.";
        if (!rb.deferred && wd !== 0 && wd !== 6) rb.why += " In the evening, before you wind down.";
      };
      say();
      rb.shrink = function (most) { var n = Math.min(rb.pages, pagesIn(most)); if (n < 1) return false; rb.pages = n; say(); return true; };
      add(rb);
    } else if (R.done > 0) add({ skill: rid, kind: "read", min: readMin(R.done), label: R.done + (R.done === 1 ? " page" : " pages") + " read", href: R.href, done: true, why: "Goal met." });
  }

  /* what deferred reviews of the resting game say */
  games.forEach(function (id) { if (stop[id]) blocks.push({ skill: id, kind: "review", min: Math.max(1, Math.min(PL_SIT, Math.round(demand[id].dueMin || demand[id].due * 0.5))), label: demand[id].due + " review" + (demand[id].due === 1 ? "" : "s") + " due", href: demand[id].drill ? demand[id].drill.href : "", deferred: true, turn: true, why: demand[game].name + " has today. The two games take turns, and these go first on its next day." }); });

  /* reviews that are due and have no place today are never left unsaid: they are listed with the reason */
  ids.forEach(function (id) {
    var D = demand[id]; if (!(D.due > 0) || D.school || blocks.some(function (b) { return b.skill === id && (b.kind === "review" || b.rev); })) return;
    var m = Math.max(1, Math.round(D.dueMin || D.due * 0.5)), other2 = Object.keys(hold).map(function (k) { return demand[k].name; })[0];
    add({ skill: id, kind: "review", owed: true, min: Math.min(PL_SIT, m), total: m, label: D.due + " review" + (D.due === 1 ? "" : "s") + " due", href: D.sit ? D.sit.href : D.drill ? D.drill.href : "", deferred: true,
      why: (B.light ? "A light day has room for very little." : dropped ? "Work with a deadline takes today." : tight && !(id in hold) ? "Today has little time, and " + other2 + " has it. The two take turns on a day like this." : doneOf(id) >= 5 ? "Today's time for it is used." : "Today's limit is used up.") + " They go first in its next block." });
  });

  blocks.forEach(function (b, i) { b.n = i; if (!b.done && !b.deferred && marked(b)) b.done = b.marked = true; });
  var turnF = function (b) { return b.soft ? 4 : b.kind === "step" ? 3 : b.kind === "project" ? 2 : b.kind === "assignment" || b.kind === "homework" ? 0 : 1; };
  fixed = fixed.map(function (b, i) { return [b, i]; }).sort(function (x, y) { return turnF(x[0]) - turnF(y[0]) || x[1] - y[1]; }).map(function (x) { return x[0]; });
  blocks = fixed.concat(blocks);

  /* a goal that says "never miss two in a row", the day after a miss: opts.lead(block) picks what would keep it, and that goes first */
  var lead = opts.lead ? blocks.filter(function (b) { return live(b) && opts.lead(b); })[0] : null; if (lead) { lead.lead = true; lead.why = "First today, because yesterday was missed. " + lead.why; }

  /* whole minutes, whatever a block was built from */
  blocks.forEach(function (b) { if (b.min % 1) b.min = Math.max(1, Math.round(b.min)); });

  /* into the free windows. A block no window can hold any more is not for today */
  plLayout(plFree(S, wd, dayKey), blocks, { S: S, wd: wd, from: opts.from, night: B.night, busy: plBusy(S, wd, dayKey), meals: plMeals(S, wd, dayKey), hours: opts.hours, mathAt: opts.mathAt });
  blocks.forEach(function (b) {
    if (!live(b) || b.at) return;
    if (fixed.indexOf(b) >= 0 && !b.soft && (plDeadline(b) || plOutside(b) || opts.from)) { b.nofit = true; return; }
    b.deferred = b.late = true; b.why = b.skill === "quant" ? "No good time for it is left today: it does not go right after math, right before training or last at night." : b.skill === "polymath" && wd !== 0 && wd !== 6 ? "Reading is for the evening on a weekday, and tonight has no time for it." : "No gap between today's events holds it.";
  });
  blocks.forEach(function (b) { if (b.kind === "review" && b.total && !b.done && !b.turn) waiting += b.deferred ? b.total : Math.max(0, b.total - b.min); if (b.again && live(b)) waiting = Math.max(0, waiting - b.min); delete b.n; delete b.shrink; });
  var rank = function (b) { return b.done ? 0 : b.deferred ? 3 : b.at ? 1 : 2; };
  blocks = blocks.map(function (b, i) { return [b, i]; }).sort(function (x, y) { return rank(x[0]) - rank(y[0]) || (x[0].at && y[0].at ? x[0].at.f - y[0].at.f : 0) || x[1] - y[1]; }).map(function (x) { return x[0]; });
  var todo = blocks.filter(live), own = todo.filter(function (b) { return fixed.indexOf(b) < 0; }), spans = todo.reduce(function (a, b) { return a.concat(plSpans(b)); }, []);
  var over = function (b) { return plOutside(b) || S.season && plDeadline(b); }, inside = sum(todo.filter(function (b) { return !over(b); }));
  return { budget: budget, left: start, used: sum(own), free: B.free, due: B.due, why: B.why, blocks: blocks, newN: newN, light: B.light, season: B.season, night: B.night, held: held, full: full,   /* full: skills whose next lesson waits because the weeks ahead are full */
    tight: tight, dropped: dropped, tired: !!opts.tired, routine: plRoutineDay(wd, plBusy(S, wd, dayKey)), exam: plExamHold(dayKey), examEve: !!plExamEve(dayKey),
    doneTotal: doneTotal + spent,                             /* minutes done today */
    todo: sum(todo),                                          /* minutes still to do, homework and assignments included */
    outside: sum(todo.filter(over)),                          /* of those, the ones on top of the limit */
    ends: spans.length ? Math.max.apply(null, spans.map(function (x) { return x.t; })) : null,   /* when it would all be done, breaks included */
    over: Math.max(0, Math.round(doneTotal + spent - (S.season ? hardDone : 0) + inside - budget)),
    waiting: Math.round(waiting) };                           /* minutes of due reviews left for another day */
}

/* which skills studied today, to remember the rotation */
function plNote(S, dayKey, blocks) {
  S.lastNew = S.lastNew || {}; S.lastApply = S.lastApply || {};
  blocks.forEach(function (b) {
    if (b.kind === "lesson" || b.again) S.lastNew[b.skill] = dayKey;
    if (b.again) S.lastHold = dayKey;
    if (b.kind === "apply") S.lastApply[b.skill] = dayKey;
  });
}

/* reviews falling due per day for the next n days: items = [{ skill, due }] (ms).
   Steps by local calendar day (noon-anchored, like gmNextDay), not by 24 hours, so a DST
   change inside the range never repeats or skips a day key. */
function plForecast(items, now, days, dayKeyFn) {
  var out = [], d0 = new Date(now);
  for (var d = 0; d < days; d++) {
    var t0 = d === 0 ? now : new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + d, 12).getTime(), key = dayKeyFn(t0), row = { key: key, total: 0, by: {} };
    items.forEach(function (it) {
      var dueDay = dayKeyFn(Math.max(it.due, now));           /* overdue counts today */
      if (dueDay === key) { row.total++; row.by[it.skill] = (row.by[it.skill] || 0) + 1; }
    });
    out.push(row);
  }
  return out;
}

/* a readable summary of a week template, for the settings page */
function plWeekLines(S) {
  return PL_DAYS.map(function (name, wd) {
    var busy = plBusy(S, wd);
    return { wd: wd, name: name, busy: busy, free: plFree(S, wd), budget: plBudget(S, wd) };
  });
}

if (typeof module !== "undefined") module.exports = { PL_VERSION: PL_VERSION, plMeals: plMeals, plTravel: plTravel, plTrip: plTrip, plTripKind: plTripKind, plExams: plExams, plExamEve: plExamEve, plExamHold: plExamHold, plUpgrade: plUpgrade, plMergePlans: plMergePlans, plDueWorked: plDueWorked, plCals: plCals, plProjectWeek: plProjectWeek, plProjectWork: plProjectWork, plWorked: plWorked, plExtra: plExtra, plBig: plBig,
  PL_EARLY: PL_EARLY, plEarlyOff: plEarlyOff, plWake: plWake, plNight: plNight, plIsGame: plIsGame, plGameDay: plGameDay, plReady: plReady,
  PL_DAYS: PL_DAYS, PL_DAYS_SHORT: PL_DAYS_SHORT, PL_KINDS: PL_KINDS, PL_TRACKS: PL_TRACKS, plDefault: plDefault, plPriority: plPriority, plMins: plMins, plFmt: plFmt, plFmt24: plFmt24,
  plBusy: plBusy, plBusyRaw: plBusyRaw, plSleepMins: plSleepMins, plBedSet: plBedSet, plStopSet: plStopSet, plHas: plHas, plFree: plFree, plFreeMinutes: plFreeMinutes, plBudget: plBudget, plPlan: plPlan, plLayout: plLayout, plParts: plParts, plSpans: plSpans, plTier: plTier, plType: plType, plEffort: plEffort, plDeadline: plDeadline, plOutside: plOutside, plEasy: plEasy, plHwDays: plHwDays, plHwSame: plHwSame, plNote: plNote, PL_LESSONS: PL_LESSONS, plPace: plPace, plOwed: plOwed, plForecast: plForecast, plWeekLines: plWeekLines,
  plBusyMinutes: plBusyMinutes, plDeadlines: plDeadlines, plDueAll: plDueAll, plDueWork: plDueWork, plKeyAdd: plKeyAdd, plKeyDate: plKeyDate, plHours: plHours
};
