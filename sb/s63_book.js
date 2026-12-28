/* ============================================================
   SERIES 63, THE BOUGHT FILES: what can be worked out from a PDF
   once it is opened on the device: which file it is, how its page
   numbers run, the Key Concepts as cards, and where a word is.
   Nothing here comes from the files themselves, which must never
   be in this repository: it and the site are public.
   A page: { w, items: [{ s, x, y }] }, y from the bottom, as pdf.js gives it.
   ============================================================ */
/* the lines of a page, top first: [{ y, x, s }]. from, to: only what starts between them, as shares of the width */
function kmLines(pg, from, to) {
  var a = pg.w * (from || 0), b = pg.w * (to || 1), L = [];
  pg.items.filter(function (i) { return i.s && i.s.trim() && i.x >= a && i.x < b; }).sort(function (p, q) { return q.y - p.y || p.x - q.x; }).forEach(function (i) {
    var l = L[L.length - 1]; if (l && Math.abs(l.y - i.y) < 6) l.i.push(i); else L.push({ y: i.y, i: [i] });
  });
  return L.map(function (l) {
    var s = "", end = null; l.i.sort(function (p, q) { return p.x - q.x; }).forEach(function (i) { s += (end != null && i.x - end > 1.2 && !/\s$/.test(s) && !/^\s/.test(i.s) ? " " : "") + i.s; end = i.x + (i.w || 0); });
    return { y: l.y, x: l.i[0].x, s: s.replace(/\s+/g, " ").trim() };
  });
}
function kmText(pg) { return kmLines(pg).map(function (l) { return l.s; }).join(" "); }
/* which of the files it is, by its name and then by its first pages */
var KM_KINDS = { tb: "Textbook", kc: "Key Concepts", fc: "Flowcharts", ad: "Addendum" };
function kmKind(name, pages) {
  function of(t) { return /key[\s_-]*concepts/i.test(t) ? "kc" : /addendum/i.test(t) ? "ad" : /flow[\s_-]*charts?/i.test(t) ? "fc" : ""; }
  return of(name) || (/text[\s_-]*book/i.test(name) || pages.length >= 100 ? "tb" : of(pages.slice(0, 2).map(kmText).join(" ")));
}
/* pages before the one numbered 1: what most pages agree on from the number printed at their top or foot */
function kmOffset(pages) {
  var by = {}, best = 0;
  pages.forEach(function (p, i) { var L = kmLines(p), seen = {}; L.slice(0, 1).concat(L.slice(-2)).forEach(function (l) { var m = /^(\d{1,3})$|^(\d{1,3})\s|\s(\d{1,3})$/.exec(l.s), v = m && i + 1 - (+(m[1] || m[2] || m[3])); if (v != null && v >= 0 && v < 30 && !seen[v]) { seen[v] = 1; by[v] = (by[v] || 0) + 1; } }); });
  Object.keys(by).forEach(function (k) { if (by[k] > (by[best] || 0)) best = +k; });
  return by[best] >= pages.length / 4 ? best : 0;
}
/* a card's id: a hash of its words, so what syncs says nothing of them */
function kmHash(s) { var a = 0x811c9dc5, b = 5381; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) ^ c) >>> 0; } return a.toString(36) + (b % 1296).toString(36); }
/* the Key Concepts tables as cards: [{ id, ch, t, c, p }]. A table starts under a row that says Key Concept with its chapter below, and
   a page may hold two. Its rows are apart, while the lines of one cell are close together */
function kmCards(pages) {
  var out = [], cur = null, seen = {}, gap = 19;
  function join(a, s, y, was) { return a + (!a ? "" : was - y > 16.5 || /^([•◦▪●o]\s|[•◦▪●]|\d{1,2}\.\s)/.test(s) ? "\n" : /\w-$/.test(a) ? "" : " ") + s; }
  pages.forEach(function (pg, pi) {
    var names = kmLines(pg).filter(function (l) { return /Chapter\s+\d\s*:/.test(l.s); }), heads = kmLines(pg, 0.35, 0.75).filter(function (l) { return /^Key\s*Concept$/i.test(l.s); });
    heads.forEach(function (h, k) {
      var name = names.filter(function (l) { return l.y < h.y && l.y > h.y - 45; })[0]; if (!name) return;
      var ch = +/Chapter\s+(\d)/.exec(name.s)[1], next = heads[k + 1], foot = 50, top = h.y, mid = kmLines(pg, 0.25, 0.77).filter(function (l) { return l.y <= h.y + 2; });
      if (next) foot = Math.max.apply(null, [next.y].concat(names.filter(function (l) { return l.y > next.y && l.y < next.y + 45; }).map(function (l) { return l.y; }))) + 4;
      for (var i = 1; i < mid.length && mid[i - 1].y - mid[i].y < gap && mid[i].y > h.y - 45; i++) top = mid[i].y;
      function inside(l) { return l.y < top - 4 && l.y > foot; }
      var rows = [], was = null;
      kmLines(pg, 0, 0.25).filter(inside).forEach(function (l) { if (was != null && was - l.y < gap) rows[rows.length - 1].t += " " + l.s; else rows.push({ y: l.y, t: l.s, c: "" }); was = l.y; });
      mid.filter(inside).forEach(function (l) { var r = null; rows.forEach(function (x) { if (l.y <= x.y + 5) r = x; }); r = r || cur; if (r) { r.c = join(r.c, l.s, l.y, r.at == null ? l.y : r.at); r.at = l.y; } });
      rows.forEach(function (r) {
        var key = ch + ":" + r.t.toLowerCase().replace(/[^a-z0-9]+/g, ""); seen[key] = (seen[key] || 0) + 1;
        cur = r; r.id = kmHash(key + (seen[key] > 1 ? ":" + seen[key] : "")); r.ch = ch; r.p = pi + 1; out.push(r);
      });
    });
  });
  return out.filter(function (x) { return x.c && x.t; }).map(function (x) { return { id: x.id, ch: x.ch, t: x.t, c: x.c, p: x.p }; });
}
/* pages with every word asked for: [{ p, bit: [before, found, after] }], the ones with the whole phrase first */
function kmFind(texts, q) {
  var W = q.toLowerCase().split(/\s+/).filter(Boolean), ph = W.join(" "); if (ph.length < 2) return [];
  return texts.map(function (t, i) {
    var l = t.toLowerCase(), at = l.indexOf(ph), whole = at >= 0; if (!whole) { if (!W.every(function (w) { return l.indexOf(w) >= 0; })) return null; at = l.indexOf(W[0]); }
    var n = whole ? ph.length : W[0].length, a = Math.max(0, at - 50); if (a) a = t.indexOf(" ", a) + 1; if (a > at) a = at;
    return { p: i + 1, whole: whole, k: whole ? l.split(ph).length - 1 : 0, bit: [(a ? "… " : "") + t.slice(a, at), t.slice(at, at + n), t.slice(at + n, at + n + 70) + "…"] };
  }).filter(Boolean).sort(function (a, b) { return b.whole - a.whole || b.k - a.k || a.p - b.p; });
}
if (typeof module !== "undefined") module.exports = { kmLines: kmLines, kmText: kmText, kmKind: kmKind, kmOffset: kmOffset, kmHash: kmHash, kmCards: kmCards, kmFind: kmFind, KM_KINDS: KM_KINDS };
