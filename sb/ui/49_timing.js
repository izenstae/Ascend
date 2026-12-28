/* ============================================================
   UI 8: how reviews are timed. Personal timing (sb/fsrs.js) is off
   until it is turned on in Calendar, Settings, where it is first
   compared with the usual gaps on your own answers.
   ============================================================ */
/* after a finished review of a word or a rule: the gap from the item's own record, when personal timing is on */
function personalGap(id, s, res, now) {
  if (!HUB.plan.fsrs || !res || !(res.ev === "up" || res.held === "top") || !isFact(id)) return;
  var d = fsNext(RLOG.r[id], SRS_DAYS, fsKeep(HUB.plan.fsrsKeep)); if (!d) return;
  res.days = d; s.due = now + d * SRS_DAY - SRS_SLACK;
}
/* Calendar, Settings: how reviews are timed */
function drawReviewSettings(box) {
  var S = HUB.plan, p = el("div", "panel"), C = fsCompare(RLOG, SRS_DAYS, isFact), P1 = function (x) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(Math.round(x)); }; p.style.marginTop = "16px";
  p.innerHTML = '<div class="ph"><h3>Review timing</h3><span>words, facts and rule cards</span></div><p class="pnote">The gaps are 1, 3, 7, 16, 35, 80 and 180 days. Personal timing sets each gap from your own record on that item instead. It is off, and it can be turned on once there are enough answers for a fair comparison. Turning it off brings the usual gaps back from the next review.</p>';
  p.appendChild(el("p", "pnote", !C.n ? "<b>Comparison:</b> nothing to compare yet. It needs " + FS_FAIR + " answers that came a day or more after the last one." :
    "<b>Comparison over " + C.n + " answers" + (C.fair ? "" : ", of " + FS_FAIR + " for a fair one") + ".</b> You were right " + pct(C.ok / C.n) + " of the time. Personal timing expected " + pct(C.fs.sum / C.n) + " (" + P1(C.fs.off) + " points), the usual gaps " + pct(C.box.sum / C.n) + " (" + P1(C.box.off) + " points). Average error: " + C.fs.loss.toFixed(3) + " against " + C.box.loss.toFixed(3) + ", lower is better. " +
    (!C.fair ? "Too early to choose by." : C.better === "fs" ? "Personal timing predicts you better." : C.better === "box" ? "The usual gaps predict you better." : "The two do about equally well.")));
  var g = el("div", "sgrid"), f1 = el("div", "field"), f2 = el("div", "field"), f3 = el("div", "field"), s1 = el("select"), i2 = el("input"), s3 = el("select");
  function opts(s, o, v) { o.forEach(function (x) { var y = el("option", null, x[1]); y.value = x[0]; if (String(v) === x[0]) y.selected = true; s.appendChild(y); }); }
  f1.innerHTML = '<label class="f" for="fsOn">Gaps</label>'; s1.id = "fsOn"; opts(s1, [["0", "The usual gaps"], ["1", "Personal timing"]], S.fsrs ? 1 : 0); s1.disabled = !C.fair && !S.fsrs; s1.onchange = function () { planSet("fsrs", +s1.value); route(); }; f1.appendChild(s1); g.appendChild(f1);
  f2.innerHTML = '<label class="f" for="fsKeep">Aim to recall, % (80 to 95)</label>'; i2.id = "fsKeep"; i2.type = "number"; i2.min = 80; i2.max = 95; i2.step = 1; i2.value = Math.round(100 * fsKeep(S.fsrsKeep)); i2.disabled = !S.fsrs; i2.onchange = function () { var v = Math.round(+i2.value); if (v >= 80 && v <= 95) planSet("fsrsKeep", v); i2.value = Math.round(100 * fsKeep(S.fsrsKeep)); }; f2.appendChild(i2); f2.appendChild(el("p", "hint", "Higher means more reviews.")); g.appendChild(f2);
  f3.innerHTML = '<label class="f" for="fsStrict">Right answers a review takes</label>'; s3.id = "fsStrict"; opts(s3, [["0", "Normal: 1 for a word, 3 problems"], ["1", "Stricter: one more of each"]], S.strict ? 1 : 0); s3.onchange = function () { planSet("strict", +s3.value); }; f3.appendChild(s3); g.appendChild(f3);
  p.appendChild(g); box.appendChild(p);
}
