"""シートの英文に出てくる単語を原形に戻し、CEFR のレベルを引く。tools/sheets.py が使う。

レベルの表は tools/words.tsv（`<語>\\t<A1〜C2>`。出典は README）。表に無い語（人名・サービス名・くだけた綴りなど）は数えない。
意味は見分けない（動詞の left と「左」の left は同じ語になる）。数の目安を出すためのもので、辞書ではない。
"""
import os
import re

LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]
# 不規則な変化。形が表にあっても（found = 設立する など）こちらを優先する
IRREGULAR = {k: base for base, forms in {
    "be": "am is are was were been being", "have": "has had having", "do": "does did done doing", "go": "goes went gone gonna",
    "say": "said", "make": "made", "get": "got gotten", "take": "took taken", "come": "came", "see": "saw seen",
    "know": "knew known", "think": "thought", "tell": "told", "find": "found", "give": "gave given", "feel": "felt",
    "leave": "left", "keep": "kept", "begin": "began begun", "bring": "brought", "buy": "bought", "build": "built",
    "catch": "caught", "choose": "chose chosen", "draw": "drew drawn", "drink": "drank drunk", "drive": "drove driven",
    "eat": "ate eaten", "fall": "fell fallen", "fight": "fought", "fly": "flew flown", "forget": "forgot forgotten",
    "grow": "grew grown", "hear": "heard", "hold": "held", "hide": "hid hidden", "lead": "led", "lend": "lent",
    "lose": "lost", "mean": "meant", "meet": "met", "pay": "paid", "run": "ran", "ring": "rang rung", "rise": "rose risen",
    "sell": "sold", "send": "sent", "shake": "shook shaken", "shoot": "shot", "sing": "sang sung", "sit": "sat",
    "sleep": "slept", "speak": "spoke spoken", "spend": "spent", "stand": "stood", "steal": "stole stolen", "stick": "stuck",
    "swim": "swam swum", "teach": "taught", "tear": "tore torn", "throw": "threw thrown", "understand": "understood",
    "wake": "woke woken", "wear": "wore worn", "win": "won", "write": "wrote written", "break": "broke broken",
    "blow": "blew blown", "bite": "bitten", "deal": "dealt", "dig": "dug", "feed": "fed", "freeze": "froze frozen",
    "hang": "hung", "lay": "laid", "learn": "learnt", "light": "lit", "ride": "rode ridden", "seek": "sought",
    "shine": "shone", "slide": "slid", "spin": "spun", "swear": "swore sworn", "sweep": "swept", "become": "became",
    "want": "wanna", "can": "cannot", "because": "cuz", "child": "children", "man": "men", "woman": "women", "foot": "feet", "tooth": "teeth", "mouse": "mice",
    "life": "lives", "wife": "wives", "knife": "knives", "leaf": "leaves", "half": "halves", "self": "selves",
}.items() for k in forms.split()}
# 規則変化（先）と、同じ語とみなす派生（後）。上から順に試し、表にある形が見つかったところで決める
SUFFIX = [("ies", "y"), ("ied", "y"), ("ying", "ie"), ("s", ""), ("es", ""), ("ed", ""), ("d", ""), ("ing", ""), ("ing", "e"),
          ("ier", "y"), ("iest", "y"), ("er", ""), ("r", ""), ("est", ""), ("st", ""),
          ("ily", "y"), ("ly", ""), ("ly", "le"), ("ally", ""), ("ness", ""), ("iness", "y"), ("ment", "")]
TAIL = re.compile(r"(n't|'s|'re|'ve|'ll|'d|'m)$")
HEAD = {"ca": "can", "wo": "will", "sha": "shall", "ai": "be"}
TOKEN = re.compile(r"[A-Za-z][A-Za-z'’]*")


def load():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "words.tsv"), encoding="utf-8") as f:
        return dict(ln.rstrip("\n").split("\t") for ln in f if ln.strip())


def lemma(tok, table, name=False):
    """tok の原形。表に無ければ None。name=True（文の途中の大文字の語）は、形を変えずに表にあるときだけ数える"""
    w = tok.lower().replace("’", "'").strip("'")
    head = TAIL.sub("", w)
    if head != w:
        w = HEAD.get(head, head) if w.endswith("n't") else head
    if not w.isalpha():
        return None
    if name:
        return w if w in table else None
    if IRREGULAR.get(w) in table:
        return IRREGULAR[w]
    if w in table:
        return w
    for suf, rep in SUFFIX:
        if w.endswith(suf) and len(w) - len(suf) >= 2:
            b = w[: len(w) - len(suf)] + rep
            if b in table:
                return b
            if not rep and suf in ("ed", "ing", "er", "est") and len(b) >= 3 and b[-1] == b[-2] and b[:-1] in table:
                return b[:-1]  # stopped → stop
    return None


def words_of(sentence, table):
    """1 文に出てくる語の原形（重なりなし、出た順）"""
    out, start = {}, True
    for m in re.finditer(r"[A-Za-z][A-Za-z'’]*|[.!?:\"“]", sentence):
        t = m.group(0)
        if not t[0].isalpha():
            start = True
            continue
        name = not start and t[0].isupper() and t.split("'")[0].split("’")[0] != "I"
        start = False
        w = lemma(t, table, name)
        if w:
            out[w] = True
    return list(out)
