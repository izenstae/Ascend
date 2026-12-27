"""How the course's Hebrew is said: pointed Hebrew to the phonetic letters the voice reads.

The voice's own reader drops the vowel points and guesses the word from its letters, so it says "akhal" for the pointed
word "okhel". Here the vowels come from the points (phonikud), and three things points leave open are settled by rule, with
the guesser's answer where it found the same word: which syllable is stressed, which shva is heard, and which kamatz is an o.
Text without points goes to the guesser. sounds(text) is the only thing make.py uses.
"""
import re, os
import phonikud

SHVA, SEGOL, PATAH, KAMATZ, HIRIQ, TSERE, HOLAM, DAGESH, HEARD = "\u05b0", "\u05b6", "\u05b7", "\u05b8", "\u05b4", "\u05b5", "\u05b9", "\u05bc", "\u05bd"
KATAN, POINT, VOWEL = "\u05c7", re.compile(r"[\u05b0-\u05bc\u05c1\u05c2\u05c7]"), "aeiou"
LETTER = re.compile(r"([\u05d0-\u05ea])([\u05b0-\u05bd\u05bf-\u05c2\u05c7]*)")
GUTTURAL = "אהחע"

def order(w):
    """one fixed order for the marks on a letter, whatever order they were typed in"""
    return LETTER.sub(lambda m: m[1] + "".join(sorted(m[2])), w)

# whole words the rules get wrong: letters with points as in the course -> how they are said
WORDS = {}
def fix(s):
    for x in s.split("|"): w, p = x.split("="); WORDS[order(w.strip())] = p.strip()

# (spaces and | part the entries)
fix("אַנְגְּלִית=ʔanɡlˈit | מֵאַנְגְּלִית=meʔanɡlˈit | אֵיפֹה=ʔˈejfo | יוּנִי=jˈuni | יָמִינָה=jamˈina | אֶצְבַּע=ʔetsbˈa | פֶבְּרוּאָר=fˈebʁuʔaʁ | בְּרַכֶּבֶת=beʁakˈevet | בְּרֹאשׁ=beʁˈoʃ | בְּרֹב=beʁˈov |"
    "בְּרֵאשִׁית=beʁeʃˈit | בְּנוֹבֶמְבֶּר=benovˈembeʁ | תְּשַׂחֵק=tesaχˈek | בְּפּוֹלִיטִיקָה=bepolˈitika | הַמּוּזִיקָה=hamˈuzika | הָאֳנִיָּה=haʔonijˈa | מֵהֶם=mehˈem | בָּנוּ=bˈanu | וַיֹּאמֶר=vajˈomeʁ | וַיָּשָׁב=vajˈaʃov |"
    "וַיָּקָם=vajˈakom | לְעָבְדָהּ=leʔovdˈa | וּלְשָׁמְרָהּ=uleʃomʁˈa | אָמָּן=ʔomˈan | הָאָמָּן=haʔomˈan | וָבֹהוּ=vavˈohu | תֹהוּ=tˈohu | יַנְחֵנִי=janχˈeni | יְנַחֲמֻנִי=jenaχamˈuni | הֵמָּה=hˈema | וּבְכָל=uvχˈol |"
    "כְּתִשְׁעָה=ketiʃʔˈa | כְּדוֹבֵר=kedovˈeʁ | שֶׁבְּמֶשֶׁךְ=ʃebemˈeʃeχ | שֶׁהַמְּכוֹנִית=ʃehameχonˈit | תְּפִירָה=tfiʁˈa | גְּבוֹהָה=ɡvohˈa | רֵיק=ʁˈek | רֵיקָה=ʁekˈa")
