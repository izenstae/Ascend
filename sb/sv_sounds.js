/* ============================================================
   SWEDISH: the sounds, from nothing, one letter at a time
   Each letter (or spelling) is a drill and a schedule entry of its own.
   It asks three small things: hear a word and pick the letter, see a
   word and pick the sound, pick the word that has the sound. A letter
   is only ever set against letters from its own lesson. svletter and
   svsound mix them afterwards, using the lessons passed so far.
   Sounds are described with English words, and every word here has a
   recording.
   ============================================================ */
var SV_SOUNDLAB = (function () {
  var DRILLS = {}, LESSONS = [];
  function list(s) { return s.split(",").map(function (x) { var p = x.trim().split(":"); return [p[0], p[1]]; }); }
  function tts(w, ctx) { return ctx.caps && ctx.caps.tts ? { text: w, lang: "sv-SE" } : null; }
  function lit(w, l) { var i = w.indexOf(l); return i < 0 ? w : w.slice(0, i) + "<b class='hl'>" + l + "</b>" + w.slice(i + l.length); }
  function word(w, l) { return "<span class='tw'>" + lit(w, l) + "</span>"; }
  function mix(right, wrong, rnd) { return lgShuffle([right].concat(wrong), rnd); }
  function choice(ctx, q, opts, ans, why, w, o) {
    return Object.assign({ kind: "choice", question: q, options: opts, answer: ans, target: 7, explain: why, speakAfter: w ? tts(w, ctx) : null }, o);
  }
  function heard(ctx, q, opts, ans, why, w) { return choice(ctx, q, opts, ans, why, null, { speak: tts(w, ctx), hideText: true, target: 8 }); }

  /* ---- the vowels: what each says, and words where it says it ---- */
  var V = {
    "å": { say: "aw, as in law", w: "gå:go,på:on,få:get,två:two,språk:language,år:year,båt:boat,blå:blue,tåg:train,våt:wet" },
    "ä": { say: "e, as in bed", w: "här:here,där:there,väg:road,träd:tree,lätt:easy,vän:friend,äng:meadow,ägg:egg" },
    "ö": { say: "the i in bird, lips rounded", w: "röd:red,grön:green,snö:snow,smör:butter,bröd:bread,söt:sweet,höst:autumn,lön:pay,öl:beer,dörr:door" },
    "o": { say: "oo, as in moon", w: "bok:book,bo:live,god:good,ord:word,bord:table,sol:sun,stor:big,sko:shoe,fot:foot,ost:cheese" },
    "u": { say: "the u in few, lips pursed tight", w: "hus:house,du:you,nu:now,ut:out,gul:yellow,ful:ugly,brun:brown,fru:wife" },
    "y": { say: "ee, with lips rounded to whistle", w: "ny:new,dyr:expensive,fyra:four,hyra:rent,flyga:fly,byta:change,tyst:quiet" },
    "a": { say: "ah, as in father", w: "tak:roof,glas:glass,dag:day,mat:food,bra:good,lag:team,land:country,tand:tooth" },
    "e": { say: "ay, as in day, cut short", w: "se:see,tre:three,ben:leg,te:tea,ren:clean,het:hot,fel:wrong" },
    "i": { say: "ee, as in see", w: "vi:we,vit:white,bil:car,liv:life,fin:nice,is:ice,tid:time,ni:you (two or more),rik:rich,vin:wine" }
  };
  Object.keys(V).forEach(function (l) { V[l].w = list(V[l].w); });
  /* o has a second sound, å's */
  var O2 = list("jobb:job,kopp:cup,kock:cook,kropp:body,moln:cloud,storm:storm,torg:square");
  function vowelQ(ctx, l, set) {
    var r = ctx.rnd, k = r(), W = lgPick(V[l].w, r), others = lgShuffle(set.filter(function (x) { return x !== l; }), r).slice(0, 2);
    var why = ["<b>" + lit(W[0], l) + "</b> = " + W[1] + ". Here <b>" + l + "</b> says " + V[l].say + "."];
    if (l === "o" && k > 0.75) {
      W = lgPick(O2, r);
      return choice(ctx, word(W[0], l) + " <small>(" + W[1] + ")</small><br>How does this o sound?", mix("aw, as in law", ["oo, as in moon", V.y.say], r), "aw, as in law", ["<b>" + lit(W[0], l) + "</b> = " + W[1] + ". Before two consonants o usually sounds like å: aw."], W[0]);
    }
    if (k < 0.45 && ctx.caps && ctx.caps.tts) return heard(ctx, "Listen. Which letter is missing? <span class='tw'>" + W[0].replace(l, "_") + "</span>", mix(l, others, r), l, why, W[0]);
    if (k < 0.75) return choice(ctx, word(W[0], l) + " <small>(" + W[1] + ")</small><br>How does the " + l + " sound?", mix(V[l].say, others.map(function (x) { return V[x].say; }), r), V[l].say, why, W[0]);
    return choice(ctx, "Which word has this sound: <b>" + V[l].say + "</b>?", mix(W[0], others.map(function (x) { return lgPick(V[x].w, r)[0]; }), r), W[0], why, W[0]);
  }
  function vowels(ids, letters) {
    letters.forEach(function (l, i) {
      DRILLS[ids[i]] = { name: "The letter " + l.toUpperCase(), target: 7, gen: function (ctx) { var q = vowelQ(ctx, l, letters); q.cue = l + " = " + V[l].say + (l === "o" ? ". Before two consonants: aw." : "."); return q; } };
    });
  }
  vowels(["svs_ao", "svs_ae", "svs_oe"], ["å", "ä", "ö"]);
  vowels(["svs_o", "svs_u", "svs_y"], ["o", "u", "y"]);
  vowels(["svs_a", "svs_e", "svs_i"], ["a", "e", "i"]);
  var CLOSE = { "å": ["ö", "a"], "ä": ["ö", "a"], "ö": ["ä", "u"], o: ["u", "a"], u: ["o", "y"], y: ["i", "u"], a: ["ä", "o"], e: ["i", "a"], i: ["y", "e"] };
  /* the mix asks about the vowels already met: ctx.passed(lesson) says which. With none passed, the first lesson's */
  function met(ctx, groups) {
    var g = groups.filter(function (x) { return !ctx.passed || ctx.passed(x[0]); });
    return [].concat.apply([], (g.length ? g : groups.slice(0, 1)).map(function (x) { return x[1]; }));
  }
  var VG = [["sv_s1", ["å", "ä", "ö"]], ["sv_s2", ["o", "u", "y"]], ["sv_s3", ["a", "e", "i"]]];
  DRILLS.svletter = { name: "Vowels, mixed", target: 7, gen: function (ctx) {
    var L = met(ctx, VG), l = lgPick(L, ctx.rnd), set = CLOSE[l].filter(function (x) { return L.indexOf(x) >= 0; });
    if (set.length < 2) set = set.concat(L.filter(function (x) { return x !== l && set.indexOf(x) < 0 && !(l === "ä" && x === "e") && !(l === "e" && x === "ä"); })).slice(0, 2);
    var q = vowelQ(ctx, l, [l].concat(set)); q.cue = [l].concat(set).sort().map(function (x) { return x + " = " + V[x].say; }).join(". ") + "."; return q;
  } };

  /* ---- k, g and sk: one spelling, two sounds, and the next letter decides ---- */
  var TJ = "sh, light, at the front of the mouth", SJ = "a breathy hw, far back", Y = "y, as in yes";
  var C = {
    svs_k: { l: "k", hard: "k, as in cat", soft: TJ, no: "s, as in city", h: list("kaffe:coffee,katt:cat,kort:short,kall:cold,kopp:cup,kaka:cookie,korv:sausage,kust:coast"), s: list("kök:kitchen,kyrka:church,kär:in love,köpa:buy,kött:meat,känna:feel,kyss:kiss,kyckling:chicken,kärlek:love") },
    svs_g: { l: "g", hard: "g, as in go", soft: Y, no: "j, as in jam", h: list("gå:go,gul:yellow,god:good,gata:street,gammal:old,golv:floor,gaffel:fork,gurka:cucumber,gång:time"), s: list("ge:give,gärna:gladly,göra:do,gäst:guest,genom:through,gissa:guess,gömma:hide,genast:at once"), end: list("berg:mountain,torg:square,älg:moose,arg:angry,varg:wolf") },
    svs_sk: { l: "sk", hard: "sk, as in skate", soft: SJ, no: "sk, with a silent k", h: list("skola:school,skåp:cupboard,sko:shoe,skatt:tax,skada:injury,skog:forest,skål:cheers"), s: list("sked:spoon,skida:ski,skön:comfortable,skynda:hurry,skära:cut,skinka:ham,skämta:joke,skicka:send") }
  };
  var HARDV = ["a", "o", "u", "å"], SOFTV = ["e", "i", "y", "ä", "ö"];
  function consQ(ctx, id) {
    var r = ctx.rnd, k = r(), c = C[id], soft = r() < 0.5, W = lgPick(soft ? c.s : c.h, r), l = c.l, next = W[0].charAt(l.length), say = soft ? c.soft : c.hard, name = l.toUpperCase();
    var why = ["<b>" + lit(W[0], l + next) + "</b> = " + W[1] + ". The letter after " + name + " is <b>" + next + "</b>, " + (soft ? "a soft vowel, so " + name + " says " + c.soft + "." : "not a soft vowel, so " + name + " stays hard: " + c.hard + ".")], both = [c.hard, c.soft];
    if (c.end && k > 0.85) { W = lgPick(c.end, r); return choice(ctx, "<span class='tw'>" + W[0].slice(0, -1) + "<b class='hl'>g</b></span> <small>(" + W[1] + ")</small><br>How does the last g sound?", mix(Y, [c.hard, c.no], r), Y, ["<b>" + W[0] + "</b> = " + W[1] + ". After l or r, a final g says y."], W[0]); }
    if (k < 0.25 && ctx.caps && ctx.caps.tts) return heard(ctx, "Listen. How does this word start?", both, say, why, W[0]);
    if (k < 0.5) return choice(ctx, word(W[0], l) + " <small>(" + W[1] + ")</small><br>How does the " + name + " sound?", mix(say, [soft ? c.hard : c.soft, c.no], r), say, why, W[0]);
    if (k < 0.7) {
      var v = lgPick(soft ? SOFTV : HARDV, r);
      return choice(ctx, "<span class='tw'>" + l + "<b class='hl'>" + v + "</b>…</span><br>" + name + " before <b>" + v + "</b>: hard or soft?", ["hard", "soft"], soft ? "soft" : "hard", [(soft ? "<b>" + v + "</b> is one of the five soft vowels, e i y ä ö, so " + name + " says " + c.soft + "." : "<b>" + v + "</b> is not one of the soft vowels, e i y ä ö, so " + name + " stays hard: " + c.hard + ".")], W[0].charAt(l.length) === v ? W[0] : "");
    }
    var wrong = lgShuffle((soft ? c.h : c.s).slice(), r).slice(0, 2).map(function (x) { return x[0]; });
    return choice(ctx, "Which word has the <b>" + (soft ? "soft" : "hard") + " " + name + "</b>?", mix(W[0], wrong, r), W[0], why, W[0]);
  }
  Object.keys(C).forEach(function (id) {
    var c = C[id], n = c.l.toUpperCase();
    DRILLS[id] = { name: n + ", hard or soft", target: 7, gen: function (ctx) { var q = consQ(ctx, id); q.cue = "Look at the letter after " + n + ". e, i, y, ä or ö: soft (" + c.soft + "). Anything else: hard (" + c.hard + ")." + (c.end ? " At the end after l or r: y." : ""); return q; } };
  });

  /* ---- spellings that always make one sound ---- */
  var A = {
    svs_tj: { name: "TJ and KJ", say: TJ, w: [["tjugo", "twenty", "tj"], ["tjej", "girl", "tj"], ["tjock", "thick", "tj"], ["kjol", "skirt", "kj"]], cue: "tj and kj always make the light front sound, the same as a soft K." },
    svs_sj: { name: "SJ, SKJ, STJ, CH and -TION", say: SJ, w: [["sju", "seven", "sj"], ["sjuk", "ill", "sj"], ["sjö", "lake", "sj"], ["sjunga", "sing", "sj"], ["skjorta", "shirt", "skj"], ["skjuta", "shoot", "skj"], ["stjärna", "star", "stj"], ["station", "station", "tion"], ["organisation", "organisation", "tion"], ["chef", "boss", "ch"], ["choklad", "chocolate", "ch"]], cue: "sj, skj, stj, ch and -tion make the breathy sound far back, the same as a soft SK." }
  };
  Object.keys(A).forEach(function (id) {
    var c = A[id], o = A[id === "svs_tj" ? "svs_sj" : "svs_tj"];
    DRILLS[id] = { name: c.name, target: 7, gen: function (ctx) {
      var r = ctx.rnd, k = r(), W = lgPick(c.w, r), q, why = ["<b>" + lit(W[0], W[2]) + "</b> = " + W[1] + ". <b>" + W[2] + "</b> says " + c.say + "."];
      if (k < 0.4 && ctx.caps && ctx.caps.tts) { var st = W[2] === "tion" ? lgPick(c.w.slice(0, 4), r) : W; why = st === W ? why : ["<b>" + lit(st[0], st[2]) + "</b> = " + st[1] + ". <b>" + st[2] + "</b> says " + c.say + "."]; q = heard(ctx, "Listen. How does this word start?", [TJ, SJ], c.say, why, st[0]); }
      else if (k < 0.7) q = choice(ctx, word(W[0], W[2]) + " <small>(" + W[1] + ")</small><br>How does <b>" + W[2] + "</b> sound?", mix(c.say, [o.say, "each letter on its own"], r), c.say, why, W[0]);
      else { var x = lgPick(o.w.filter(function (z) { return z[2] !== "tion"; }), r); q = choice(ctx, "Which word has this sound: <b>" + c.say + "</b>?", mix(W[0], [x[0], lgPick(["dag", "hus", "bok", "mat"], r)], r), W[0], why, W[0]); }
      q.cue = c.cue; return q;
    } };
  });
  var MUTE = [["djur", "animal", "d"], ["ljus", "light", "l"], ["ljuga", "tell a lie", "l"], ["hjärta", "heart", "h"], ["hjälp", "help", "h"], ["gjorde", "did", "g"], ["gjort", "done", "g"]], LOUD = { d: ["dag", "dörr"], l: ["land", "lampa"], h: ["hus", "hund"], g: ["gata", "gul"] };
  DRILLS.svs_dj = { name: "DJ, LJ, HJ and GJ", target: 7, gen: function (ctx) {
    var r = ctx.rnd, k = r(), W = lgPick(MUTE, r), l = W[2], why = ["<b>" + lit(W[0], l + "j") + "</b> = " + W[1] + ". The " + l + " is silent, and j says y, as in yes."], q;
    if (k < 0.4) q = choice(ctx, word(W[0], l + "j") + " <small>(" + W[1] + ")</small><br>What sound does it start with?", mix(Y, [l + ", as in " + { d: "dog", l: "lamp", h: "hat", g: "go" }[l], "j, as in jam"], r), Y, why, W[0]);
    else if (k < 0.65) q = choice(ctx, "Which letter is silent in <span class='tw'>" + W[0] + "</span>?", mix(l, ["j", W[0].charAt(2)], r), l, why, W[0]);
    else q = choice(ctx, "Which word starts with the sound <b>y, as in yes</b>?", mix(W[0], LOUD[l], r), W[0], why, W[0]);
    q.cue = "dj, lj, hj and gj: skip the first letter and say y."; return q;
  } };
  var RS = list("kurs:course,mars:March,person:person,torsdag:Thursday,korsning:crossing");
  var FAST = [["jag", "I", "ya", ["yag, with a hard g", "jag, as in jagged"]], ["det", "it", "day, cut short", ["debt", "deet"]], ["de", "they", "dom", ["day", "dee"]], ["dem", "them", "dom", ["dem, as in hem", "deem"]], ["mig", "me", "may", ["mig, as in big", "my"]], ["dig", "you", "day", ["dig, as in big", "die"]], ["sig", "himself, herself", "say", ["sig, as in big", "sigh"]], ["är", "am, are, is", "eh", ["are", "ear"]], ["och", "and", "ock, or just o", ["otch", "oh-ch"]], ["vad", "what", "va", ["vade", "wad"]]];
  DRILLS.svs_rs = { name: "RS, and words said short", target: 7, gen: function (ctx) {
    var r = ctx.rnd, q, W;
    if (r() < 0.35) { W = lgPick(RS, r); q = choice(ctx, word(W[0], "rs") + " <small>(" + W[1] + ")</small><br>How does <b>rs</b> sound?", mix("sh, as in ship", ["r, then s", "z, as in zoo"], r), "sh, as in ship", ["<b>" + lit(W[0], "rs") + "</b> = " + W[1] + ". In most of Sweden r and s melt into sh."], W[0]); }
    else { W = lgPick(FAST, r); q = choice(ctx, "<span class='tw'>" + W[0] + "</span> <small>(" + W[1] + ")</small><br>How do people say it in everyday speech?", mix(W[2], W[3], r), W[2], ["<b>" + W[0] + "</b> = " + W[1] + ", said <b>" + W[2] + "</b>."]); }
    q.cue = "rs says sh. Small words lose their last letter: jag is ya, det is day. De and dem are both dom. Mig, dig, sig rhyme with may."; return q;
  } };
  var CG = [["sv_s4", ["svs_k"]], ["sv_s5", ["svs_g"]], ["sv_s6", ["svs_sk"]], ["sv_s7", ["svs_tj", "svs_sj"]], ["sv_s8", ["svs_dj", "svs_rs"]]];
  DRILLS.svsound = { name: "Consonants, mixed", target: 7, gen: function (ctx) { return DRILLS[lgPick(met(ctx, CG), ctx.rnd)].gen(ctx); } };

  /* ---- the lessons. A step is [heading, text, words to hear, drill that asks about it] ---- */
  function hear(l, words) { return list(words).map(function (x) { return [x[0], x[1], l]; }); }
  function L(id, modes, title, sub, gist, steps, key, how) {
    LESSONS.push({ id: id, mode: modes[0], modes: modes, pass: modes.length === 1 ? 5 : modes.length === 2 ? 6 : 7, of: modes.length === 1 ? 6 : modes.length === 2 ? 8 : 9, title: title, sub: sub, gist: gist,
      steps: steps.map(function (s) { return { h: s[0], x: s[1], ex: s[2], d: s[3] }; }),
      blocks: [{ t: "key", x: key }, { t: "how", drill: title, ask: "Hear it, see it, pick it.", steps: how }] });
  }
  L("sv_s1", ["svs_ao", "svs_ae", "svs_oe"], "Å, Ä and Ö", "Three letters English does not have", "Three new letters. Hear each one, copy it aloud, then tell them apart.", [
    ["Å says aw", "Like the vowel in law. Tap each word, listen, and say it back.", hear("å", "gå:go,två:two,blå:blue,båt:boat"), "svs_ao"],
    ["Ä says e, as in bed", "When it is long, it is the vowel of air. Open your mouth a little more than for an English e.", hear("ä", "här:here,vän:friend,ägg:egg,träd:tree"), "svs_ae"],
    ["Ö is new", "Say the i in bird. Hold it, and round your lips. That is ö.", hear("ö", "röd:red,bröd:bread,snö:snow,dörr:door"), "svs_oe"]],
    "Å says aw. Ä says e, as in bed. Ö is the i in bird with rounded lips.", ["Say the word aloud first.", "Å: aw. Ä: e, as in bed. Ö: rounded lips."]);
  L("sv_s2", ["svs_o", "svs_u", "svs_y"], "O, U and Y", "Letters you know, sounds you don't", "These look English and do not sound it. O says oo, and U and Y are made with the lips.", [
    ["O says oo", "Like the vowel in moon. Bok, book, rhymes roughly with spook.", hear("o", "bok:book,sol:sun,stor:big,sko:shoe"), "svs_o"],
    ["Sometimes O says aw", "Before two consonants, o usually sounds like å.", hear("o", "jobb:job,kopp:cup,moln:cloud,torg:square"), "svs_o"],
    ["U: purse your lips", "Start from the u in few. Push your lips forward until they almost close.", hear("u", "hus:house,du:you,nu:now,gul:yellow"), "svs_u"],
    ["Y: say ee, then whistle", "Say ee. Keep your tongue still and round your lips as if to whistle.", hear("y", "ny:new,dyr:expensive,fyra:four,tyst:quiet"), "svs_y"]],
    "O says oo, and aw before two consonants. U is the u in few with pursed lips. Y is ee with whistling lips.", ["Say the word aloud and feel your lips.", "O: oo. U: pursed. Y: whistling."]);
  L("sv_s3", ["svs_a", "svs_e", "svs_i"], "A, E and I", "The three easy vowels", "Close to sounds you already make. The trap is reading them with their English names.", [
    ["A says ah", "As in father, never as in name.", hear("a", "tak:roof,dag:day,mat:food,bra:good"), "svs_a"],
    ["E says ay, cut short", "Like day, but stop before the y at the end.", hear("e", "se:see,tre:three,ben:leg,te:tea"), "svs_e"],
    ["I says ee", "As in see, never as in time.", hear("i", "vi:we,bil:car,vit:white,tid:time"), "svs_i"]],
    "A says ah. E says ay, cut short. I says ee.", ["Forget the English name of the letter.", "A: ah. E: ay. I: ee."]);
  L("sv_s4", ["svs_k"], "K: hard or soft", "The next letter decides", "K has two sounds. Look one letter ahead and you know which.", [
    ["Most of the time, K is just k", "Before a, o, u, å and before consonants.", hear("k", "katt:cat,kaffe:coffee,kort:short,kall:cold"), null],
    ["Five vowels make it soft", "Before e, i, y, ä and ö, K turns into a light sh at the front of the mouth. These five are the soft vowels, and you will meet them again.", hear("k", "kök:kitchen,kyrka:church,köpa:buy,känna:feel"), "svs_k"],
    ["Look one letter ahead", "Katt: a comes next, so hard. Kött: ö comes next, so soft.", hear("k", "katt:cat,kött:meat,kopp:cup,kyss:kiss"), "svs_k"]],
    "K before e, i, y, ä, ö is a light sh. Before anything else it is k.", ["Find the letter after K.", "e, i, y, ä, ö: soft. Anything else: hard."]);
  L("sv_s5", ["svs_g"], "G: hard or soft", "The same rule, a new sound", "The same five vowels soften G. It becomes the y in yes.", [
    ["Hard G is the g in go", "Before a, o, u, å and before consonants.", hear("g", "gå:go,gul:yellow,gata:street,god:good"), null],
    ["Soft G is y", "Before e, i, y, ä and ö, G says y, as in yes.", hear("g", "ge:give,göra:do,gärna:gladly,gäst:guest"), "svs_g"],
    ["After L or R, at the end", "A final g after l or r also says y.", [["berg", "mountain", "rg"], ["torg", "square", "rg"], ["arg", "angry", "rg"]], "svs_g"]],
    "G before e, i, y, ä, ö says y. A final g after l or r says y too. Otherwise it is the g in go.", ["Find the letter after G.", "e, i, y, ä, ö: y, as in yes. Anything else: g, as in go."]);
  L("sv_s6", ["svs_sk"], "SK: hard or soft", "The rule a third time, and the sj-sound", "SK follows the same rule. Soft SK is the most Swedish sound there is.", [
    ["Hard SK is the sk in skate", "Before a, o, u, å and before consonants.", hear("sk", "skola:school,sko:shoe,skåp:cupboard,skog:forest"), null],
    ["Soft SK: blow on hot soup", "Before e, i, y, ä and ö. Say hw far back in your mouth, with a lot of air. It is called the sj-sound. Close is fine: Swedes from different places say it differently.", hear("sk", "sked:spoon,skön:comfortable,skida:ski,skynda:hurry"), "svs_sk"],
    ["Side by side", "Skola is hard because of o. Sked is soft because of e.", hear("sk", "skola:school,sked:spoon,sko:shoe,skära:cut"), "svs_sk"]],
    "SK before e, i, y, ä, ö is the sj-sound, a breathy hw. Before anything else it is sk.", ["Find the letter after SK.", "e, i, y, ä, ö: the breathy sound. Anything else: sk."]);
  L("sv_s7", ["svs_tj", "svs_sj"], "TJ and SJ", "Spellings that never change", "You know both sounds already. These spellings always make them, whatever comes next.", [
    ["TJ and KJ: the light one", "The same as the soft K in kök, at the front of the mouth.", [["tjugo", "twenty", "tj"], ["tjej", "girl", "tj"], ["tjock", "thick", "tj"], ["kjol", "skirt", "kj"]], "svs_tj"],
    ["SJ, SKJ and STJ: the breathy one", "The same as the soft SK in sked, far back.", [["sju", "seven", "sj"], ["sjö", "lake", "sj"], ["skjorta", "shirt", "skj"], ["stjärna", "star", "stj"]], "svs_sj"],
    ["CH and -TION: breathy too", "Borrowed words use the same sound.", [["chef", "boss", "ch"], ["choklad", "chocolate", "ch"], ["station", "station", "tion"]], "svs_sj"],
    ["Front or back?", "Tjugo is light and at the front. Sju is breathy and at the back. Listen to them one after the other.", [["tjugo", "twenty", "tj"], ["sju", "seven", "sj"], ["tjock", "thick", "tj"], ["sjuk", "ill", "sj"]], "svs_tj"]],
    "TJ and KJ are light and at the front. SJ, SKJ, STJ, CH and -TION are breathy and far back.", ["Find the spelling.", "tj, kj: front. sj, skj, stj, ch, tion: back."]);
  L("sv_s8", ["svs_dj", "svs_rs"], "Letters you don't hear", "Silent letters and short words", "Some letters are only written. Skip them and you sound Swedish at once.", [
    ["DJ, LJ, HJ, GJ: skip the first letter", "All four just say y, as in yes.", [["djur", "animal", "dj"], ["ljus", "light", "lj"], ["hjärta", "heart", "hj"], ["gjorde", "did", "gj"]], "svs_dj"],
    ["RS says sh", "In most of Sweden, r and s melt together.", [["kurs", "course", "rs"], ["mars", "March", "rs"], ["person", "person", "rs"]], "svs_rs"],
    ["Small words get shorter", "<b>Jag</b> (I) is said ya. <b>Det</b> (it) is day, cut short. <b>De</b> (they) and <b>dem</b> (them) are both dom. <b>Mig</b> (me) and <b>dig</b> (you) rhyme with may.", [], "svs_rs"]],
    "DJ, LJ, HJ and GJ say y. RS says sh. Jag is ya, det is day, de and dem are dom, mig and dig rhyme with may.", ["dj, lj, hj, gj: skip the first letter.", "rs: sh. Small words: drop the last letter."]);
  return { drills: DRILLS, lessons: LESSONS };
})();
if (typeof module !== "undefined") module.exports = { SV_SOUNDLAB: SV_SOUNDLAB };
