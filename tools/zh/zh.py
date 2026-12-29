"""拼音まわりの共通処理: 声調符号つき拼音を漢字 1 字ずつに対応させる・声調の変化・Kokoro の音素への変換"""
import re
import unicodedata

from pypinyin import Style, pinyin

INI = sorted("b p m f d t n l g k h zh ch sh r z c s j q x".split(), key=len, reverse=True)
ZH = {"b": "ㄅ", "p": "ㄆ", "m": "ㄇ", "f": "ㄈ", "d": "ㄉ", "t": "ㄊ", "n": "ㄋ", "l": "ㄌ", "g": "ㄍ", "k": "ㄎ", "h": "ㄏ",
      "j": "ㄐ", "q": "ㄑ", "x": "ㄒ", "zh": "ㄓ", "ch": "ㄔ", "sh": "ㄕ", "r": "ㄖ", "z": "ㄗ", "c": "ㄘ", "s": "ㄙ",
      "a": "ㄚ", "o": "ㄛ", "e": "ㄜ", "ie": "ㄝ", "ai": "ㄞ", "ei": "ㄟ", "ao": "ㄠ", "ou": "ㄡ", "an": "ㄢ", "en": "ㄣ",
      "ang": "ㄤ", "eng": "ㄥ", "er": "ㄦ", "i": "ㄧ", "u": "ㄨ", "v": "ㄩ", "ii": "ㄭ", "iii": "十", "ve": "月", "ia": "压",
      "ian": "言", "iang": "阳", "iao": "要", "in": "阴", "ing": "应", "iong": "用", "iou": "又", "ong": "中", "ua": "穵",
      "uai": "外", "uan": "万", "uang": "王", "uei": "为", "uen": "文", "ueng": "瓮", "uo": "我", "van": "元", "vn": "云"}
Y = {"yi": "i", "ya": "ia", "ye": "ie", "yao": "iao", "you": "iou", "yan": "ian", "yin": "in", "yang": "iang", "ying": "ing",
     "yong": "iong", "yu": "v", "yue": "ve", "yuan": "van", "yun": "vn", "wu": "u", "wa": "ua", "wo": "uo", "wai": "uai",
     "wei": "uei", "wan": "uan", "wen": "uen", "wang": "uang", "weng": "ueng", "yo": "iou"}
MARK = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "…": "…", "“": '"', "”": '"'}
HAN = re.compile(r"[\u4e00-\u9fff]")
EXTRA = {"一": ["yi1", "yi2", "yi4"], "不": ["bu4", "bu2"], "儿": ["er2"], "谁": ["shei2", "shui2"], "哪": ["na3", "nei3"],
         "那": ["na4"], "这": ["zhe4"], "地": ["de5", "di4"], "着": ["zhe5", "zhao2"], "了": ["le5", "liao3"], "吧": ["ba5"], "啊": ["a5"],
         "呢": ["ne5"], "吗": ["ma5"], "呀": ["ya5"], "哇": ["wa5"], "么": ["me5"], "嗯": ["en4", "en2"]}


def phon(base, tone, erhua=False):
    """音節（ü は v）→ Kokoro の音素"""
    if base in ("n", "ng"):      # 嗯
        base = "en"
    if base in Y:
        i, f = "", Y[base]
    else:
        i = next((x for x in INI if base.startswith(x)), "")
        f = base[len(i):]
        if i in ("j", "q", "x") and f[:1] == "u":
            f = "v" + f[1:]
        if f == "i" and i in ("z", "c", "s"):
            f = "ii"
        elif f == "i" and i in ("zh", "ch", "sh", "r"):
            f = "iii"
        f = {"iu": "iou", "ui": "uei", "un": "uen"}.get(f, f)
    if f not in ZH:
        raise ValueError(f"読めない音節: {base}")
    return (ZH[i] if i else "") + ZH[f] + ("R" if erhua else "") + str(tone)


def letters(py):
    """声調符号つき拼音 → [(文字, 声調), ...]。空白は (" ", 0)、句読点はそのまま"""
    out = []
    for c in unicodedata.normalize("NFD", py.lower().replace("’", "'")):
        if c in MARK:
            out[-1][1] = MARK[c]
        elif c == "\u0308":
            out[-1][0] = "v"
        else:
            out.append([c, 0])
    return out


def readings(ch):
    r = [x for x in pinyin(ch, style=Style.TONE3, heteronym=True, neutral_tone_with_five=True)[0]]
    return list(dict.fromkeys(EXTRA.get(ch, []) + [x.replace("ü", "v") for x in r]))


