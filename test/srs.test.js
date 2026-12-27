/* Spaced repetition: promotion needs spacing and speed, misses demote,
   the picker favours due and weak skills and interleaves. */
const S = require("../src/srs.js");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL " + m); } };
const H = 36e5, D = S.SRS_DAY;

/* a problem type: three problems are one review, new or not */
let s = S.srsNew(), t = 1e12, ev;
for (let i = 0; i < 2; i++) ev = S.srsRecord(s, true, 3, 8, t);
ok(ev.ev === "clean" && s.box === 0 && ev.run === 2 && ev.need === 3, "two problems do not finish a review");
ev = S.srsRecord(s, true, 3, 8, t);
ok(ev.ev === "up" && s.box === 1, "the third does");
ok(s.due > t + 12 * H && s.due <= t + D, "box 1 is due within a day, not sooner than half a day");

/* cramming: more right answers before the day never promote, and do not count toward the next review */
for (let i = 0; i < 20; i++) ev = S.srsRecord(s, true, 3, 8, t + H);
ok(s.box === 1 && ev.early && s.run === 0, "practice before the due date changes neither the box nor the count");
t = s.due + 1;
for (let i = 0; i < 3; i++) ev = S.srsRecord(s, true, 3, 8, t);
ok(ev.ev === "up" && s.box === 2 && ev.days === 3, "a due review promotes after three problems");

/* facts: one unaided recall is a review; a new one takes two */
const fact = { kind: "word" };
let w = S.srsNew();
ev = S.srsRecord(w, true, 3, 8, t, fact); ok(w.box === 0 && ev.run === 1 && ev.need === 2 && S.srsIsDue(w, t), "a new word is not finished by one recall");
const cx = { last: null }; S.srsAgain(cx, "w", ev, "word"); ok(cx.retry.length === 1 && cx.retry[0].wait === 2, "it is asked again after two others");
S.srsQueueRetry(cx, "w"); const pool3 = { w: w, a: S.srsNew(), b: S.srsNew() }; let early = 0;
for (let i = 0; i < 500; i++) if (S.srsPick(["w", "a", "b"], pool3, t, { retry: [{ m: "w", wait: 1 }] }) === "w") early++;
ok(early === 0, "and never before that while there is something else to ask");
ev = S.srsRecord(w, true, 3, 8, t, fact); ok(ev.ev === "up" && w.box === 1, "the second recall finishes it");
for (let b = 1; b < S.SRS_TOP; b++) { t = w.due + 1; ev = S.srsRecord(w, true, 3, 8, t, fact); ok(ev.ev === "up" && w.box === b + 1 && ev.days === S.SRS_DAYS[b + 1], "one recall moves a due word from box " + b); }
let wm = S.srsNew(); wm.box = 4; wm.due = t; S.srsRecord(wm, false, 3, 8, t, fact);
ok(wm.box === 3 && S.srsIsDue(wm, t), "a missed word comes back in the session");
ev = S.srsRecord(wm, true, 3, 8, t + 6e4, fact); ok(ev.held === "lapse" && wm.box === 3 && S.srsDayKey(wm.due) > S.srsDayKey(t), "recalled again, it waits for tomorrow, not for its old gap");
t = wm.due + 1; ev = S.srsRecord(wm, true, 3, 8, t, fact); ok(wm.box === 4 && ev.days === 16, "and its next gap is shorter than the one it would have earned");

/* slow is right: it counts, and never sets anything back */
let r = S.srsNew(); r.box = 2; r.due = 0; r.run = 2;
ev = S.srsRecord(r, true, 40, 8, t, { kind: "drill" });
ok(ev.ev === "up" && ev.slow && r.box === 3, "a slow right answer finishes the review and moves it up");
ok(S.srsFluency(r) === null, "no speed score from one answer");
r.hist = [0.5, 2, 0.6, 3, -1]; ok(S.srsFluency(r) === 0.5, "speed is a score of its own: half the right answers were in time");

/* speed is a gate only where asked for, and only from box 5 */
function run3(box, secs, gate) { const x = S.srsNew(); x.box = box; x.due = 0; let e; for (let i = 0; i < 3; i++) e = S.srsRecord(x, true, secs, 10, t, { kind: "drill", gate: gate }); return [x, e]; }
ok(run3(4, 30, true)[0].box === 5, "chess, poker and quant: slow is fine below box 5");
let [gx, ge] = run3(5, 9, true); ok(gx.box === 5 && ge.held === "speed" && gx.due > t + 34 * D, "from box 5 a slow review holds the box, and is still done for its interval");
ok(run3(5, 5, true)[0].box === 6, "a fast one climbs");
ok(run3(5, 30, false)[0].box === 6, "elsewhere speed never holds a box");

