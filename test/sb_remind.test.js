/* reminders: which ones, when, how many (sb/remind.js), the lock on each message, and the sender (news/src/push.js) */
process.env.TZ = "America/Chicago";   /* a place whose clock changes, wherever this runs */
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log("  FAIL " + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ": " + JSON.stringify(a) + " is not " + JSON.stringify(b));
const R = require("../sb/remind.js"), P = require("../sb/planner.js"), W = require("../sb/world.js");
(async () => {
  /* a week in January: class Monday 10 to 11, practice 5 to 7 pm, up at 7, bed by 11 */
  const S = P.plDefault(); S.week[1] = [{ n: "STAT 455", k: "class", f: "10:00", t: "11:00" }, { n: "Practice", k: "hockey", f: "17:00", t: "19:00" }];
  const K = "2027-01-18", at = (k, h, m) => R.rmAt(k, h * 60 + (m || 0)), hm = r => new Date(r.at).toTimeString().slice(0, 5);
  const run = o => R.rmPlan(Object.assign({ S, todos: [], econ: [], names: W.WORLD_EVENTS, now: at(K, 6), today: K }, o, { set: Object.assign({ ci: false }, o.set) })), on = (L, k) => L.filter(r => r.day === k), kind = (L, k) => L.filter(r => r.kind === k);
  let L = run({});
  eq([L.length, L.every(r => r.kind === "bed")], [14, true], "with nothing due there is one wind-down a night");
  eq([hm(L[0]), L[0].body.slice(0, 12)], ["21:45", "Bed by 10:30"], "wind-down starts when the plan's does");
  ok(/First tomorrow: STAT 455 at 10am/.test(on(L, "2027-01-24")[0].body), "and says what comes first in the morning");
  L = run({ todos: [{ text: "Essay", due: "2027-01-19" }] });
  eq(kind(L, "eve").map(r => [r.day, hm(r), r.title]), [[K, "16:50", "Tomorrow: Essay"]], "the evening before, and before practice, not during it");
  eq(kind(L, "today").map(r => [r.day, hm(r), r.title]), [["2027-01-19", "07:30", "Today: Essay"]], "and on the day");
  L = run({ todos: [{ text: "A", due: "2027-01-20" }, { text: "B", due: "2027-01-20" }] }); eq(kind(L, "eve").map(r => [r.title, r.body]), [["Tomorrow: 2 deadlines", "A; B"]], "two on one day are one reminder");
  /* releases */
  const econ = [{ id: "cpi", at: at(K, 10, 30), out: false, v: [["Prices, over a year", "2.8%", "2.7%"]] }, { id: "claims", at: at(K, 9), out: false, v: [] }, { id: "jobs", at: at("2027-01-19", 6), out: false, v: [] }];
  L = kind(run({ econ }), "econ"); eq(L.map(r => [r.title, hm(r), r.body, r.go]), [["Consumer prices (CPI) at 10:30am", "09:50", "Prices, over a year: 2.8% last time.", "#/world/e/cpi"]], "a big release, before the class it falls in. Small ones, and those out before you are up, are left out");
  /* a goal by days: off until it is switched on, only while it is not met, and over before wind-down */
  const show = k => k === K ? ["Show up", "10 min of Swedish left.", "#/goals/g/a"] : null; eq(kind(run({ show }), "show"), [], "a goal's reminder is off by default");
  L = kind(run({ show, set: { show: true } }), "show"); eq(L.map(r => [r.day, hm(r) >= "19:00" && hm(r) < "21:45", r.exp <= at(K, 21, 45), r.title, r.go]), [[K, true, true, "Show up", "#/goals/g/a"]], "one evening reminder for the day that is not met, before wind-down"); eq(kind(run({ show: () => null, set: { show: true } }), "show"), [], "none once it is met");
  /* the limit */
  const full = { econ, todos: [{ text: "A", due: K }, { text: "B", due: "2027-01-19" }] };
  eq(on(run({ ...full, set: { max: 6 } }), K).map(r => r.kind).sort(), ["bed", "econ", "eve", "today"], "a full day");
  eq(on(run({ ...full, set: { max: 2 } }), K).map(r => r.kind), ["today", "eve"], "the limit keeps the deadlines"); eq(on(run({ ...full, set: { max: 2 }, now: at(K, 12) }), K).map(r => r.kind), ["eve"], "and one that already went still counts");
  eq(run({ ...full, set: { due: false, bed: false, econ: false } }), [], "all off is none");
  /* imported deadlines, a finished one left out; and a whole year keeps the promises */
  const I = require("../sb/ics.js"), S3 = P.plDefault(); S3.cals = I.icsMerge([], I.icsParse("BEGIN:VCALENDAR\nX-WR-CALNAME:Deadlines\nBEGIN:VEVENT\nUID:x\nSUMMARY:Homework 3 due\nDTSTART:20270120T235900\nDTEND:20270120T235900\nEND:VEVENT\nEND:VCALENDAR", "Deadlines"), 1); S3.cals[0].k = "due";
  L = run({ S: S3, set: { bed: false } }); eq(L.map(r => [r.kind, r.day, hm(r), r.title, r.body]), [["eve", "2027-01-19", "18:00", "Tomorrow: Homework 3", "Due 11:59pm."], ["today", "2027-01-20", "19:45", "Today: Homework 3", "Due 11:59pm."]], "one from the calendar, with its hour, two hours before the evening ends");
  S3.dueDone = {}; S3.dueDone[P.plDeadlines(S3, K, 9)[0].id] = 1; eq(run({ S: S3, set: { bed: false } }), [], "and none once it is finished");
  const days = []; for (let i = 0, k = "2027-01-01"; i < 365; i++, k = P.plKeyAdd(k, 1)) days.push(k);
  const S2 = P.plDefault(); for (let d = 0; d < 7; d++) S2.week[d] = [{ n: "Class", k: "class", f: "08:30", t: "10:00" }, { n: "Lift", k: "hockey", f: "15:00", t: "16:00" }, { n: "Practice", k: "hockey", f: "16:00", t: "18:30" }, { n: "Film", k: "hockey", f: "18:30", t: "19:30" }];
  let bad = 0, most = 0; days.filter((k, i) => i % 13 === 0).forEach(k => {
    const A = R.rmPlan({ S: S2, todos: days.map(d => ({ text: "T", due: d })), econ: days.map(d => ({ id: "cpi", at: R.rmAt(d, 450), v: [] })), names: W.WORLD_EVENTS, set: { max: 3, ci: false }, now: 0, today: k }), by = {};
    A.forEach(r => { const d = new Date(r.at), m = d.getHours() * 60 + d.getMinutes() + (d.getDate() === P.plKeyDate(r.day).getDate() ? 0 : 1440), wd = P.plKeyDate(r.day).getDay(), nt = P.plNight(S2, wd, r.day); by[r.day] = (by[r.day] || 0) + 1; if (P.plBusy(S2, wd, r.day).some(b => m > b.f && m < b.t) || m < nt.start || m > nt.bed || r.exp <= r.at) bad++; });
    most = Math.max(most, ...Object.values(by));
  }); eq([bad, most], [0, 3], "over a year: none asleep, none in class or at practice, never over the limit");
  /* the hours are the clock's on the two days it changes, not hours counted from midnight */
  eq(["2027-03-14", "2027-11-07"].map(k => run({ today: k, now: R.rmAt(k, 0), todos: [{ text: "T", due: k }] }).filter(r => r.day === k).map(hm)), [["07:30", "21:45"], ["07:30", "21:45"]], "on the days the clock changes, reminders keep their hour");

  /* the evening check-in: at wind-down, again until it is done, on top of the limit */
  const ci = (o, s) => kind(run({ ...o, set: { ci: true, ...s } }), "check"), CK = (S1, set, k) => { const m = R.rmCheckAt(S1, set, k); return P.plFmt24(m); };
  L = ci({}); eq(on(L, K).map(hm), ["21:45", "21:55", "22:05", "22:15"], "asked for when wind-down starts and every ten minutes, never past bedtime"); ok(/Bed by 10:30pm\. First tomorrow/.test(on(L, "2027-01-24")[0].body) && L[0].go === "#/goals/checkin", "it carries the wind-down's words and opens the check-in");
  eq(kind(run({ set: { ci: true } }), "bed").length, 0, "so there is no second message at the same moment"); eq(kind(run({ set: { ci: true, ciAt: "20:00" } }), "bed").length, 14, "at another time wind-down has its own");
  eq(on(run({ ...full, set: { ci: true, max: 2 } }), K).map(r => r.kind).filter(x => x !== "check"), ["today", "eve"], "a full day keeps its limit"); eq(on(ci(full, { max: 1 }), K).length, 4, "and the check-in comes all the same");
  L = run({ set: { ci: true }, did: { [K]: {} } }); eq([on(L, K).map(r => r.kind), kind(L, "check")[0].day], [["bed"], "2027-01-19"], "done early, it is not asked for that night");
  eq(on(ci({ now: at(K, 21, 50) }), K).map(hm), ["21:55", "22:05", "22:15"], "what is left of an evening"); ok(ci({}).every(r => r.cap.length <= 10 && r.cap !== r.day) && new Set(on(ci({}), K).map(r => r.cap)).size === 4, "each is counted by the connector under a day of its own");
  eq([CK(S, { ciAt: "18:00" }, K), CK(S, { ciAt: "20:15" }, K), CK(S, { ciAt: "00:30" }, K), CK(S, { ciAt: "nonsense" }, K)], ["19:05", "20:15", "24:30", "21:45"], "a set time waits for practice to end; after midnight is still that evening");
  eq(ci({ today: "2027-01-19", now: at("2027-01-19", 0, 5) }, { ciAt: "00:30" })[0].id, "check0:" + K, "and is still sent when the plan is made after midnight");
  const owed = (now, days, set, since) => R.rmOwed({ S, set, days: days || {}, today: now >= at("2027-01-19", 0) ? "2027-01-19" : K, now, since: since || 0 }), Y = "2027-01-17";
  eq([owed(at(K, 21, 44), { [Y]: {} }), owed(at(K, 21, 45)), owed(at(K, 23, 30)), owed(at(K, 21, 50), { [K]: {} })], [null, K, K, null], "the app is held from the minute it is due until it is done");
  eq([owed(at("2027-01-19", 1)), owed(at("2027-01-19", 12)), owed(at("2027-01-19", 21, 45)), owed(at("2027-01-19", 12), { [K]: {} })], [K, K, "2027-01-19", null], "one that was missed is asked for the next day, until that evening's own");
  eq([owed(at(K, 12), {}, null, at(K, 9)), owed(at(K, 22), {}, null, at(K, 21, 50)), owed(at(K, 12), {}, { ciOn: at(K, 9) }), owed(at(K, 23), {}, { ci: false })], [null, K, null, null], "nothing from before it was there or switched on, and nothing when it is off");
  bad = 0; days.filter((k, i) => i % 13 === 0).forEach(k => R.rmPlan({ S: S2, todos: [], econ: [], names: W.WORLD_EVENTS, set: {}, now: 0, today: k }).filter(r => r.kind === "check" && r.day >= k).forEach(r => {
    const wd = P.plKeyDate(r.day).getDay(), d = new Date(r.at), min = d.getHours() * 60 + d.getMinutes(); if (P.plBusy(S2, wd, r.day).some(b => min > b.f && min < b.t) || r.nag && min >= P.plNight(S2, wd, r.day).bed) bad++; })); eq(bad, 0, "over a year none of them is in class, at practice or past bedtime");

  /* the lock: RFC 8291's own example, then a message opened with a device's private key */
  const b = R.rmBytes, curve = { name: "ECDH", namedCurve: "P-256" }, jw = (pub, d) => { const p = b(pub); return { kty: "EC", crv: "P-256", x: R.rmB64(p.slice(1, 33)), y: R.rmB64(p.slice(33)), d }; };
  const AS = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", UA = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", dev = { p256dh: UA, auth: "BTBZMqHH6r4Tts7J_aSIgg" };
  const pair = { privateKey: await crypto.subtle.importKey("jwk", jw(AS, "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"), curve, true, ["deriveBits"]), publicKey: await crypto.subtle.importKey("raw", b(AS), curve, true, []) };
  eq(await R.rmLock(dev, "When I grow up, I want to be a watermelon", { salt: b("DGv6ra1nlYgDCS1FRnbzlw"), pair }), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN", "the standard's example comes out byte for byte");
  async function open(box) {
    const u = b(box), salt = u.slice(0, 16), as = u.slice(21, 86), priv = await crypto.subtle.importKey("jwk", jw(UA, "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94"), curve, false, ["deriveBits"]), E = s => new TextEncoder().encode(s);
    const sh = await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", as, curve, false, []) }, priv, 256), h = async (i, s, info, l) => crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s, info }, await crypto.subtle.importKey("raw", i, "HKDF", false, ["deriveBits"]), l * 8);
    const ikm = await h(sh, b(dev.auth), Buffer.concat([E("WebPush: info\0"), b(UA), as]), 32), p = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: await h(ikm, salt, E("Content-Encoding: nonce\0"), 12) }, await crypto.subtle.importKey("raw", await h(ikm, salt, E("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]), u.slice(86)));
    let z = p.length - 1; while (!p[z]) z--; return new TextDecoder().decode(p.slice(0, z));
  }
  const secret = R.rmNote({ id: "eve:" + K, title: "Tomorrow: Essay ö 🏒", body: "x", go: "#/tasks" }, "https://izenstae.github.io/Ascend/"), box = await R.rmLock(dev, secret), short = await R.rmLock(dev, "a");
  eq(await open(box), secret, "a device opens what was locked for it"); ok(box.length === short.length && box.length < 4000, "every message is the same size, under the push services' limit");
  const J = JSON.parse(secret); eq([J.web_push, J.notification.navigate], [8030, "https://izenstae.github.io/Ascend/#/tasks"], "in the form iOS shows by itself");

  /* the sender */
  const N = await import("../news/src/index.js"), KEY = "k".repeat(32), mem = {}; let alarm = 0, sent = [], status = 201, clock = Date.parse("2027-01-18T12:00:00Z");
  const real = globalThis.fetch, now = Date.now; Date.now = () => clock; globalThis.fetch = async (u, o) => { sent.push([u, o]); return new Response(null, { status: typeof status === "function" ? status(u) : status }); };
  const storage = { get: async k => structuredClone(mem[k]), put: async o => { Object.assign(mem, structuredClone(o)); }, setAlarm: async t => { alarm = t; }, deleteAlarm: async () => { alarm = 0; } }, env = { APP_URL: "https://izenstae.github.io/Ascend/", APP_KEY: KEY };
  let St = new N.Store({ storage }, env); const call = async (m, p, body, k) => { const r = await St.fetch(new Request("https://x.workers.dev" + p, { method: m, headers: { authorization: "Bearer " + (k || KEY) }, body: body && JSON.stringify(body) })); return { s: r.status, j: await r.json() }; };
  eq([(await call("GET", "/push", null, "wrong")).s, (await call("POST", "/push/plan", {}, "wrong")).s], [401, 401], "nobody without the key");
  const pub = (await call("GET", "/push")).j.key; eq([b(pub).length, (await call("GET", "/push")).j.key === pub], [65, true], "it makes its own signing key, once");
  const sub = u => ({ sub: { endpoint: u, keys: dev }, name: "iPhone" }); eq((await call("POST", "/push/on", sub("https://evil.example/push.apple.com/"))).s, 400, "only real push services");
  const A = (await call("POST", "/push/on", sub("https://web.push.apple.com/a"))).j.id, B = (await call("POST", "/push/on", sub("https://web.push.apple.com/b"))).j.id; ok(A && B && A !== B, "two devices");
  const it = (id, min, o) => Object.assign({ id, day: K, at: clock + min * 6e4, exp: clock + min * 6e4 + 36e5, to: { [A]: box, [B]: box } }, o), T0 = clock;
  await call("POST", "/push/plan", { max: 2, items: [it("one", 10), it("two", 20), it("three", 30)] }); eq(alarm, T0 + 6e5, "it wakes for the first one"); eq(sent.length, 0, "and sends nothing yet");
  St = new N.Store({ storage }, env); clock = alarm; await St.alarm(); eq([sent.length, sent[0][1].headers["content-encoding"], sent[0][1].headers.ttl], [2, "aes128gcm", "3600"], "at its time it goes to both devices, even after a restart");
  ok(!Object.values(mem).some(v => JSON.stringify(v).includes("Essay")), "and nothing readable is kept");
  const [, tok, k2] = /^vapid t=([^,]+), k=(.+)$/.exec(sent[0][1].headers.authorization), q = tok.split("."), claim = JSON.parse(Buffer.from(q[1], "base64url")); eq([claim.aud, claim.sub, k2], ["https://web.push.apple.com", env.APP_URL, pub], "signed for Apple"); ok(claim.exp * 1000 - clock <= 864e5 && claim.exp * 1000 > clock, "for less than a day");
  ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await crypto.subtle.importKey("raw", b(pub), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]), Buffer.from(q[2], "base64url"), Buffer.from(q[0] + "." + q[1])), "and the signature holds");
  clock += 1000; await call("POST", "/push/plan", { max: 2, items: [it("one", 1), it("two", 10), it("three", 20)] }); clock += 6e4; await St.alarm(); eq(sent.length, 2, "a new plan does not repeat one that went");
  clock += 9 * 6e4; await St.alarm(); clock += 10 * 6e4; await St.alarm(); eq([sent.length, alarm], [4, 0], "two a day is two, and with nothing left it sleeps");
  /* trouble: the service is down for one device, then a device is gone */
  sent = []; status = u => /a$/.test(u) ? 503 : 201; await call("POST", "/push/plan", { max: 2, items: [it("n1", 1, { day: "2027-01-19" })] }); clock = alarm; await St.alarm(); status = 201; clock = alarm; await St.alarm(); eq(sent.map(x => x[0].slice(-1)).sort(), ["a", "a", "b"], "only the device that was missed is tried again"); eq(alarm, 0, "and then it is done");
  status = u => /a$/.test(u) ? 410 : 201; eq((await call("POST", "/push/test", { id: A, body: box })).j.error, "gone", "a device that signed out"); eq((await call("GET", "/push")).j.devices.map(d => d.id), [B], "is forgotten");
  status = 201; sent = []; await call("POST", "/push/plan", { max: 2, items: [it("late", 1, { day: "2027-01-20", exp: clock + 12e4 })] }); clock += 36e5; await St.alarm(); eq(sent.length, 0, "one that is too late is not sent");
  eq([(await call("POST", "/push/plan", { items: [{ id: 1 }] })).s, (await call("POST", "/push/nope", {})).s], [400, 404], "nonsense is refused");
  sent = []; status = 201; clock = Date.parse("2027-01-22T12:00:00Z"); await call("POST", "/push/plan", { max: 1, items: [it("o1", 1, { day: "2027-01-22" }), it("o2", 2, { day: "2027-01-22" }), it("check0", 3, { day: "c07-01-22" }), it("check1", 4, { day: "c17-01-22" })] });
  clock += 5 * 6e4; await St.alarm(); eq(Object.keys(mem["push:sent"]).filter(k => /^(o\d|check\d)$/.test(k)), ["o1", "check0", "check1"], "the connector keeps the limit of one and still sends the check-in, twice");
  globalThis.fetch = real; Date.now = now;
  console.log("sb_remind: " + n + " checks, " + fails + " failed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL reminders: " + e.stack); process.exit(1); });