fix("חַיָּל=χajˈal | גִּנָּה=ɡinˈa | כִּתָּה=kitˈa | אִטִּי=ʔitˈi | אִתִּי=ʔitˈi | סִבָּה=sibˈa | חֲצִי=χatsˈi | חֲדַר=χadˈaʁ | שְׁמוֹנֶה=ʃmˈone | שְׁמַרְתֶּם=ʃmaʁtˈem | הָאָרֶץ=haʔˈaʁets | תְּשַׁע=tʃˈa | סֻכָּר=sukˈaʁ | שֵׂעָר=seʔˈaʁ |"
    "כֵּיף=kˈejf | נְיָר=nejˈaʁ | רְטֻבָּה=ʁetubˈa | שִׁבְטְךָ=ʃivteχˈa | בְּכֵיף=bekˈejf | בְּגָדִים=bɡadˈim | דַּעְתְּךָ=daʔatχˈa | נַפְשְׁךָ=nafʃeχˈa | וּמִשְׁעַנְתֶּךָ=umiʃʔantˈeχa | שְׁתֵּים=ʃtˈem | בְּפִתָּה=bepˈita | מָרָק=maʁˈak | אַנְגְּלִית=ʔanɡlˈit")
fix("מוּזִיקָה=mˈuzika | וּבְנוֹבֶמְבֶּר=uvnovˈembeʁ | הַתְּשַׁע=hatˈeʃa | כָּל=kˈol | בְּכָל=beχˈol | וְכָל=veχˈol | לְכָל=leχˈol | שֶׁכָּל=ʃekˈol | מִכָּל=mikˈol | הִנֵּה=hinˈe | בְּנוֹסָף=benosˈaf | כְּדֵי=kedˈej | בְּחִירוֹת=bχiʁˈot | בְּדִיחָה=bdiχˈa |"
    "בְּנוֹגֵעַ=benoɡˈea | הַ=ha | יָדַע=jadˈa | תְּרוּפָה=tʁufˈa | תְּכֵלֶת=tχˈelet | אוּנִיבֶרְסִיטָה=ʔuniveʁsˈita | מְלָפְפוֹן=melafefˈon | פִּתָּה=pˈita | נוֹבֶמְבֶּר=novˈembeʁ | מֵעַל=meʔˈal | מִטָּה=mitˈa")

_guess = None
def guess(text, points="strip"):
    global _guess
    if _guess is None:
        import onnxruntime
        from renikud_onnx import G2P
        o = onnxruntime.SessionOptions(); o.intra_op_num_threads = 1                  # make.py runs several of these at once
        _guess = G2P(os.environ["HEBREW_G2P"], session_options=o)
    return _guess.phonemize(text, niqqud=points)

def letters(w): return re.sub(r"[^\u05b0-\u05c2\u05c7\u05d0-\u05ea]", "", w)
def strip(w): return re.sub(r"[\u0591-\u05c7]", "", w)
def bare(p): return re.sub(r"[ʔhˈ]", "", p)
def parts(w): return [(a, b) for a, b in LETTER.findall(w)]

def heard_shvas(w):
    """marks the shvas said as e: under the first letter when it is m n l r y v b k-as-prefix or stands before a guttural,
    under the m of a word after ha-, and the second of two in a row"""
    P, out = parts(w), []
    for i, (a, m) in enumerate(P):
        nxt = P[i + 1] if i + 1 < len(P) else None
        if SHVA in m and len(P) == 1: m += HEARD                                  # le-, be- on their own
        if SHVA in m and nxt:
            first = i == 0
            e = first and (a in "מנליורת" or nxt[0] in "אהע" or (a == "ב" and nxt[0] not in "רלנ"))
            if first and a == "ת" and nxt[0] in "שמ" and PATAH not in nxt[1]: e = False   # tshuva, tmuna, but teshalem
            if nxt[0] == a: e = True
            if not first and SHVA in P[i - 1][1] and i > 1: e = True
            if not first and i == 1 and P[0][0] in "הבלכמוש" and a in "מיל" and nxt[0] not in "ךכ" and DAGESH in m and re.search("[" + PATAH + SEGOL + KAMATZ + "]", P[0][1]): e = True
            if i == 1 and P[0] == ("ו", DAGESH) and a in "מל" and nxt[0] in "אהע": e = True
            the = i > 0 and P[i - 1][0] in "הבל" and PATAH in P[i - 1][1] and DAGESH in m and (i == 1 or (i == 2 and P[0][0] in "ושכ"))
            if the and nxt[0] not in "ך" and (nxt[0] in "אהע" or a in "מיל"): e = True                  # hadeaga, shehamekhonit
            if i == 1 and P[0][0] == "ש" and SEGOL in P[0][1] and a in "בלכמ" and nxt[0] not in "ךכי": e = True   # shebe-
            if e: m += HEARD
        out.append(a + m)
    return "".join(out)

