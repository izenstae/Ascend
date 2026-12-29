/* ============================================================
   UI 4c: every subject as a course. Where you are in it, the day
   of the next lesson, how many lessons a week your plan really
   holds and when that finishes it. The days come from the planner
   (weekPlan), so a course never promises what Today would refuse.
   ============================================================ */
var COURSE_LOOK = 28, courseMemo = {};
/* the next four weeks of lessons by subject: { id: { n, next (day key) } }. Worked out once for a plan, a day and a point in the lessons */
function courseAhead() {
  var S = HUB.plan, id = [todayKey(), S.at, S.season, S.hold, S.newPerDay, JSON.stringify(S.lessons || {}), JSON.stringify(S.priority), Object.keys(progress).length, pokerRead().lessons].join("|");
  if (courseMemo.id === id) return courseMemo.by;
  var by = {}; weekPlan(Date.now(), COURSE_LOOK, true).rows.forEach(function (x) {
    x.plan.blocks.forEach(function (b) {
      if (b.kind !== "lesson" || b.deferred || b.nofit) return; var c = by[b.skill] = by[b.skill] || { n: 0, next: x.key };
      if (!/\(first \d+ of/.test(b.label)) c.n++;   /* a lesson over two days counts on the day it is finished */
    });
  });
  courseMemo = { id: id, by: by }; return by;
}
/* one subject: { id, name, n, of, bars: [share of each stage], title of the next lesson, pace asked for, week: lessons the plan holds, on: day of the next, end: finish day }. null when it has no lessons or is paused */
function courseState(id, W) {
  var S = HUB.plan, c = COURSES[id], P = id === "poker" ? pokerRead() : null; if (!plPace(S, id)) return null;
  var n = P ? P.lessons : courseLessonsPassed(c), of = P ? POKER_TOTAL_LESSONS : courseLessonsTotal(c), nx = P ? null : nextLesson(c), o = { id: id, name: trackName(id), n: n, of: of, pace: plPace(S, id), title: nx ? nx.title : "" };
  o.bars = P ? [n / of] : c.stages.filter(function (s) { return s.lessons.some(passable); }).map(function (s) { var L = s.lessons.filter(passable); return L.filter(function (l) { return passed(id, l.id); }).length / L.length; });
  if (n >= of) { o.done = true; return o; }
  var A = courseAhead()[id], today = W && W.rows[0].plan.blocks.filter(function (b) { return b.skill === id && b.kind === "lesson" && !b.deferred; })[0];
  o.today = !!(today && !today.done); o.on = o.today ? todayKey() : A ? A.next : ""; o.week = A ? A.n * 7 / COURSE_LOOK : 0;
  if (o.week) o.end = plKeyAdd(todayKey(), Math.ceil((of - n) / o.week * 7));
  return o;
}
function courseDay(k) { var d = Math.round((plKeyDate(k) - plKeyDate(todayKey())) / SRS_DAY); return d <= 0 ? "today" : d === 1 ? "tomorrow" : d < 7 ? PL_DAYS[plKeyDate(k).getDay()] : plKeyDate(k).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
function courseEnd(k) { return plKeyDate(k).toLocaleDateString(undefined, { month: "long", year: "numeric" }); }
function courseRate(w) { var r = Math.round(w * 10) / 10; return w >= 0.95 ? "about " + (r === 1 ? "1 lesson" : r + " lessons") + " a week" : "about " + plural(Math.max(1, Math.round(w * 4)), "lesson") + " in four weeks"; }
/* Today: each subject's place in its course and the day it moves on */
function drawCourses(box, W) {
  var L = ["sv", "quant", "he", "es", "chess", "poker"].map(function (id) { return courseState(id, W); }).filter(Boolean); if (!L.length) return;
  var s = el("section", "courses"); s.innerHTML = '<div class="sech2"><h3><a href="#/skills">Your courses</a></h3><span>where you are, and your next lesson</span></div>';
  L.forEach(function (o) {
    var a = el("a", "gline crs"); a.href = o.id === "poker" ? "#/poker/learn" : "#/c/" + o.id + "/learn"; paint(a, o.id);
    a.innerHTML = '<span class="pg" aria-hidden="true">' + trackGlyph(o.id) + '</span><span class="gt"><b>' + esc(o.name) + "</b><small>" + (o.done ? "All " + o.of + " lessons passed" : "Lesson " + (o.n + 1) + " of " + o.of) + '</small><span class="cbars" aria-hidden="true">' + o.bars.map(function (f) { return '<i><u style="width:' + Math.round(100 * f) + '%"></u></i>'; }).join("") + '</span><span class="cnext">' +
      (o.done ? "Course complete. Reviews keep it." : "<b" + (o.today ? ' class="now"' : "") + ">" + (o.on ? "Next lesson " + esc(courseDay(o.on)) : "No room for a lesson in four weeks") + "</b>" + (o.title ? " " + esc(o.title) : "")) + "</span></span>";
    s.appendChild(a);
  });
  box.appendChild(s);
}
/* on a course's own path: the pace and the finish */
function courseLine(c) {
  var o = courseState(c.id, null); if (!o || o.done) return null;
  return el("p", "pnote crsline", "<b>" + (o.on ? "Next lesson " + esc(courseDay(o.on)) + "." : "No room for a lesson in the next four weeks.") + "</b> The course asks for " + plural(o.pace, "lesson") + " a week. " + (o.week ? "Your plan holds " + courseRate(o.week) + ", which finishes it around " + esc(courseEnd(o.end)) + ". " : "") + '<a href="#/calendar/settings">Change the pace</a>');
}
/* when a stage would be finished at the plan's pace, or "" */
function courseStageEnd(c) {
  var o = courseState(c.id, null); if (!o || o.done || !o.week) return function () { return ""; };
  var left = 0; return function (S) { var k = S.lessons.filter(function (L) { return passable(L) && !passed(c.id, L.id); }).length; left += k; return k ? "by " + plKeyDate(plKeyAdd(todayKey(), Math.ceil(left / o.week * 7))).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : ""; };
}
/* settings: lessons a week for each subject */
function drawCoursePace(box) {
  var S = HUB.plan, p = el("div", "panel"); p.style.marginTop = "16px"; p.id = "coursepace";
  p.innerHTML = '<div class="ph"><h3>Course pace</h3><span>new lessons a week</span></div><p class="pnote">Each subject moves on at this pace even while other reviews wait. When the weeks ahead are full it runs at half the pace, and while its own reviews are piled up at one lesson a week. It pauses only while one of its reviews has waited a week. School, homework and the Series 63 hours come first, so a packed week can hold fewer. 0 adds no lesson on purpose.</p>';
  var g = el("div", "prio"); ["sv", "quant", "chess", "poker", "he", "es"].forEach(function (id) {
    if (plPriority(S, id) < 2) return; var i = el("input"); i.type = "number"; i.min = 0; i.max = 7; i.step = 1; i.style.width = "84px"; i.value = plPace(S, id); i.setAttribute("aria-label", trackName(id) + ", lessons a week");
    i.onchange = function () { var v = Math.max(0, Math.min(7, Math.round(+i.value || 0))); i.value = v; S.lessons = Object.assign({}, S.lessons); S.lessons[id] = v; S.at = Date.now(); saveSoon(); };
    g.appendChild(el("span", "", esc(trackName(id)))); g.appendChild(i);
  });
  p.appendChild(g); box.appendChild(p);
}
