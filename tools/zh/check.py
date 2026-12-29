#!/usr/bin/env python3
"""単語データの検査。使い方: python3 tools/zh/check.py [base.json data.jsonl ...]（なければ data/zh/ を見る）
漢字と拼音が 1 字ずつ合うか・見出し語が例文に正しい読みで入っているか・字体・書き方の決まりを見る。
× は必ず直すもの、△ は目で見て決めるもの"""
import collections
import json
import os
import re
import sys

from zh import HAN, align

CH = {}
_c = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chars.tsv")
if os.path.exists(_c):
    for line in open(_c, encoding="utf-8"):
        p = line.rstrip("\n").split("\t")
        if len(p) > 1 and p[1][:1].isdigit():
            CH[p[0]] = int(p[1][:1])


def han(s):
    return HAN.findall(s)


def simplified(s):
    """簡体字の基本の字（GB2312）だけか。繁体字・日本の字体が混ざると外れる"""
    bad = []
    for c in s.replace("啰", ""):      # 啰（啰唆）は、いまの規範の字だが GB2312 には無い
        try:
            c.encode("gb2312")
        except UnicodeEncodeError:
            bad.append(c)
    return bad


def head_ok(b, al):
    """見出し語が、見出しと同じ読みで例文に入っているか。返すもの: (字があるか, 読みが合うか)"""
    h = align(b["w"], b["py"])
    text = "".join(x[0] for x in al)
    want = "".join(x[0] for x in h)
    found = False
    for i in range(len(al)):
        seg = al[i:i + len(h)]
        if "".join(x[0] for x in seg) != want or len(seg) != len(h):
            continue
        found = True
        if all(a[1] == x[1] and (a[2] == x[2] or a[0] in "一不" or (a[2] == 5 and len(h) > 1)) for a, x in zip(seg, h)):
            return True, True
    return found or want in text, False


def split_ok(w, e):
    """離合詞など、間に別の字が入った形（帮忙 → 帮我的忙）"""
    return re.search(".{0,4}".join(map(re.escape, w)), e) is not None


def check(b, d):
    x, y = [], []
    for k in ("m", "e", "ep", "ej"):
        if not str(d.get(k, "")).strip():
            x.append(f"{k} が空")
    if x:
        return x, y
    if simplified(d["e"]):
        x.append(f"簡体字でない字: {''.join(simplified(d['e']))}")
    if not re.search(r"[。？！]$", d["e"]):
        x.append("例文の最後に 。？！ が無い")
    if re.search(r"[A-Za-z0-9０-９]", d["e"]):
        x.append("例文に英数字がある")
    if re.search(r"[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]", d["m"] + d["ej"]) and not re.search(r"[A-Z]{2}", d["m"] + d["ej"]):
        y.append("意味・訳に英字か拼音がある")
    if d["ep"][:1] != d["ep"][:1].upper():
        x.append("例文の拼音の最初が大文字でない")
    try:
        al = align(d["e"], d["ep"])
        f, ok = head_ok(b, al)
        if not f:
            (y if split_ok(b["w"], d["e"]) else x).append("見出し語が例文に続けて入っていない")
        elif not ok:
            x.append(f"見出し語の読みが {b['py']} と違う")
        n = len(han(d["e"]))
        if n < 4 or n > {1: 14, 2: 16, 3: 20, 4: 22}.get(b["l"], 26):
            y.append(f"例文の長さ {n} 字")
        for z, a, c in zip([None] + al, al, al[1:]):      # 一・不 の声調の変化（表示も変える決まり）
            t = c[2]
            if z and z[4] == a[4] != c[4]:    # 不得不・要不 のように 不 で終わる語は、語の読みのまま
                continue
            if t == 5 and a[4] == c[4]:       # 可不是 kěbúshi のように、後ろの字が軽くなった語は、語の読みのまま
                continue
            if a[0] == "不" and a[2] != 5 and not a[5] and (a[2] == 2) != (t == 4):
                x.append(f"不{c[0]} の声調")
    except ValueError as err:
        x.append(str(err))
    hard = [c for c in dict.fromkeys(han(d["e"])) if CH.get(c, 9) > max(2, b["l"]) and c not in b["w"]]
    if hard:
        y.append(f"例文に級の高い字: {''.join(hard)}")
    if len(d["m"]) > 24:
        y.append("意味が長い")
    if len(d.get("note", "")) > 60:
        y.append("注意書きが長い")
    seen = set()
    for k in ("sy", "an"):
        v = d.get(k, [])
        if not isinstance(v, list) or len(v) > 3:
            x.append(f"{k} は 3 つまでの配列")
            continue
        for r in v:
            p = r.split("|")
            if len(p) != 3 or not all(p) or ";" in r or "=" in r:
                x.append(f"{k} の書き方: {r}")
                continue
            if simplified(p[0]):
                x.append(f"{k} が簡体字でない: {p[0]}")
            if p[0] == b["w"] and p[1] == b["py"]:
                x.append(f"{k} に見出し語そのものがある")
            if p[0] in seen:
                x.append(f"{k} に同じ語が 2 度ある: {p[0]}")
            seen.add(p[0])
            try:
                align(p[0], p[1])
            except ValueError as err:
                x.append(f"{k}: {err}")
    return x, y