def stress_from_end(w, said):
    """how many vowels from the end the stress falls, or None when no rule decides"""
    P = parts(w); n = sum(c in VOWEL for c in said)
    if n < 2: return 1
    last, prev = P[-1], P[-2]
    if last[0] in "חעה" and PATAH in last[1]: return 2                                                 # luach, liftoach
    if len(P) > 2 and last[0] == "ם" and prev[0] == "י" and HIRIQ in prev[1] and re.search("[" + PATAH + KAMATZ + "]", P[-3][1]): return 2     # shamayim
    if len(P) > 2 and prev[0] == "י" and HIRIQ in prev[1] and PATAH in P[-3][1] and not last[1]: return 2        # bayit
    if len(P) > 2 and not last[1].strip(DAGESH + SHVA + "\u05c1\u05c2") and last[0] not in "הא":
        v, u = prev[1], P[-3][1]
        if SEGOL in v and re.search("[" + SEGOL + TSERE + HOLAM + "]", u): return 2                      # yeled, sefer, okhel
        if SEGOL in v and prev[0] == "ו" and KAMATZ in u: return 2                                       # mavet
        if SEGOL in v and P[-3][0] == "ו" and HOLAM in u: return 2                                      # kotevet's o
        if PATAH in v and (prev[0] in GUTTURAL or last[0] in "חע") and re.search("[" + PATAH + TSERE + SEGOL + HOLAM + "]", u) and DAGESH not in v: return 2   # naar, tsevaa
    end = order(w)
    if HOLAM in prev[1] and re.search("[" + KAMATZ + "\u05b2]", P[-3][1] if len(P) > 2 else "") and prev[0] != "ו" and not last[1] and last[0] not in "הא": return 1     # yarok, laavod
    if re.search("[" + TSERE + "\u05bb]" + "נ" + DAGESH + "?" + HIRIQ + "י$", end): return 2            # yenachamuni
    if TSERE in prev[1] and last[0] not in "הא" and not last[1].strip(DAGESH + SHVA + "\u05c1\u05c2"): return 1       # okhel, "eats"
    if re.search(SEGOL + "[\u05c1\u05c2]?(ך|יך|יה)" + KAMATZ + "$", end): return 2                                    # elekha, eleha
    if re.search(SHVA + r"ת[" + DAGESH + r"]*(" + HIRIQ + r"[" + DAGESH + "]*י|" + KAMATZ + DAGESH + "*)$", end): return 2   # shamati, shamata
    if re.search(HIRIQ + r"[" + DAGESH + "]*ית(" + HIRIQ + "י|" + KAMATZ + ")$", end): return 2          # hayiti, hayita
    if re.search(r"(" + SHVA + "|" + HIRIQ + "י|[" + TSERE + SEGOL + "]י?|" + KAMATZ + "א)נו" + DAGESH + "$", end): return 2    # anachnu, hayinu, banu
    if re.search(KAMATZ + "נו" + DAGESH + "$", end) and re.search("^[בל]" + KAMATZ + "נ|ל" + "[" + DAGESH + "]*" + KAMATZ + "[" + DAGESH + "]*נ|ת" + KAMATZ + "נ", end): return 2   # lanu, shelanu, otanu
    return None

