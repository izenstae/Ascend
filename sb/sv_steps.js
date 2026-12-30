/* ============================================================
   SWEDISH: the grammar lessons in small steps
   One idea to a step: a heading, a line or two, a few examples to
   hear, and a question about that idea alone. The same questions are
   what the schedule asks later ("Rules: Noun forms"), in place of
   reciting the rule. The longer text of the lesson stays under "Full
   notes". A question only uses what its own lesson or an earlier one
   has taught; test/sb_lang_steps.test.js checks the examples.
   step: { h, x, ex: [[Swedish, English, part to light up]], q: [[question, answer, [wrong answers], why]] }
   ============================================================ */
var SV_STEPS = (function () {
  /* "sv = en" lines; *stars* light up a part */
  function ex(s) {
    return s ? s.split("|").map(function (l) { var p = l.split("="), m = /\*(.+?)\*/.exec(p[0]); return [p[0].replace(/\*/g, "").trim(), p[1].trim(), m ? m[1] : ""]; }) : [];
  }
  function S(h, x, e, q) { return { h: h, x: x, ex: ex(e), q: q || [] }; }
  return {
    sv_pairs: [
      { h: "Some vowels are long, some are short", x: "Hold the vowel in the first word. Clip it in the second. That is the whole difference, and it changes the meaning.", ex: ex("glas = glass|glass = ice cream|tak = roof|tack = thanks"), d: "svpair" },
      { h: "The spelling tells you", x: "One consonant after the vowel: long. Two consonants: short.", ex: ex("vi*t* = white|vi*tt* = white (with ett-words)|bu*s* = mischief|bu*ss* = bus"), q: [
        ["Is the vowel in <b>tack</b> long or short?", "short", ["long"], "Two consonants, ck, follow it."], ["Is the vowel in <b>tak</b> long or short?", "long", ["short"], "One consonant follows it."], ["What makes a vowel short?", "two consonants after it", ["one consonant after it", "being the first letter"], "Glas is long, glass is short."], ["Which one has the long vowel?", "ful", ["full", "buss"], "One l: ful, ugly. Two: full."]] }
    ],
    sv_alpha: [
      { h: "All nine together", x: "You have met every vowel. Now the questions mix them. If one keeps slipping, go back to its own lesson.", ex: ex("g*å* = go|h*ä*r = here|r*ö*d = red|b*o*k = book|h*u*s = house|n*y* = new"), d: "svletter" },
      { h: "Close neighbours", x: "These pairs are the easy ones to mix up. Tap one, then the other, and feel your lips move.", ex: ex("n*y* = new|n*u* = now|v*i* = we|s*o*l = sun|sn*ö* = snow|bl*å* = blue"), d: "svletter" }
    ],
    sv_cons: [
      { h: "One rule covers K, G and SK", x: "The soft vowels are e, i, y, ä and ö. Before them K, G and SK go soft. Before anything else they stay hard.", ex: ex("*k*ök = kitchen|*g*öra = do|*sk*ön = comfortable|*k*att = cat|*g*ata = street|*sk*ola = school"), q: [
        ["Which of these is a soft vowel?", "ö", ["o", "a", "å"], "The soft vowels are e, i, y, ä, ö."], ["Which of these is <b>not</b> a soft vowel?", "å", ["ä", "y", "e"], "The soft vowels are e, i, y, ä, ö. Å is a hard one."], ["What decides if k, g or sk is soft?", "the letter after it", ["the letter before it", "the length of the word"], "Look one letter ahead."]] },
      { h: "Now mixed", x: "Find the first letters, then look at the one after them.", ex: ex("*tj*ugo = twenty|*sj*u = seven|*dj*ur = animal"), d: "svsound" }
    ],
    sv_num: [
      S("Zero to twelve", "Learn these by heart. Everything else is built from them.", "noll = 0|ett = 1|två = 2|tre = 3|fyra = 4|fem = 5|sex = 6|sju = 7|åtta = 8|nio = 9|tio = 10|elva = 11|tolv = 12", [
        ["What is <b>sju</b>?", "7", ["6", "9"], "Sju is seven. Sex is six."], ["What is <b>åtta</b>?", "8", ["5", "11"], ""], ["How do you say 4?", "fyra", ["fem", "tre"], "Fyra is four, fem is five."]]),
      S("The teens end in -ton", "Like -teen in English.", "tret*ton* = 13|fjor*ton* = 14|fem*ton* = 15|sex*ton* = 16|sjut*ton* = 17|ar*ton* = 18|nit*ton* = 19", [
        ["What is <b>arton</b>?", "18", ["8", "80"], "Arton is the odd one: 18."], ["How do you say 15?", "femton", ["femtio", "fem"], "-ton is -teen, -tio is -ty."]]),
      S("The tens end in -tio", "Like -ty in English. Twenty is the odd one: tjugo.", "tjugo = 20|tret*tio* = 30|fyr*tio* = 40|fem*tio* = 50|sex*tio* = 60|sjut*tio* = 70|åt*tio* = 80|nit*tio* = 90", [
        ["What is <b>sextio</b>?", "60", ["16", "6"], "-tio is -ty."], ["What is <b>tjugo</b>?", "20", ["12", "10"], ""]]),
      S("Tens, then units, one word", "Tjugo plus tre is tjugotre. No gap and no 'and'.", "tjugo*tre* = 23|trettio*fem* = 35|fyrtio*åtta* = 48|hundra = 100|tusen = 1000", [
        ["How do you write 23?", "tjugotre", ["tretjugo", "tjugo och tre"], "Tens first, then the unit, joined."], ["What is <b>femtiosju</b>?", "57", ["75", "517"], "Femtio is 50, sju is 7."]]),
      S("Halv fyra is half past THREE", "Halv means halfway to the next hour. Kvart över is quarter past, and kvart i is quarter to.", "Klockan är tre. = It is three o'clock.", [
        ["What time is <b>halv fyra</b>?", "3:30", ["4:30", "4:00"], "Halfway to four."], ["What time is <b>halv åtta</b>?", "7:30", ["8:30", "8:15"], "Halfway to eight."], ["What time is <b>kvart i tre</b>?", "2:45", ["3:15", "3:45"], "I means to. Kvart över tre is 3:15."]])
    ],
    sv_gender: [
      S("Every noun is an en-word or an ett-word", "Both mean a or an. The word itself does not show which it is, so learn the two together.", "*en* röd bil = a red car|*ett* stort hus = a big house", [
        ["What do <b>en</b> and <b>ett</b> both mean?", "a / an", ["the", "one of the"], "En bil, a car. Ett hus, a house."]]),
      S("People and animals: en", "Almost always.", "man = man (en)|kvinna = woman (en)|hund = dog (en)|katt = cat (en)", [
        ["En or ett <b>hund</b> (dog)?", "en", ["ett"], "Animals are almost always en."], ["En or ett <b>kvinna</b> (woman)?", "en", ["ett"], "People are almost always en. The big exception is ett barn, a child."]]),
      S("Not sure? Say en", "Three nouns in four are en-words. These common ones are ett, so learn them as a set.", "hus = house (ett)|barn = child (ett)|bord = table (ett)|rum = room (ett)|år = year (ett)|namn = name (ett)", [
        ["Which one is an <b>ett</b>-word?", "hus", ["bil", "hund"], "Ett hus, but en bil and en hund."], ["En or ett <b>barn</b> (child)?", "ett", ["en"], "The exception among people."], ["You have to guess. Which is more likely?", "en", ["ett"], "About three nouns in four."]]),
      S("Why it matters", "The choice shows up again at the end of the noun and on the adjective.", "bil*en* = the car|hus*et* = the house", [
        ["The house is <b>huset</b>. So house is…", "ett hus", ["en hus"], "The -et at the end gives it away."]])
    ],
    sv_nouns: [
      S("'The' goes on the end", "Swedish has no separate word for the. En-words add -en, ett-words add -et.", "bil*en* = the car|hund*en* = the dog|hus*et* = the house|bord*et* = the table", [
        ["En hund. How do you say <b>the dog</b>?", "hunden", ["hundet", "en hunden"], "En-word: -en."], ["Ett bord. How do you say <b>the table</b>?", "bordet", ["borden", "bordt"], "Ett-word: -et."]]),
      S("Already ends in a vowel? Just add -n or -t", "", "flicka*n* = the girl|gata*n* = the street|äpple*t* = the apple", [
        ["En flicka. How do you say <b>the girl</b>?", "flickan", ["flickaen", "flicket"], "It ends in a vowel, so only -n."], ["Ett äpple. How do you say <b>the apple</b>?", "äpplet", ["äppleet", "äpplen"], "It ends in a vowel, so only -t."]]),
      S("More than one: ends in -a, take -or", "The -a drops off and -or takes its place.", "flick*or* = girls|gat*or* = streets", [
        ["En flicka. How do you say <b>girls</b>?", "flickor", ["flickar", "flickaer"], "En-words in -a: -or."]]),
      S("Other en-words: mostly -ar, some -er", "Take -ar as your first guess. Short words that change their vowel often take -er.", "bil*ar* = cars|hund*ar* = dogs|stol*ar* = chairs|städ*er* = cities", [
        ["En stol. How do you say <b>chairs</b>?", "stolar", ["stolor", "stol"], "Most en-words: -ar."]]),
      S("Ett-words: nothing, or -n", "Ends in a consonant: no change at all. Ends in a vowel: -n.", "hus = houses (or house)|barn = children (or child)|äpple*n* = apples", [
        ["Ett hus. How do you say <b>two houses</b>?", "två hus", ["två husar", "två husen"], "An ett-word ending in a consonant does not change."], ["Ett äpple. How do you say <b>two apples</b>?", "två äpplen", ["två äppler", "två äpple"], "Ends in a vowel: -n."]]),
      S("The cars: plural, then -na", "After -or, -ar and -er, add -na. Hus becomes husen, and äpplen becomes äpplena.", "bilar*na* = the cars|flickor*na* = the girls|hus*en* = the houses|äpplen*a* = the apples", [
        ["Bilar is cars. How do you say <b>the cars</b>?", "bilarna", ["bilaren", "bilen"], "After -ar: -na."], ["What does <b>husen</b> mean?", "the houses", ["the house", "houses"], "Huset is the house, husen is the houses."]])
    ],
    sv_pres: [
      S("One form for everyone", "In English it is I go but she goes. Swedish uses one form for all: jag, du, hon, vi, de.", "Jag spelar hockey. = I play hockey.|De spelar hockey. = They play hockey.|Pojken spelar. = The boy plays.", [
        ["Jag spelar. How do you say <b>she plays</b>?", "hon spelar", ["hon spelars", "hon spela"], "The verb never changes for the person."]]),
      S("The present ends in -r", "The dictionary form usually ends in -a. The biggest group just adds -r.", "tala*r* = speak, speaks|arbeta*r* = work, works|fråga*r* = ask, asks", [
        ["Tala is speak. How do you say <b>I speak</b>?", "jag talar", ["jag tala", "jag taler"], "Group 1: add -r."]]),
      S("Some take -er", "The -a drops off and -er comes in. You learn which ones by meeting them.", "läs*er* = read, reads|köp*er* = buy, buys|skriv*er* = write, writes|kommer = come, comes", [
        ["Köpa is buy. How do you say <b>we buy</b>?", "vi köper", ["vi köpar", "vi köpa"], "Köpa is an -er verb."], ["Skriva is write. How do you say <b>he writes</b>?", "han skriver", ["han skrivar", "han skriva"], "Skriva is an -er verb."]]),
      S("Short verbs: just -r", "One syllable, ending in a vowel.", "bo*r* = live, lives|gå*r* = go, goes|se*r* = see, sees", [
        ["Bo is live. How do you say <b>they live</b>?", "de bor", ["de boer", "de boar"], "A short verb: just -r."]]),
      S("No ending after kan, vill, ska and måste", "The second verb stays in its dictionary form, with no -r and no att.", "Jag vill åka hem. = I want to go home.|Jag måste gå nu. = I have to go now.", [
        ["How do you say <b>I want to eat</b>?", "Jag vill äta.", ["Jag vill äter.", "Jag vill att äta."], "After vill: the dictionary form, no att."]])
    ],
    sv_v2: [
      S("Start with the person: same as English", "Person, verb, the rest.", "Jag dricker vatten. = I drink water.|Vi pratar svenska. = We speak Swedish.", []),
      S("Start with something else: the verb still comes second", "Put idag first and the verb stays in second place, so the person moves behind it.", "Idag *äter* jag fisk. = Today I eat fish.|På lördag *spelar* vi hockey. = On Saturday we play hockey.", [
        ["Idag … Which comes next?", "äter jag", ["jag äter"], "The verb is always second."], ["Which is right?", "Nu läser hon.", ["Nu hon läser."], "Nu is first, so the verb is second."], ["Which is right?", "På lördag spelar vi hockey.", ["På lördag vi spelar hockey."], "På lördag counts as one thing, so the verb comes straight after it."]]),
      S("It works for any first word", "A time, a place, or a word like därför (that is why).", "Därför *tar* jag bussen. = That is why I take the bus.|Ibland *spelar* jag fotboll. = Sometimes I play football.", [
        ["In <b>Därför tar jag bussen</b>, which word is the verb?", "tar", ["därför", "jag"], "Tar, take, in second place."], ["Which is right?", "Ibland tränar jag mycket.", ["Ibland jag tränar mycket."], "Verb second."]])
    ],
    sv_qn: [
      S("A question: verb first", "Swap the person and the verb. There is no word for do.", "*Bor* du här? = Do you live here?|*Förstår* du? = Do you understand?", [
        ["How do you ask <b>Do you live here?</b>", "Bor du här?", ["Du bor här?", "Gör du bor här?"], "Verb first, and no word for do."], ["Hon spelar hockey. Make it a question.", "Spelar hon hockey?", ["Hon spelar hockey?", "Är hon spelar hockey?"], "The verb moves to the front."]]),
      S("With a question word", "Question word, then the verb, then the person.", "Var *bor* du? = Where do you live?|Vad *gör* du? = What are you doing?", [
        ["How do you ask <b>Where do you live?</b>", "Var bor du?", ["Var du bor?", "Bor var du?"], "The verb comes straight after the question word."]]),
      S("Not is inte, after the verb", "", "Du bor *inte* här. = You don't live here.|Hon spelar *inte* hockey. = She doesn't play hockey.", [
        ["Which is right?", "Han är inte hemma.", ["Han inte är hemma.", "Inte han är hemma."], "Inte comes after the verb."], ["Vi kan simma. Make it negative.", "Vi kan inte simma.", ["Vi inte kan simma.", "Vi kan simma inte."], "After the first verb, kan."]]),
      S("Jo: yes, I do", "When someone asks with inte and the answer is yes, say jo, not ja.", "", [
        ["Bor du inte här? You do live here. You say…", "Jo!", ["Ja!", "Nej!"], "Jo is the yes that answers a negative question."]])
    ],
    sv_adj: [
      S("With an en-word: no ending", "", "en stor bil = a big car|en röd bil = a red car", []),
      S("With an ett-word: add -t", "", "ett stor*t* hus = a big house|ett dyr*t* hus = an expensive house", [
        ["Ett … hus (a big house)", "stort", ["stor", "stora"], "Hus is an ett-word: -t."], ["En … bil (an expensive car)", "dyr", ["dyrt", "dyra"], "Bil is an en-word: no ending."]]),
      S("More than one: add -a", "", "stor*a* = big (more than one)|varm*a* = warm (more than one)|billig*a* = cheap (more than one)", [
        ["Två … bilar (two big cars)", "stora", ["stor", "stort"], "More than one: -a."], ["Tre … hus (three cheap houses)", "billiga", ["billigt", "billig"], "More than one: -a, for en-words and ett-words alike."]]),
      S("Three that bend the rule", "Ny and röd double the t. Vacker drops its e before -a. Liten has forms of its own.", "ny*tt* = new (ett)|rö*tt* = red (ett)|vackra = beautiful (more than one)|litet = small (ett)|små = small (more than one)", [
        ["Ett … hus (a new house)", "nytt", ["nyt", "ny"], "Ny doubles the t."], ["Två … hundar (two small dogs)", "små", ["litena", "liten"], "Liten, litet, små."]])
    ],
    sv_defadj: [
      S("The car, the red car", "Bilen is the car. Put an adjective in, and you need a the in front as well. You say it twice.", "bilen = the car|*den* röda bil*en* = the red car", [
        ["How do you say <b>the red car</b>?", "den röda bilen", ["röda bilen", "den röd bil"], "Den in front, and -en on the noun."]]),
      S("Den, det or de", "Den for en-words, det for ett-words, de for more than one.", "*den* röda bilen = the red car|*det* stora huset = the big house|*de* röda bilarna = the red cars", [
        ["… stora huset (the big house)", "det", ["den", "de"], "Hus is an ett-word."], ["… nya bilarna (the new cars)", "de", ["den", "det"], "More than one."]]),
      S("The adjective always ends in -a", "Even for one car.", "den stor*a* bilen = the big car|det ny*a* huset = the new house|den *lilla* bilen = the small car", [
        ["Det … huset (the new house)", "nya", ["nytt", "ny"], "After den, det and de: always -a."], ["Den … hunden (the small dog)", "lilla", ["liten", "små"], "Liten becomes lilla after den and det."]])
    ],
    sv_pron: [
      S("Me, you, him, her", "After a verb or a small word like på, use these forms.", "mig = me|dig = you|honom = him|henne = her|oss = us|dem = them", [
        ["Jag ser … (I see him)", "honom", ["han", "hans"], "Han does it, honom has it done to him."], ["Jag älskar … (I love her)", "henne", ["hon", "hennes"], "Hon, henne."]]),
      S("My: min, mitt, mina", "It matches the thing you own. Din, ditt, dina (your) works the same way.", "Min familj bor i Kanada. = My family lives in Canada.|Mitt rum är litet. = My room is small.|Mina kläder är smutsiga. = My clothes are dirty.", [
        ["… hus (my house)", "mitt", ["min", "mina"], "Ett hus, so mitt."], ["… bil (your car)", "din", ["ditt", "dina"], "En bil, so din."], ["… bilar (my cars)", "mina", ["min", "mitt"], "More than one: mina."]]),
      S("His, her, their never change", "Hans, hennes and deras stay the same whatever is owned.", "hans = his|hennes = her, hers|deras = their", [
        ["… hus (her house)", "hennes", ["hennest", "henne"], "Hennes never changes."]]),
      S("His own: sin", "Sin points back at the person doing it. Hans points at some other man. It has three forms, sin, sitt and sina.", "sin = his own, her own (en)|sitt = his own, her own (ett)|sina = his own, her own (more than one)", [
        ["Han tar sin bil. Whose car?", "his own", ["another man's"], "Sin points back at han."], ["Han tar hans bil. Whose car?", "another man's", ["his own"], "Hans is somebody else's."]])
    ],
    sv_comp: [
      S("Bigger, faster: -are, then än", "Än means than.", "snabb = fast|billigare = cheaper", [
        ["Snabb is fast. How do you say <b>faster</b>?", "snabbare", ["mer snabb", "snabbast"], "Add -are."], ["Anna är snabbare … Erik. (than)", "än", ["som", "och"], "Than is än."]]),
      S("Fastest: -ast", "", "yngst = youngest|bäst = best|störst = biggest", [
        ["Billig is cheap. How do you say <b>cheapest</b>?", "billigast", ["billigare", "mest billig"], "Add -ast."]]),
      S("As fast as: lika … som", "The adjective keeps its plain form.", "", [
        ["Anna är lika snabb … Erik.", "som", ["än", "att"], "Lika … som is as … as."], ["Which means <b>as strong as</b>?", "lika stark som", ["starkare än", "lika starkare som"], "Plain form between lika and som."]]),
      S("The common ones change", "You use these every day, so learn them as they are.", "större = bigger|mindre = smaller|sämre = worse|yngre = younger|mer = more", [
        ["Stor is big. How do you say <b>bigger</b>?", "större", ["storare", "störst"], "Stor, större, störst."], ["Bra is good. How do you say <b>better</b>?", "bättre", ["braare", "bäst"], "Bra, bättre, bäst."], ["What does <b>äldre</b> mean?", "older", ["younger", "oldest"], "Gammal, äldre, äldst."]])
    ],
    sv_imp: [
      S("-ar verbs: drop the r", "Look at the present. If it ends in -ar, take the r away.", "Vänta lite! = Wait a little!|titta = look", [
        ["Väntar is waits. Tell someone to <b>wait</b>.", "Vänta!", ["Väntar!", "Vänt!"], "Drop only the r."]]),
      S("-er verbs: drop -er", "", "Kom hit! = Come here!|Skriv ditt namn här. = Write your name here.", [
        ["Skriver is writes. Tell someone to <b>write</b>.", "Skriv!", ["Skriva!", "Skriver!"], "Drop the whole -er."], ["Kommer is comes. Tell someone to <b>come</b>.", "Kom!", ["Komma!", "Kommer!"], "Drop -er, and one m with it."]]),
      S("Don't: add inte after", "", "", [
        ["Tell someone <b>not to run</b>.", "Spring inte!", ["Inte spring!", "Gör inte spring!"], "Command first, then inte."]]),
      S("Softer: Kan du …?", "Swedish has no everyday word for please. Asking kan du does the job.", "Kan du hjälpa mig? = Can you help me?|Kan du bära väskan? = Can you carry the bag?", [
        ["Which is the polite way to ask for help?", "Kan du hjälpa mig?", ["Hjälp mig!", "Du hjälper mig."], "Kan du, then the dictionary form."]])
    ],
    sv_refl: [
      S("Some verbs carry a small extra word", "Swedish says I feel myself tired. That extra word is part of the verb.", "Hon tvättar sig. = She washes.|Sätt dig ner. = Sit down.", [
        ["What does <b>känna sig</b> mean?", "feel", ["know somebody", "touch"], "Känna alone is to know a person. With sig it is to feel."]]),
      S("It matches the person", "Jag mig, du dig, vi oss, ni er.", "mig = with jag|dig = with du|oss = with vi", [
        ["Jag känner … trött.", "mig", ["sig", "jag"], "Jag goes with mig."], ["Vi sätter … (we sit down)", "oss", ["sig", "vi"], "Vi goes with oss."]]),
      S("Han, hon and de take sig", "", "Hon tvättar *sig*. = She washes.", [
        ["Hon lär … svenska. (she is learning Swedish)", "sig", ["henne", "hon"], "Han, hon and de all take sig."], ["De skyndar … (they hurry)", "sig", ["dem", "oss"], "Sig, not dem."]])
    ],
    sv_past: [
      S("Did it: the biggest group takes -ade", "The -ar verbs you know end in -ade in the past.", "tal*ade* = spoke|spel*ade* = played|fråg*ade* = asked", [
        ["Spelar is plays. How do you say <b>played</b>?", "spelade", ["spelde", "spelat"], "-ar verbs: -ade."]]),
      S("-er verbs: -de or -te", "After p, t, k or s it is -te. After anything else, -de.", "ring*de* = called|köp*te* = bought|läs*te* = read", [
        ["Köper is buys. How do you say <b>bought</b>?", "köpte", ["köpde", "köpade"], "After p: -te."], ["Ringer is calls. How do you say <b>called</b>?", "ringde", ["ringte", "ringade"], "After g: -de."]]),
      S("Short verbs: -dde", "", "bo*dde* = lived|tro*dde* = believed", [
        ["Bor is lives. How do you say <b>lived</b>?", "bodde", ["boade", "bode"], "Short verbs double the d."]]),
      S("Strong verbs change their vowel", "Like sing and sang. There is no ending, so learn each one.", "skrev = wrote|drack = drank|gick = went|var = was", [
        ["Skriver is writes. How do you say <b>wrote</b>?", "skrev", ["skrivde", "skrivade"], "Skriva, skrev, skrivit."], ["What does <b>gick</b> mean?", "went", ["gave", "go"], "Gå, gick, gått."]]),
      S("Have done it: har + a form in -t", "Use it when no finished time is named, much like English.", "har = have, has|spelat = played|köpt = bought|skrivit = written", [
        ["Jag har … hockey. (played)", "spelat", ["spelade", "spelar"], "After har: the -t form."], ["Igår … jag hockey. (played)", "spelade", ["har spelat", "spelar"], "Igår is a finished time, so no har."]])
    ],
    sv_mod: [
      S("Tomorrow: just use the present", "Add a time word and you are done.", "Vi träffas imorgon. = We'll meet tomorrow.|Vi fortsätter imorgon. = We'll carry on tomorrow.", [
        ["What does <b>Jag åker imorgon</b> mean?", "I'm leaving tomorrow", ["I left yesterday", "I want to leave"], "The present with a time word is the everyday future."]]),
      S("A plan: ska", "Ska, then the dictionary form.", "Vi ska spela hockey. = We are going to play hockey.|Hon ska bo i Lund. = She is going to live in Lund.", [
        ["Vi ska … hockey. (play)", "spela", ["spelar", "att spela"], "After ska: no -r and no att."]]),
      S("A forecast: kommer att", "Use it for what will happen whether anyone plans it or not.", "Jag kommer att vara trött. = I will be tired.", [
        ["It will rain. Nobody planned it. Which fits?", "Det kommer att regna.", ["Det vill regna.", "Det måste regna."], "Kommer att is for predictions."]]),
      S("Vill means want", "It looks like will, and it never means will.", "Jag vill åka hem. = I want to go home.", [
        ["What does <b>Jag vill komma</b> mean?", "I want to come", ["I will come", "I came"], "Vill is want."]]),
      S("Must, may, should", "Måste is must. Får is may. Borde is should.", "Jag måste gå nu. = I have to go now.|Får jag fråga? = May I ask?|Du borde sova mer. = You should sleep more.", [
        ["Which one asks for permission?", "Får jag …?", ["Måste jag …?", "Vill jag …?"], "Får is may, be allowed to."], ["What does <b>borde</b> mean?", "should", ["must", "may"], "Du borde sova, you should sleep."]])
    ],
    sv_biff: [
      S("Two kinds of sentence", "A main sentence stands alone. A clause that starts with att (that), om (if) or eftersom (because) leans on another one.", "att = that|om = if|eftersom = because", [
        ["Which one cannot stand alone?", "eftersom jag är trött", ["jag är trött", "är jag trött?"], "Because I am tired: it leans on another sentence."]]),
      S("In a leaning clause, inte jumps ahead of the verb", "Alone: han kommer inte. After att: han inte kommer.", "Jag vet att han *inte* kommer. = I know that he isn't coming.", [
        ["Jag vet att han …", "inte kommer", ["kommer inte"], "After att, inte goes before the verb."], ["Vi går ut om det …", "inte regnar", ["regnar inte"], "After om, inte goes before the verb."], ["No att, no om: Han …", "kommer inte", ["inte kommer"], "A main sentence: inte after the verb."]]),
      S("Always, never and often do the same", "Alltid, aldrig and ofta sit where inte sits.", "alltid = always|aldrig = never|ofta = often", [
        ["Jag vet att hon …", "aldrig kommer", ["kommer aldrig"], "Aldrig behaves like inte."]]),
      S("Clause first? Then the verb", "The whole clause counts as the first thing, so the main verb comes straight after it.", "", [
        ["Om det regnar …", "stannar vi hemma", ["vi stannar hemma"], "The clause is first, so the verb is second."], ["Eftersom jag var trött …", "gick jag hem", ["jag gick hem"], "The clause is first, so the verb is second."]])
    ],
    sv_part: [
      S("Verb + small word = new verb", "Like give and give up. Tycker om is like. Learn the two as one word, and stress the small one.", "Jag tycker *om* kaffe. = I like coffee.", [
        ["Jag tycker … kaffe. (I like)", "om", ["på", "med"], "Tycka om is to like."]]),
      S("On and off", "Slå på is turn on. Stänga av is turn off.", "Slå *på* ljuset, är du snäll. = Turn on the light, please.|Kan du stänga *av* datorn? = Can you turn off the computer?", [
        ["Stäng … datorn! (turn off)", "av", ["på", "om"], "Av is off."], ["Slå … ljuset! (turn on)", "på", ["av", "in"], "På is on."]]),
      S("The small word comes before him or it", "English says turn it off. Swedish says turn off it.", "Känner du *igen* honom? = Do you recognise him?", [
        ["How do you say <b>I recognise him</b>?", "Jag känner igen honom.", ["Jag känner honom igen."], "The small word stays next to the verb."]])
    ],
    sv_pass: [
      S("Is spoken, is sold: add -s", "When it doesn't matter who does it, put -s on the verb.", "Svenska tala*s* i Sverige. = Swedish is spoken in Sweden.|Biljetter sälj*s* här. = Tickets are sold here.", [
        ["Svenska … i Sverige. (is spoken)", "talas", ["talar", "är talar"], "Talar loses its r and gains -s."], ["Säljer is sells. How do you say <b>is sold</b>?", "säljs", ["säljers", "är säljer"], "Drop -er, add -s."]]),
      S("The past works the same way", "Take the past form and add -s.", "Dörren öppnade*s*. = The door was opened.", [
        ["Öppnade is opened. How do you say <b>was opened</b>?", "öppnades", ["öppnas", "var öppnade"], "Past form + s. Öppnas is the present: is opened."]]),
      S("Some verbs always have the -s", "They are not passive at all.", "hoppas = hope|trivas = be happy somewhere|minnas = remember", [
        ["What does <b>Jag hoppas</b> mean?", "I hope", ["I am hoped", "I jump"], "Hoppas always has its -s."]])
    ],
    sv_som: [
      S("Who, which and that: som", "One word for all three, and it never changes.", "som = who, which, that", [
        ["Mannen … bor här (the man who lives here)", "som", ["vem", "att"], "Vem only asks questions."], ["Boken … jag läser (the book that I am reading)", "som", ["att", "vad"], "Som, for people and things."]]),
      S("Where: där", "For a place.", "där = where, there", [
        ["Staden … jag bor (the town where I live)", "där", ["som", "var"], "A place: där. Var only asks questions."]]),
      S("Whose: vars", "", "", [
        ["Flickan … pappa är tränare (the girl whose dad is a coach)", "vars", ["som", "hennes"], "Whose is vars."]]),
      S("A question inside a sentence", "Inside another sentence, the person comes before the verb again.", "", [
        ["Vet du när … ? (do you know when the train leaves)", "tåget går", ["går tåget"], "Inside a sentence: person or thing first, then the verb."]])
    ],
    sv_cond: [
      S("If it rains: the ordinary present", "For something that may well happen.", "om = if", [
        ["Om det … stannar vi hemma. (if it rains)", "regnar", ["skulle regna", "regnade"], "Quite possible, so the present."]]),
      S("If I had time: past, then skulle", "For something imagined. The past goes after om, and skulle (would) goes in the other half.", "", [
        ["Om jag … tid skulle jag resa. (if I had)", "hade", ["har", "skulle ha"], "Imagined: the past after om, never skulle."], ["Om jag hade tid … (I would travel)", "skulle jag resa", ["jag skulle resa", "jag reser"], "The om-clause is first, so the verb comes next."]]),
      S("I would like", "Skulle vilja ha is the polite way to order.", "", [
        ["Which is the polite way to order a coffee?", "Jag skulle vilja ha en kaffe.", ["Jag ska ha vilja en kaffe.", "Jag hade en kaffe."], "Skulle vilja ha, would like."]])
    ]
  };
})();
if (typeof module !== "undefined") module.exports = { SV_STEPS: SV_STEPS };
