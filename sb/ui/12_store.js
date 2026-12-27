/* ============================================================
   UI 1c: two stores that sync beside the hub
   HW: problem sets (sb/homework.js). RLOG: one line per review
   (src/revlog.js), written by PokerPro too, so every save merges
   with what is stored rather than writing over it.
   ============================================================ */
var HW = null, hwHold = false;
function hwLoad() {
  var raw = null; hwHold = false;
  try { raw = STORE.get(HW_KEY); HW = hwNorm(raw ? JSON.parse(raw) : null); }
  catch (e) { try { STORE.set(HW_KEY + ".corrupt", raw); } catch (e2) {} HW = hwNew(); hwHold = true; }   /* never write over a copy that could not be read */
}
function hwSave() {
  if (hwHold) return;
  try { var raw = STORE.get(HW_KEY); if (raw) HW = hwMerge(JSON.parse(raw), HW); } catch (e) {}
  try { STORE.set(HW_KEY, JSON.stringify(HW)); } catch (e) { saveState = "error"; drawSaveTag(); return; }
  if (typeof syncSoon === "function") syncSoon();
}
function hwSnapshot() { return HW && !hwHold && Object.keys(HW.sets).length ? JSON.parse(JSON.stringify(HW)) : null; }
function hwApplySync(x) { if (!x) return; HW = hwNorm(x); hwHold = false; try { STORE.set(HW_KEY, JSON.stringify(HW)); } catch (e) { saveState = "error"; } }
hwLoad();

var RLOG = rlLoad(STORE), rlTimer = 0;
/* s: the skill before the answer */
function reviewLog(id, s, ok, secs, hint) {
  if (!rlAdd(RLOG, id, s, ok, secs, hint, Date.now())) return;
  clearTimeout(rlTimer); rlTimer = setTimeout(reviewLogSave, 500);
}
function reviewLogSave() { clearTimeout(rlTimer); rlTimer = 0; try { RLOG = rlSave(STORE, RLOG); } catch (e) { saveState = "error"; drawSaveTag(); } }
function reviewLogSnapshot() { RLOG = rlMerge(rlLoad(STORE), RLOG); return rlCount(RLOG) ? JSON.parse(JSON.stringify(RLOG)) : null; }
function reviewLogApply(x) { if (!x) return; RLOG = rlNorm(x); try { STORE.set(RL_KEY, JSON.stringify(RLOG)); } catch (e) { saveState = "error"; } }
window.addEventListener("pagehide", function () { if (rlTimer) reviewLogSave(); });
window.addEventListener("storage", function (e) {
  if (!e.newValue) return;
  try { if (e.key === HW_KEY) HW = hwMerge(JSON.parse(e.newValue), HW); else if (e.key === RL_KEY) RLOG = rlMerge(JSON.parse(e.newValue), RLOG); } catch (x) {}
});

/* a track's priority, set by hand. A language taken off pause brings its overdue reviews back over three to six weeks, not all at once */
var BACK_MIN = 21, BACK_MAX = 42, BACK_SIT = 10;
function planPriority(id, v) {
  var S = HUB.plan, was = plPriority(S, id), n = 0;
  S.priority[id] = v; S.at = Date.now();
  if (!was && v > 0 && COURSES[id] && COURSES[id].kind === "lang") {
    var d = new Date(), day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    S.back = Object.assign({}, S.back); S.back[id] = { at: Date.now(), day: day, days: Math.max(BACK_MIN, Math.min(BACK_MAX, Math.ceil(dueMinutes(dueIds(id)) / BACK_SIT))) };
    n = hsComeBack(skills, S.back);
    if (n) toast("<b>" + esc(COURSES[id].name) + " is back.</b> " + plural(n, "overdue review") + " " + (n === 1 ? "is" : "are") + " spread over the next " + Math.round(S.back[id].days / 7) + " weeks.", "goal");
  }
  saveSoon(); return n;
}