/* a hint finishes the review and leaves the gap alone */
let hx = S.srsNew(); hx.box = 3; hx.due = 0;
S.srsRecord(hx, true, 3, 8, t); S.srsRecord(hx, true, 3, 8, t, { kind: "drill", hint: true }); ev = S.srsRecord(hx, true, 3, 8, t);
ok(ev.held === "hint" && hx.box === 3 && hx.due > t + 6 * D && hx.due <= t + 7 * D && !hx.aid, "one hint in the review: done for today, same seven days");
let hw = S.srsNew(); hw.box = 2; hw.due = 0; ev = S.srsRecord(hw, true, 3, 8, t, { kind: "rule", hint: true }); ok(ev.held === "hint" && hw.box === 2 && ev.days === 3, "the same for a fact");

/* work outside the app counts as one of the problems */
let cr = S.srsNew(); cr.box = 2; cr.due = t - 1; S.srsCredit(cr, 60, t); ok(cr.run === 1 && cr.box === 2, "a homework problem solved alone is one of the three");
cr.due = t + D; S.srsCredit(cr, 60, t); S.srsCredit(cr, 60, t); ok(cr.run === 2 && cr.box === 2 && cr.due === t + D, "ahead of the day it counts, but does not finish a review early");
cr.due = t + 9 * D; cr.run = 0; ok(S.srsCredit(cr, 60, t) === null && cr.run === 0, "far from its day it changes nothing");

/* the goal tightens as the box climbs */
ok(S.srsGoal(10, 0) === 10 && S.srsGoal(10, 5) === 7 && S.srsGoal(10, 7) === 6, "time goal tightens to 60%");

/* a miss drops one box and makes it due now */
let m = S.srsNew(); m.box = 4; m.due = t + 10 * D;
ev = S.srsRecord(m, false, 3, 8, t);
ok(ev.ev === "miss" && m.box === 3 && m.due === t && m.run === 0 && m.lapses === 1, "a miss demotes one box");
/* ...but it cannot climb back the same day */
for (let i = 0; i < 3; i++) ev = S.srsRecord(m, true, 3, 8, t + 60e3);
ok(ev.held === "lapse" && m.box === 3 && !S.srsIsDue(m, t + 61e3), "retries a minute after the lapse finish the day without moving up");
ok(!S.srsCanClimb(m, t + 60e3) && S.srsCanClimb(m, t + D), "the gate lifts the next local day");
for (let i = 0; i < 3; i++) ev = S.srsRecord(m, true, 3, 8, t + D);
ok(m.box === 4 && m.lapses === 1, "the same answers the next day promote it back to box 4");
/* a missed problem is still one of the review's three, but the last one has to be right */
let mm = S.srsNew(); mm.box = 2; mm.due = 0; S.srsRecord(mm, true, 3, 8, t); S.srsRecord(mm, false, 3, 8, t); ok(mm.run === 2, "right, missed: two of three");
S.srsRecord(mm, false, 3, 8, t); ok(mm.run === 2 && S.srsIsDue(mm, t), "missed again: the last still has to be right"); ev = S.srsRecord(mm, true, 3, 8, t); ok(ev.held === "lapse", "and then the day is done");

/* never an identical problem while there is another */
let k = 0; const seen = {}, asked = []; for (let i = 0; i < 10; i++) asked.push(S.srsFresh(seen, () => ({ question: "q" + (k++ * 7 % 10), answer: 1 }), () => "x").question);
ok(new Set(asked).size === 10, "ten questions, none asked twice"); let tries = 0; S.srsFresh(seen, () => { tries++; return { question: "q3", answer: 1 }; }, () => "x"); ok(tries === 25, "a drill with one question still asks it");

/* the top box stays the top box */
let top = S.srsNew(); top.box = S.SRS_TOP; top.due = 0;
for (let i = 0; i < 5; i++) S.srsRecord(top, true, 1, 10, t);
ok(top.box === S.SRS_TOP, "cannot promote past the top box");

/* a passed lesson: the drill comes tomorrow, a word or rule not yet recalled twice is due now */
let st = S.srsNew(); S.srsStart(st, t, "drill"); ok(st.box === 1 && st.due > t, "a passed drill is due tomorrow"); st = S.srsNew(); S.srsStart(st, t, "rule"); ok(st.box === 0 && S.srsIsDue(st, t), "its rule card is asked twice today first");
st = S.srsNew(); S.srsRecord(st, true, 2, 8, t, fact); S.srsRecord(st, true, 2, 8, t, fact); S.srsStart(st, t, "word"); ok(st.box === 1 && st.due > t, "a word the checkpoint asked twice is already done");
/* graduation schedules tomorrow and never demotes */
let g = S.srsNew(); S.srsGraduate(g, t);
ok(g.box === 1 && g.due > t, "a passed checkpoint puts the skill in box 1");
let g2 = S.srsNew(); g2.box = 4; g2.due = 5; S.srsGraduate(g2, t);
ok(g2.box === 4 && g2.due === 5, "graduating an advanced skill leaves it alone");

