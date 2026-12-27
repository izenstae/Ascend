/* ============================================================
   UI 7: "Is it working?" on Progress, and the stricter reviews it
   can recommend. The numbers come from sb/working.js.
   ============================================================ */
function isFact(id) { var i = skInfo(id); return !!i && srsKind(i.kind) === "fact"; }
/* what the plan's settings change in the review rules. Called whenever the plan is read or changed */
function reviewRules() { SRS_STRICT = HUB.plan && HUB.plan.strict ? 1 : 0; }
function planSet(k, v) { HUB.plan[k] = v; HUB.plan.at = Date.now(); reviewRules(); saveSoon(); }

function wkRange(key, from, n) { var out = []; for (var i = 0; i < n; i++) out.push(plKeyAdd(key, from + i)); return out; }
function drawWorking(box) {
  var key = todayKey(), today = rlDay(Date.now()), at = HUB.plan.pvAt || key, atDay = Math.round(Date.UTC.apply(null, at.split("-").map(function (x, i) { return i === 1 ? x - 1 : +x; })) / 864e5);
  var since = Math.min(WK_SPAN, today - atDay), after = wkRange(key, -since, since), before = wkRange(at, -WK_SPAN, WK_SPAN), did = dayDid(), log = HUB.gstate.planLog, T = tiredAll();
  var secs = function (ds) { return ds.reduce(function (a, k) { var by = (plog[k] || {}).by || {}; return a + Object.keys(by).reduce(function (x, c) { return x + (by[c].r || 0); }, 0); }, 0); };
  var R = wkRecall(RLOG, WK_GAP, today - 55, today + 1), tr = wkTrend(RLOG, today), C = wkCost(RLOG, secs(after.concat(key)), today - since, today + 1), D0 = wkDone(log, did, before), D1 = wkDone(log, did, after), F = wkMean(T, after.concat(key));
  var p = el("section", "panel working"), num = function (x, u) { return x == null ? "–" : Math.round(x) + (u || ""); };
  p.innerHTML = '<div class="sech2"><h3>Is it working?</h3><span>new rules since ' + esc(worldDate(at)) + "</span></div>";
  var g = el("div", "wkgrid"); p.appendChild(g);
  function card(big, name, note) { g.appendChild(el("div", "wkc", "<b>" + big + "</b><span>" + name + "</span><small>" + note + "</small>")); }
  card(R.n >= 10 ? num(R.pct, "%") : "–", "recalled after 30 days or more", R.n >= 10 ? plural(R.n, "answer") + " in eight weeks" + (tr ? ". First four weeks: " + num(tr.first.pct, "%") : "") : "Nothing to show yet: the log started with the new rules, so the first fair number takes about a month. There is no number from before.");
  card(C.min == null ? "–" : (Math.round(C.min * 10) / 10).toFixed(1), "review minutes for each item kept", C.min == null ? "Needs ten items right after a week or more." : plural(C.items, "item") + " still right after a week or more");
  card(num(D1.pct, "%"), "of planned work finished", (D0.pct == null ? "No plan on record before" : "Before: " + num(D0.pct, "%") + " over " + plural(D0.days, "day")) + (D1.days ? ". Now: " + plural(D1.days, "day") : ""));
  card(F.avg == null ? "–" : F.avg.toFixed(1), "average tiredness, of 5", F.n ? plural(F.n, "day") + " rated. The question is new, so there is no before." : "Rate a day after its last block and it shows here.");
  if (tr && tr.stricter) { var w = el("div", "wkwarn", "<b>Recall after 30 days is down " + Math.round(tr.drop) + " points.</b><span>From " + num(tr.first.pct, "%") + " of " + tr.first.n + " to " + num(tr.last.pct, "%") + " of " + tr.last.n + ". Stricter reviews ask for one more right answer each time.</span>"); if (HUB.plan.strict) w.innerHTML += "<span>Stricter reviews are on.</span>"; else w.appendChild(btn("Turn on stricter reviews", "", function () { planSet("strict", 1); route(); })); p.appendChild(w); }
  /* mental math, by kind: two numbers, before and now */
  var t0 = plKeyDate(at).setHours(0, 0, 0, 0), A = {}, B = qtKinds(HUB.quant, t0).filter(function (x) { return x.n >= 3; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8); qtKinds(HUB.quant, 0, t0).forEach(function (x) { if (x.n >= 3) A[x.f] = x; });
  if (B.length) p.appendChild(el("div", "wkq", "<h4>Mental math by kind of question</h4><div class=\"hd\"><span>Kind</span><span>Right first time</span><span>Seconds before</span><span>Now</span></div>" + B.map(function (x) { var o = A[x.f]; return "<div><span>" + esc(x.f) + "</span><b>" + (x.acc == null ? "–" : pct(x.acc)) + "</b><span>" + (o ? o.secs.toFixed(1) : "–") + "</span><b>" + x.secs.toFixed(1) + "</b></div>"; }).join("")));
  p.appendChild(el("p", "pnote", 'Seconds here include reading the question, and untimed sets are slower than games. <a href="#/library/method">Why the rules are what they are</a>'));
  box.appendChild(p);
}