def alike(got, least=.5):
    """2 字ずつの並びが半分以上同じ例文の組（4 級から上）"""
    where, out = collections.defaultdict(list), []
    pairs = lambda e: {e[i:i + 2] for i in range(len(e) - 1)}
    for n in sorted(got):
        g = pairs(got[n].get("e", ""))
        hit = collections.Counter(o for x in g for o in where[x])
        for o, c in hit.items():
            if n > 1000 and c / (len(g) + len(pairs(got[o]["e"])) - c) >= least:
                out.append((got[n], got[o]))
        for x in g:
            where[x].append(n)
    return out


def main():
    data = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data", "zh")
    files = sys.argv[1:] or [os.path.join(data, "base.json"), os.path.join(data, "words.jsonl")]
    base = {b["n"]: b for b in json.load(open(files[0], encoding="utf-8"))}
    got, nx, ny, ex = {}, 0, 0, collections.defaultdict(list)
    for f in files[1:]:
        for i, line in enumerate(open(f, encoding="utf-8"), 1):
            if not line.strip():
                continue
            try:
                d = json.loads(line)
            except ValueError as err:
                print(f"× {f}:{i} JSON が読めない: {err}")
                nx += 1
                continue
            b = base.get(d.get("n"))
            if not b or d.get("w") != b["w"]:
                print(f"× {f}:{i} n と w が元の表と合わない: {d.get('n')} {d.get('w')}")
                nx += 1
                continue
            if d["n"] in got:
                print(f"× {d['n']} {b['w']} が 2 度ある")
                nx += 1
            got[d["n"]] = d
            ex[d.get("e")].append(b["w"])
            x, y = check(b, d)
            nx += len(x)
            ny += len(y)
            for m in x:
                print(f"× {d['n']} {b['w']}: {m}")
            for m in y:
                print(f"△ {d['n']} {b['w']}: {m}")
    for e, w in ex.items():
        if len(w) > 1:
            print(f"× 同じ例文: {e} {w}")
            nx += 1
    for d, o in alike(got):
        print(f"△ {d['n']} {d['w']}: 例文が {o['n']} {o['w']} と似すぎ: {d['e']} / {o['e']}")
        ny += 1
    same = collections.defaultdict(list)          # 日本語から思い出すカードで、どちらの語か分からなくなる
    for n in sorted(got):
        same[got[n].get("m")].append(got[n])
    for m, v in same.items():
        if len(v) > 1 and base[v[-1]["n"]]["l"] > 3:
            print(f"△ {v[-1]['n']} {v[-1]['w']}: 意味の書き方が同じ: {m} {[x['w'] for x in v[:-1]]}")
            ny += 1
    print(f"{len(got)} 語 · 直すもの {nx} · 見て決めるもの {ny}")


if __name__ == "__main__":
    main()