def align(han, py):
    """漢字と拼音を 1 字ずつ対応させる。
    返すもの: [(漢字, 音節, 声調, 児化, 拼音の語の番号, 後ろの句読点), ...]。合わなければ ValueError"""
    L = letters(py)
    H = [c for c in han if not c.isspace()]

    def skip(p):
        while p < len(L) and L[p][0] in " '-·":
            p += 1
        return p

    word = [0] * (len(L) + 1)            # 拼音の何番目の語か（空白で数える）
    for i, (c, _) in enumerate(L):
        word[i + 1] = word[i] + (c == " ")

    bad = [0]

    def go(h, p, acc):
        bad[0] = max(bad[0], h)
        p = skip(p)
        if h == len(H):
            return acc if p == len(L) else None
        c = H[h]
        if not HAN.match(c):
            q = PUNCT.get(c, c)
            if q in '"':
                if p < len(L) and L[p][0] in '"“”':
                    p += 1
                return go(h + 1, p, acc)
            if p < len(L) and L[p][0] == q[0]:
                while p < len(L) and L[p][0] == q[0] and q == "…":
                    p += 1
                if q == "…":
                    while h + 1 < len(H) and H[h + 1] == "…":
                        h += 1
                else:
                    p += 1
                return go(h + 1, p, acc[:-1] + [acc[-1][:5] + (acc[-1][5] + q,)] if acc else acc)
            return None
        if c == "儿" and acc and p < len(L) and L[p][0] == "r" and L[p][1] == 0 and word[p] == acc[-1][4]:
            a = acc[-1]
            r = go(h + 1, p + 1, acc[:-1] + [(a[0] + "儿", a[1], a[2], True, a[4], a[5])])
            if r is not None:
                return r
        for rd in readings(c):
            base, tone = rd[:-1], int(rd[-1])
            n = len(base)
            if p + n > len(L) or "".join(x for x, _ in L[p:p + n]) != base:
                continue
            ts = [t for _, t in L[p:p + n] if t]
            if len(ts) > 1:
                continue
            t = ts[0] if ts else 5
            if t != tone and t != 5:
                continue
            r = go(h + 1, p + n, acc + [(c, base, t, False, word[p], "")])
            if r is not None:
                return r
        return None

    r = go(0, 0, [])
    if r is None:
        raise ValueError(f"漢字と拼音が合わない: {han} / {py}（{bad[0] + 1} 字目「{H[bad[0]] if bad[0] < len(H) else ''}」のあたり）")
    return r


def spoken(al):
    """実際に出す声調。3 声が続くときは、最後の 1 つを残して 2 声にする（句読点では切れる）"""
    t = [x[2] for x in al]
    return [2 if t[i] == 3 and i + 1 < len(al) and t[i + 1] == 3 and not al[i][5] else t[i] for i in range(len(al))]


def phonemes(al, end="."):
    """1 文の音素。語の切れ目は /、句読点はそのまま"""
    T = spoken(al)
    s = ""
    for k, (_, base, _, er, w, pu) in enumerate(al):
        s += phon(base, T[k], er)
        if pu:
            s += re.sub(r'[";:]', ",", pu)[0]
        elif k + 1 < len(al) and al[k + 1][4] != w:
            s += "/"
    return s if s[-1] in ".?!" else s.rstrip(",…") + end


TONES = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "v": "ǖǘǚǜ"}


def mark(base, tone):
    """音節に声調記号を付ける（ü は v で渡す）"""
    s = base
    if base in ("n", "ng") and 2 <= tone <= 4:      # 嗯
        return "ńňǹ"[tone - 2] + base[1:]
    if 1 <= tone <= 4:
        p = next((s.find(c) for c in "aeo" if c in s), max(s.rfind(c) for c in "iuv"))
        s = s[:p] + TONES[s[p]][tone - 1] + s[p + 1:]
    return s.replace("v", "ü")


def write(al, py, dash=()):
    """対応づけ（align の結果）から拼音を書き直す。大文字は、元の拼音 py の同じ語から写す。dash は、前に「-」を入れる音節の番号（成語など）"""
    caps = [w[:1].isupper() for w in py.split(" ")]
    out, last = "", None
    for i, (c, base, tone, er, w, pu) in enumerate(al):
        s = mark(base, tone) + ("r" if er else "")
        first = w != last
        if first:
            out += " " if out else ""
            if int(w) < len(caps) and w == int(w) and caps[int(w)]:
                s = s[0].upper() + s[1:]
        elif i in dash:
            out += "-"
        elif s[0] in "aoeāáǎàōóǒòēéěè":
            out += "'"
        out += s + ("……" if "…" in pu else pu)
        last = w
    return out