/* recent stats */
let h = S.srsNew(); h.hist = [0.5, -1, 1.0, 0.7];
let rc = S.srsRecent(h, 10);
ok(rc.n === 4 && Math.abs(rc.acc - 0.75) < 1e-9 && rc.pace === 0.7, "recent accuracy and median pace");

/* the picker: a due skill beats a not-due one about 10 to 1 */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sk = { a: Object.assign(S.srsNew(), { box: 3, due: t + 5 * D }), b: Object.assign(S.srsNew(), { box: 3, due: t - D }) };
let cnt = { a: 0, b: 0 };
for (let i = 0; i < 4000; i++) cnt[S.srsPick(["a", "b"], sk, t, {}, rnd)]++;
ok(cnt.b > 6 * cnt.a, "due skills dominate the draw (" + cnt.b + " vs " + cnt.a + ")");

/* idle 0 never picks a skill that is not due, when one is */
let bad = 0;
for (let i = 0; i < 1000; i++) if (S.srsPick(["a", "b"], sk, t, { idle: 0 }, rnd) === "a") bad++;
ok(bad === 0, "idle 0 sticks to due skills");
/* with nothing due at all it still returns something */
ok(["a", "b"].indexOf(S.srsPick(["a", "b"], { a: sk.a, b: sk.a }, t, { idle: 0 }, rnd)) >= 0, "nothing due still picks");

/* weak skills get more weight than strong ones at equal due state */
const wk = { a: Object.assign(S.srsNew(), { hist: [0.5, 0.5, 0.5, 0.5] }), b: Object.assign(S.srsNew(), { hist: [-1, -1, 0.5, -1] }) };
cnt = { a: 0, b: 0 };
for (let i = 0; i < 4000; i++) cnt[S.srsPick(["a", "b"], wk, t, {}, rnd)]++;
ok(cnt.b > 1.8 * cnt.a, "weak skills are drawn more often (" + cnt.b + " vs " + cnt.a + ")");

/* interleaving: the last skill is damped */
cnt = { a: 0, b: 0 };
const eq = { a: S.srsNew(), b: S.srsNew() };
for (let i = 0; i < 4000; i++) cnt[S.srsPick(["a", "b"], eq, t, { last: "a" }, rnd)]++;
ok(cnt.b > 3 * cnt.a, "the skill just asked is damped (" + cnt.b + " vs " + cnt.a + ")");

/* a miss comes back after exactly two other questions */
const ctx = { last: null };
S.srsQueueRetry(ctx, "a");
S.srsQueueRetry(ctx, "a");
ok(ctx.retry.length === 1, "a skill is queued for retry once");
S.srsTickRetry(ctx); S.srsTickRetry(ctx);
ok(S.srsPick(["a", "b"], eq, t, ctx, rnd) === "a" && ctx.retry.length === 0, "the retry fires and leaves the queue");

/* day streak */
const log = {};
log[S.srsDayKey(t)] = 1; log[S.srsDayKey(t - D)] = 1; log[S.srsDayKey(t - 2 * D)] = 1;
ok(S.srsDayStreak(log, t) === 3, "three days in a row");
ok(S.srsDayStreak(log, t + D) === 3, "today not yet trained does not break the streak");
ok(S.srsDayStreak(log, t + 2 * D) === 0, "a missed day does");
ok(S.srsPrevDay("2026-03-01") === "2026-02-28" && S.srsPrevDay("2024-03-01") === "2024-02-29", "the previous calendar day crosses months and leap days");

/* the streak steps by local calendar days, so DST spring-forward does not skip one.
   TZ must be set before the process touches Date, so this runs in a child. */
const { execFileSync } = require("child_process");
const dst = execFileSync(process.execPath, ["-e", [
  "const S = require(process.argv[1]);",
  "const log = { '2026-03-07': 1, '2026-03-08': 1, '2026-03-09': 1 };",       /* clocks jump 08 March 2026 in New York */
  "const now = new Date(2026, 2, 9, 0, 30).getTime();",                        /* 00:30 local, the day after the jump */
  "console.log(S.srsDayKey(now), S.srsDayStreak(log, now), S.srsPrevDay('2026-03-09'));"
].join("\n"), require.resolve("../src/srs.js")], { env: Object.assign({}, process.env, { TZ: "America/New_York" }), encoding: "utf8" }).trim();
ok(dst === "2026-03-09 3 2026-03-08", "DST spring-forward keeps a three-day streak in New York: " + dst);

console.log((fail ? "FAIL " : "PASS ") + "srs: " + pass + " of " + (pass + fail) + " assertions");
if (fail) process.exit(1);
