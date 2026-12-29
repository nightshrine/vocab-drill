#!/usr/bin/env python3
"""data/zh/ の単語と文を、ページが読む形（site/zh/words.js）にする。data/zh/ を直したら実行し、その後に app/build.py を実行する。

  python tools/zh/cards.py     （pypinyin が要る。README の「中国語のカードを直す」を参照）

録音の一覧（tools/zh/record.py が読む）は build/zh/clips.json に出す"""
import hashlib
import json
import os
import re

import grammar
from names import audio_name
from zh import align

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA, BUILD = os.path.join(ROOT, "data", "zh"), os.path.join(ROOT, "build", "zh")
LEVELS = 7
OTHER = {"呀|ya", "精神|jīngshén", "转|zhuàn"}             # 似た語・反対の語に出てくる、まだ見出しに無い読みの語（呀 は表では yā）
VERB = {"打电话", "下雨", "做饭", "感兴趣"}       # 品詞の欄が空の語のうち、動詞として数えるもの


def cat(w):
    """0 名詞 · 1 動詞 · 2 そのほか（最初に書かれた品詞で決める）"""
    first = re.split(r"[、（]", w["pos"])[0]
    return 0 if first == "名" else 1 if first == "动" or w["w"] in VERB else 2


def places(w):
    """見出し語が例文の何文字目にあるか。同じ字で読みが違うもの（长 cháng / zhǎng）は数えない"""
    want = [(x[0], x[1]) for x in align(w["w"], w["py"])]
    tone = [x[2] for x in align(w["w"], w["py"])]
    al = align(w["e"], w["ep"])
    pos, p = [], 0
    for x in al:                                   # 対応づけの i 番目が、文の何文字目から始まるか
        p = w["e"].index(x[0][0], p)
        pos.append(p)
        p += len(x[0])
    out, i = [], 0
    while i + len(want) <= len(al):
        seg = al[i:i + len(want)]
        same = [(x[0], x[1]) for x in seg] == want and all(x[2] == t or x[2] == 5 or x[0] in "一不" for x, t in zip(seg, tone))
        if same and w["e"].startswith(w["w"], pos[i]):
            out.append(pos[i])
            i += len(want)
        else:
            i += 1
    return out


def initials(w):
    """ヒントに出す頭文字（xǐhuan → x h、chī → ch）"""
    out = []
    for _, base, *_ in align(w["w"], w["py"]):
        m = re.match(r"zh|ch|sh|[a-zü]", base.replace("v", "ü"))
        out.append(m[0])
    return " ".join(out)


def words(path):
    W = [json.loads(line) for line in open(path, encoding="utf-8")]
    freq = {b["k"]: b["f"] for b in json.load(open(os.path.join(DATA, "base.json"), encoding="utf-8"))}
    W.sort(key=lambda w: (w["l"], freq[w["k"]], w["n"]))
    by = {}
    for w in W:
        by.setdefault(w["w"], []).append(w)
    flat = lambda s: s.lower().replace(" ", "").replace("-", "")

    def rel(w, s):
        zh, py, m = s.split("|")
        hit = [x for x in by.get(zh, []) if flat(x["py"]) == flat(py)]
        if by.get(zh) and not hit and f"{zh}|{py}" not in OTHER:
            raise SystemExit(f"{w['k']}: 似た語・反対の語の読みが見出しと違う: {s}")
        return [zh, py, m] + ([hit[0]["k"]] if hit else [])

    rows = []
    for w in W:
        at = places(w)
        if not at:
            raise SystemExit(f"{w['k']}: 例文に見出し語が見つからない: {w['e']}")
        rows.append([w["k"], w["w"], w["py"], cat(w), w["l"] - 1, w["m"], w["e"], w["ep"], w["ej"], at, initials(w), w["pos"],
                     w["note"], [rel(w, s) for s in w["sy"]], [rel(w, s) for s in w["an"]]])
    if len({r[0] for r in rows}) != len(rows):
        raise SystemExit("鍵が重なっている")
    return rows


def clips(rows, chapters):
    """録音するもの。名前 → [種類, 漢字, 拼音]。w 単語 · r 似た語と反対の語 · e 文"""
    out = {}
    for r in rows:
        out[audio_name(f"w|{r[0]}|{r[2]}")] = ["w", r[1], r[2]]
        out[audio_name(f"e|{r[6]}")] = ["e", r[6], r[7]]
        for x in r[13] + r[14]:
            if len(x) == 3:
                out[audio_name(f"r|{x[0]}|{x[1]}")] = ["r", x[0], x[1]]
    for c in chapters:
        for p in c["pats"]:
            for s in p["s"]:
                out[audio_name(f"e|{s[1]}")] = ["e", s[1], s[2]]
    return out


def mark():
    """data/zh/ の中身の印。app/build.py が、words.js が古くないかを見るのに使う"""
    h = hashlib.sha256()
    for f in ("words.jsonl", "base.json", "grammar.txt"):
        h.update(open(os.path.join(DATA, f), "rb").read())
    return h.hexdigest()[:12]


def main():
    rows = words(os.path.join(DATA, "words.jsonl"))
    chapters, n = grammar.load(os.path.join(DATA, "grammar.txt"))
    js = json.dumps({"words": rows, "grammar": chapters}, ensure_ascii=False, separators=(",", ":")).replace("\u2028", "\\u2028")
    out = os.path.join(ROOT, "site", "zh", "words.js")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(f"// data/zh {mark()}\nwindow.VOCAB_DATA={js};\n")
    c = clips(rows, chapters)
    os.makedirs(BUILD, exist_ok=True)
    json.dump(c, open(os.path.join(BUILD, "clips.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"{len(rows)} 語 · {n} 文 · 録音 {len(c)} 本 · {os.path.getsize(out) // 1024} KB")


if __name__ == "__main__":
    main()