def put(said, from_end):
    v = [i for i, c in enumerate(said) if c in VOWEL]
    if not v: return said
    i = v[-min(from_end, len(v))]
    return said[:i] + "ˈ" + said[i:]

# words without points that the guesser takes for another one
PLAIN = {w.strip(): p.strip() for w, p in (x.split("=") for x in ("גבוהה=ɡvohˈa | נועה=nˈoʔa | מנועה=minˈoʔa | קומי=kˈumi | דברי=dabʁˈi | לנו=lˈanu | לבית=levˈejt | ובין=uvˈejn | לבין=levˈejn | ובעיקר=uveʔikˈaʁ |"
    "תאכלי=toχlˈi | אורי=ʔˈuʁi | מאורי=meʔˈuʁi | ישנים=jeʃenˈim | ישנה=jeʃenˈa | ישן=jaʃˈen | ומרוב=umeʁˈov | כמעלה=kemaʔalˈa | במילון=bamilˈon | בין=bˈejn | שכאשר=ʃekaʔaʃˈeʁ").split("|"))}
def plain(w, guessed, first=False):
    if first and letters(w) == "דבר": return "dabˈeʁ"             # speak!
    return PLAIN.get(letters(w), guessed.replace("ʃmonˈe", "ʃmˈone"))
PREFIX = {"ה": "h", "ב": "b", "ל": "l", "כ": "k", "מ": "m", "ש": "ʃ", "ו": "v"}
def word(w, guessed=None):
    core = letters(w)
    if order(core) in WORDS: return WORDS[order(core)]
    if len(core) > 3:                                                     # a word above behind ha-, be-, she-...
        (first, marks), rest = parts(order(core))[0], order(core)[len(LETTER.match(order(core))[0]):]
        for x in (rest, re.sub("^([^\u05d0-\u05ea]*.[^\u05d0-\u05ea]*?)" + DAGESH, r"\1", rest)):
            if x in WORDS and first in PREFIX and len(strip(x)) > 2:
                v = "a" if PATAH in marks or KAMATZ in marks else "i" if HIRIQ in marks else "e"
                return ("u" if first == "ו" and DAGESH in marks else PREFIX[first] + v) + WORDS[x]
    if "יהוה" == strip(core): return "ʔadonˈaj"
    said = phonikud.phonemize(heard_shvas(re.sub(TSERE + "([" + DAGESH + "\u05c1\u05c2]*)י(?=[\u05d0-\u05ea])", TSERE + "\\1י" + SHVA, order(core)))).replace("ˈ", "")
    n = stress_from_end(core, said)
    if n is None and guessed and "ˈ" in guessed:
        same = lambda g: bare(said).replace("ej", "e") == bare(g).replace("ej", "e")
        if not same(guessed): guessed = guess(core, "use").strip()                    # it took the letters for another word
        if same(guessed): n = sum(c in VOWEL for c in guessed.split("ˈ")[-1])
    return put(said, n or 1)

def tokens(text): return [t for t in re.sub(r"[־–—]", " ", text).split() if re.search("[\u05d0-\u05ea]", t)]
def ends(t): return re.sub(r"[^.,!?:;]", "", re.split("[\u0591-\u05ea]", t)[-1].replace("׃", "."))[:1].replace(":", ",").replace(";", ",")
NUMBERS = {"1913": "אֶלֶף תְּשַׁע מֵאוֹת וּשְׁלוֹשׁ עֶשְׂרֵה"}
def sounds(text):
    text = re.sub(r"\d+", lambda m: NUMBERS[m[0]], text)
    T = tokens(text); G = guess(" ".join(T).replace("׃", "")).split()
    if len(G) != len(T): G = [guess(t).strip() for t in T]
    out = []
    for i, (t, g) in enumerate(zip(T, G)):
        g = re.sub(r"[.,!?:;\"]", "", g)
        out.append((word(t, g) if POINT.search(t) else plain(t, g, i == 0)) + ends(t))
    s = " ".join(out)
    return s if s[-1:] in ".!?" else s.rstrip(",") + "."
