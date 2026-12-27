/* ============================================================
   UI 4f: the trophy room. The trophies and how each is won are in
   sb/trophies.js (and the first set in sb/core.js); what they are
   read from is trophyFacts in 10_state.js.
   ============================================================ */
var TR_SEEN_KEY = "sb-trophy-look";   /* when this device last opened the room: what was won since then arrives with a flourish */
function trophyWhen(t) { return t.at > 1e12 ? "Won " + new Date(t.at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Won"; }
function trophyCard(t, look) {
  var hid = t.riddle && !t.got, a = el(!t.got && t.href ? "a" : "div", "trcard" + (t.got ? " got" : "") + (hid ? " hid" : "") + (t.got && look && t.at > look ? " new" : ""));
  if (a.tagName === "A") a.href = t.href;
  var pct = Math.round(100 * t.cur / t.max), stand = t.max > 1 ? (t.unit === "box" ? "Box " + t.cur + " of " + t.max : t.cur + " of " + t.max + (t.unit ? " " + t.unit : "")) : "";
  a.innerHTML = '<span class="ti" aria-hidden="true">' + (hid ? "?" : t.icon) + "</span><b>" + (hid ? "Secret" : esc(t.name)) + "</b><p>" + esc(hid ? t.riddle : t.about) + "</p>" +
    (t.got ? "<small>" + trophyWhen(t) + "</small>" : hid ? "" : (t.max > 1 ? '<div class="pbar"><span style="width:' + pct + '%"></span></div>' : "") + (stand || t.note ? "<small>" + esc([stand, t.note].filter(Boolean).join(", ")) + "</small>" : ""));
  return a;
}
function trophyShelf(name, sub, count, list, look, tint) {
  var s = el("section", "trshelf"), ul = el("ul", "trs");
  s.innerHTML = "<header><h2>" + esc(name) + "</h2><p>" + esc(sub) + "</p><span>" + count + "</span></header>";
  list.forEach(function (t) { var li = el("li"); li.appendChild(trophyCard(t, look)); paint(li, tint(t)); ul.appendChild(li); });
  s.appendChild(ul); return s;
}
function drawTrophies(box) {
  gmCheckTrophies();
  var T = trophyList(), got = T.filter(function (t) { return t.got; }), look = +STORE.get(TR_SEEN_KEY) || 0, near = trNear(T, 4), hue = {}, secret = T.filter(function (t) { return t.riddle && !t.got; }).length;
  TR_SHELVES.forEach(function (S) { hue[S.id] = S.k; });
  var tint = function (t) { return hue[t.shelf]; };
  box.appendChild(el("div", "vhead trtop", "<b>" + got.length + "</b><div><h1>of " + T.length + " trophies</h1><p>" + (secret ? plural(secret, "is", "are") + " secret. " : "") + "A trophy you have won is yours for good.</p></div>"));
  learnTabs(box, "trophies");
  if (near.length) box.appendChild(trophyShelf("Closest", "The ones you are already partway to", "", near, 0, tint));
  TR_SHELVES.forEach(function (S) {
    var L = T.filter(function (t) { return t.shelf === S.id; }), n = L.filter(function (t) { return t.got; }).length;
    L.sort(function (a, b) { return (b.got ? 1 : 0) - (a.got ? 1 : 0); });
    box.appendChild(trophyShelf(S.name, S.sub, n + " of " + L.length, L, look, tint));
  });
  try { STORE.set(TR_SEEN_KEY, String(Date.now())); } catch (e) {}
}
/* the way in from the Skills page: the last few won, and how many there are */
function drawTrophyBand(box) {
  var T = trophyList(), got = T.filter(function (t) { return t.got; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }), a = el("a", "trband"); a.href = "#/trophies";
  a.innerHTML = "<div><b>Trophy room</b><p>" + got.length + " of " + T.length + " won" + (got.length ? ". Latest: " + esc(got[0].name) : "") + "</p></div>" + (got.length ? '<span aria-hidden="true">' + got.slice(0, 5).map(function (t) { return t.icon; }).join("") + "</span>" : "");
  box.appendChild(a);
}
